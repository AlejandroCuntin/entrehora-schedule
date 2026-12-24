import { ensureWebBridge } from './web-bridge.js';
ensureWebBridge();
import * as D from './dates.js';
import { rng } from './ink.js';
import { planningContext } from './planning.js';
import { openingPending } from './opening-reminder.js';
import { renderTasksView } from './tasks-view.js';
import { buildNoteColorCapsule, buildNoteTypeGrid, createNoteRecord, renderNotesView } from './notes-view.js';
import { createAddModal } from './add-modal.js';
import { createBlockView } from './block-view.js';
import { renderSubjectsSection } from './subjects-view.js';
import { renderTodayView } from './overview-view.js';
import { agendaContext, isInboxItem, isSubjectHiddenOn, searchAgenda } from './agenda-overview.js';
import { applySeriesChange, describeSeriesOptions } from './series-edit.js';
import { createDatePicker } from './date-picker.js';
import { setBlockOptions } from './category-select.js';
import { recordChanges, undoRecordChanges } from './undo.js';
import { createPersistence } from './persistence.js';
import { DEFAULT_SETTINGS, normalizeSettings, normalizeNotifications, shouldShowOpeningReminder } from './settings.js';
import { setupBackupSettings } from './backup-settings.js';
import { setupHelpSettings } from './help-settings.js';
import { createCalendarIndex } from './calendar-index.js';
import { autoCompletePassedBlocks, isBlockTimePassed } from './auto-complete.js';
import { stampAgendaChanges } from './sync-merge.js';
import { createSyncClient, SUPABASE_SETUP_SQL } from './sync-client.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
};

let data = null;
let viewMonday = null;      // 'YYYY-MM-DD' del lunes que se ve
let viewDate = null;        // 'YYYY-MM-DD' del día/mes activo
let viewMode = 'week';      // 'day' | 'week' | 'month'
let lastToday = null;
let activity = null;
let addModal = null;
let blockView = null;
let activeTab = 'schedule';
let organizeTab = 'tasks';
const organizeTabs = new Set(['tasks', 'notes', 'subjects']);
let activeNoteId = null;
let noteSaveTimer = null;
let noteFocusBody = false;
let dragging = false;
let undoStack = [];
let searchLimit = 60;
let backupSettings;
let calendarIndex;
let lastStampedSnapshot = null;
let syncClient = null;
const index = () => calendarIndex ||= createCalendarIndex(data);
let agendaOperation = null;
let interfaceLocks = 0;
let interfaceEpoch = 0;
let closeUnlock = null;

function lockInterface() {
  interfaceEpoch++;
  interfaceLocks++;
  document.body.inert = true;
  for (const dialog of document.querySelectorAll('dialog')) dialog.inert = true;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    document.body.inert = --interfaceLocks > 0;
    for (const dialog of document.querySelectorAll('dialog')) dialog.inert = interfaceLocks > 0;
  };
}

async function withAgendaLock(action) {
  if (agendaOperation) throw new Error('Hay otra operación de datos en curso.');
  const unlock = lockInterface();
  agendaOperation = Promise.resolve().then(action);
  try { return await agendaOperation; }
  finally { agendaOperation = null; unlock(); }
}

function releaseCloseLock() {
  closeUnlock?.();
  closeUnlock = null;
}

document.addEventListener('keydown', (event) => {
  if (!interfaceLocks) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

async function acceptRestoredData(restored) {
  data = restored;
  data.settings = normalizeSettings(data.settings);
  data.notificationSettings = normalizeNotifications(data.notificationSettings);
  lastStampedSnapshot = structuredClone(data);
  calendarIndex = null;
  undoStack = [];
  renderTheme();
  updateCloseLabel();
  render();
  await syncSettingsPage();
  syncClient?.schedulePush();
}

const todayStr = () => D.ymd(new Date());
const span = () => data.settings.dayEnd - data.settings.dayStart;
const subj = (id) => index().subjects.get(id);
const thing = (id) => index().byId.get(id);
const uid = () => 't_' + Math.random().toString(36).slice(2, 9);
const timePosition = (minutes) => Math.max(0, Math.min(1, (minutes - data.settings.dayStart) / span())) * 100;
const timeLabel = (minutes) => minutes === 1440 ? '24:00' : D.hhmm(minutes);
const fullDate = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' });
const fullDateWithYear = new Intl.DateTimeFormat('es', { dateStyle: 'full' });

const NORMAL_COLOR_PRESETS = ['#4C86B8', '#4E8F74', '#6E75C4', '#9E5A7B', '#4A8C96', '#8B7355'];
let normalColorUI = null;

function ensureNormalColorUI() {
  if (normalColorUI) return normalColorUI;
  const host = $('#normalColorSwatches');
  if (!host) return null;

  const setNormalColor = (hex) => {
    data.settings.normalColor = hex || null;
    renderTheme();
    save();
  };

  const defaultBtn = el('button', 'act-swatch settings-normal-swatch settings-normal-default');
  defaultBtn.type = 'button';
  defaultBtn.title = 'Por defecto (color de la app)';
  defaultBtn.setAttribute('aria-label', 'Color por defecto de la app');
  defaultBtn.onclick = () => setNormalColor(null);
  host.append(defaultBtn);

  const swatchBtns = new Map();
  for (const hex of NORMAL_COLOR_PRESETS) {
    const btn = el('button', 'act-swatch settings-normal-swatch');
    btn.type = 'button';
    btn.style.background = hex;
    btn.title = hex;
    btn.setAttribute('aria-label', `Color ${hex}`);
    btn.onclick = () => setNormalColor(hex.toLowerCase());
    swatchBtns.set(hex.toLowerCase(), btn);
    host.append(btn);
  }

  const customInput = el('input', 'act-swatch-custom-input');
  customInput.type = 'color';
  customInput.id = 'setNormalColorCustom';
  customInput.setAttribute('aria-label', 'Color personalizado para tipo Normal');
  const customBtn = el('label', 'act-swatch-custom-btn settings-normal-custom');
  customBtn.htmlFor = customInput.id;
  customBtn.title = 'Elegir color personalizado';
  customBtn.setAttribute('aria-label', 'Elegir color personalizado');
  const customPlus = el('span', 'act-swatch-custom-icon', '+');
  customPlus.setAttribute('aria-hidden', 'true');
  customBtn.append(customPlus, customInput);
  customInput.oninput = () => setNormalColor(customInput.value.toLowerCase());
  host.append(customBtn);

  normalColorUI = { defaultBtn, swatchBtns, customBtn, customInput, customPlus };
  return normalColorUI;
}

function renderTheme() {
  const light = data.settings.theme === 'light'
    || (data.settings.theme === 'system' && !matchMedia('(prefers-color-scheme: dark)').matches);
  const palette = data.settings.palette === 'blue' ? 'blue' : 'amber';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.mobileCreateMode = data.settings.mobileCreateMode || 'both';
  const customNormal = data.settings.normalColor;
  if (customNormal) document.documentElement.style.setProperty('--normal-color', customNormal);
  else document.documentElement.style.removeProperty('--normal-color');

  if (document.documentElement.dataset.env === 'web') {
    const maxPx = window.innerWidth <= 768 ? 17 : 20;
    const px = Math.max(11, Math.min(maxPx, Number(data.settings.fontPx) || 15));
    document.documentElement.style.zoom = '';
    document.documentElement.style.setProperty('--ui-zoom', String(px / 14));
    const fontInp = $('#setFontPx');
    if (fontInp) fontInp.max = String(maxPx);
  }

  const brandSrc = `../assets/identidad/kora/marca-${light ? 'clara' : 'oscura'}.svg`;
  $('#brandMark').src = brandSrc;
  const splashBrand = $('#splashBrandMark');
  if (splashBrand) splashBrand.src = brandSrc;
  for (const [id, value] of [['themeDark', 'dark'], ['themeLight', 'light'], ['themeSystem', 'system']]) {
    const button = $(`#${id}`);
    button?.classList.toggle('active', data.settings.theme === value);
    button?.setAttribute('aria-pressed', String(data.settings.theme === value));
  }
  $('#paletteAmber')?.classList.toggle('active', palette === 'amber');
  $('#paletteBlue')?.classList.toggle('active', palette === 'blue');

  const ui = ensureNormalColorUI();
  if (ui) {
    const isDefault = !customNormal;
    ui.defaultBtn.classList.toggle('active', isDefault);
    ui.defaultBtn.setAttribute('aria-pressed', String(isDefault));
    let matchedPreset = false;
    for (const [hex, btn] of ui.swatchBtns) {
      const selected = customNormal === hex;
      if (selected) matchedPreset = true;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    }
    const isCustom = Boolean(customNormal && !matchedPreset);
    ui.customBtn.classList.toggle('active', isCustom);
    ui.customBtn.style.background = isCustom ? customNormal : '';
    ui.customPlus.hidden = isCustom;
    if (customNormal) ui.customInput.value = customNormal;
  }
}

function updateCloseLabel() {
  const label = data.settings.closeAction === 'quit' ? 'Salir de Kora' : 'Cerrar a la bandeja';
  $('#winCloseBtn').title = label;
  $('#winCloseBtn').setAttribute('aria-label', label);
}

const persistence = createPersistence({
  getData: () => data,
  write: (snapshot) => window.renglon.save(snapshot),
  onStatus: (status) => {
    $('#saveStatus').textContent = { saving: 'Guardando…', saved: 'Cambios guardados', error: 'No se pudo guardar. Tus cambios siguen en esta ventana.' }[status];
    $('#retrySave').hidden = status !== 'error';
    $('#saveError').hidden = status !== 'error';
  },
});
const save = (options) => {
  if (data && !options?.fromRemote) {
    data = stampAgendaChanges(lastStampedSnapshot, data);
    lastStampedSnapshot = structuredClone(data);
  }
  calendarIndex = null;
  const result = persistence.save(options);
  if (!options?.fromRemote) syncClient?.schedulePush();
  return result;
};

function renderSyncStatus(state = syncClient?.getState()) {
  if (!state) return;
  const badge = $('#syncStatusBadge');
  const detail = $('#syncStatusDetail');
  const urlInput = $('#syncUrl');
  const keyInput = $('#syncAnonKey');
  const emailInput = $('#syncEmail');
  const nowBtn = $('#syncNowBtn');
  const outBtn = $('#syncSignOutBtn');
  const connectBtn = $('#syncConnectBtn');
  const signupBtn = $('#syncSignupBtn');
  const labels = {
    disconnected: 'Sin conectar',
    idle: 'Conectado',
    syncing: 'Sincronizando…',
    synced: 'Sincronizado',
    offline: 'Sin conexión',
    error: 'Error',
  };
  if (badge) {
    badge.dataset.status = state.status || 'disconnected';
    badge.textContent = labels[state.status] || 'Sin conectar';
  }
  if (detail) {
    if (state.status === 'error' || state.status === 'offline') {
      detail.textContent = state.message || 'No se pudo sincronizar.';
    } else if (state.connected) {
      const timeTxt = state.lastSyncedAt
        ? ` · Última sincronización ${new Date(state.lastSyncedAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`
        : '';
      detail.textContent = `Conectado como ${state.email}${timeTxt}. Los cambios se actualizan solos entre PC y móvil.`;
    } else {
      detail.textContent = state.message && state.message !== 'Sin conectar' && state.message !== 'Sesión cerrada'
        ? state.message
        : 'Conecta tu proyecto gratuito de Supabase para mantener horario, tareas, categorías y notas sincronizados al instante.';
    }
  }
  if (urlInput && document.activeElement !== urlInput && !urlInput.value && state.url) urlInput.value = state.url;
  if (keyInput && document.activeElement !== keyInput && !keyInput.value && state.anonKey) keyInput.value = state.anonKey;
  if (emailInput && document.activeElement !== emailInput && !emailInput.value && state.email) emailInput.value = state.email;
  if (nowBtn) nowBtn.hidden = !state.connected;
  if (outBtn) outBtn.hidden = !state.connected;
  if (connectBtn) connectBtn.textContent = state.connected ? 'Reconectar' : 'Conectar y sincronizar';
  if (signupBtn) signupBtn.hidden = state.connected;
}

function wireSyncSettings() {
  const sqlEl = $('#syncSqlSnippet');
  if (sqlEl) sqlEl.textContent = SUPABASE_SETUP_SQL;
  const copyBtn = $('#copySyncSqlBtn');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard?.writeText(SUPABASE_SETUP_SQL);
        toast('SQL copiado al portapapeles.');
      } catch {
        toast('Selecciona y copia el bloque SQL manualmente.');
      }
    };
  }
  const submitAuth = async (mode) => {
    const res = await syncClient.signIn({
      url: $('#syncUrl')?.value,
      anonKey: $('#syncAnonKey')?.value,
      email: $('#syncEmail')?.value,
      password: $('#syncPassword')?.value,
      mode,
    });
    if (res.ok) {
      if ($('#syncPassword')) $('#syncPassword').value = '';
      toast(res.needsConfirmation ? res.message : 'Sincronización activada.');
    } else if (res.error) {
      toast(res.error);
    }
  };
  $('#syncForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    void submitAuth('signin');
  });
  $('#syncSignupBtn')?.addEventListener('click', () => {
    void submitAuth('signup');
  });
  $('#syncNowBtn')?.addEventListener('click', async () => {
    const res = await syncClient.syncNow();
    if (res.ok) toast('Agenda sincronizada.');
    else if (res.error) toast(res.error);
  });
  $('#syncSignOutBtn')?.addEventListener('click', () => {
    syncClient.signOut();
    toast('Sesión de sincronización cerrada.');
  });
}

