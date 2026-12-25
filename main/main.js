import { app, BrowserWindow, dialog, ipcMain, nativeTheme, powerMonitor, screen, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Store } from './store.js';
import { normalizeAgenda } from './agenda-data.js';
import { createNotifier } from './notifications.js';
import { createScheduler } from './scheduler.js';
import { createKoraTray } from './tray.js';
import { ymd } from '../ui/dates.js';
import { normalizeSettings, normalizeNotifications, isQuietTime } from '../ui/settings.js';
import { fitWindow } from './window-state.js';
import { diagnosticReport } from './diagnostics.js';

// Recorte de subsistemas de Chromium que una agenda 100 % local no necesita en segundo plano.
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch(
  'disable-features',
  'HardwareMediaKeyHandling,MediaRouter,Translate,OptimizationHints,AutofillServerCommunication',
);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const BRAND = path.join(ROOT, 'assets', 'identidad', 'kora');
const ICON = path.join(BRAND, 'kora.png');
const WINDOWS_ICON = path.join(BRAND, 'kora.ico');
const SCREENSHOT = process.env.RENGLON_SCREENSHOT;
const LOGIN_ARG = '--renglon-login';
const HAS_PACKAGED_APP = fs.existsSync(path.join(path.dirname(process.execPath), 'resources', 'app.asar'))
  || fs.existsSync(path.join(path.dirname(process.execPath), 'resources', 'app', 'package.json'));
const LOGIN_AVAILABLE = process.platform === 'win32' && !process.env.RENGLON_DATA_DIR && !SCREENSHOT;
const HIDDEN_RELEASE_MS = 60_000;

app.setPath('userData', process.env.RENGLON_DATA_DIR || path.join(app.getPath('appData'), 'Renglón'));
app.setName('Kora');

let win = null;
let store = null;
let tray = null;
let notify = null;
let scheduler = null;
let quitting = false;
let rendererReady = false;
let windowPainted = false;
let pendingShow = false;
let pendingOpenTarget = null;
let hiddenCleanupTimer = null;
let closing = false;
let closeToken = 0;
let windowIntent = 0;
let launchDisplayId = null;

function resolveLaunchDisplay() {
  const displays = screen.getAllDisplays();
  if (launchDisplayId != null) {
    const match = displays.find((d) => d.id === launchDisplayId);
    if (match) return match;
  }
  try {
    return screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
  } catch {
    return screen.getPrimaryDisplay();
  }
}

function defaultBoundsForDisplay(display) {
  const wa = (display || screen.getPrimaryDisplay()).workArea;
  const width = Math.max(420, Math.round(wa.width * 0.8));
  const height = Math.max(500, Math.round(wa.height * 0.84));
  return {
    x: wa.x + Math.round((wa.width - width) / 2),
    y: wa.y + Math.round((wa.height - height) / 2),
    width,
    height,
  };
}

async function flushRenderer() {
  if (!win || win.isDestroyed() || !rendererReady) return true;
  const contents = win.webContents;
  const token = ++closeToken;
  return new Promise((resolve) => {
    const finish = (ok) => {
      clearTimeout(timer);
      ipcMain.removeListener('data:closeReady', ready);
      resolve(ok);
    };
    const ready = (event, received, ok) => {
      if (event.sender === contents && received === token) finish(ok === true);
    };
    const timer = setTimeout(() => finish(false), 15_000);
    ipcMain.on('data:closeReady', ready);
    contents.send('data:prepareClose', token);
  });
}

async function prepareClose() {
  const ok = await flushRenderer();
  if (!ok) {
    if (win && !win.isDestroyed()) win.webContents.send('data:closeCanceled');
    showWindow();
    await dialog.showMessageBox(win, {
      type: 'error', message: 'No se han guardado todos los cambios.',
      detail: 'La ventana seguirá abierta. Reintenta el guardado desde Ajustes antes de salir.',
    });
  }
  return ok;
}

