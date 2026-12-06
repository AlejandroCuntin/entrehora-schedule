const { app, dialog, nativeTheme } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { performance } = require('node:perf_hooks');

const root = path.join(__dirname, '..');
const tempRoot = path.join(process.env.LOCALAPPDATA || require('node:os').tmpdir(), 'Temp', 'opencode');
fs.mkdirSync(tempRoot, { recursive: true });
const dir = fs.mkdtempSync(path.join(tempRoot, 'entrehora-verify-'));
process.env.RENGLON_DATA_DIR = dir;
app.setName(`Entrehora-verificacion-${process.pid}`);
app.setPath('userData', dir);
app.setPath('sessionData', dir);
app.disableHardwareAcceleration();
const benchmark = process.argv.includes('--benchmark');
const count = Number(process.argv.find((arg) => arg.startsWith('--items='))?.split('=')[1]) || 1000;
const today = new Date();
const ymd = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const things = Array.from({ length: benchmark ? count : 1 }, (_, index) => {
  const date = new Date(today);
  date.setDate(date.getDate() - index % 365);
  return {
    id: `test-${index}`, text: `Bloque de prueba ${index}`, kind: 'tarea', ink: true,
    day: ymd(date), start: 540 + index % 8 * 60, minutes: 45,
    repeat: index % 50 === 0 ? { unit: 'week', every: 1 } : null,
    blockId: index % 5 === 1 ? `test-${index - 1}` : null,
  };
});
fs.writeFileSync(path.join(dir, 'renglon.json'), JSON.stringify({
  version: 1, settings: { dayStart: 480, dayEnd: 1440, fullscreenOnStart: false, openingReminder: false },
  notificationSettings: { autoStart: false, appointmentLeadMinutes: -1 }, subjects: [], things,
}));

const errors = [];
const started = performance.now();
const timeout = setTimeout(() => { console.error('Tiempo agotado verificando Electron.'); app.exit(1); }, 90_000);
dialog.showMessageBox = async () => ({ response: 1 });
dialog.showSaveDialog = async () => ({ canceled: false, filePath: path.join(dir, 'export.json') });
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path.join(dir, 'export.json')] });