// ======================================================================
// arranque
// ======================================================================
async function init() {
  data = await window.renglon.load();
  data.settings = normalizeSettings(data.settings);
  data.notificationSettings = normalizeNotifications(data.notificationSettings);
  lastStampedSnapshot = structuredClone(data);
  syncClient = createSyncClient({
    getData: () => data,
    onRemoteData: async (merged) => {
      data = merged;
      data.settings = normalizeSettings(data.settings);
      data.notificationSettings = normalizeNotifications(data.notificationSettings);
      lastStampedSnapshot = structuredClone(data);
      calendarIndex = null;
      await persistence.save({ immediate: true });
      const editingNote = Boolean(document.activeElement?.closest?.('.note-editor-canvas'));
      if (!dragging && !document.querySelector('dialog[open]') && !editingNote) {
        renderTheme();
        updateCloseLabel();
        render();
      }
    },
    onStatus: (st) => renderSyncStatus(st),
  });
  window.renglon.onPrepareClose(async () => {
    closeUnlock ||= lockInterface();
    const unlock = closeUnlock;
    const release = () => { if (closeUnlock === unlock) releaseCloseLock(); };
    try {
      flushNoteSave();
      await agendaOperation;
      const saved = await persistence.flush();
      if (saved && syncClient?.isConnected()) {
        await Promise.race([
          syncClient.syncNow().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      }
      if (!saved) release();
      return saved;
    } catch { release(); return false; }
  });
  window.renglon.onCloseCanceled(releaseCloseLock);
  $('#retrySave').onclick = () => persistence.flush();
  $('#retryGlobalSave').onclick = () => persistence.flush();
  lastToday = todayStr();
  viewDate = lastToday;
  viewMonday = D.ymd(D.mondayOf(new Date()));
  if (['day', 'week', 'month'].includes(data.settings.defaultView)) viewMode = data.settings.defaultView;
  renderTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (data.settings.theme === 'system') renderTheme();
  });
  addModal = createAddModal({
    getSubjects: () => data.subjects,
    getDefaultMinutes: () => data.settings.defaultMinutes,
    onSave: (payload) => {
      if (payload.id) {
        const { id, ...changes } = payload;
        const existing = thing(id);
        if (!existing) return;
        if (payload.day && activeTab === 'schedule') goToWeek(payload.day);
        performUndoable(`Guardado: ${payload.text}`, () => {
          if (existing.repeat && !changes.repeat) {
            existing.struck = D.isDone(existing, changes.day);
            if (!existing.struck) existing.struckAt = null;
            delete existing.doneDates;
            delete existing.exceptDates;
            delete existing.skippedDates;
          }
          Object.assign(existing, changes);
        });
        return;
      }
      const created = { id: uid(), ...payload, struck: false, createdBy: 'tu', createdAt: new Date().toISOString() };
      if (created.day && activeTab === 'schedule') goToWeek(created.day);
      performUndoable(`Añadido: ${created.text}`, () => {
        data.things.push(created);
      });
    },
    onDelete: (targetOrId) => {
      const target = typeof targetOrId === 'object' ? thing(targetOrId.id) : thing(targetOrId);
      if (!target) return;
      if (isInboxItem(target)) confirmDeleteTask(target);
      else confirmDeleteBlock(target);
    },
  });
  blockView = createBlockView({
    getData: () => data,
    getToday: todayStr,
    onSaveBlock: (block, patch) => {
      if (Object.hasOwn(patch, 'subject')) {
        const category = subj(patch.subject);
        const message = category ? `Categoría asignada: ${category.name}` : 'Bloque sin categoría.';
        performUndoable(message, () => Object.assign(block, patch));
        return;
      }
      Object.assign(block, patch);
      save();
      render();
    },
    onToggleBlockDone: changeCompletion,
    onDeleteBlock: requestBlockRemoval,
    onManageSkippedDates: openSkippedDates,
    onEditSchedule: (block) => addModal.open(block),
    onAddSubtask: (block, text, day, scope = 'day') => performUndoable(`Tarea añadida: ${text}`, () => {
      const isSeries = Boolean(block.repeat || block.seriesId);
      const taskDay = isSeries && scope === 'day' ? day : null;
      const taskRepeat = isSeries && scope === 'weekday' && day
        ? { unit: 'weekdays', days: [D.fromYmd(day).getDay()] }
        : null;
      data.things.push({
        id: uid(),
        text,
        kind: 'tarea',
        ink: false,
        day: taskDay,
        start: null,
        minutes: 0,
        repeat: taskRepeat,
        remindAt: null,
        blockId: block.seriesId || block.id,
        subject: block.subject || null,
        struck: false,
        createdBy: 'tu',
        createdAt: new Date().toISOString(),
      });
    }),
    onToggleSubtask: (task, day) => requestTaskCompletion(task, day),
    onDeleteSubtask: (task, onRemoved) => confirmDeleteTask(task, onRemoved),
  });
  wire();
  wireSyncSettings();
  renderSyncStatus();
  if (syncClient.isConnected()) {
    void syncClient.syncNow();
    syncClient.startAutoSync();
  }
  backupSettings = setupBackupSettings({ flush: persistence.flush, acceptData: acceptRestoredData, toast, runExclusive: withAgendaLock });
  void setupHelpSettings(toast);
  for (const btn of document.querySelectorAll('.range-btn[data-range]')) {
    btn.classList.toggle('active', btn.dataset.range === viewMode);
  }
  syncMobileRangeUI(viewMode);
  if (autoCompletePassedBlocks(data)) void save();
  switchTab('schedule');
  render();
  scrollToCurrentHour();
  window.renglon.win?.onReset?.(() => {
    releaseCloseLock();
    clearTimeout(openingReminderTimer);
    for (const d of document.querySelectorAll('dialog[open]')) {
      d.classList.remove('is-closing');
      d.close();
    }
    const today = todayStr();
    lastToday = today;
    viewDate = today;
    viewMonday = D.ymd(D.mondayOf(D.fromYmd(today)));
    viewMode = ['day', 'week', 'month'].includes(data?.settings?.defaultView) ? data.settings.defaultView : 'week';
    for (const btn of document.querySelectorAll('.range-btn[data-range]')) {
      btn.classList.toggle('active', btn.dataset.range === viewMode);
    }
    organizeTab = 'tasks';
    activeNoteId = null;
    switchTab('schedule');
    render();
    scrollToCurrentHour();
    primeLaunchSplash();
  });
  window.renglon.notifications.onOpen((target) => {
    clearTimeout(openingReminderTimer);
    openReminder(target);
  });
  window.renglon.notifications.onOpening(async () => {
    if (Date.now() - launchSplashStartedAt > 1500) playLaunchSplash();
    if (activeTab === 'schedule') scrollToCurrentHour();
    if (window.renglon.isWeb && syncClient?.isConnected()) {
      await Promise.race([
        syncClient.syncNow().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);
    }
    showOpeningReminder();
  });
  window.renglon.notifications.ready();
  scheduleTick();
  let lastHiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      lastHiddenAt = Date.now();
      clearTimeout(tickTimer);
      tickTimer = null;
    } else {
      if (window.renglon.isWeb && lastHiddenAt && Date.now() - lastHiddenAt >= 1500) {
        playLaunchSplash();
        showOpeningReminder();
      }
      tick();
      scheduleTick();
    }
  });
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (!document.hidden && !dragging && activeTab === 'schedule') renderPage();
    });
  });
  if (window.visualViewport) {
    const syncVisualViewport = () => {
      const vv = window.visualViewport;
      const root = document.documentElement;
      const kbOpen = window.innerWidth <= 768 && (window.innerHeight - vv.height > 120);
      root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
      root.style.setProperty('--vv-offset-top', `${Math.round(vv.offsetTop)}px`);
      if (kbOpen) root.dataset.keyboardOpen = 'true';
      else delete root.dataset.keyboardOpen;
    };
    window.visualViewport.addEventListener('resize', syncVisualViewport);
    window.visualViewport.addEventListener('scroll', syncVisualViewport);
    syncVisualViewport();
  }
}

let tickTimer = null;

function scheduleTick() {
  clearTimeout(tickTimer);
  if (document.hidden) return;
  const now = new Date();
  const delay = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 60;
  tickTimer = setTimeout(() => {
    tick();
    scheduleTick();
  }, Math.max(1000, delay));
}

function updateNowIndicator() {
  const todayRow = document.querySelector('#page .row.today .track');
  if (!todayRow) return;
  const nowMin = D.minutesOf(new Date());
  const inBounds = nowMin >= data.settings.dayStart && nowMin <= data.settings.dayEnd;
  let nowEl = todayRow.querySelector('.now');
  if (!inBounds) {
    nowEl?.remove();
    return;
  }
  if (!nowEl) {
    nowEl = el('div', 'now');
    nowEl.append(el('span', 'now-pill'));
    todayRow.append(nowEl);
  }
  nowEl.style.top = `${timePosition(nowMin)}%`;
  const pill = nowEl.querySelector('.now-pill');
  if (pill) pill.textContent = timeLabel(nowMin);
}

function tick() {
  if (document.hidden || dragging) return;
  const autoChanged = data ? autoCompletePassedBlocks(data) : false;
  if (autoChanged) void save();
  const t = todayStr();
  if (t !== lastToday) {           // ha pasado la medianoche
    if (viewDate === lastToday) {
      viewDate = t;
      viewMonday = D.ymd(D.mondayOf(D.fromYmd(t)));
    }
    lastToday = t;
    render();
    return;
  }
  if (autoChanged) {
    render();
    return;
  }
  if (activeTab === 'schedule' && viewMode !== 'month') {
    updateNowIndicator();
  }
  const summary = $('#tasksView #todayView:not([hidden])');
  if (activeTab === 'tasks' && summary && !summary.contains(document.activeElement)) renderToday(summary);
}

// ======================================================================
// dibujo
// ======================================================================
function switchTab(tab) {
  if (tab === 'organize') tab = organizeTab;
  if (activeTab === 'notes' && tab !== 'notes') flushNoteSave();
  const isOrganizing = organizeTabs.has(tab);
  const enteringSchedule = tab === 'schedule' && activeTab !== 'schedule';
  if (isOrganizing) organizeTab = tab;
  activeTab = tab;
  $('#organizeView').hidden = !isOrganizing;
  $('#scheduleView').hidden = tab !== 'schedule';
  $('#tasksView').hidden = tab !== 'tasks';
  $('#notesView').hidden = tab !== 'notes';
  $('#subjectsView').hidden = tab !== 'subjects';
  $('#settingsView').hidden = tab !== 'settings';
  $('#weekNav').hidden = tab !== 'schedule';
  $('#newBlockBtn').hidden = tab !== 'schedule';
  for (const btn of document.querySelectorAll('.page-tab[data-tab]')) {
    const on = btn.dataset.tab === tab || (isOrganizing && btn.dataset.tab === 'organize');
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-current', on ? 'page' : 'false');
  }
  for (const btn of document.querySelectorAll('.mobile-nav-btn[data-mobile-tab]')) {
    const mtab = btn.dataset.mobileTab;
    const on = mtab === tab || (mtab === 'tasks' && isOrganizing && tab !== 'notes');
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-current', on ? 'page' : 'false');
  }
  if (tab === 'schedule') {
    renderPage();
    if (enteringSchedule) scrollToCurrentHour();
  }
  if (tab === 'tasks') renderTasks();
  if (tab === 'notes') renderNotes();
  if (tab === 'subjects') renderSubjects();
  if (tab === 'settings') void syncSettingsPage();
}

function confirmDeleteSubject(s) {
  const removedBlockIds = new Set(
    data.things
      .filter((t) => t.subject === s.id && !t.blockId && (t.day || t.repeat))
      .map((t) => t.id),
  );
  const message = removedBlockIds.size
    ? `Se eliminará «${s.name}» junto con ${removedBlockIds.size === 1 ? 'su sesión' : `sus ${removedBlockIds.size} sesiones`} en el horario. Si había tareas dentro, pasarán a la bandeja general.`
    : `Se eliminará «${s.name}» de tu lista de categorías.`;
  confirmRemoval({
    title: '¿Eliminar esta categoría?',
    message,
    label: 'Eliminar categoría',
    onConfirm: () => performUndoable(`Categoría eliminada: ${s.name}`, () => {
      data.subjects = data.subjects.filter((x) => x.id !== s.id);
      data.things = data.things.filter((t) => !removedBlockIds.has(t.id) && !removedBlockIds.has(t.seriesId));
      for (const t of data.things) {
        if (removedBlockIds.has(t.blockId)) t.blockId = null;
        if (t.subject === s.id) t.subject = null;
      }
    }),
  });
}

async function syncSettingsPage() {
  void backupSettings?.refresh();
  renderSyncStatus();
  $('#setName').value = data.settings.name || '';
  for (const [selector, value] of [['#setDayStart', data.settings.dayStart], ['#setDayEnd', data.settings.dayEnd]]) {
    const select = $(selector);
    if (![...select.options].some((option) => Number(option.value) === value)) {
      const next = [...select.options].findIndex((option) => Number(option.value) > value);
      select.add(new Option(timeLabel(value), String(value)), next < 0 ? null : next);
    }
    select.value = String(value);
  }
  const legacyMap = { normal: 14, large: 16, xlarge: 18 };
  const curPx = Number(data.settings.fontPx) || legacyMap[data.settings.fontScale] || 15;
  for (const b of document.querySelectorAll('[data-font-px]')) {
    b.classList.toggle('active', Number(b.dataset.fontPx) === curPx);
  }
  const fontPxInput = $('#setFontPx');
  if (fontPxInput) fontPxInput.value = String(curPx);
  const curView = data.settings.defaultView || 'week';
  for (const b of document.querySelectorAll('[data-default-view]')) {
    b.classList.toggle('active', b.dataset.defaultView === curView);
  }
  const curMobileCreate = data.settings.mobileCreateMode || 'both';
  for (const b of document.querySelectorAll('button[data-mobile-create]')) {
    b.classList.toggle('active', b.dataset.mobileCreate === curMobileCreate);
  }
  $('#setDefaultDuration').value = String(data.settings.defaultMinutes || 60);
  $('#setSnap').value = String(data.settings.snapMinutes);
  const upcomingSel = $('#setUpcomingDays');
  if (upcomingSel) upcomingSel.value = String(data.settings.upcomingDays || 20);
  for (const input of document.querySelectorAll('[name="visibleDay"]')) {
    input.checked = data.settings.visibleDays.includes(Number(input.value));
  }
  const openingFreq = data.settings.openingFrequency || (data.settings.openingReminder === false ? 'never' : 'always');
  const freqSel = $('#setOpeningFrequency');
  if (freqSel) freqSel.value = openingFreq;
  const startInp = $('#setOpeningWindowStart');
  const endInp = $('#setOpeningWindowEnd');
  if (startInp) startInp.value = D.hhmm(data.settings.openingWindowStart ?? 480);
  if (endInp) endInp.value = D.hhmm(data.settings.openingWindowEnd ?? 720);
  const hoursRow = $('#openingHoursRow');
  if (hoursRow) hoursRow.hidden = openingFreq !== 'hours';
  const soundRow = $('#openingSoundRow');
  if (soundRow) soundRow.hidden = openingFreq === 'never';
  $('#setOpeningSound').checked = data.settings.openingSound !== false;
  $('#setFullscreenOnStart').checked = data.settings.fullscreenOnStart !== false;
  $('#setCloseAction').value = data.settings.closeAction;
  const rememberWinInp = $('#setRememberWindow');
  if (rememberWinInp) rememberWinInp.checked = data.settings.rememberWindow;
  for (const input of document.querySelectorAll('[data-shortcut]')) {
    const key = input.dataset.shortcut;
    input.checked = data.settings.shortcuts?.[key] !== false;
  }
  $('#notificationStatus').textContent = 'Consultando avisos…';
  $('#retryNotifications').hidden = true;
  try {
    const ns = normalizeNotifications(await window.renglon.settings.getNotification());
    data.notificationSettings = ns;
    $('#setLead').value = String(ns.appointmentLeadMinutes ?? 15);
    $('#setMorningSummary').checked = Boolean(ns.morningSummary);
    $('#setAutoStart').checked = ns.autoStart !== false;
    $('#setNotificationSound').checked = ns.sound;
    $('#setQuiet').checked = ns.quietEnabled;
    $('#setQuietStart').value = D.hhmm(ns.quietStart);
    $('#setQuietEnd').value = D.hhmm(ns.quietEnd);
    $('#setQuietStart').disabled = $('#setQuietEnd').disabled = !ns.quietEnabled;
    $('#notificationStatus').textContent = '';
  } catch {
    $('#notificationStatus').textContent = 'No se pudieron cargar los ajustes de avisos.';
    $('#retryNotifications').hidden = false;
  }
}

function renderSubjects() {
  const panel = $('#subjectsPanel');
  if (!panel) return;
  renderSubjectsSection(panel, {
    subjects: data.subjects,
    things: data.things,
    today: todayStr(),
    onSave: (subject, patch) => {
      const id = subject?.id ?? `s_${crypto.randomUUID()}`;
      performUndoable(subject ? `Categoría guardada: ${patch.name}` : `Categoría añadida: ${patch.name}`, () => {
        if (subject) Object.assign(subject, patch);
        else data.subjects.push({ id, ...patch, active: true });
      });
      const card = panel.querySelector(`[data-subject-id="${CSS.escape(id)}"]`);
      focusResult(card?.querySelector('.act-edit-btn') ?? card);
    },
    onToggleActive: (id) => {
      const s = subj(id);
      if (!s) return;
      const today = todayStr();
      if (isSubjectHiddenOn(s, today)) {
        s.active = true;
        if (s.activeUntil && s.activeUntil < today) s.activeUntil = null;
      } else {
        s.active = false;
      }
      save();
      render();
    },
    onDelete: (s) => confirmDeleteSubject(s),
  });
}