function mergeWithSchedulerState(data) {
  const reminderState = scheduler?.getState?.() ?? store?.loadRef?.()?.reminderState;
  return reminderState ? { ...data, reminderState } : data;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Evita que Electron cierre el proceso al liberar la ventana oculta mientras exista la bandeja.
  app.on('window-all-closed', () => {
    if (!tray) app.quit();
  });

  app.on('second-instance', (_event, argv) => {
    if (!argv.includes(LOGIN_ARG)) showWindow();
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId(process.execPath);
      if (LOGIN_AVAILABLE) ensureWindowsShortcuts();
    }
    store = new Store(app.getPath('userData'));
    nativeTheme.themeSource = store.loadRef().settings.theme;
    nativeTheme.on('updated', () => applyWindowChrome(store.loadRef().settings));

    ipcMain.handle('data:load', () => store.load());
    ipcMain.handle('system:info', () => ({
      version: app.getVersion(), folder: app.getPath('userData'), loginAvailable: LOGIN_AVAILABLE,
    }));
    ipcMain.handle('system:diagnostics', async () => {
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Exportar diagnóstico técnico',
        defaultPath: 'kora-diagnostico.json',
        filters: [{ name: 'Diagnóstico JSON', extensions: ['json'] }],
      });
      if (canceled || !filePath) return false;
      const report = diagnosticReport({
        version: app.getVersion(), data: store.loadRef(), metrics: app.getAppMetrics(), backupError: store.backupError,
      });
      await fs.promises.writeFile(filePath, JSON.stringify(report, null, 2));
      return true;
    });
    ipcMain.handle('data:save', async (_event, data) => {
      const previous = store.loadRef().settings;
      const saved = await store.update((current) => mergeWithSchedulerState({ ...data, notificationSettings: current.notificationSettings }));
      if (saved && ['theme', 'palette', 'fontPx'].some((key) => previous[key] !== data.settings[key])) applyWindowChrome(store.loadRef().settings);
      return saved;
    });
    ipcMain.handle('window:minimize', () => { win?.minimize(); });
    ipcMain.handle('window:toggleFullscreen', () => { if (win && !win.isDestroyed()) win.setFullScreen(!win.isFullScreen()); });
    ipcMain.handle('window:close', () => { win?.close(); });
    ipcMain.handle('window:isFullscreen', () => Boolean(win && !win.isDestroyed() && win.isFullScreen()));
    let fsDrag = null;
    const stopFsDragTimer = () => {
      if (fsDrag?.timer) clearInterval(fsDrag.timer);
    };
    ipcMain.handle('window:startFullscreenDrag', () => {
      if (!win || win.isDestroyed() || !win.isFullScreen()) return false;
      stopFsDragTimer();
      const cursor = screen.getCursorScreenPoint();
      const wa = screen.getDisplayNearestPoint(cursor).workArea;
      const nb = win.getNormalBounds();
      const width = nb.width >= wa.width - 20
        ? Math.round(wa.width * 0.76)
        : Math.max(420, Math.min(nb.width, wa.width - 40));
      const height = nb.height >= wa.height - 20
        ? Math.round(wa.height * 0.82)
        : Math.max(500, Math.min(nb.height, wa.height - 40));
      win.setFullScreen(false);
      if (win.isMaximized()) win.unmaximize();
      const offsetX = Math.round(width * 0.5);
      const offsetY = 16;
      const moveNow = () => {
        if (!fsDrag || !win || win.isDestroyed() || !win.isVisible()) {
          stopFsDragTimer();
          fsDrag = null;
          return;
        }
        const pt = screen.getCursorScreenPoint();
        win.setBounds({
          x: Math.round(pt.x - fsDrag.offsetX),
          y: Math.round(pt.y - fsDrag.offsetY),
          width: fsDrag.width,
          height: fsDrag.height,
        });
      };
      fsDrag = { offsetX, offsetY, width, height, timer: null };
      moveNow();
      fsDrag.timer = setInterval(moveNow, 12);
      return true;
    });
    ipcMain.on('window:endFullscreenDrag', () => {
      stopFsDragTimer();
      if (!fsDrag || !win || win.isDestroyed()) { fsDrag = null; return; }
      const cursor = screen.getCursorScreenPoint();
      const wa = screen.getDisplayNearestPoint(cursor).workArea;
      fsDrag = null;
      if (cursor.x <= wa.x + 24) {
        win.setBounds({ x: wa.x, y: wa.y, width: Math.floor(wa.width / 2), height: wa.height });
      } else if (cursor.x >= wa.x + wa.width - 24) {
        win.setBounds({ x: wa.x + Math.floor(wa.width / 2), y: wa.y, width: Math.ceil(wa.width / 2), height: wa.height });
      } else if (cursor.y <= wa.y + 12) {
        win.maximize();
      }
    });
    ipcMain.handle('settings:getNotification', () => store.loadRef().notificationSettings || {});
    ipcMain.handle('settings:reset', async () => {
      if (LOGIN_AVAILABLE) setAutoStart(false, true);
      await store.update((data) => mergeWithSchedulerState({
        ...data, settings: normalizeSettings(), notificationSettings: normalizeNotifications(),
      }));
      applyWindowChrome(store.loadRef().settings);
      tray?.refresh();
      scheduler?.settingsChanged();
      return store.load();
    });
    ipcMain.handle('settings:updateNotification', async (_event, changes) => {
      if (!await updateNotificationSettings(changes)) throw new Error('No se pudieron guardar los avisos.');
      return store.loadRef().notificationSettings || {};
    });
    ipcMain.handle('data:openFolder', async () => {
      return !(await shell.openPath(app.getPath('userData')));
    });
    ipcMain.handle('backup:list', async () => {
      await store.idle();
      return { copies: store.listBackups(), error: store.backupError, folder: store.backupDir };
    });
    ipcMain.handle('backup:create', (_event, reason) => store.createBackup(reason));
    ipcMain.handle('backup:preview', (_event, name) => {
      const data = store.readBackup(name);
      return { things: data.things.length, subjects: data.subjects.length };
    });
    ipcMain.handle('backup:restore', async (_event, name) => {
      const restored = store.readBackup(name);
      const { response } = await dialog.showMessageBox(win, {
        type: 'warning', message: '¿Restaurar esta copia?',
        detail: `${restored.things.length} elementos y ${restored.subjects.length} categorías. Se guardará una copia de protección de la agenda actual.`,
        buttons: ['Cancelar', 'Restaurar'], defaultId: 0, cancelId: 0,
      });
      if (response !== 1) return { canceled: true };
      await store.createBackup('antes-de-restaurar');
      await store.update(() => mergeWithSchedulerState(restored));
      applyWindowChrome(restored.settings);
      if (LOGIN_AVAILABLE) setAutoStart(restored.notificationSettings.autoStart);
      tray?.refresh();
      scheduler?.settingsChanged();
      return { data: store.load() };
    });
    ipcMain.handle('data:export', async () => {
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Exportar copia de seguridad de Kora',
        defaultPath: `kora-copia-${new Date().toISOString().slice(0, 10)}.json`,
        filters: [{ name: 'Copia JSON', extensions: ['json'] }],
      });
      if (canceled || !filePath) return { canceled: true };
      await store.idle();
      await fs.promises.writeFile(filePath, JSON.stringify(store.load(), null, 2), 'utf8');
      return { ok: true, filePath };
    });
    ipcMain.handle('data:import', async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        title: 'Importar copia de seguridad de Kora',
        properties: ['openFile'],
        filters: [{ name: 'Copia JSON', extensions: ['json'] }],
      });
      if (canceled || !filePaths?.length) return { canceled: true };
      let restored;
      try {
        restored = normalizeAgenda(JSON.parse(await fs.promises.readFile(filePaths[0], 'utf8')));
      } catch {
        return { error: 'No se ha importado nada: la copia está incompleta, dañada o no es compatible.' };
      }
      const { response } = await dialog.showMessageBox(win, {
        type: 'warning',
        message: '¿Reemplazar la agenda actual?',
        detail: `La copia contiene ${restored.things.length} elementos y ${restored.subjects.length} actividades. Kora guardará una copia de tu agenda actual antes de reemplazarla.`,
        buttons: ['Cancelar', 'Reemplazar agenda'],
        defaultId: 0,
        cancelId: 0,
      });
      if (response !== 1) return { canceled: true };
      try {
        await store.createBackup('antes-de-importar');
        await store.update(() => mergeWithSchedulerState(restored));
      } catch {
        return { error: 'No se pudo guardar la copia o restaurar la agenda.' };
      }
      const saved = store.load();
      applyWindowChrome(saved.settings);
      if (LOGIN_AVAILABLE) setAutoStart(saved.notificationSettings?.autoStart !== false);
      tray?.refresh();
      scheduler?.settingsChanged();
      return { ok: true, data: saved };
    });
    ipcMain.on('notifications:ready', (event) => {
      if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
      rendererReady = true;
      if (win.isVisible()) win.webContents.send('notifications:opening');
      sendOpenTarget();
    });
    ipcMain.handle('notifications:test', () => notify?.({ type: 'test', day: ymd(new Date()) }) ?? false);

    if (SCREENSHOT) {
      createWindow({ show: false });
      return;
    }

    // Si arranca oculta con Windows (--renglon-login), NO creamos BrowserWindow para no gastar RAM de Chromium/GPU.
    if (!process.argv.includes(LOGIN_ARG)) {
      createWindow({ show: true });
      if (store.recoveryFailed || store.recoveredFrom) {
        void dialog.showMessageBox(win, {
          type: store.recoveryFailed ? 'warning' : 'info',
          message: store.recoveryFailed ? 'No se pudo recuperar la agenda.' : 'Se recuperó una copia de la agenda.',
          detail: store.recoveryFailed
            ? 'Kora ha abierto una agenda vacía. Se conservaron los archivos dañados. Puedes importar otra copia desde Ajustes.'
            : `Se restauró la última copia legible: ${path.basename(store.recoveredFrom)}.`,
        });
      }
    }

    tray = createKoraTray({
      icon: process.platform === 'win32' ? WINDOWS_ICON : ICON,
      open: showWindow,
      quit: () => app.quit(),
      getSettings: () => store.loadRef().notificationSettings,
      updateSettings: updateNotificationSettings,
      loginAvailable: LOGIN_AVAILABLE,
    });
    if (LOGIN_AVAILABLE) setAutoStart(store.loadRef().notificationSettings?.autoStart !== false);
    notify = createNotifier({ icon: ICON, open: openFromNotification, getSettings: () => store.loadRef().notificationSettings });
    scheduler = createScheduler({ store, notify: (notice) => {
      if (isQuietTime(store.loadRef().notificationSettings)) return true;
      return notify(notice);
    } });
    scheduler.start();
    powerMonitor.on('suspend', scheduler.suspend);
    powerMonitor.on('resume', scheduler.resume);
  });

  app.on('activate', showWindow);
  app.on('before-quit', (event) => {
    if (quitting) return;
    event.preventDefault();
    if (closing) return;
    closing = true;
    void (async () => {
      if (!await prepareClose()) { closing = false; return; }
      await scheduler?.stop();
      await store?.idle();
      quitting = true;
      app.quit();
    })();
  });
  app.on('will-quit', () => {
    clearTimeout(hiddenCleanupTimer);
    if (scheduler) {
      powerMonitor.removeListener('suspend', scheduler.suspend);
      powerMonitor.removeListener('resume', scheduler.resume);
      scheduler.stop();
    }
    tray?.destroy();
    tray = null;
  });
}