app.on('browser-window-created', (_event, win) => {
  win.webContents.on('console-message', (event) => {
    if (event.level === 'error') errors.push(event.message);
  });
  win.webContents.once('did-finish-load', async () => {
    try {
      const result = await win.webContents.executeJavaScript(`(${async function run(benchmark) {
        const $ = (s) => document.querySelector(s);
        const wait = async (condition) => {
          const end = Date.now() + 15000;
          while (!await condition()) {
            if (Date.now() > end) throw new Error('No se cumplió la condición de la prueba');
            await new Promise((resolve) => setTimeout(resolve, 30));
          }
        };
        const assert = (condition, message) => { if (!condition) throw new Error(message); };
        const click = (selector) => { assert($(selector), `No existe ${selector}`); $(selector).click(); };
        const change = (selector, value) => {
          const input = $(selector);
          if (input.type === 'checkbox') input.checked = value;
          else input.value = value;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const saved = () => wait(() => $('#saveStatus').textContent === 'Cambios guardados');
        await wait(() => $('#themeDark').onclick);
        const readyMs = performance.now();
        if (benchmark) {
          const times = {};
          for (const mode of ['month', 'week', 'day']) {
            click(`[data-range="${mode}"]`);
            const samples = [];
            for (let i = 0; i < 7; i++) {
              const start = performance.now();
              click('#next');
              $('#page').getBoundingClientRect();
              samples.push(performance.now() - start);
            }
            times[mode] = samples.sort((a, b) => a - b)[3];
          }
          return { readyMs, medianNavigationMs: times };
        }
        const checks = [];
        click('[data-tab="settings"]');
        await wait(() => $('#setDefaultDuration').value === '60');
        change('#setDefaultDuration', '90');
        await saved();
        click('#newBlockBtn');
        await wait(() => document.querySelector('.schedule-block-dialog[open]'));
        const add = document.querySelector('.schedule-block-dialog');
        assert(add.querySelector('input'), 'Editor sin campos');
        add.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        add.dispatchEvent(new Event('cancel', { cancelable: true }));
        add.close();
        checks.push('Duración predeterminada guardada y editor abierto');
        for (const [id, theme] of [['themeLight', 'light'], ['themeDark', 'dark'], ['themeSystem', 'system']]) {
          click(`#${id}`);
          await saved();
          assert((await window.renglon.load()).settings.theme === theme, `Tema ${theme} no guardado`);
        }
        click('#paletteBlue'); await saved();
        click('[data-font-px="18"]'); await saved();
        click('#resetAppearance'); await saved();
        assert((await window.renglon.load()).settings.fontPx === 14, 'Apariencia no restablecida');
        checks.push('Temas, paleta, tamaño y restablecimiento');
        change('#setCloseAction', 'quit'); await saved();
        change('#setCloseAction', 'tray'); await saved();
        change('#setRememberWindow', false); await saved();
        change('#setRememberWindow', true); await saved();
        checks.push('Cierre y memoria de ventana persistidos');
        change('#setSnap', '5'); await saved();
        for (const value of ['6', '0']) change(`[name="visibleDay"][value="${value}"]`, false);
        await saved();
        click('[data-tab="schedule"]');
        assert(document.querySelectorAll('#page .row').length === 5, 'Semana no respeta días visibles');
        click('[data-range="month"]');
        assert(document.querySelectorAll('#page .month-head').length === 5, 'Mes no respeta días visibles');
        click('[data-tab="settings"]');
        checks.push('Semana y mes con cinco días visibles');
        change('#setMorningSummary', true);
        await wait(async () => (await window.renglon.settings.getNotification()).morningSummary);
        change('#setSummaryTime', '10:30');
        await wait(async () => (await window.renglon.settings.getNotification()).summaryMinutes === 630);
        change('#setQuiet', true);
        await wait(async () => (await window.renglon.settings.getNotification()).quietEnabled);
        change('#setNotificationSound', false);
        await wait(async () => (await window.renglon.settings.getNotification()).sound === false);
        checks.push('Resumen, silencio y sonido persistidos');
        click('#createBackup');
        await wait(() => !$('#createBackup').disabled);
        assert((await window.renglon.backup.list()).copies.some((copy) => copy.name.includes('-manual-')), 'Falta copia manual');
        click('#showBackups');
        await wait(() => !$('#restoreBackup').disabled);
        assert($('#backupPreview').textContent.includes('1 elementos'), 'Vista previa incorrecta');
        click('#restoreBackup');
        await wait(() => !$('#backupDialog').open);
        checks.push('Crear, previsualizar y restaurar copia');
        await $('#exportDataBtn').onclick();
        await $('#importDataBtn').onclick();
        assert((await window.renglon.load()).things.length === 1, 'Importación perdió datos');
        checks.push('Exportar e importar agenda');
        await $('#exportDiagnostics').onclick();
        click('#resetSettings');
        await $('#confirmOk').onclick();
        assert((await window.renglon.load()).things.length === 1, 'Restablecer eliminó bloques');
        assert((await window.renglon.load()).settings.defaultMinutes === 60, 'Preferencias no restablecidas');
        checks.push('Diagnóstico y restablecimiento sin pérdida de agenda');
        return { readyMs, checks };
      }.toString()})(${JSON.stringify(benchmark)})`);
      if (errors.length) throw new Error(errors.join('\n'));
      const report = { ...result, launchMs: performance.now() - started, items: things.length, processes: app.getAppMetrics().map(({ type, cpu, memory }) => ({ type, cpu, memory })) };
      console.log(JSON.stringify(report, null, 2));
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
      console.log(`Informe: ${path.join(dir, 'report.json')}`);
      if (!benchmark) fs.writeFileSync(path.join(dir, 'settings.png'), (await win.webContents.capturePage()).toPNG());
      clearTimeout(timeout);
      app.exit(0);
    } catch (error) {
      console.error(error);
      clearTimeout(timeout);
      app.exit(1);
    }
  });
});
import(pathToFileURL(path.join(root, 'main', 'main.js')).href);