function confirmRemoval({ title, message, label, tone = 'danger', onConfirm }) {
  const dlg = $('#confirmDialog');
  if (!dlg) return;
  $('#confirmTitle').textContent = title;
  $('#confirmMsg').textContent = message;
  const ok = $('#confirmOk');
  const cancel = $('#confirmCancel');
  ok.textContent = label;
  ok.classList.toggle('danger-btn', tone !== 'primary');
  const cleanup = () => { ok.onclick = null; cancel.onclick = null; dlg.onclick = null; };
  const close = () => { cleanup(); dlg.close(); };
  cancel.onclick = close;
  const dismissBackdrop = (ev) => { if (ev.target === dlg) close(); };
  dlg.onclick = dismissBackdrop;
  ok.onclick = async () => {
    ok.disabled = cancel.disabled = true;
    dlg.onclick = null;
    const preventCancel = (event) => event.preventDefault();
    dlg.addEventListener('cancel', preventCancel);
    try { await onConfirm(); close(); }
    catch { toast('No se pudo completar la operación. Inténtalo de nuevo.'); }
    finally {
      ok.disabled = cancel.disabled = false;
      dlg.removeEventListener('cancel', preventCancel);
      if (dlg.open) dlg.onclick = dismissBackdrop;
    }
  };
  dlg.showModal();
  cancel.focus();
}

function confirmDeleteBlock(block) {
  const date = block.day ? D.prettyDay(block.day, todayStr()) : '';
  const time = block.start == null ? '' : timeLabel(block.start);
  const weekdays = block.repeat?.unit === 'weekdays'
    ? block.repeat.days.map((day) => D.DAY_SHORT[day]).join(', ') : '';
  const description = [block.text, weekdays, date, time].filter(Boolean).join(' · ');
  const scope = block.repeat ? 'Se eliminará toda la serie de' : 'Se eliminará';
  const taskImpact = block.seriesId ? 'La lista de tareas seguirá vinculada a la serie.'
    : 'Sus tareas pasarán a la bandeja general.';
  confirmRemoval({
    title: '¿Eliminar este bloque?',
    message: `${scope} «${description}» de tu horario. ${taskImpact}`,
    label: 'Eliminar bloque',
    onConfirm: () => performUndoable(`Eliminado: ${block.text}`, () => {
      data.things = data.things.filter((x) => x.id !== block.id && x.seriesId !== block.id);
      for (const x of data.things) { if (x.blockId === block.id) x.blockId = null; }
    }),
  });
}

function requestBlockRemoval(block, day) {
  if (!block.repeat || !day || !D.occursOn(block, day)) {
    confirmDeleteBlock(block);
    return;
  }
  const dialog = $('#deleteOccurrenceDialog');
  $('#deleteOccurrenceDate').textContent =
    `«${block.text}», ${fullDateWithYear.format(D.fromYmd(day))}. Puedes recuperar esta fecha más adelante.`;
  $('#deleteOccurrenceCancel').onclick = () => dialog.close();
  $('#deleteOccurrenceSeries').onclick = () => {
    dialog.close();
    confirmDeleteBlock(block);
  };
  $('#deleteOccurrenceOnly').onclick = () => {
    dialog.close();
    performUndoable(`Fecha omitida: ${block.text} · ${D.prettyDay(day, todayStr())}`, () => {
      block.skippedDates = [...(block.skippedDates || []), day];
    });
  };
  dialog.showModal();
}

function openSkippedDates(block) {
  const dialog = $('#skippedDatesDialog');
  const list = $('#skippedDatesList');
  const close = $('#skippedDatesClose');
  close.onclick = () => dialog.close();
  const renderDates = () => {
    const seriesList = block ? [thing(block.id)].filter(Boolean) : data.things.filter((item) => item.repeat);
    const dates = seriesList.flatMap((series) =>
      [...new Set(series.skippedDates)].map((day) => ({ series, day })),
    ).sort((a, b) => a.day.localeCompare(b.day) || a.series.text.localeCompare(b.series.text, 'es'));
    $('#skippedDatesBlock').textContent = block ? seriesList[0]?.text ?? block.text
      : 'Recupera una fecha sin cambiar el resto de la serie.';
    $('#skippedDatesEmpty').hidden = dates.length > 0;
    list.replaceChildren();
    for (const { series, day } of dates) {
      const row = el('li');
      const date = fullDateWithYear.format(D.fromYmd(day));
      const description = el('div', 'skipped-date-description');
      if (!block) description.append(el('strong', '', series.text));
      description.append(el('span', '', date));
      row.append(description);
      if (D.occursOn({ ...series, skippedDates: [] }, day)) {
        const restore = el('button', 'add-cancel-btn', 'Restaurar');
        restore.type = 'button';
        restore.setAttribute('aria-label', `Restaurar «${series.text}», ${date}`);
        restore.onclick = () => {
          performUndoable(`Fecha restaurada: ${series.text} · ${D.prettyDay(day, todayStr())}`, () => {
            series.skippedDates = series.skippedDates.filter((value) => value !== day);
          });
          renderDates();
          (list.querySelector('button') ?? close).focus();
        };
        row.append(restore);
      } else {
        row.append(el('span', 'tasks-subtitle', 'Fuera de la repetición actual'));
      }
      list.append(row);
    }
  };
  dialog.addEventListener('close', () => {
    const detail = $('.block-detail-dialog[open]');
    if (detail) {
      blockView.refresh();
      (detail.querySelector('.block-skipped-dates') ?? detail.querySelector('#blockCategory'))?.focus();
    } else if (block && activeTab === 'tasks') {
      focusTaskRow(block.id);
    } else if ($('#skippedDatesBtn') && !$('#skippedDatesBtn').hidden) {
      $('#skippedDatesBtn').focus();
    } else {
      $('#prev').focus();
    }
  }, { once: true });
  renderDates();
  dialog.showModal();
}

function confirmDeleteTask(task, onRemoved) {
  confirmRemoval({
    title: '¿Eliminar esta tarea?',
    message: `Se eliminará «${task.text}». Puedes deshacerlo justo después.`,
    label: 'Eliminar tarea',
    onConfirm: () => {
      performUndoable(`Eliminada: ${task.text}`, () => {
        data.things = data.things.filter((x) => x.id !== task.id);
      });
      onRemoved?.();
    },
  });
}

function requestTaskCompletion(task, day) {
  const done = day ? D.isDone(task, day) : task.struck;
  if (done) {
    changeCompletion(task, day);
    return;
  }
  confirmRemoval({
    title: '¿Completar esta tarea?',
    message: `¿Confirmas que has completado «${task.text}»?`,
    label: 'Sí, completar',
    tone: 'primary',
    onConfirm: () => changeCompletion(task, day),
  });
}

function renderTasks() {
  const container = $('#tasksView');
  if (!container) return;
  renderTasksView(container, {
    data,
    today: todayStr(),
    onJumpToDay: (day, id) => openReminder({ day, id }),
    onSchedule: (task) => addModal.open(task),
    onManageSkippedDates: openSkippedDates,
    onToggleDone: requestTaskCompletion,
    onDelete: (t, opts) => {
      if (opts?.confirmBlock || (!t.blockId && (t.day || t.repeat || data.things.some((x) => x.blockId === t.id)))) {
        confirmDeleteBlock(t);
      } else confirmDeleteTask(t);
    },
    openTaskForm,
    renderToday,
  });
}

let taskScopeDatePicker = null;
let taskDueDatePicker = null;
const TASK_WEEKDAY_PLURAL = {
  0: 'domingos', 1: 'lunes', 2: 'martes', 3: 'miércoles',
  4: 'jueves', 5: 'viernes', 6: 'sábados',
};
const TASK_WEEKDAY_CAP = {
  0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
  4: 'Jueves', 5: 'Viernes', 6: 'Sábado',
};

function openTaskForm({ task, blocks = [], directFree = false }) {
  if (!task && !directFree) {
    const choice = $('#newTaskChoiceDialog');
    if (choice) {
      const freeBtn = $('#newTaskFreeBtn');
      const schedBtn = $('#newTaskScheduleBtn');
      const cancelBtn = $('#newTaskChoiceCancel');
      if (freeBtn) {
        freeBtn.onclick = () => {
          choice.close();
          openTaskForm({ blocks: [], directFree: true });
        };
      }
      if (schedBtn) {
        schedBtn.onclick = () => {
          choice.close();
          switchTab('schedule');
          scrollToCurrentHour();
          toast('Crea tu bloque con categoría directamente en el horario.');
        };
      }
      if (cancelBtn) cancelBtn.onclick = () => choice.close();
      choice.onclick = (ev) => { if (ev.target === choice) choice.close(); };
      if (!choice.open) choice.showModal();
      return;
    }
  }
  const dialog = $('#taskDialog');
  const name = $('#taskName');
  const notes = $('#taskNotes');
  const block = $('#taskBlock');
  const field = $('#taskBlockField');
  const scopeField = $('#taskScopeField');
  const scopeBtns = [...document.querySelectorAll('#taskScopeGroup [data-task-scope]')];
  const scopeWeekdayBtn = $('#taskScopeWeekdayBtn');
  const scopeAllBtn = $('#taskScopeAllBtn');
  const scopeDayWrap = $('#taskScopeDayWrap');
  const scopeDowWrap = $('#taskScopeDowWrap');

  if (!taskScopeDatePicker) {
    taskScopeDatePicker = createDatePicker({
      id: 'taskScopeDate',
      className: 'settings-input',
      placeholder: 'Elegir fecha',
      allowClear: false,
    });
    scopeDayWrap.append(taskScopeDatePicker.trigger);
    dialog.addEventListener('close', () => taskScopeDatePicker.close());
  }

  const dueWrap = $('#taskDueDateWrap');
  const dueClear = $('#taskDueDateClear');
  const syncDueClear = () => { if (dueClear) dueClear.hidden = !taskDueDatePicker?.value; };
  if (!taskDueDatePicker && dueWrap) {
    taskDueDatePicker = createDatePicker({
      id: 'taskDueDate',
      className: 'settings-input',
      placeholder: 'Sin fecha límite',
      allowClear: true,
      onChange: () => syncDueClear(),
    });
    dueWrap.append(taskDueDatePicker.trigger);
    dialog.addEventListener('close', () => taskDueDatePicker.close());
    if (dueClear) {
      dueClear.onclick = () => {
        taskDueDatePicker.value = '';
        syncDueClear();
      };
    }
  }
  if (taskDueDatePicker) {
    taskDueDatePicker.value = task?.dueDate ?? '';
    syncDueClear();
  }

  $('#taskDialogTitle').textContent = task ? 'Editar tarea' : 'Nueva tarea';
  $('#taskSubmit').textContent = task ? 'Guardar cambios' : 'Añadir tarea';
  name.value = task?.text ?? '';
  notes.value = task?.notes ?? '';
  setBlockOptions(block, blocks, '');
  field.hidden = Boolean(task) || directFree;

  const resolveParent = () => {
    const parentId = task ? task.blockId : block.value;
    const p = parentId ? thing(parentId) : null;
    if (!p) return null;
    return p.seriesId ? (thing(p.seriesId) || p) : p;
  };

  let selectedScope = 'all';
  let selectedDow = D.fromYmd(todayStr()).getDay();

  const initScopeForParent = (parent) => {
    if (!parent?.repeat) return;
    const rep = parent.repeat;
    const isMulti = rep.unit === 'weekdays' && Array.isArray(rep.days) && rep.days.length > 1;
    const isSingle = rep.unit === 'week' || (rep.unit === 'weekdays' && rep.days?.length === 1);
    const defaultDay = task?.day || D.nextOccurrence(parent, todayStr()) || parent.day || todayStr();
    taskScopeDatePicker.value = defaultDay;

    if (task?.repeat?.unit === 'weekdays' && task.repeat.days?.length) {
      selectedScope = 'weekday';
      selectedDow = task.repeat.days[0];
    } else if (task?.day) {
      selectedScope = 'day';
      selectedDow = D.fromYmd(task.day).getDay();
    } else if (task) {
      selectedScope = isSingle ? 'weekday' : 'all';
      selectedDow = isSingle
        ? (rep.unit === 'weekdays' ? rep.days[0] : D.fromYmd(parent.day || todayStr()).getDay())
        : D.fromYmd(defaultDay).getDay();
    } else {
      selectedScope = 'day';
      selectedDow = isMulti
        ? (rep.days.includes(D.fromYmd(defaultDay).getDay()) ? D.fromYmd(defaultDay).getDay() : rep.days[0])
        : isSingle
          ? (rep.unit === 'weekdays' ? rep.days[0] : D.fromYmd(parent.day || todayStr()).getDay())
          : D.fromYmd(defaultDay).getDay();
    }
    if (isMulti && !rep.days.includes(selectedDow)) selectedDow = rep.days[0];
  };

  const syncTaskScope = () => {
    const parent = resolveParent();
    const isRecurring = Boolean(parent?.repeat);
    scopeField.hidden = !isRecurring;
    if (!isRecurring) return;

    const rep = parent.repeat;
    const isMulti = rep.unit === 'weekdays' && Array.isArray(rep.days) && rep.days.length > 1;
    const isSingle = rep.unit === 'week' || (rep.unit === 'weekdays' && rep.days?.length === 1);

    scopeWeekdayBtn.hidden = !(isMulti || isSingle);
    scopeAllBtn.hidden = !(isMulti || rep.unit === 'day');
    if (isSingle) {
      const singleDow = rep.unit === 'weekdays' ? rep.days[0] : D.fromYmd(parent.day || todayStr()).getDay();
      selectedDow = singleDow;
      scopeWeekdayBtn.textContent = `Todos los ${TASK_WEEKDAY_PLURAL[singleDow]}`;
    } else {
      scopeWeekdayBtn.textContent = 'Un día cada semana';
    }

    if (selectedScope === 'weekday' && scopeWeekdayBtn.hidden) selectedScope = 'all';
    if (selectedScope === 'all' && scopeAllBtn.hidden) selectedScope = 'weekday';

    for (const btn of scopeBtns) {
      const active = btn.dataset.taskScope === selectedScope;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    scopeDayWrap.hidden = selectedScope !== 'day';
    scopeDowWrap.hidden = !(selectedScope === 'weekday' && isMulti);
    if (selectedScope === 'weekday' && isMulti) {
      scopeDowWrap.replaceChildren();
      for (const dow of rep.days) {
        const btn = el('button', `block-subscope-chip${selectedDow === dow ? ' active' : ''}`, `Todos los ${TASK_WEEKDAY_PLURAL[dow]}`);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(selectedDow === dow));
        btn.title = TASK_WEEKDAY_CAP[dow];
        btn.onclick = () => {
          selectedDow = dow;
          syncTaskScope();
        };
        scopeDowWrap.append(btn);
      }
    }
  };

  for (const btn of scopeBtns) {
    btn.onclick = () => {
      selectedScope = btn.dataset.taskScope;
      syncTaskScope();
    };
  }
  block.onchange = () => {
    initScopeForParent(resolveParent());
    syncTaskScope();
  };
  initScopeForParent(resolveParent());
  syncTaskScope();

  $('#taskForm').onsubmit = (event) => {
    event.preventDefault();
    const text = name.value.trim();
    if (!text) {
      name.focus();
      return;
    }
    const dueDate = taskDueDatePicker?.value || null;
    const patch = { text, notes: notes.value.trim(), kind: 'tarea', dueDate };
    const parent = task ? (task.blockId ? thing(task.blockId) : null) : (block.value ? thing(block.value) : null);
    const seriesParent = parent?.seriesId ? (thing(parent.seriesId) || parent) : parent;
    if (seriesParent?.repeat) {
      if (selectedScope === 'day') {
        patch.day = taskScopeDatePicker.value || todayStr();
        patch.repeat = null;
      } else if (selectedScope === 'weekday') {
        patch.day = null;
        patch.repeat = { unit: 'weekdays', days: [selectedDow] };
      } else {
        patch.day = null;
        patch.repeat = null;
      }
    }
    const id = task?.id ?? uid();
    dialog.close();
    selectTaskMode(task?.struck ? 'done' : 'all');
    performUndoable(task ? `Tarea guardada: ${text}` : `Tarea añadida: ${text}`, () => {
      if (task) {
        Object.assign(task, patch);
      } else {
        data.things.push({
          id,
          day: parent?.seriesId ? parent.day : null,
          repeat: null,
          ...patch,
          ink: false,
          start: null,
          minutes: 0,
          remindAt: null,
          blockId: parent?.seriesId || parent?.id || null,
          subject: parent?.subject ?? null,
          struck: false,
          createdBy: 'tu',
          createdAt: new Date().toISOString(),
        });
      }
    });
    if (activeTab === 'tasks') focusTaskRow(id, true);
  };
  dialog.showModal();
}