function setAutoStart(openAtLogin, requested = false) {
  const args = HAS_PACKAGED_APP ? [LOGIN_ARG] : [app.getAppPath(), LOGIN_ARG];
  const launch = { path: process.execPath, args };
  try {
    // Limpia entradas antiguas con nombre personalizado para evitar duplicados en HKCU\...\Run.
    for (const legacy of ['Renglon', 'Entrehora']) {
      try { app.setLoginItemSettings({ name: legacy, openAtLogin: false }); } catch {}
    }
    if (requested || app.getLoginItemSettings(launch).openAtLogin !== openAtLogin) {
      app.setLoginItemSettings({ ...launch, openAtLogin });
    }
    if (requested && app.getLoginItemSettings(launch).openAtLogin !== openAtLogin) {
      throw new Error('Windows no confirmó el cambio de inicio.');
    }
  } catch (error) {
    console.error('No se pudo cambiar el inicio de Kora con Windows:', error);
    if (requested) throw error;
  }
}

async function updateNotificationSettings(changes) {
  const previousAutoStart = store.loadRef().notificationSettings.autoStart;
  try {
    if (LOGIN_AVAILABLE && typeof changes.autoStart === 'boolean') setAutoStart(changes.autoStart, true);
    await store.update((data) => {
      const notificationSettings = normalizeNotifications({ ...data.notificationSettings, ...changes });
      return mergeWithSchedulerState({ ...data, notificationSettings });
    });
    scheduler?.settingsChanged();
  } catch (error) {
    if (LOGIN_AVAILABLE && typeof changes.autoStart === 'boolean') setAutoStart(previousAutoStart);
    console.error('No se pudieron guardar los ajustes de avisos de Kora:', error);
    return false;
  }
  tray?.refresh();
  return true;
}