function flushNoteSave() {
  if (!noteSaveTimer) return;
  clearTimeout(noteSaveTimer);
  noteSaveTimer = null;
  save();
}

function openNoteDialog(existingNote = null) {
  const dialog = $('#noteDialog');
  const form = $('#noteForm');
  const titleInput = $('#noteTitleInput');
  const colorHost = $('#noteColorHost');
  const iconGroup = $('#noteIconGroup');

  $('#noteDialogTitle').textContent = existingNote ? 'Editar nota' : 'Nueva nota';
  $('#noteSubmit').textContent = existingNote ? 'Guardar cambios' : 'Crear nota';
  titleInput.value = existingNote?.title || '';

  const colorCapsule = buildNoteColorCapsule({ currentColor: existingNote?.color ?? null });
  colorHost.replaceChildren(colorCapsule.element);

  const typeGrid = buildNoteTypeGrid({ currentType: existingNote?.icon || 'doc' });
  iconGroup.replaceChildren(typeGrid.fragment);

  $('#noteCancel').onclick = () => dialog.close();
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const title = titleInput.value.trim();
    if (!title) return;
    const color = colorCapsule.getValue();
    const chosenIcon = typeGrid.getValue();
    dialog.close();
    data.notes ||= [];
    if (existingNote) {
      const target = data.notes.find((n) => n.id === existingNote.id);
      if (target) {
        target.title = title;
        target.color = color;
        target.icon = chosenIcon;
        target.updatedAt = new Date().toISOString();
        save();
        renderNotes();
      }
    } else {
      const note = createNoteRecord({ id: uid(), title, color, icon: chosenIcon });
      data.notes.push(note);
      save();
      activeNoteId = note.id;
      noteFocusBody = true;
      renderNotes();
    }
  };
  dialog.showModal();
  requestAnimationFrame(() => titleInput.focus());
}

function confirmDeleteNote(note) {
  confirmRemoval({
    title: '¿Eliminar esta nota?',
    message: `Se eliminará «${note.title || 'Sin título'}» y todo su contenido.`,
    label: 'Eliminar nota',
    onConfirm: () => {
      flushNoteSave();
      performUndoable(`Nota eliminada: ${note.title || 'Sin título'}`, () => {
        data.notes = (data.notes || []).filter((n) => n.id !== note.id);
        if (activeNoteId === note.id) activeNoteId = null;
      });
    },
  });
}

function renderNotes() {
  const host = $('#notesView');
  if (!host) return;
  const focusBody = noteFocusBody;
  noteFocusBody = false;
  renderNotesView(host, {
    data,
    activeNoteId,
    focusBodyOnOpen: focusBody,
    shortcuts: data.settings.shortcuts,
    onOpenNote: (id) => {
      flushNoteSave();
      activeNoteId = id;
      renderNotes();
    },
    onCloseNote: () => {
      flushNoteSave();
      activeNoteId = null;
      renderNotes();
    },
    onCreateDialog: () => openNoteDialog(null),
    onEditDialog: (note) => openNoteDialog(note),
    onUpdateNote: (id, patch, opts = {}) => {
      const target = (data.notes || []).find((n) => n.id === id);
      if (!target) return;
      Object.assign(target, patch, { updatedAt: new Date().toISOString() });
      if ('attachments' in patch && (!patch.attachments || !Object.keys(patch.attachments).length)) {
        delete target.attachments;
      }
      clearTimeout(noteSaveTimer);
      if (opts.immediate) {
        noteSaveTimer = null;
        save();
        opts.onSaved?.();
      } else {
        noteSaveTimer = setTimeout(() => {
          noteSaveTimer = null;
          save();
          opts.onSaved?.();
        }, 300);
      }
    },
    onDeleteNote: (note) => confirmDeleteNote(note),
  });
}

function render() {
  renderHead();
  if (activeTab === 'schedule') renderPage();
  if (activeTab === 'tasks') renderTasks();
  if (activeTab === 'notes') renderNotes();
  if (activeTab === 'subjects') renderSubjects();
}

function focusResult(node) {
  node?.scrollIntoView({ block: 'center', inline: 'nearest' });
  node?.focus({ preventScroll: true });
}

function openAgendaTask(id) {
  selectTaskMode(thing(id)?.struck ? 'done' : 'all');
  switchTab('tasks');
  focusTaskRow(id);
}

function focusTaskRow(id, edit = false) {
  const row = $(`#tasksView [data-task-id="${CSS.escape(id)}"]`);
  for (let details = row?.closest('details'); details; details = details.parentElement.closest('details')) {
    details.open = true;
  }
  const target = edit ? row?.querySelector('.task-edit-btn') ?? row : row;
  focusResult(target ?? $('[data-tab="tasks"]'));
}

function selectTaskMode(mode) {
  $('#tasksView').dataset.taskMode = mode;
}

function renderToday(container) {
  renderTodayView(container, {
    data,
    openBlock: (id, day) => {
      const block = thing(id);
      if (block) blockView.open(block, day);
    },
    openTasks: () => {
      selectTaskMode('all');
      renderTasks();
      focusResult($('#tasksView .tasks-workspace'));
    },
    openSchedule: (day) => { setViewMode('day'); openReminder({ day }); },
    completeTask: (id, day) => {
      const task = thing(id);
      if (task) changeCompletion(task, day);
    },
    openTask: openAgendaTask,
  });
}

function openSearchResult(result) {
  $('#searchDialog').close();
  if (result.type === 'subject') {
    switchTab('subjects');
    const archived = $('#subjectsView .act-hidden-details');
    if (result.status === 'archived' && archived) {
      archived.open = true;
      renderSubjects();
    }
    focusResult($(`#subjectsView [data-subject-id="${CSS.escape(result.id)}"]`));
  } else if (result.type === 'note') {
    activeNoteId = result.id;
    switchTab('notes');
  } else if (result.type === 'block') {
    const block = thing(result.id);
    if (block) blockView.open(block, result.day);
  } else openAgendaTask(result.id);
}

function renderSearch() {
  const query = $('#agendaQuery').value;
  const type = $('#searchType').value;
  const status = $('#searchStatus').value;
  const message = $('#searchStatusMessage');
  const list = $('#searchResults');
  list.replaceChildren();
  if (!query.trim() && type === 'all' && status === 'all') {
    message.textContent = 'Escribe lo que recuerdas o selecciona un filtro.';
    return;
  }
  const today = todayStr();
  const results = searchAgenda(data, { query, type, status }, today);
  message.textContent = !results.length ? 'No hay coincidencias. Prueba otro término o cambia los filtros.'
    : results.length === 1 ? '1 resultado' : `${results.length} resultados`;
  for (const result of results.slice(0, searchLimit)) {
    const row = el('li');
    const statusName = { archived: 'Archivado', completed: 'Completado' }[result.status];
    const typeName = { task: 'Tarea', block: 'Bloque', note: 'Nota', subject: 'Categoría' }[result.type];
    const when = result.day ? D.prettyDay(result.day, today) : null;
    const meta = [typeName, statusName, result.parentName, result.subjectName, when,
      result.start == null ? null : timeLabel(result.start)].filter(Boolean).join(' · ');
    const record = result.type === 'task' ? thing(result.id) : null;
    const previewOnly = record && result.status === 'archived' && !record.struck;
    const target = el(previewOnly ? 'summary' : 'button', 'overview-result');
    target.append(el('span', 'overview-title', result.title), el('span', 'overview-meta', meta));
    if (previewOnly) {
      const details = el('details', 'finder-preview');
      target.append(el('span', 'overview-meta', 'Ver notas'));
      details.append(target, el('p', 'task-notes-body', result.notes || 'Sin notas.'));
      row.append(details);
    } else {
      target.type = 'button';
      target.onclick = () => openSearchResult(result);
      row.append(target);
    }
    if (result.notes && !previewOnly) row.append(el('p', 'finder-note', String(result.notes)));
    list.append(row);
  }
  if (results.length > searchLimit) {
    const row = el('li', 'finder-more');
    const more = el('button', 'add-cancel-btn', 'Mostrar más resultados');
    more.type = 'button';
    more.onclick = () => {
      const firstAdded = searchLimit;
      searchLimit += 60;
      renderSearch();
      list.children[firstAdded]?.querySelector('button, summary')?.focus();
    };
    row.append(more);
    list.append(row);
  }
}

function openSearch() {
  const dialog = $('#searchDialog');
  if (document.querySelector('dialog[open]')) return;
  renderSearch();
  dialog.showModal();
  $('#agendaQuery').select();
}

const MONTH_LONG = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

function syncMobileRangeUI(mode) {
  const labels = { day: 'Día', week: 'Semana', month: 'Mes' };
  const lbl = $('#mobileRangeLabel');
  if (lbl) lbl.textContent = labels[mode] || 'Semana';
  for (const opt of document.querySelectorAll('[data-mobile-range]')) {
    const active = opt.dataset.mobileRange === mode;
    opt.classList.toggle('active', active);
    opt.setAttribute('aria-selected', String(active));
  }
}

function setViewMode(mode) {
  const changed = mode !== viewMode;
  viewMode = mode;
  for (const btn of document.querySelectorAll('.range-btn[data-range]')) {
    btn.classList.toggle('active', btn.dataset.range === mode);
  }
  syncMobileRangeUI(mode);
  render();
  if (changed) scrollToCurrentHour();
}

function stepView(dir) {
  if (viewMode === 'day') {
    viewDate = D.addDaysYmd(viewDate, dir);
    viewMonday = D.ymd(D.mondayOf(D.fromYmd(viewDate)));
  } else if (viewMode === 'month') {
    const d = D.fromYmd(viewDate);
    const next = new Date(d.getFullYear(), d.getMonth() + dir, 1);
    viewDate = D.ymd(next);
    viewMonday = D.ymd(D.mondayOf(next));
  } else {
    viewDate = D.addDaysYmd(viewDate, dir * 7);
    viewMonday = D.ymd(D.mondayOf(D.fromYmd(viewDate)));
  }
  render();
  if (!scrollToCurrentHour()) $('#page').scrollTo({ top: 0, left: 0 });
}

function renderHead() {
  const today = todayStr();
  const skippedBtn = $('#skippedDatesBtn');
  if (skippedBtn) skippedBtn.hidden = !data.things.some((item) => item.repeat && item.skippedDates?.length);
  const todayMonday = D.ymd(D.mondayOf(new Date()));
  let isCurrent = false;
  if (viewMode === 'day') {
    const d = D.fromYmd(viewDate);
    const dn = D.DAY_LONG[d.getDay()];
    $('#weekLabel').textContent = `${dn[0].toUpperCase()}${dn.slice(1)}, ${d.getDate()} ${D.MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    isCurrent = viewDate === today;
  } else if (viewMode === 'month') {
    const d = D.fromYmd(viewDate);
    const mon = MONTH_LONG[d.getMonth()];
    $('#weekLabel').textContent = `${mon[0].toUpperCase()}${mon.slice(1)} ${d.getFullYear()}`;
    isCurrent = viewDate.slice(0, 7) === today.slice(0, 7);
  } else {
    const m = D.fromYmd(viewMonday), s = D.addDays(m, 6);
    $('#weekLabel').textContent = m.getMonth() === s.getMonth()
      ? `${m.getDate()} – ${s.getDate()} ${D.MONTH_SHORT[s.getMonth()]} ${s.getFullYear()}`
      : `${m.getDate()} ${D.MONTH_SHORT[m.getMonth()]} – ${s.getDate()} ${D.MONTH_SHORT[s.getMonth()]} ${s.getFullYear()}`;
    isCurrent = viewMonday === todayMonday;
  }
  const todayBtn = $('#todayBtn');
  if (todayBtn) todayBtn.hidden = isCurrent;

}

function renderMonth(page) {
  page.className = 'mode-month';
  page.replaceChildren();
  const today = todayStr();
  const anchor = D.fromYmd(viewDate);
  const year = anchor.getFullYear(), month = anchor.getMonth();
  const first = new Date(year, month, 1);
  const startGrid = D.mondayOf(first);

  const heads = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  page.style.setProperty('--visible-days', data.settings.visibleDays.length);
  heads.forEach((name, index) => {
    if (data.settings.visibleDays.includes((index + 1) % 7)) page.append(el('div', 'month-head', name));
  });

  // 42 celdas (6 semanas) o 35 si caben
  const lastOfMonth = new Date(year, month + 1, 0);
  const totalDays = D.diffDays(D.ymd(startGrid), D.ymd(lastOfMonth)) + 1;
  const cells = totalDays > 35 ? 42 : 35;

  for (let i = 0; i < cells; i++) {
    const d = D.addDays(startGrid, i);
    if (!data.settings.visibleDays.includes(d.getDay())) continue;
    const day = D.ymd(d);
    const otherMonth = d.getMonth() !== month;
    const cell = el('div', `month-cell${otherMonth ? ' other-month' : ''}${day === today ? ' today' : ''}`);
    cell.dataset.day = day;

    const openWeekForDay = () => {
      viewDate = day;
      viewMonday = D.ymd(D.mondayOf(d));
      setViewMode('week');
    };

    const top = el('div', 'month-cell-top');
    const numBtn = el('button', 'month-day-num', String(d.getDate()));
    numBtn.type = 'button';
    numBtn.title = 'Ver esta semana';
    numBtn.onclick = (ev) => {
      ev.stopPropagation();
      openWeekForDay();
    };
    top.append(numBtn);
    cell.append(top);

    const items = calendarEntries(day);
    const list = el('div', 'month-items');
    for (const { thing: t, occurrenceDay, from } of items) {
      const done = D.isDone(t, occurrenceDay);
      const s = subj(t.subject);
      const linked = index().childrenForDay(t, occurrenceDay);
      const pill = el('button', `month-pill${done ? ' struck' : ''}${t.kind === 'examen' ? ' exam' : ''}`);
      pill.type = 'button';
      const blockColor = t.kind === 'examen'
        ? 'var(--lacre)'
        : (t.color || s?.color || 'var(--normal-color)');
      pill.style.setProperty('--c', blockColor);

      pill.append(el('span', 'month-pill-title', `${t.text}${occurrenceDay !== day ? ' (continúa)' : ''}`));
      if (linked.length) {
        const badge = el('span', 'month-pill-subcount', `· ${linked.length}`);
        badge.setAttribute('aria-label', `${linked.length} ${linked.length === 1 ? 'tarea pendiente' : 'tareas pendientes'}`);
        pill.append(badge);
      }
      if (from != null) {
        pill.append(el('span', 'month-pill-time', D.hhmm(from)));
      }
      const timeHint = from != null ? `${D.hhmm(from)} · ` : '';
      pill.title = linked.length
        ? `${timeHint}${t.text}\n${linked.map((x) => `• ${x.text}`).join('\n')}`
        : `${timeHint}${t.text}`;
      pill.onclick = () => blockView.open(t, occurrenceDay);
      list.append(pill);
    }
    const syncMoreFade = () => {
      const remaining = list.scrollHeight - list.clientHeight - list.scrollTop;
      list.classList.toggle('has-more', remaining > 4);
    };
    list.addEventListener('scroll', syncMoreFade, { passive: true });
    cell.addEventListener('wheel', (ev) => {
      if (list.scrollHeight <= list.clientHeight + 1) return;
      if (!ev.target.closest('.month-items')) {
        list.scrollTop += ev.deltaY;
        ev.preventDefault();
      }
    }, { passive: false });
    cell.append(list);

    cell.onclick = (ev) => {
      if (ev.target.closest('button')) return;
      openWeekForDay();
    };
    page.append(cell);
    requestAnimationFrame(syncMoreFade);
  }
}

function renderPage() {
  const page = $('#page');
  if (viewMode === 'month') { renderMonth(page); return; }
  page.className = viewMode === 'day' ? 'mode-day' : 'mode-week';
  page.style.setProperty('--visible-days', data.settings.visibleDays.length);
  const { scrollTop, scrollLeft } = page;
  const { dayStart, dayEnd } = data.settings;
  const ruler = el('div', 'time-column');
  ruler.setAttribute('aria-hidden', 'true');
  ruler.append(el('div', 'time-heading', 'Hora'));
  const scale = el('div', 'time-scale');
  const today = todayStr();
  const nowMin = D.minutesOf(new Date());
  const firstDay = viewMode === 'day' ? viewDate : viewMonday;
  const countDays = viewMode === 'day' ? 1 : 7;

  const markers = [dayStart];
  for (let minute = Math.floor(dayStart / 60 + 1) * 60; minute < dayEnd; minute += 60) markers.push(minute);
  markers.push(dayEnd);
  for (const minute of markers) {
    const label = el('span', 'hour', timeLabel(minute));
    label.style.top = `${timePosition(minute)}%`;
    scale.append(label);
  }
  ruler.append(scale);
  const pixelsPerHour = 48;
  page.style.setProperty('--time-height', `${span() / 60 * pixelsPerHour}px`);
  page.replaceChildren(ruler);
  const { days } = planningContext(data, firstDay, countDays, new Date(), index());
  for (let i = 0; i < countDays; i++) {
    const day = D.addDaysYmd(firstDay, i);
    if (viewMode === 'week' && !data.settings.visibleDays.includes(D.fromYmd(day).getDay())) continue;
    const load = days.find((d) => d.day === day);
    const items = calendarEntries(day);
    page.append(renderRow(day, today, nowMin, load ? Math.max(0, load.demand - load.available) : 0, markers, items));
  }
  // segunda pasada: ya en el DOM, colocar en carriles para que no se pisen
  const tracks = [...page.querySelectorAll('.track')].map(measureTrack);
  const headerHeight = ruler.firstElementChild.offsetHeight;
  for (const track of tracks) layoutTrack(track);
  page.style.setProperty('--header-height', `${headerHeight}px`);
  page.scrollTo({ top: scrollTop, left: scrollLeft });
}

function scrollToCurrentHour() {
  const page = $('#page');
  const row = page.querySelector('.row.today');
  if (!row || !page.clientHeight) return false;

  const track = row.querySelector('.track');
  const header = row.querySelector('.day-header');
  const pageBounds = page.getBoundingClientRect();
  const hoursHeight = page.clientHeight - header.offsetHeight;
  const nowPosition = track.getBoundingClientRect().top
    + track.clientHeight * timePosition(D.minutesOf(new Date())) / 100;
  // Coloca «ahora» a un cuarto de la zona visible para dar prioridad a las próximas horas.
  const visibleTop = pageBounds.top + page.clientTop + header.offsetHeight;
  const top = page.scrollTop + nowPosition - visibleTop - hoursHeight / 4;

  const column = row.getBoundingClientRect();
  const scale = page.querySelector('.time-column').getBoundingClientRect();
  const right = pageBounds.left + page.clientLeft + page.clientWidth;
  const horizontal = column.left < scale.right ? column.left - scale.right : Math.max(0, column.right - right);
  page.scrollTo({ top, left: page.scrollLeft + horizontal });
  return true;
}

const calendarEntries = (day) => index().entries(day);

function renderRow(day, today, nowMin, overflow, markers, items) {
  const d = D.fromYmd(day);
  const when = day < today ? 'past' : day === today ? 'today' : 'future';
  const row = el('section', `row ${when}`);
  row.classList.toggle('weekend', d.getDay() === 0 || d.getDay() === 6);
  row.classList.toggle('overloaded', overflow > 0);
  row.dataset.day = day;

  const header = el('div', 'day-header');
  const heading = el('h2', 'dlabel');
  heading.title = fullDate.format(d);
  heading.tabIndex = -1;
  heading.append(el('span', 'dname', D.DAY_SHORT[d.getDay()]), el('span', 'dnum', String(d.getDate())));
  const count = items.filter(({ thing, occurrenceDay }) => !D.isDone(thing, occurrenceDay)).length;
  header.append(heading);
  if (count > 0) header.append(el('span', 'day-count', `${count}`));
  const habits = renderHabits(day, today);
  if (overflow) habits.append(el('span', 'overload-hint', `Faltan ${overflow} min libres`));
  if (habits.children.length) header.append(habits);
  row.append(header);

  const timeline = el('div', 'day-timeline');
  const track = el('div', 'track');
  for (const minute of markers) {
    const tick = el('div', 'tick');
    tick.style.top = `${timePosition(minute)}%`;
    track.append(tick);
  }
  if (when === 'today' && nowMin >= data.settings.dayStart && nowMin <= data.settings.dayEnd) {
    const now = el('div', 'now');
    now.style.top = `${timePosition(nowMin)}%`;
    now.append(el('span', 'now-pill', timeLabel(nowMin)));
    track.append(now);
  }

  const loose = el('div', 'loose');
  track.classList.toggle('protected-day', items.some(({ thing: t }) => (t.kind === 'hueco' || t.protected) && t.start == null && !D.isDone(t, day)));
  const { dayStart, dayEnd } = data.settings;
  for (const { thing: t, occurrenceDay, from, to } of items) {
    const visibleStart = from == null ? null : Math.max(from, dayStart);
    const visibleEnd = to == null ? null : Math.min(to, dayEnd);
    const inTrack = visibleStart != null && visibleStart < visibleEnd;
    const e = thingEl(t, occurrenceDay, { today, nowMin, continuation: occurrenceDay !== day, inTrack, from, to, visibleStart, visibleEnd });
    if (!inTrack) loose.append(e);
    else {
      e.style.top = `${timePosition(visibleStart)}%`;
      track.append(e);
    }
  }
  if (loose.children.length) loose.prepend(el('span', 'loose-label', 'Sin hora o fuera del horario visible'));
  row.append(loose);
  timeline.append(track);
  row.append(timeline);
  return row;
}

function thingEl(t, day, ctx) {
  const done = day ? D.isDone(t, day) : !!t.struck;
  const s = subj(t.subject);
  const cls = ['thing', t.ink ? 'ink' : 'pencil', t.kind];
  if (t.kind === 'examen') cls.push('exam');
  if (done) cls.push('struck');
  // emborronado: tareas a lápiz que se han quedado atrás sin tachar
  if (day && ctx && !done && !t.ink && t.kind === 'tarea') {
    const end = (t.start ?? data.settings.dayEnd) + (t.minutes || 0);
    if (day < ctx.today || (day === ctx.today && t.start != null && end < ctx.nowMin)) cls.push('smudged');
  }
  const e = el('div', cls.join(' '));
  e.dataset.id = t.id;
  if (day) e.dataset.day = day;
  if (ctx?.continuation || (ctx && t.start != null && !ctx.inTrack)) e.dataset.fixedPosition = '';
  const blockColor = t.kind === 'tarea' ? (t.color || s?.color) : s?.color;
  if (blockColor) e.style.setProperty('--c', blockColor);
  e.tabIndex = 0;
  e.setAttribute('role', 'button');
  e.setAttribute('aria-label', `Editar ${t.text}${day && t.start != null ? `, ${timeLabel(t.start)}` : ''}${done ? ', completado' : ''}`);
  e.addEventListener('keydown', (event) => {
    if (event.target !== e || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    openEditor(e);
  });

  const headLine = el('div', 'thing-head');
  const txt = el('span', 't', t.text || '·');
  headLine.append(txt);
  if (t.start != null && day) {
    const label = ctx?.continuation ? `Continúa hasta ${D.endTimeLabel(ctx.to)}`
      : `${timeLabel(t.start)}${t.minutes ? `–${D.endTimeLabel(t.start + t.minutes)}` : ''}`;
    headLine.append(el('span', 'tm', label));
  }
  e.append(headLine);
  if (!day && t.remindAt) e.append(el('span', 'tm', '· ' + D.prettyDay(t.remindAt.slice(0, 10), todayStr())));
  const details = [t.start != null && day ? `${timeLabel(t.start)} · ${t.text}` : t.text, s?.name];
  if (t.repeat) details.push(`Se repite cada ${t.repeat.every > 1 ? `${t.repeat.every} ${t.repeat.unit === 'day' ? 'días' : 'semanas'}` : t.repeat.unit === 'day' ? 'día' : 'semana'}`);
  e.title = details.filter(Boolean).join(' · ');

  if (day) {
    const linked = index().childrenForDay(t, day);
    if (linked.length) {
      const sub = el('div', 'thing-subtasks');
      for (const task of linked) {
        const line = el('div', 'thing-subtask-line');
        const box = el('button', 'thing-subtask-chk');
        box.type = 'button';
        box.title = `Marcar «${task.text}» como hecha`;
        box.setAttribute('aria-label', box.title);
        box.innerHTML = '<svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        box.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        box.onclick = (ev) => {
          ev.stopPropagation();
          changeCompletion(task);
        };
        line.append(box, el('span', 'thing-subtask-txt', task.text));
        sub.append(line);
      }
      sub.title = linked.map((x) => `• ${x.text}`).join('\n');
      e.append(sub);
    }
  }
  if (ctx?.inTrack) {
    const mins = ctx.visibleEnd - ctx.visibleStart;
    const dur = el('div', 'dur');
    dur.dataset.minutes = mins;
    e.append(dur);
    if (!ctx.continuation) {
      const topH = el('div', 'thing-resize-top');
      topH.title = 'Arrastra para cambiar la hora de inicio';
      topH.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        if (ev.pointerType !== 'touch') ev.preventDefault();
        startResize(ev, e, t, 'top');
      });
      const botH = el('div', 'thing-resize-bottom');
      botH.title = 'Arrastra para alargar o acortar el bloque';
      botH.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        if (ev.pointerType !== 'touch') ev.preventDefault();
        startResize(ev, e, t, 'bottom');
      });
      if (ctx.visibleStart === t.start) e.append(topH);
      if (ctx.visibleEnd === t.start + (t.minutes || 60)) e.append(botH);
    }
  }
  if (cls.includes('smudged')) {
    const opts = el('div', 'smudge-opts');
    const target = day < ctx.today ? ctx.today : D.addDaysYmd(ctx.today, 1);
    const b1 = el('button', '', day < ctx.today ? 'Mover a hoy' : 'Mover a mañana');
    b1.onclick = (ev) => { ev.stopPropagation(); moveTo(t, target, null, day); };
    const b2 = el('button', '', 'A la bandeja general');
    b2.onclick = (ev) => { ev.stopPropagation(); moveTo(t, null, null, day); };
    opts.append(b1, b2);
    e.append(opts);
  }
  return e;
}

function startResize(e, cardEl, t, edge = 'bottom') {
  const epoch = interfaceEpoch;
  const track = cardEl.closest('.track');
  if (!track) return;
  const isTouch = e.pointerType === 'touch';
  const sx = e.clientX;
  const sy = e.clientY;
  let armed = !isTouch;
  let abortedForScroll = false;
  let holdTimer = null;
  if (!isTouch) dragging = true;
  const { dayStart, dayEnd } = data.settings;
  const initialStart = t.start;
  const initialEnd = initialStart + (t.minutes || 60);
  let start = initialStart;
  let end = initialEnd;

  if (isTouch) {
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (abortedForScroll || epoch !== interfaceEpoch) return;
      armed = true;
      dragging = true;
      try { navigator.vibrate?.(15); } catch {}
    }, 320);
  }

  const move = (ev) => {
    if (ev.pointerId !== e.pointerId || epoch !== interfaceEpoch) return;
    if (isTouch && !armed) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) >= 8) {
        abortedForScroll = true;
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      }
      return;
    }
    const tr = track.getBoundingClientRect();
    const step = data.settings.snapMinutes;
    const raw = Math.round(((ev.clientY - tr.top) / tr.height * span() + dayStart) / step) * step;
    if (edge === 'top') {
      start = Math.max(dayStart, Math.min(dayEnd - step, initialEnd - step, raw));
      cardEl.style.top = `${timePosition(start)}%`;
    } else {
      end = Math.max(start + step, Math.min(dayEnd, raw));
    }
    const visibleStart = Math.max(start, dayStart);
    const px = (Math.min(end, dayEnd) - visibleStart) / span() * track.clientHeight;
    cardEl.style.height = `${Math.max(24, px - 2)}px`;
    const tm = cardEl.querySelector('.tm');
    if (tm) tm.textContent = `${timeLabel(start)} – ${D.endTimeLabel(end)}`;
  };
  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', cancel);
    const wasDragging = dragging;
    dragging = false;
    if (!wasDragging) return;
    render();
    if (epoch === interfaceEpoch && ev.type === 'pointerup' && (start !== initialStart || end !== initialEnd)) {
      changeOccurrence(t, cardEl.dataset.day, { start, minutes: end - start });
    }
  };
  const cancel = () => up({ type: 'pointercancel', pointerId: e.pointerId });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('blur', cancel);
}

function measureTrack(track) {
  const height = track.clientHeight;
  const measured = [...track.querySelectorAll(':scope > .thing')].map((node) => ({
    node, y: node.offsetTop, mins: Number(node.querySelector('.dur')?.dataset.minutes) || 45,
  }));
  return { height, measured };
}

function layoutTrack({ height, measured }) {
  if (!height) return;
  let lanes = [];
  let group = [];
  const finishGroup = () => {
    for (const item of group) item.style.setProperty('--lanes', lanes.length);
    group = [];
    lanes = [];
  };
  for (const { node: e, y, mins } of measured) {
    const duration = Math.min(mins / span() * height, height - y);
    const boxH = Math.max(24, duration - 2);
    e.style.height = `${boxH}px`;
    if (lanes.length && lanes.every((end) => end <= y)) finishGroup();
    let lane = lanes.findIndex((end) => end <= y + 1);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = y + boxH + 2;
    e.style.setProperty('--lane', lane);
    group.push(e);
  }
  finishGroup();
}

function renderHabits(day, today) {
  const box = el('div', 'habits');
  const log = data.habitLog[day] || [];
  for (const hb of data.habits) {
    const on = log.includes(hb.id);
    const st = el('button', 'stamp' + (on ? ' on' : '') + (day > today ? ' future' : ''), hb.glyph);
    st.title = hb.name;
    st.style.setProperty('--rot', ((rng(hb.id + day)() - 0.5) * 24).toFixed(1) + 'deg');
    st.onclick = () => {
      if (day > today) return;
      const l = (data.habitLog[day] ||= []);
      const i = l.indexOf(hb.id);
      i === -1 ? l.push(hb.id) : l.splice(i, 1);
      save(); render();
    };
    st.oncontextmenu = (ev) => {
      ev.preventDefault();
      if (confirm(`¿Dejar de seguir el hábito «${hb.name}»?`)) {
        data.habits = data.habits.filter((x) => x.id !== hb.id);
        save(); render();
      }
    };
    box.append(st);
  }
  return box;
}

// ======================================================================
// acciones
// ======================================================================
function changeOccurrence(t, day, changes) {
  const message = 'minutes' in changes && !('day' in changes) ? `Duración actualizada: ${t.text}` : `Movido: ${t.text}`;
  if (!t.repeat || !day) {
    performUndoable(message, () => {
      Object.assign(t, changes);
      if (changes.day === null) {
        for (const task of data.things) {
          if (task.blockId === t.id) task.blockId = null;
        }
      }
    });
    return;
  }
  const dialog = $('#seriesDialog');
  const opts = describeSeriesOptions(t, day, changes);
  $('#seriesDesc').textContent = opts.description;

  const btnAll = $('#seriesAll');
  const btnWeekday = $('#seriesWeekday');
  const btnOne = $('#seriesOne');
  btnAll.hidden = !opts.showAll;
  btnWeekday.hidden = !opts.showWeekday;
  btnWeekday.textContent = opts.weekdayLabel;

  const runScope = (scope, label) => {
    dialog.close();
    performUndoable(label, () => {
      applySeriesChange(data, t, day, changes, scope, uid);
    });
  };

  $('#seriesCancel').onclick = () => dialog.close();
  btnAll.onclick = () => runScope('all', `${message} (toda la serie)`);
  btnWeekday.onclick = () => runScope('weekday', `${message} (${opts.weekdayLabel.toLowerCase()})`);
  btnOne.onclick = () => runScope('one', message);
  dialog.showModal();
}

function moveTo(t, day, start, fromDay) {
  if (day === fromDay && t.start === start) return;
  const changes = {
    day, start: day ? start : null,
    kind: day && t.kind === 'nota' ? 'tarea' : t.kind,
    minutes: day && start != null ? t.minutes || 60 : t.minutes,
  };
  if (!day) changes.repeat = null;
  changeOccurrence(t, fromDay, changes);
}

function toggleStrike(t, day) {
  if (t.repeat && day) {
    t.doneDates ||= [];
    const i = t.doneDates.indexOf(day);
    i === -1 ? t.doneDates.push(day) : t.doneDates.splice(i, 1);
  } else {
    t.struck = !t.struck;
    t.struckAt = t.struck ? new Date().toISOString() : null;
  }
}

function goToWeek(day) {
  const m = D.ymd(D.mondayOf(D.fromYmd(day)));
  const changed = m !== viewMonday || viewDate !== day;
  viewDate = day;
  viewMonday = m;
  if (changed) {
    render();
    if (!scrollToCurrentHour()) $('#page').scrollTo({ top: 0, left: 0 });
  }
}

function openReminder({ day, id }) {
  const record = id ? thing(id) : null;
  if (record && (record.blockId || isInboxItem(record))) {
    openAgendaTask(id);
    return;
  }
  const focus = (node) => {
    if (!node) return;
    node.scrollIntoView({ block: 'center', inline: 'nearest' });
    node.focus({ preventScroll: true });
    node.classList.add('reminder-focus');
    setTimeout(() => node.classList.remove('reminder-focus'), 2200);
  };
  const findItem = (parent) => parent ? [...parent.querySelectorAll('.thing')].find((item) => item.dataset.id === id) : null;
  if (!day) { switchTab('tasks'); return; }
  viewDate = day;
  viewMonday = D.ymd(D.mondayOf(D.fromYmd(day)));
  if (viewMode === 'month') {
    viewMode = 'week';
    for (const btn of document.querySelectorAll('.range-btn[data-range]')) {
      btn.classList.toggle('active', btn.dataset.range === viewMode);
    }
  }
  if (autoCompletePassedBlocks(data)) void save();
  switchTab('schedule');
  render();
  requestAnimationFrame(() => {
    const row = [...$('#page').children].find((node) => node.dataset.day === day);
    if (!row) return;
    const item = id && findItem(row);
    const label = row.querySelector('.dlabel');
    if (!item && row.classList.contains('today') && scrollToCurrentHour()) {
      label?.focus({ preventScroll: true });
    } else focus(item || label);
  });
}

let openingReminderTimer;

async function closeOpeningReminder(afterClose) {
  clearTimeout(openingReminderTimer);
  const box = $('#openingReminder');
  if (!box.open || box.classList.contains('is-closing')) return;
  box.classList.add('is-closing');
  const card = box.querySelector('.opening-card');
  const transitions = box.getAnimations({ subtree: true }).filter(({ effect }) =>
    effect.target === card || effect.pseudoElement === '::backdrop');
  if (transitions.length) {
    const duration = Math.max(...transitions.map(({ effect }) => effect.getComputedTiming().endTime));
    let timeout;
    await Promise.race([
      Promise.allSettled(transitions.map((animation) => animation.finished)),
      new Promise((resolve) => { timeout = setTimeout(resolve, duration + 50); }),
    ]);
    clearTimeout(timeout);
  }
  box.close();
  box.classList.remove('is-closing');
  afterClose?.();
}

let launchSplashReady = Promise.resolve();
let launchSplashStartedAt = 0;
let launchSplashHoldTimer = null;
let launchSplashFadeTimer = null;
let launchSplashResolve = null;
let launchSplashRunId = 0;

function waitLogoReady(img) {
  if (!img) return Promise.resolve();
  const ready = img.complete && img.naturalWidth > 0
    ? (typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())
    : new Promise((resolve) => {
      const done = () => {
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(resolve);
        else resolve();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  return Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 700))]);
}

function primeLaunchSplash() {
  const splash = $('#launchSplash');
  if (!splash) return;
  launchSplashRunId += 1;
  clearTimeout(launchSplashHoldTimer);
  clearTimeout(launchSplashFadeTimer);
  splash.classList.remove('is-leaving', 'is-animating');
  splash.hidden = false;
}

function playLaunchSplash() {
  const splash = $('#launchSplash');
  const logo = $('#splashBrandMark');
  if (!splash) return;
  const runId = ++launchSplashRunId;
  clearTimeout(launchSplashHoldTimer);
  clearTimeout(launchSplashFadeTimer);
  if (launchSplashResolve) {
    const prev = launchSplashResolve;
    launchSplashResolve = null;
    prev();
  }
  launchSplashStartedAt = Date.now();
  splash.classList.remove('is-leaving', 'is-animating');
  splash.hidden = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const holdMs = reduced ? 350 : 2500;
  const fadeMs = 360;
  let finished = false;
  launchSplashReady = new Promise((resolve) => {
    launchSplashResolve = resolve;
    const dismiss = () => {
      if (finished) return;
      finished = true;
      clearTimeout(launchSplashHoldTimer);
      splash.classList.add('is-leaving');
      launchSplashFadeTimer = setTimeout(() => {
        if (runId !== launchSplashRunId) return;
        splash.hidden = true;
        splash.classList.remove('is-leaving', 'is-animating');
        if (launchSplashResolve === resolve) launchSplashResolve = null;
        resolve();
      }, fadeMs);
    };
    splash.onclick = () => dismiss();
    waitLogoReady(logo).then(() => {
      if (finished || runId !== launchSplashRunId) return;
      requestAnimationFrame(() => {
        if (finished || runId !== launchSplashRunId) return;
        requestAnimationFrame(() => {
          if (finished || runId !== launchSplashRunId) return;
          launchSplashStartedAt = Date.now();
          splash.classList.add('is-animating');
          launchSplashHoldTimer = setTimeout(dismiss, holdMs);
        });
      });
    });
  });
}
playLaunchSplash();

const OPENING_SHOWN_KEY = 'kora.opening.lastDay';
const LEGACY_OPENING_SHOWN_KEY = 'entrehora.opening.lastDay';
function getLastOpeningShownDay() {
  try { return localStorage.getItem(OPENING_SHOWN_KEY) ?? localStorage.getItem(LEGACY_OPENING_SHOWN_KEY); } catch { return null; }
}
function markOpeningShownDay(day) {
  try {
    localStorage.setItem(OPENING_SHOWN_KEY, day);
    localStorage.removeItem(LEGACY_OPENING_SHOWN_KEY);
  } catch {}
}

function showOpeningReminder() {
  if (!shouldShowOpeningReminder(data?.settings, new Date(), getLastOpeningShownDay())) return;
  clearTimeout(openingReminderTimer);
  launchSplashReady.then(() => {
    clearTimeout(openingReminderTimer);
    openingReminderTimer = setTimeout(renderOpeningReminder, 60);
  });
}

async function renderOpeningReminder() {
  const today = todayStr();
  const box = $('#openingReminder');
  if (box.open || document.querySelector('dialog[open]')) return;
  if (!shouldShowOpeningReminder(data?.settings, new Date(), getLastOpeningShownDay())) return;
  const announcement = $('#openingAnnouncement');
  const { isArchived } = agendaContext(data);
  const pending = openingPending(
    data.things.filter((t) => !t.draft && !isArchived(t)),
    today,
    data.settings.upcomingDays,
  );

  const card = el('div', 'opening-card');

  const now = new Date();
  const h = now.getHours();
  const saludo = h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const dayName = D.DAY_LONG[now.getDay()];
  const dayCap = `${dayName[0].toUpperCase()}${dayName.slice(1)}`;

  const head = el('div', 'opening-head');
  const titles = el('div', 'opening-titles');
  const heading = el('h2', 'opening-title', data.settings.name ? `${saludo}, ${data.settings.name}` : saludo);
  heading.id = 'openingTitle';
  titles.append(
    el('div', 'opening-eyebrow', `${dayCap}, ${now.getDate()} de ${MONTH_LONG[now.getMonth()]}`),
    heading,
  );
  head.append(titles);
  card.append(head);

  if (pending.length) {
    const MAX_SHOWN = 6;
    const enriched = pending.map((entry) => {
      const src = entry.id ? thing(entry.id) : null;
      const isExam = (entry.kind || src?.kind) === 'examen';
      const parent = src?.blockId ? thing(src.blockId) : null;
      const s = (src?.subject ? subj(src.subject) : null) || (parent?.subject ? subj(parent.subject) : null);
      const dd = entry.date ? D.diffDays(today, entry.date) : null;
      return { ...entry, src, parent, isExam, subject: s, dd };
    });

    const urgent = enriched.filter((e) => e.dd != null && e.dd <= 1);
    const exams = enriched.filter((e) => e.isExam && !(e.dd != null && e.dd <= 1));
    const dueTasks = enriched.filter((e) => e.hasDueDate && !e.isExam && !(e.dd != null && e.dd <= 1));
    const other = enriched.filter((e) => !e.isExam && !e.hasDueDate && !(e.dd != null && e.dd <= 1));

    const groups = [
      { key: 'urgent', title: 'Para hoy', items: urgent },
      { key: 'due', title: 'Tareas con fecha límite', items: dueTasks },
      { key: 'exams', title: 'Próximos exámenes', items: exams },
      { key: 'other', title: 'Recordatorios', items: other },
    ];

    let remaining = MAX_SHOWN;
    const shownGroups = [];
    for (const g of groups) {
      if (!g.items.length || remaining <= 0) continue;
      const slice = g.items.slice(0, remaining);
      remaining -= slice.length;
      shownGroups.push({ ...g, items: slice });
    }
    const shownCount = MAX_SHOWN - remaining;

    const groupsWrap = el('div', 'opening-groups');
    for (const group of shownGroups) {
      const sec = el('section', `opening-group opening-group-${group.key}`);
      sec.append(el('div', 'opening-group-title', group.title));
      const list = el('ul', 'opening-list');

      for (const entry of group.items) {
        const { id, text, date, dd, isExam, subject: s, parent } = entry;
        const exactDate = date ? D.prettyDay(date) : '';
        const isUrgent = dd != null && dd <= 1;
        const countdown = dd == null
          ? ''
          : dd < 0
            ? `Hace ${Math.abs(dd)} d`
            : dd === 0
              ? 'Hoy'
              : dd === 1
                ? 'Mañana'
                : `${dd} d`;

        const item = el('li', 'opening-entry');
        const canJump = Boolean(date || id);
        const rowCls = [
          'opening-item',
          canJump ? 'clickable' : '',
          isUrgent ? 'is-urgent' : '',
          isExam ? 'is-exam' : 'is-neutral',
        ].filter(Boolean).join(' ');
        const row = el(canJump ? 'button' : 'div', rowCls);

        const bar = el('span', 'opening-item-bar');
        bar.setAttribute('aria-hidden', 'true');

        const body = el('span', 'opening-item-body');
        body.append(el('span', 'opening-item-text', text));
        const kindLabel = group.key === 'urgent' && isExam ? 'Examen' : null;
        const catName = s && s.name.toLowerCase() !== text.trim().toLowerCase() ? s.name : null;
        const place = !exactDate ? (parent?.text || (catName ? null : 'Bandeja general')) : null;
        const subBits = [kindLabel, catName, exactDate || place].filter(Boolean);
        if (subBits.length) body.append(el('span', 'opening-item-sub', subBits.join(' · ')));

        const right = el('span', 'opening-item-right');
        if (countdown) {
          const whenCls = isUrgent
            ? `opening-item-when is-urgent${isExam ? ' is-exam' : ' is-prio'}`
            : 'opening-item-when is-muted';
          right.append(el('span', whenCls, countdown));
        }
        if (canJump) {
          right.append(el('span', 'opening-item-arrow', '›'));
          row.type = 'button';
          row.title = 'Ver en Tareas';
          row.onclick = () => {
            void closeOpeningReminder(() => {
              switchTab('tasks');
              focusTaskRow(id, true);
            });
          };
        }

        row.append(bar, body, right);
        item.append(row);
        list.append(item);
      }

      sec.append(list);
      groupsWrap.append(sec);
    }

    card.append(groupsWrap);
    if (pending.length > shownCount) {
      const moreCount = pending.length - shownCount;
      const moreBtn = el('button', 'opening-more-btn', `Y ${moreCount} ${moreCount === 1 ? 'aviso más' : 'avisos más'} en Tareas ›`);
      moreBtn.type = 'button';
      moreBtn.onclick = () => closeOpeningReminder(() => {
        switchTab('tasks');
        $('[data-tab="tasks"]')?.focus();
      });
      card.append(moreBtn);
    }
  } else {
    card.append(el('p', 'opening-empty', 'No tienes avisos pendientes.'));
  }

  const footer = el('div', 'opening-footer');
  const impBtn = el('button', 'add-cancel-btn', 'Ver en Tareas');
  impBtn.type = 'button';
  impBtn.onclick = () => closeOpeningReminder(() => {
    switchTab('tasks');
    $('[data-tab="tasks"]')?.focus();
  });
  const okBtn = el('button', 'primary-btn', 'Aceptar');
  okBtn.type = 'button';
  okBtn.onclick = () => { void closeOpeningReminder(); };
  footer.append(impBtn, okBtn);
  card.append(footer);

  const autoBar = el('div', 'opening-autoclose-bar');
  autoBar.setAttribute('aria-hidden', 'true');
  card.prepend(autoBar);

  card.tabIndex = -1;
  box.replaceChildren(card);
  box.showModal();
  markOpeningShownDay(today);
  card.focus({ preventScroll: true });

  let autoCloseTimer = setTimeout(() => {
    autoCloseTimer = null;
    if (box.open) void closeOpeningReminder();
  }, 4500);
  const cancelAutoClose = () => {
    if (autoCloseTimer) {
      clearTimeout(autoCloseTimer);
      autoCloseTimer = null;
    }
    autoBar.classList.add('is-paused');
  };
  card.addEventListener('pointerenter', cancelAutoClose, { once: true });
  card.addEventListener('pointerdown', cancelAutoClose, { once: true });
  box.onclick = (ev) => {
    if (ev.target === box) {
      cancelAutoClose();
      void closeOpeningReminder();
    }
  };
  box.addEventListener('close', cancelAutoClose, { once: true });

  announcement.textContent = pending.length
    ? `Pendiente: ${pending.slice(0, 5).map((item) => item.text).join(', ')}.`
    : 'No tienes exámenes pendientes.';
  if (data?.settings?.openingSound !== false) void playOpeningChime();
}

async function playOpeningChime() {
  let audio;
  try {
    audio = new AudioContext();
    await audio.resume();
    [1320, 1760].forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.16;
      const dur = index === 0 ? 0.30 : 0.50;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + dur + 0.02);
      if (index === 1) tone.onended = () => { void audio.close(); };
    });
  } catch {
    if (audio) void audio.close();
  }
}

function toast(msg, { undo = false } = {}) {
  const t = $('#toast');
  const button = $('#undoBtn');
  $('#toastText').textContent = msg;
  button.hidden = !undo;
  button.disabled = !undo;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    if (document.activeElement === button) button.addEventListener('blur', dismiss, { once: true });
    else dismiss();
  }, undo ? 3800 : 1800);
  function dismiss() {
    if (toast._t !== timer) return;
    button.hidden = true;
    button.disabled = true;
    t.classList.remove('show');
  }
  const timer = toast._t;
}

function performUndoable(message, mutate) {
  const before = structuredClone(data.things);
  const subjectsBefore = structuredClone(data.subjects);
  const notesBefore = structuredClone(data.notes || []);
  mutate();
  const changes = {
    things: recordChanges(before, data.things),
    subjects: recordChanges(subjectsBefore, data.subjects),
    notes: recordChanges(notesBefore, data.notes || []),
  };
  const canUndo = Boolean(changes.things.length || changes.subjects.length || changes.notes.length);
  if (canUndo) {
    undoStack.push(changes);
    if (undoStack.length > 30) undoStack.shift();
  }
  const pending = save();
  render();
  void pending.then((saved) => { if (saved) toast(message, { undo: canUndo }); });
  return pending;
}

function undoLastAction() {
  if (!undoStack.length) return;
  const entry = undoStack.pop();
  const things = undoRecordChanges(data.things, entry.things);
  const subjects = undoRecordChanges(data.subjects, entry.subjects);
  const notes = undoRecordChanges(data.notes || [], entry.notes || []);
  if (!things || !subjects || !notes) {
    undoStack = [];
    toast('Ese cambio ya no se puede deshacer porque el elemento se modificó después.');
    blockView.refresh();
    return;
  }
  data.things = things;
  data.subjects = subjects;
  data.notes = notes;
  const skippedDates = $('#skippedDatesDialog');
  if (skippedDates.open) skippedDates.close();
  void save();
  render();
  if ($('#searchDialog').open) {
    renderSearch();
    $('#agendaQuery').focus();
  }
  blockView.refresh();
  toast('Cambio deshecho.');
}

function changeCompletion(item, day) {
  const done = day ? D.isDone(item, day) : item.struck;
  const isBlock = !item.blockId && (item.day || item.repeat);
  performUndoable(`${done ? 'Recuperado' : 'Completado'}: ${item.text}`, () => {
    toggleStrike(item, day);
    if (!isBlock) return;
    const targetDay = day || item.day || null;
    if (!item.repeat) {
      if (done && isBlockTimePassed(item, targetDay)) item.autoSkip = true;
      else if (!done) delete item.autoSkip;
    } else if (targetDay) {
      if (done && isBlockTimePassed(item, targetDay)) {
        item.autoSkipDates ||= [];
        if (!item.autoSkipDates.includes(targetDay)) item.autoSkipDates.push(targetDay);
      } else if (!done && Array.isArray(item.autoSkipDates)) {
        item.autoSkipDates = item.autoSkipDates.filter((d) => d !== targetDay);
      }
    }
    const nowIso = new Date().toISOString();
    const blockIds = new Set([item.id, ...(item.seriesId ? [item.seriesId] : [])]);
    for (const sub of data.things) {
      if (!sub.blockId || !blockIds.has(sub.blockId)) continue;
      if (!item.repeat) {
        if (!done) {
          if (!sub.struck) {
            sub.struck = true;
            sub.struckAt = nowIso;
          }
        } else if (sub.struck) {
          sub.struck = false;
          sub.struckAt = null;
        }
      } else if (targetDay) {
        if (sub.day && sub.day === targetDay && !sub.repeat) {
          sub.struck = !done;
          sub.struckAt = !done ? nowIso : null;
        } else if (sub.repeat && D.occursOn(sub, targetDay)) {
          sub.doneDates ||= [];
          const i = sub.doneDates.indexOf(targetDay);
          if (!done && i === -1) sub.doneDates.push(targetDay);
          else if (done && i !== -1) sub.doneDates.splice(i, 1);
        }
      }
    }
  });
}

// ======================================================================
// conexiones: entrada de texto, rueda, gestos, edición
// ======================================================================
function wire() {
  // controles de ventana en pantalla completa + atajo F11
  const fsControls = $('#winFsControls');
  const syncFs = (isFs) => {
    document.documentElement.dataset.fullscreen = isFs ? 'true' : 'false';
    if (fsControls) fsControls.hidden = !isFs;
  };
  if (window.renglon?.win) {
    void window.renglon.win.isFullscreen().then(syncFs);
    window.renglon.win.onFullscreenChange(syncFs);
    $('#winMinBtn')?.addEventListener('click', () => window.renglon.win.minimize());
    $('#winFsBtn')?.addEventListener('click', () => window.renglon.win.toggleFullscreen());
    $('#winCloseBtn')?.addEventListener('click', () => window.renglon.win.close());
    $('#winTitlebar')?.addEventListener('dblclick', async () => {
      if (await window.renglon.win.isFullscreen()) window.renglon.win.toggleFullscreen();
    });
    const titlebar = $('#winTitlebar');
    if (titlebar && window.renglon.win.startFullscreenDrag) {
      titlebar.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        if (document.documentElement.dataset.fullscreen !== 'true') return;
        if (ev.target.closest('button, a, input, select, .win-fs-controls')) return;
        const startX = ev.screenX;
        const startY = ev.screenY;
        let started = false;
        let ended = false;
        document.documentElement.dataset.fsDragging = 'true';
        const finish = () => {
          if (ended) return;
          ended = true;
          delete document.documentElement.dataset.fsDragging;
          window.removeEventListener('mousemove', onMove, true);
          window.removeEventListener('mouseup', finish, true);
          window.removeEventListener('pointerup', finish, true);
          if (started) window.renglon.win.endFullscreenDrag();
        };
        const onMove = (moveEv) => {
          if (ended) return;
          if ((moveEv.buttons & 1) === 0) {
            finish();
            return;
          }
          if (!started && Math.hypot(moveEv.screenX - startX, moveEv.screenY - startY) >= 4) {
            started = true;
            void window.renglon.win.startFullscreenDrag();
          }
        };
        window.addEventListener('mousemove', onMove, true);
        window.addEventListener('mouseup', finish, true);
        window.addEventListener('pointerup', finish, true);
      });
    }
  }

  const searchDialog = $('#searchDialog');
  const searchBtn = $('#searchBtn');
  if (searchBtn) searchBtn.onclick = openSearch;
  $('#searchClose').onclick = () => searchDialog.close();
  for (const [selector, event] of [['#agendaQuery', 'input'], ['#searchType', 'change'], ['#searchStatus', 'change']]) {
    $(selector).addEventListener(event, () => {
      searchLimit = 60;
      renderSearch();
    });
  }
  const addBlock = () => addModal.open({ day: activeTab === 'schedule' ? viewDate : todayStr(), start: null });
  $('#newBlockBtn').onclick = addBlock;
  $('#undoBtn').onclick = undoLastAction;
  $('#taskCancel').onclick = () => $('#taskDialog').close();
  const taskDialogEl = $('#taskDialog');
  const taskNotesExpandBtn = $('#taskNotesExpandBtn');
  const setTaskNotesExpanded = (expanded) => {
    if (!taskDialogEl || !taskNotesExpandBtn) return;
    taskDialogEl.classList.toggle('is-notes-expanded', expanded);
    taskNotesExpandBtn.setAttribute('aria-expanded', String(expanded));
    taskNotesExpandBtn.textContent = expanded ? 'Reducir ⤡' : 'Ampliar ⤢';
    taskNotesExpandBtn.title = expanded ? 'Volver al tamaño normal' : 'Ampliar cuadro de notas';
  };
  if (taskNotesExpandBtn && taskDialogEl) {
    taskNotesExpandBtn.onclick = () => {
      const next = !taskDialogEl.classList.contains('is-notes-expanded');
      setTaskNotesExpanded(next);
      $('#taskNotes')?.focus();
    };
    taskDialogEl.addEventListener('close', () => setTaskNotesExpanded(false));
  }

  const shortcutOn = (name) => data?.settings?.shortcuts?.[name] !== false;

  for (const input of document.querySelectorAll('[data-shortcut]')) {
    input.onchange = () => {
      const key = input.dataset.shortcut;
      data.settings.shortcuts = { ...data.settings.shortcuts, [key]: input.checked };
      save();
      toast(input.checked ? 'Atajo activado.' : 'Atajo desactivado.');
    };
  }

  window.addEventListener('keydown', (event) => {
    if (interfaceLocks) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && shortcutOn('undo') && undoStack.length && !event.target.closest?.('input, textarea, select, [contenteditable="true"]')) {
      event.preventDefault();
      undoLastAction();
    } else if (key === 'f' && shortcutOn('search') && searchDialog.open) {
      event.preventDefault();
      $('#agendaQuery').select();
    } else if (!document.querySelector('dialog[open]') && ((key === 'f' && shortcutOn('search')) || (key === 'n' && shortcutOn('newBlock')))) {
      event.preventDefault();
      if (key === 'f') openSearch();
      else addBlock();
    }
  }, true);

  // flechas izquierda/derecha para navegar en Horario + F11 pantalla completa
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F11') {
      if (!shortcutOn('fullscreen')) return;
      e.preventDefault();
      window.renglon?.win?.toggleFullscreen();
      return;
    }
    if ($('#openingReminder')?.open || document.querySelector('dialog[open]')) return;
    if (activeTab !== 'schedule') return;
    if (!shortcutOn('navigateDates')) return;
    const a = document.activeElement;
    if (a?.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); return stepView(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); return stepView(-1); }
  });
  const openingReminder = $('#openingReminder');
  openingReminder.addEventListener('cancel', (event) => {
    event.preventDefault();
    void closeOpeningReminder();
  });
  openingReminder.addEventListener('close', () => { $('#openingAnnouncement').textContent = ''; });
  $('#page').addEventListener('wheel', (event) => {
    if (viewMode === 'month' || !event.cancelable || event.ctrlKey || event.shiftKey
      || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const page = event.currentTarget;
    const mode = event.deltaMode;
    const units = mode === WheelEvent.DOM_DELTA_LINE ? 16 : mode === WheelEvent.DOM_DELTA_PAGE ? page.clientHeight : 1;
    const pixels = event.deltaY * units;
    const distance = Math.min(Math.abs(pixels), Math.max(4, Math.abs(pixels) * 0.2), 14);
    event.preventDefault();
    page.scrollBy({ top: Math.sign(pixels) * distance, behavior: 'instant' });
  }, { passive: false });

  // pestañas de página
  for (const btn of document.querySelectorAll('.page-tab[data-tab]')) {
    btn.onclick = () => switchTab(btn.dataset.tab);
  }
  for (const btn of document.querySelectorAll('.mobile-nav-btn[data-mobile-tab]')) {
    btn.onclick = () => switchTab(btn.dataset.mobileTab);
  }
  const mobileAdd = $('#mobileAddBtn');
  if (mobileAdd) mobileAdd.onclick = addBlock;

  // selector Día / Semana / Mes
  for (const btn of document.querySelectorAll('.range-btn[data-range]')) {
    btn.onclick = () => setViewMode(btn.dataset.range);
  }
  const mobileRangeBtn = $('#mobileRangeBtn');
  const mobileRangeMenu = $('#mobileRangeMenu');
  const mobileRangeWrap = $('#mobileRangeWrap');
  const closeMobileRangeMenu = () => {
    if (!mobileRangeMenu || mobileRangeMenu.hidden) return;
    mobileRangeMenu.hidden = true;
    mobileRangeBtn?.setAttribute('aria-expanded', 'false');
  };
  if (mobileRangeBtn && mobileRangeMenu) {
    mobileRangeBtn.onclick = (ev) => {
      ev.stopPropagation();
      const opening = mobileRangeMenu.hidden;
      mobileRangeMenu.hidden = !opening;
      mobileRangeBtn.setAttribute('aria-expanded', String(opening));
    };
    for (const opt of document.querySelectorAll('[data-mobile-range]')) {
      opt.onclick = () => {
        setViewMode(opt.dataset.mobileRange);
        closeMobileRangeMenu();
      };
    }
    document.addEventListener('click', (ev) => {
      if (mobileRangeWrap && !mobileRangeWrap.contains(ev.target)) closeMobileRangeMenu();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeMobileRangeMenu();
    });
  }

  // página de ajustes
  const setDayStart = $('#setDayStart');
  const setDayEnd = $('#setDayEnd');
  for (let h = 0; h <= 22; h++) {
    const o = el('option', '', `${D.pad(h)}:00`);
    o.value = String(h * 60);
    setDayStart.append(o);
  }
  for (let h = 2; h <= 24; h++) {
    const o = el('option', '', h === 24 ? '24:00' : `${D.pad(h)}:00`);
    o.value = String(h * 60);
    setDayEnd.append(o);
  }

  $('#setName').addEventListener('input', (ev) => {
    data.settings.name = ev.target.value.trim();
    save({ delayed: true });
  });
  $('#themeDark').onclick = () => { data.settings.theme = 'dark'; renderTheme(); save(); };
  $('#themeLight').onclick = () => { data.settings.theme = 'light'; renderTheme(); save(); };
  $('#themeSystem').onclick = () => { data.settings.theme = 'system'; renderTheme(); save(); };
  $('#resetAppearance').onclick = async () => {
    for (const key of ['theme', 'palette', 'fontPx']) data.settings[key] = DEFAULT_SETTINGS[key];
    renderTheme();
    if (await save()) toast('Apariencia restablecida.');
    await syncSettingsPage();
  };
  $('#paletteAmber').onclick = () => { data.settings.palette = 'amber'; renderTheme(); save(); };
  $('#paletteBlue').onclick = () => { data.settings.palette = 'blue'; renderTheme(); save(); };
  const applyFontPx = (px) => {
    const maxPx = document.documentElement.dataset.env === 'web' && window.innerWidth <= 768 ? 17 : 20;
    const clamped = Math.max(11, Math.min(maxPx, Math.round(Number(px) || 15)));
    data.settings.fontPx = clamped;
    delete data.settings.fontScale;
    for (const x of document.querySelectorAll('[data-font-px]')) {
      x.classList.toggle('active', Number(x.dataset.fontPx) === clamped);
    }
    const inp = $('#setFontPx');
    if (inp && Number(inp.value) !== clamped) inp.value = String(clamped);
    renderTheme();
    if (activeTab === 'schedule') requestAnimationFrame(() => renderPage());
    save();
  };
  for (const b of document.querySelectorAll('[data-font-px]')) {
    b.onclick = () => applyFontPx(b.dataset.fontPx);
  }
  $('#setFontPx')?.addEventListener('change', (ev) => applyFontPx(ev.target.value));
  for (const b of document.querySelectorAll('[data-default-view]')) {
    b.onclick = () => {
      data.settings.defaultView = b.dataset.defaultView;
      for (const x of document.querySelectorAll('[data-default-view]')) x.classList.toggle('active', x === b);
      save();
      toast(`vista inicial: ${b.textContent}`);
    };
  }
  for (const b of document.querySelectorAll('button[data-mobile-create]')) {
    b.onclick = () => {
      data.settings.mobileCreateMode = b.dataset.mobileCreate;
      for (const x of document.querySelectorAll('button[data-mobile-create]')) x.classList.toggle('active', x === b);
      renderTheme();
      save();
      toast(`Crear en móvil: ${b.textContent}`);
    };
  }
  const onHoursChange = () => {
    const s = Number(setDayStart.value);
    const e = Number(setDayEnd.value);
    if (e <= s + 60) {
      setDayStart.value = String(data.settings.dayStart);
      setDayEnd.value = String(data.settings.dayEnd);
      toast('El horario visible debe abarcar al menos dos horas.');
      return;
    }
    data.settings.dayStart = s;
    data.settings.dayEnd = e;
    save();
    render();
  };
  setDayStart.onchange = onHoursChange;
  setDayEnd.onchange = onHoursChange;
  $('#setDefaultDuration').onchange = (ev) => {
    data.settings.defaultMinutes = Number(ev.target.value) || 60;
    save();
    toast('Duración por defecto actualizada.');
  };
  $('#setSnap').onchange = (ev) => {
    data.settings.snapMinutes = Number(ev.target.value);
    save();
  };
  $('#setUpcomingDays').onchange = (ev) => {
    data.settings.upcomingDays = Number(ev.target.value) || 20;
    save();
    render();
    toast(`Antelación actualizada a ${data.settings.upcomingDays} días.`);
  };
  for (const input of document.querySelectorAll('[name="visibleDay"]')) {
    input.onchange = () => {
      const selected = [...document.querySelectorAll('[name="visibleDay"]:checked')].map((node) => Number(node.value));
      if (!selected.length) {
        input.checked = true;
        toast('Mantén al menos un día visible.');
        return;
      }
      data.settings.visibleDays = selected;
      save();
    };
  }

  const updateNotifications = async (patch, message) => {
    try {
      data.notificationSettings = normalizeNotifications(await window.renglon.settings.updateNotification(patch));
      await syncSettingsPage();
      if (message) toast(message);
    } catch {
      void syncSettingsPage();
      toast('No se pudieron guardar los ajustes de avisos.');
    }
  };
  $('#setLead').onchange = (ev) => updateNotifications(
    { appointmentLeadMinutes: Number(ev.target.value) },
    'Antelación de avisos actualizada.',
  );
  $('#retryNotifications').onclick = () => syncSettingsPage();
  $('#setMorningSummary').onchange = (ev) => updateNotifications({ morningSummary: ev.target.checked });
  const minutesValue = (value) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  $('#setNotificationSound').onchange = (ev) => updateNotifications({ sound: ev.target.checked });
  $('#setQuiet').onchange = (ev) => updateNotifications({ quietEnabled: ev.target.checked });
  for (const [id, key] of [['setQuietStart', 'quietStart'], ['setQuietEnd', 'quietEnd']]) {
    $(`#${id}`).onchange = (ev) => {
      if (!ev.target.validity.valid) return;
      if ($('#setQuietStart').value === $('#setQuietEnd').value) {
        toast('El inicio y el fin del silencio deben ser distintos.');
        void syncSettingsPage();
        return;
      }
      updateNotifications({ [key]: minutesValue(ev.target.value) });
    };
  }
  $('#testNotification').onclick = async () => {
    const button = $('#testNotification');
    button.disabled = true;
    try { toast(await window.renglon.notifications.test() ? 'Prueba enviada a Windows.' : 'Windows no pudo mostrar la prueba. Revisa sus ajustes de notificaciones.'); }
    catch { toast('No se pudo enviar la prueba.'); }
    finally { button.disabled = false; }
  };
  const syncOpeningControls = () => {
    const freq = data.settings.openingFrequency || 'always';
    const hoursRow = $('#openingHoursRow');
    if (hoursRow) hoursRow.hidden = freq !== 'hours';
    const soundRow = $('#openingSoundRow');
    if (soundRow) soundRow.hidden = freq === 'never';
  };
  $('#setOpeningFrequency')?.addEventListener('change', (ev) => {
    const freq = ev.target.value;
    data.settings.openingFrequency = freq;
    data.settings.openingReminder = freq !== 'never';
    syncOpeningControls();
    save();
  });
  for (const [id, key] of [['setOpeningWindowStart', 'openingWindowStart'], ['setOpeningWindowEnd', 'openingWindowEnd']]) {
    $(`#${id}`)?.addEventListener('change', (ev) => {
      if (!ev.target.validity.valid) return;
      if ($('#setOpeningWindowStart').value === $('#setOpeningWindowEnd').value) {
        toast('La hora de inicio y fin deben ser distintas.');
        void syncSettingsPage();
        return;
      }
      data.settings[key] = minutesValue(ev.target.value);
      save();
    });
  }
  $('#setOpeningSound').onchange = (ev) => {
    data.settings.openingSound = ev.target.checked;
    save();
  };
  $('#setFullscreenOnStart').onchange = (ev) => {
    data.settings.fullscreenOnStart = ev.target.checked;
    save();
    toast(ev.target.checked ? 'Abrirá en pantalla completa.' : 'Abrirá en ventana.');
  };
  $('#setAutoStart').onchange = (ev) => updateNotifications({ autoStart: ev.target.checked });
  $('#setCloseAction').onchange = async (ev) => {
    data.settings.closeAction = ev.target.value;
    await save();
    updateCloseLabel();
  };
  $('#setRememberWindow')?.addEventListener('change', (ev) => {
    data.settings.rememberWindow = ev.target.checked;
    save();
  });
  updateCloseLabel();

  $('#clearCompletedBtn').onclick = () => {
    const doneCount = data.things.filter((t) => t.struck).length;
    if (!doneCount) {
      toast('No hay tareas completadas que limpiar.');
      return;
    }
    confirmRemoval({
      title: '¿Limpiar tareas completadas?',
      message: `Se eliminarán ${doneCount === 1 ? '1 elemento completado' : `${doneCount} elementos completados`} de tu historial. Primero se creará una copia de protección.`,
      label: 'Limpiar',
      onConfirm: () => withAgendaLock(async () => {
        if (!await persistence.flush()) throw new Error('Guardado pendiente');
        await window.renglon.backup.create('antes-de-limpiar');
        const saved = await performUndoable(`${doneCount} completadas limpiadas`, () => {
          const removed = new Set(data.things.filter((t) => t.struck).map((t) => t.id));
          data.things = data.things.filter((t) => !removed.has(t.id));
          for (const t of data.things) {
            if (removed.has(t.blockId)) t.blockId = null;
            if (removed.has(t.seriesId)) t.seriesId = null;
          }
        });
        if (!saved) throw new Error('No se pudo guardar la limpieza');
        await backupSettings.refresh();
      }),
    });
  };
  $('#resetSettings').onclick = () => confirmRemoval({
    title: '¿Restablecer los ajustes?',
    message: 'Se recuperarán las preferencias iniciales, incluido el nombre y los avisos. Tus bloques, tareas y categorías se conservarán.',
    label: 'Restablecer ajustes',
    onConfirm: () => withAgendaLock(async () => {
      if (!await persistence.flush()) throw new Error('Guardado pendiente');
      await acceptRestoredData(await window.renglon.settings.reset());
      toast('Ajustes restablecidos. Tu agenda se ha conservado.');
    }),
  });
  $('#exportDataBtn').onclick = async () => {
    try {
      if (!await persistence.flush()) return;
      const res = await window.renglon.backup.exportFile();
      if (res?.ok) toast('Copia exportada correctamente.');
    } catch { toast('No se pudo exportar la copia.'); }
  };
  $('#importDataBtn').onclick = async () => {
    const button = $('#importDataBtn');
    button.disabled = true;
    try {
      await withAgendaLock(async () => {
        if (!await persistence.flush()) return;
        const res = await window.renglon.backup.importFile();
        if (res?.error) { toast(res.error); return; }
        if (res?.ok && res.data) {
          await acceptRestoredData(res.data);
          toast('Copia importada correctamente.');
        }
      });
    } catch { toast('No se pudo importar la copia.'); }
    finally { button.disabled = false; }
  };

  // navegación de fechas
  $('#prev').onclick = () => stepView(-1);
  $('#next').onclick = () => stepView(1);

  document.addEventListener('pointerdown', onPointerDown);
}