function scheduleHiddenRelease() {
  clearTimeout(hiddenCleanupTimer);
  hiddenCleanupTimer = setTimeout(() => {
    if (win && !win.isDestroyed() && !win.isVisible()) {
      rendererReady = false;
      win.destroy();
      win = null;
    }
  }, HIDDEN_RELEASE_MS);
  hiddenCleanupTimer.unref?.();
}

function showWindow() {
  if (!store || quitting) return;
  windowIntent++;
  clearTimeout(hiddenCleanupTimer);
  if (!win || win.isDestroyed()) {
    createWindow({ show: true });
    return;
  }
  if (!windowPainted) {
    pendingShow = true;
    return;
  }
  const wasHidden = !win.isVisible();
  const opening = wasHidden || win.isMinimized();
  if (win.isMinimized()) win.restore();
  if (wasHidden) {
    const s = store.loadRef()?.settings || {};
    const homeBounds = defaultBoundsForDisplay(resolveLaunchDisplay());
    if (win.isFullScreen()) win.setFullScreen(false);
    if (win.isMaximized()) win.unmaximize();
    win.setBounds(homeBounds);
    win.setBounds(homeBounds);
    if (s.fullscreenOnStart !== false && !SCREENSHOT) {
      win.maximize();
      win.show();
      if (process.platform === 'win32') win.setIcon(WINDOWS_ICON);
      win.focus();
      setTimeout(() => {
        if (win && !win.isDestroyed() && win.isVisible() && !win.isFullScreen()) {
          win.setFullScreen(true);
          if (process.platform === 'win32') win.setIcon(WINDOWS_ICON);
        }
      }, 120);
      if (opening && rendererReady) win.webContents.send('notifications:opening');
      return;
    }
    win.maximize();
  }
  win.show();
  if (process.platform === 'win32') win.setIcon(WINDOWS_ICON);
  win.focus();
  if (opening && rendererReady) win.webContents.send('notifications:opening');
}