// ---------------- arrastrar bloque o arrastrar en hueco vacío para crear tramo ----------------
function onPointerDown(e) {
  if (e.button !== 0) return;
  if (e.target.closest('input, [contenteditable="true"], button, #head')) return;
  const th = e.target.closest('.thing');
  if (th) return startDrag(e, th);
  const row = e.target.closest('.row');
  if (!row || e.target.closest('.habits')) return;
  const track = row.querySelector('.track');
  if (!track || !e.target.closest('.day-timeline')) return;
  if (e.pointerType === 'touch' || window.innerWidth <= 768) {
    const mode = data.settings.mobileCreateMode || 'both';
    if (mode === 'button' || viewMode !== 'day') return;
  }
  startSlotSelection(e, row.dataset.day, track);
}

function startSlotSelection(e, day, track) {
  const epoch = interfaceEpoch;
  dragging = true;
  e.preventDefault();
  try { track.setPointerCapture?.(e.pointerId); } catch {}
  const { dayStart, dayEnd } = data.settings;
  const step = data.settings.snapMinutes;
  const snapMin = (clientY) => {
    const tr = track.getBoundingClientRect();
    const raw = Math.round(((clientY - tr.top) / tr.height * span() + dayStart) / step) * step;
    return Math.max(dayStart, Math.min(dayEnd, raw));
  };
  const anchor = Math.min(dayEnd - step, snapMin(e.clientY));
  const sy = e.clientY;
  let dragged = false;
  let draftEl = null;
  let curStart = anchor;
  let curEnd = Math.min(dayEnd, anchor + (data.settings.defaultMinutes || 60));

  const move = (ev) => {
    if (ev.pointerId !== e.pointerId || epoch !== interfaceEpoch) return;
    if (!dragged && Math.abs(ev.clientY - sy) < 4) return;
    dragged = true;
    const m = snapMin(ev.clientY);
    if (m >= anchor) {
      curStart = anchor;
      curEnd = Math.max(anchor + step, Math.min(dayEnd, m));
    } else {
      curStart = Math.max(dayStart, m);
      curEnd = Math.min(dayEnd, anchor + step);
    }
    if (!draftEl) {
      draftEl = el('div', 'slot-draft');
      track.append(draftEl);
    }
    draftEl.style.top = `${timePosition(curStart)}%`;
    const px = ((curEnd - curStart) / span()) * track.clientHeight;
    draftEl.style.height = `${Math.max(22, px - 2)}px`;
    draftEl.textContent = `${timeLabel(curStart)} – ${timeLabel(curEnd)}`;
  };

  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    try { track.releasePointerCapture?.(e.pointerId); } catch {}
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', cancel);
    draftEl?.remove();
    dragging = false;
    if (ev.type === 'pointercancel' || epoch !== interfaceEpoch) return;
    addModal.open({ day, start: curStart, minutes: curEnd - curStart });
  };

  const cancel = () => up({ type: 'pointercancel', pointerId: e.pointerId });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('blur', cancel);
}