function windowChromeColors(settings) {
  const light = settings?.theme === 'light' || (settings?.theme === 'system' && !nativeTheme.shouldUseDarkColors);
  const amber = settings?.palette !== 'blue';
  const color = amber
    ? (light ? '#f6f5f2' : '#0e0e10')
    : (light ? '#f2f5fa' : '#101520');
  const symbolColor = light ? '#1a1a1c' : '#a1a1a8';
  return { color, symbolColor };
}

const FONT_SCALES = { normal: 17, large: 19, xlarge: 21 };

function zoomFromSettings(settings) {
  const px = Number(settings?.fontPx) || FONT_SCALES[settings?.fontScale] || 17;
  const clamped = Math.max(11, Math.min(26, px));
  return Math.round((clamped / 14) * 100) / 100;
}

function applyWindowChrome(settings) {
  const source = settings?.theme || 'dark';
  if (nativeTheme.themeSource !== source) nativeTheme.themeSource = source;
  if (!win || win.isDestroyed()) return;
  const { color, symbolColor } = windowChromeColors(settings);
  win.setBackgroundColor(color);
  if (process.platform === 'win32' && typeof win.setTitleBarOverlay === 'function') {
    try { win.setTitleBarOverlay({ color, symbolColor, height: 32 }); } catch {}
  }
  try { win.webContents.setZoomFactor(zoomFromSettings(settings)); } catch {}
}

function openFromNotification(target) {
  pendingOpenTarget = target;
  showWindow();
  sendOpenTarget();
}

function sendOpenTarget() {
  if (!win || win.isDestroyed() || !rendererReady || !pendingOpenTarget) return;
  win.webContents.send('notifications:open', pendingOpenTarget);
  pendingOpenTarget = null;
}

function ensureWindowsShortcuts() {
  const koraSibling = path.join(path.dirname(process.execPath), 'kora.exe');
  const shortcutTarget = !HAS_PACKAGED_APP && fs.existsSync(koraSibling) ? koraSibling : process.execPath;
  const opts = {
    target: shortcutTarget,
    args: HAS_PACKAGED_APP ? '' : '.',
    cwd: HAS_PACKAGED_APP ? path.dirname(process.execPath) : ROOT,
    icon: WINDOWS_ICON,
    iconIndex: 0,
    description: 'Kora — tu semana en claro',
  };
  const paths = [
    path.join(app.getPath('desktop'), 'Kora.lnk'),
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Kora.lnk'),
  ];
  const legacyPaths = [
    path.join(app.getPath('desktop'), 'Entrehora.lnk'),
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Entrehora.lnk'),
  ];
  for (const legacyPath of legacyPaths) {
    try { if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath); } catch {}
  }
  for (const shortcutPath of paths) {
    try {
      let needsWrite = true;
      if (fs.existsSync(shortcutPath)) {
        try {
          const cur = shell.readShortcutLink(shortcutPath);
          if (
            cur.target?.toLowerCase() === opts.target.toLowerCase()
            && (cur.args || '') === opts.args
            && cur.cwd?.toLowerCase() === opts.cwd.toLowerCase()
            && cur.icon?.toLowerCase() === opts.icon.toLowerCase()
            && (cur.iconIndex ?? 0) === opts.iconIndex
          ) {
            needsWrite = false;
          }
        } catch {}
      }
      if (needsWrite) shell.writeShortcutLink(shortcutPath, 'create', opts);
    } catch (error) {
      console.error('No se pudo actualizar el acceso directo:', shortcutPath, error);
    }
  }
}