function startDrag(e, src) {
  const epoch = interfaceEpoch;
  const t = thing(src.dataset.id);
  if (!t) return;
  const sx = e.clientX, sy = e.clientY;
  const rect = src.getBoundingClientRect();
  const offX = sx - rect.left, offY = sy - rect.top;
  const durationMins = t.minutes || 60;
  const page = $('#page');
  const pointer = { x: sx, y: sy };
  const isTouch = e.pointerType === 'touch';
  let dragArmed = !isTouch;
  let abortedForScroll = false;
  let holdTimer = null;
  let ghost = null;
  let target = null;
  let marker = null;
  let frame;
  let pointerMoved = false;

  const findTarget = (x, y) => {
    const hit = document.elementFromPoint(x, y);
    if (!hit) return null;
    const row = hit.closest('.row');
    if (!row) return null;
    const track = row.querySelector('.track');
    const { dayStart, dayEnd } = data.settings;
    const targetDay = { node: row, day: row.dataset.day, start: null };
    if (!track) return targetDay;
    if (!hit.closest('.day-timeline')) return { ...targetDay, start: t.start ?? null };
    const tr = track.getBoundingClientRect();
    const blockTopY = y - offY;
    const rawMinutes = ((blockTopY - tr.top) / tr.height) * span() + dayStart;
    const step = data.settings.snapMinutes;
    const snapped = Math.round(rawMinutes / step) * step;
    const maxStart = dayEnd - step;
    return { ...targetDay, track, start: Math.max(dayStart, Math.min(maxStart, snapped)) };
  };

  const updateTarget = () => {
    const nt = findTarget(pointer.x, pointer.y);
    if (target?.node !== nt?.node) {
      target?.node.classList.remove('drop');
      nt?.node.classList.add('drop');
    }
    target = nt;
    if (target?.track && target.start != null) {
      const height = target.track.clientHeight;
      const yPx = ((target.start - data.settings.dayStart) / span()) * height;
      const hPx = Math.min((durationMins / span()) * height, height - yPx);
      marker ||= el('div', 'drop-preview');
      if (marker.parentNode !== target.track) target.track.append(marker);
      marker.style.top = `${timePosition(target.start)}%`;
      marker.style.height = `${Math.max(24, hPx - 2)}px`;
    } else {
      marker?.remove();
    }
    const tm = ghost.querySelector('.tm');
    if (tm) {
      if (!target) {
        tm.textContent = '';
      } else if (target.start != null) {
        tm.textContent = `${timeLabel(target.start)}–${D.endTimeLabel(target.start + durationMins)}`;
      } else {
        tm.textContent = `${D.prettyDay(target.day, todayStr())} · sin hora`;
      }
    }
  };

  const scrollWhileDragging = () => {
    if (epoch !== interfaceEpoch) return;
    const { left, right, top, bottom } = page.getBoundingClientRect();
    if (pointer.x >= left && pointer.x <= right && pointer.y >= top && pointer.y <= bottom) {
      const { scrollLeft, scrollTop } = page;
      page.scrollBy(
        pointer.x < left + 40 ? -12 : pointer.x > right - 34 ? 12 : 0,
        pointer.y < top + 44 ? -12 : pointer.y > bottom - 36 ? 12 : 0,
      );
      if (page.scrollLeft !== scrollLeft || page.scrollTop !== scrollTop) pointerMoved = true;
    }
    if (pointerMoved) {
      ghost.style.transform = `translate3d(${pointer.x - offX}px, ${pointer.y - offY}px, 0)`;
      updateTarget();
      pointerMoved = false;
    }
    frame = requestAnimationFrame(scrollWhileDragging);
  };

  const beginGhost = () => {
    if (ghost || src.hasAttribute('data-fixed-position')) return;
    ghost = src.cloneNode(true);
    ghost.classList.add('ghost');
    ghost.classList.remove('smudged');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.removeAttribute('tabindex');
    ghost.inert = true;
    ghost.querySelectorAll('.smudge-opts, .dur, .thing-resize-top, .thing-resize-bottom').forEach((n) => n.remove());
    if (!ghost.querySelector('.tm')) ghost.append(el('span', 'tm'));
    ghost.style.left = '0px';
    ghost.style.top = '0px';
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.transform = `translate3d(${pointer.x - offX}px, ${pointer.y - offY}px, 0)`;
    document.body.append(ghost);
    src.classList.add('dragging-src');
    dragging = true;
    frame = requestAnimationFrame(scrollWhileDragging);
  };

  if (isTouch) {
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (abortedForScroll || epoch !== interfaceEpoch) return;
      dragArmed = true;
      try { navigator.vibrate?.(15); } catch {}
      beginGhost();
    }, 320);
  }

  const move = (ev) => {
    if (ev.pointerId !== e.pointerId || epoch !== interfaceEpoch) return;
    if (src.hasAttribute('data-fixed-position')) return;
    pointer.x = ev.clientX;
    pointer.y = ev.clientY;
    if (isTouch && !dragArmed) {
      if (Math.hypot(pointer.x - sx, pointer.y - sy) >= 6) {
        abortedForScroll = true;
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        window.removeEventListener('blur', onBlur);
      }
      return;
    }
    if (!ghost) {
      if (Math.hypot(pointer.x - sx, pointer.y - sy) < 5) return;
      beginGhost();
    }
    pointerMoved = true;
  };

  const finish = (event) => {
    if (event.pointerId !== e.pointerId) return;
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    window.removeEventListener('blur', onBlur);
    if (!ghost) {
      if (!abortedForScroll && epoch === interfaceEpoch && event.type === 'pointerup' && Math.hypot(event.clientX - sx, event.clientY - sy) < 8) {
        openEditor(src);
      }
      return;
    }
    dragging = false;
    cancelAnimationFrame(frame);
    if (epoch === interfaceEpoch && event.type === 'pointerup') {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      updateTarget();
    }
    ghost.remove();
    marker?.remove();
    src.classList.remove('dragging-src');
    target?.node.classList.remove('drop');
    if (!target || event.type === 'pointercancel' || epoch !== interfaceEpoch) return;
    moveTo(t, target.day, target.start, src.dataset.day);
  };
  const onBlur = () => finish({ type: 'pointercancel', pointerId: e.pointerId });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  window.addEventListener('blur', onBlur);
}

function openEditor(node) {
  const t = thing(node.dataset.id);
  if (!t) return;
  blockView.open(t, node.dataset.day);
}

init().catch((error) => {
  console.error('No se pudo iniciar Kora:', error);
  toast('No se pudo abrir la agenda. Cierra Kora y vuelve a intentarlo.');
});