function createWindow({ show }) {
  rendererReady = false;
  windowPainted = false;
  pendingShow = Boolean(show && !SCREENSHOT);
  const initialSettings = store?.loadRef()?.settings || {};
  const { color, symbolColor } = windowChromeColors(initialSettings);
  const startFullscreen = Boolean(show && !SCREENSHOT && initialSettings.fullscreenOnStart !== false);
  const homeDisplay = resolveLaunchDisplay();
  if (show && launchDisplayId == null && homeDisplay) launchDisplayId = homeDisplay.id;
  const bounds = fitWindow(defaultBoundsForDisplay(homeDisplay), [homeDisplay]);
  const currentWin = new BrowserWindow({
    ...bounds,
    minWidth: 420,
    minHeight: 500,
    backgroundColor: color,
    title: 'Kora',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color, symbolColor, height: 32 },
    fullscreen: false,
    icon: process.platform === 'win32' ? WINDOWS_ICON : ICON,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(ROOT, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: true,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  win = currentWin;
  currentWin.removeMenu();
  if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);

  const revealWhenPainted = () => {
    if (windowPainted || currentWin.isDestroyed() || win !== currentWin) return;
    windowPainted = true;
    if (!pendingShow) return;
    pendingShow = false;
    if (startFullscreen) {
      currentWin.maximize();
      currentWin.show();
      if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
      currentWin.focus();
      // Deja margen suficiente a Windows 11 para registrar el icono en la barra de tareas antes de pasar a pantalla completa.
      setTimeout(() => {
        if (!currentWin.isDestroyed() && currentWin.isVisible()) {
          currentWin.setFullScreen(true);
          if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
        }
      }, 250);
    } else {
      currentWin.maximize();
      currentWin.show();
      if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
      currentWin.focus();
    }
    if (rendererReady) currentWin.webContents.send('notifications:opening');
  };

  currentWin.once('ready-to-show', revealWhenPainted);
  currentWin.on('show', () => {
    clearTimeout(hiddenCleanupTimer);
    if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
  });
  currentWin.on('enter-full-screen', () => {
    if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
    currentWin?.webContents.send('window:fullscreen', true);
  });
  currentWin.on('leave-full-screen', () => {
    if (process.platform === 'win32') currentWin.setIcon(WINDOWS_ICON);
    currentWin?.webContents.send('window:fullscreen', false);
    applyWindowChrome(store?.loadRef()?.settings || {});
  });
  currentWin.on('close', (event) => {
    if (quitting || !tray) return;
    event.preventDefault();
    if (store.loadRef().settings.closeAction === 'quit') { app.quit(); return; }
    if (closing) return;
    closing = true;
    const intent = windowIntent;
    const closingWindow = win;
    void prepareClose().then((ok) => {
      closing = false;
      if (!ok || closingWindow.isDestroyed()) return;
      // Reabrir gana al cierre, pero solo desbloqueamos tras terminar el guardado.
      if (intent !== windowIntent || win !== closingWindow) {
        closingWindow.webContents.send('data:closeCanceled');
        return;
      }
      win.hide();
      if (rendererReady) win.webContents.send('window:reset');
      scheduleHiddenRelease();
    });
  });
  currentWin.on('closed', () => {
    rendererReady = false;
    windowPainted = false;
    pendingShow = false;
    if (win === currentWin) win = null;
  });
  currentWin.webContents.on('did-start-loading', () => { rendererReady = false; });
  currentWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  currentWin.webContents.on('will-navigate', (event) => event.preventDefault());
  currentWin.webContents.on('did-finish-load', () => {
    try { currentWin?.webContents.setZoomFactor(zoomFromSettings(store?.loadRef()?.settings)); } catch {}
    setTimeout(revealWhenPainted, 120);
  });
  currentWin.webContents.on('render-process-gone', () => {
    if (!currentWin.isDestroyed() && !quitting) currentWin.reload();
  });
  currentWin.loadFile(path.join(ROOT, 'ui', 'index.html'));

  if (SCREENSHOT) {
    win.webContents.on('console-message', (e) => console.log('[ui]', e.message));
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const img = await win.webContents.capturePage();
          fs.writeFileSync(SCREENSHOT, img.toPNG());
          app.quit();
        } catch (error) {
          console.error(error);
          app.exit(1);
        }
      }, 1800);
    });
  }
}
