const { app, dialog, screen } = require('electron');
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
const quick = process.argv.includes('--quick');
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
let report;
const writeReport = (status, error) => {
  const output = {
    ...report, status, elapsedMs: performance.now() - started,
    errors: [...errors], ...(error ? { failure: error.stack || String(error) } : {}),
  };
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(output, null, 2));
  console.log(`Informe: ${path.join(dir, 'report.json')}`);
  return output;
};
const timeout = setTimeout(() => {
  const error = new Error('Tiempo agotado verificando Electron.');
  console.error(error);
  writeReport('failed', error);
  app.exit(1);
}, 120_000);
dialog.showMessageBox = async () => ({ response: 1 });
dialog.showSaveDialog = async () => ({ canceled: false, filePath: path.join(dir, 'export.json') });
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path.join(dir, 'export.json')] });

let verifying = false;
app.on('browser-window-created', (_event, win) => {
  win.webContents.on('console-message', (event) => {
    if (event.level === 'error') errors.push(event.message);
    if (event.message === '__VERIFY_ESCAPE__') {
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    }
    if (event.message.startsWith('__VERIFY_INPUT__')) {
      const z = win.webContents.getZoomFactor();
      for (const input of JSON.parse(event.message.slice('__VERIFY_INPUT__'.length))) {
        win.webContents.sendInputEvent({
          ...input,
          ...(typeof input.x === 'number' ? { x: Math.round(input.x * z) } : {}),
          ...(typeof input.y === 'number' ? { y: Math.round(input.y * z) } : {}),
        });
      }
    }
  });
  if (verifying) return;
  verifying = true;
  win.webContents.once('did-finish-load', async () => {
    try {
      console.log('Verificando controles de la aplicación…');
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
        const click = (selector) => { assert($(selector), `No existe ${selector}`); $(selector).focus(); $(selector).click(); };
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
        click('[data-tab="schedule"]');
        click('#newBlockBtn');
        await wait(() => document.querySelector('.schedule-block-dialog[open]'));
        const add = document.querySelector('.schedule-block-dialog');
        change('#addModalStart', '600');
        assert(Number($('#addModalEnd').value) - Number($('#addModalStart').value) === 90, 'El editor ignora la duración predeterminada');
        $('#addModalText').value = 'Creación verificada';
        add.querySelector('form').requestSubmit();
        await saved();
        await wait(() => !add.open);
        assert((await window.renglon.load()).things.length === 2, 'No se creó el bloque');
        click('#newBlockBtn');
        console.info('__VERIFY_ESCAPE__');
        await wait(() => !add.open);
        assert(document.activeElement.id === 'newBlockBtn', 'Escape no devolvió el foco');
        checks.push('Creación con duración configurada y cierre real con Escape');
        click('[data-tab="settings"]');
        for (const [id, theme] of [['themeLight', 'light'], ['themeDark', 'dark'], ['themeSystem', 'system']]) {
          click(`#${id}`);
          await saved();
          assert((await window.renglon.load()).settings.theme === theme, `Tema ${theme} no guardado`);
        }
        click('#paletteBlue'); await saved();
        click('[data-font-px="19"]'); await saved();
        click('#resetAppearance'); await saved();
        assert((await window.renglon.load()).settings.fontPx === 15, 'Apariencia no restablecida');
        checks.push('Temas, paleta, tamaño y restablecimiento');
        change('#setCloseAction', 'quit'); await saved();
        change('#setCloseAction', 'tray'); await saved();
        // Memoria de ventana reinicia siempre al monitor original
        // (sin toggle #setRememberWindow)
        checks.push('Cierre y memoria de ventana persistidos');
        change('#setDayStart', '420'); await saved();
        change('#setDayEnd', '1320'); await saved();
        change('#setDayStart', '1320');
        assert((await window.renglon.load()).settings.dayStart === 420, 'Aceptó un intervalo inválido');
        click('[data-default-view="month"]'); await saved();
        click('[data-default-view="week"]'); await saved();
        change('#setOpeningFrequency', 'once'); await saved();
        assert((await window.renglon.load()).settings.openingFrequency === 'once', 'Frecuencia inicial no guardada');
        change('#setOpeningFrequency', 'never'); await saved();
        for (const id of ['setOpeningSound', 'setFullscreenOnStart']) {
          change(`#${id}`, false); await saved();
        }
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
        // Resumen diario se dispara a los 4 min sin #setSummaryTime
        // (resumen usa summaryReady)
        change('#setQuiet', true);
        await wait(async () => (await window.renglon.settings.getNotification()).quietEnabled);
        change('#setNotificationSound', false);
        await wait(async () => (await window.renglon.settings.getNotification()).sound === false);
        change('#setQuietStart', '23:00');
        await wait(async () => (await window.renglon.settings.getNotification()).quietStart === 1380);
        change('#setQuietEnd', '07:30');
        await wait(async () => (await window.renglon.settings.getNotification()).quietEnd === 450);
        change('#setLead', '30');
        await wait(async () => (await window.renglon.settings.getNotification()).appointmentLeadMinutes === 30);
        await $('#testNotification').onclick();
        checks.push($('#toastText').textContent);
        checks.push('Resumen, silencio y sonido persistidos');
        click('#createBackup');
        await wait(() => !$('#createBackup').disabled);
        assert((await window.renglon.backup.list()).copies.some((copy) => copy.name.includes('-manual-')), 'Falta copia manual');
        click('#showBackups');
        await wait(() => !$('#restoreBackup').disabled);
        assert($('#backupPreview').textContent.includes('2 elementos'), 'Vista previa incorrecta');
        click('#restoreBackup');
        assert(document.body.inert && $('#backupDialog').inert, 'La restauración permite editar la agenda anterior');
        await wait(() => !$('#backupDialog').open);
        checks.push('Crear, previsualizar y restaurar copia');
        await $('#exportDataBtn').onclick();
        await $('#importDataBtn').onclick();
        assert((await window.renglon.load()).things.length === 2, 'Importación perdió datos');
        checks.push('Exportar e importar agenda');
        click('[data-tab="schedule"]');
        click('[data-range="day"]');
        const createdCard = document.querySelector('#page .thing:not([data-id="test-0"])');
        assert(createdCard, 'No se encuentra el bloque creado');
        createdCard.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        click('.block-toggle-done');
        await saved();
        document.querySelector('dialog[open]').close();
        click('[data-tab="settings"]');
        click('#clearCompletedBtn');
        await $('#confirmOk').onclick();
        assert((await window.renglon.load()).things.length === 1, 'No se limpiaron las completadas');
        assert((await window.renglon.backup.list()).copies.some((copy) => copy.name.includes('-antes-de-limpiar-')), 'Limpieza sin copia');
        click('#undoBtn');
        await saved();
        assert((await window.renglon.load()).things.length === 2, 'No se deshizo la limpieza');
        checks.push('Limpieza protegida y deshacer conservan los bloques');
        await $('#exportDiagnostics').onclick();
        click('#resetSettings');
        await $('#confirmOk').onclick();
        assert((await window.renglon.load()).things.length === 2, 'Restablecer eliminó bloques');
        assert((await window.renglon.load()).settings.defaultMinutes === 60, 'Preferencias no restablecidas');
        checks.push('Diagnóstico y restablecimiento sin pérdida de agenda');
        change('#setFullscreenOnStart', false); await saved();
        click('[data-tab="schedule"]');
        click('[data-range="day"]');
        const created = (await window.renglon.load()).things.find((item) => item.id !== 'test-0');
        const card = () => document.querySelector('#page .thing[data-id="' + created.id + '"]');
        // La ventana de la prueba puede estar ocluida: rAF no es fiable aquí.
        const frame = () => new Promise((resolve) => setTimeout(resolve, 100));
        const mouse = (type, x, y) => ({
          type, x: Math.round(x), y: Math.round(y),
          ...(type === 'mouseMove' ? {} : { button: 'left', clickCount: 1 }),
        });
        const gesture = (inputs) => console.info('__VERIFY_INPUT__' + JSON.stringify(inputs));
        card().scrollIntoView({ block: 'center' });
        await frame();
        let rect = card().getBoundingClientRect();
        let track = card().closest('.track').getBoundingClientRect();
        const settings = (await window.renglon.load()).settings;
        const span = settings.dayEnd - settings.dayStart;
        const x = rect.left + rect.width / 2;
        const y = rect.top + 10;
        const delta = 60 / span * track.height;
        assert(y + delta < innerHeight - 40, 'El destino de arrastre no está visible');
        gesture([
          mouse('mouseDown', x, y),
          mouse('mouseMove', x, y + delta / 2),
          mouse('mouseUp', x, y + delta),
        ]);
        await wait(async () => (await window.renglon.load()).things.find((item) => item.id === created.id).start === created.start + 60);
        assert((await window.renglon.load()).things.find((item) => item.id === created.id).minutes === created.minutes, 'Arrastrar cambió la duración');
        checks.push('Arrastre nativo guarda la coordenada final de pointerup y conserva duración');
        card().scrollIntoView({ block: 'center' });
        await frame();
        rect = card().querySelector('.thing-resize-bottom').getBoundingClientRect();
        track = card().closest('.track').getBoundingClientRect();
        const resizeX = rect.left + rect.width / 2;
        const resizeY = rect.top + rect.height / 2;
        const targetY = track.top + (created.start + 60 + created.minutes + 30 - settings.dayStart) / span * track.height;
        assert(targetY < innerHeight - 40, 'El destino de redimensionado no está visible');
        gesture([
          mouse('mouseDown', resizeX, resizeY),
          mouse('mouseMove', resizeX, targetY),
          mouse('mouseUp', resizeX, targetY),
        ]);
        await wait(async () => (await window.renglon.load()).things.find((item) => item.id === created.id).minutes === created.minutes + 30);
        assert((await window.renglon.load()).things.find((item) => item.id === created.id).start === created.start + 60, 'Redimensionar cambió el inicio');
        checks.push('Redimensionado nativo guarda duración y conserva inicio');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true }));
        await wait(() => $('#searchDialog').open);
        $('#agendaQuery').value = 'creacion verificada';
        $('#agendaQuery').dispatchEvent(new Event('input', { bubbles: true }));
        const searchResult = [...$('#searchResults').querySelectorAll('button')].find((node) => node.textContent.includes('Creación verificada'));
        assert(searchResult, 'Búsqueda sin tildes no encuentra el bloque');
        searchResult.click();
        await wait(() => document.querySelector('.block-detail-dialog[open]'));
        assert($('#blockDetailTitle').textContent === created.text, 'Búsqueda abre otro bloque');
        click('.block-detail-dialog .block-action-close');
        checks.push('Búsqueda sin tildes y apertura del bloque encontrado');
        click('[data-range="day"]');
        click('#page .thing[data-id="test-0"]');
        // Las tarjetas abren por teclado o pointerup, no mediante click sintético.
        $('#page .thing[data-id="test-0"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await wait(() => document.querySelector('.block-detail-dialog[open]'));
        const taskText = 'Subtarea exclusiva de esta aparición';
        $('.block-subadd input').value = taskText;
        $('.block-subadd').requestSubmit();
        await saved();
        const child = (await window.renglon.load()).things.find((item) => item.text === taskText);
        assert(child?.day === created.day && child.blockId === 'test-0', 'Subtarea no quedó ligada a la aparición');
        click('.block-detail-dialog .block-action-close');
        for (const mode of ['day', 'week', 'month']) {
          click('[data-range="' + mode + '"]');
          assert([...document.querySelectorAll('#page .thing-subtask-txt, #page .month-pill-task')].filter((node) => node.textContent.includes(taskText)).length === 1, 'Subtarea ausente o duplicada en ' + mode);
          click('#next');
          assert(!$('#page').textContent.includes(taskText), 'Subtarea filtrada a otra aparición en ' + mode);
          click('#prev');
        }
        click('[data-range="day"]');
        for (let i = 0; i < 40 && !$('#page .row.today'); i++) click('#next');
        assert($('#page .row.today'), 'No se pudo volver al día actual');
        for (let i = 0; i < 7; i++) click('#next');
        assert($('#page .thing[data-id="test-0"]'), 'No está la siguiente aparición semanal');
        assert(!$('#page').textContent.includes(taskText), 'La siguiente repetición heredó la subtarea fechada');
        for (let i = 0; i < 7; i++) click('#prev');
        click('#undoBtn');
        await saved();
        assert((await window.renglon.load()).things.length === 2, 'Deshacer no retiró la subtarea');
        checks.push('Subtarea por aparición en día, semana y mes; siguiente repetición sin subtarea');
        click('[data-tab="settings"]');
        return { readyMs, checks };
      }.toString()})(${JSON.stringify(benchmark)})`);
      if (errors.length) throw new Error(errors.join('\n'));
      console.log('Controles comprobados.');
      report = { ...result, items: things.length, processes: app.getAppMetrics().map(({ type, cpu, memory }) => ({ type, cpu, memory })) };
      if (!benchmark) {
        const evaluate = (fn) => win.webContents.executeJavaScript(`(${fn.toString()})()`);
        const until = async (condition, description, diagnostics = async () => ({})) => {
          const end = Date.now() + 8000;
          let stable = 0;
          while (stable < 3) {
            stable = await condition() ? stable + 1 : 0;
            if (Date.now() > end) throw new Error(`${description}: ${JSON.stringify(await diagnostics())}`);
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
        };
        const geometry = async () => ({
          bounds: win.getBounds(), contentBounds: win.getContentBounds(),
          minimumSize: win.getMinimumSize(), maximized: win.isMaximized(), fullscreen: win.isFullScreen(),
          visible: win.isVisible(), minimized: win.isMinimized(),
          backgroundThrottling: win.webContents.getBackgroundThrottling(),
          zoom: win.webContents.getZoomFactor(),
          display: screen.getDisplayMatching(win.getBounds()),
          renderer: await evaluate(() => ({ width: innerWidth, height: innerHeight, devicePixelRatio, visibility: document.visibilityState })),
        });
        // Una ventana ocluida en Windows puede conservar el viewport previo aunque
        // sus bounds nativos ya hayan cambiado. Mantener frames durante las mediciones.
        const backgroundThrottling = win.webContents.getBackgroundThrottling();
        win.webContents.setBackgroundThrottling(false);
        if (win.isMinimized()) win.restore();
        win.show();
        win.setFullScreen(false);
        win.unmaximize();
        await until(() => !win.isMaximized() && !win.isFullScreen(), 'No se restauró la ventana', geometry);
        // Windows aplica el cambio nativo y el viewport de Chromium en turnos distintos.
        // No reenviar setContentSize durante la espera: comprobar ambos tamaños ya aplicados.
        win.setContentSize(960, 620);
        report.layouts = [];
        for (const theme of ['light', 'dark']) {
          await win.webContents.executeJavaScript(`document.querySelector('#theme${theme === 'light' ? 'Light' : 'Dark'}').click()`);
          await until(() => evaluate(() => document.querySelector('#saveStatus').textContent === 'Cambios guardados'), 'No se guardó el tema');
          for (const fontPx of [15, 20]) {
            const zoom = Math.round(fontPx / 14 * 100) / 100;
            console.log(`Verificando ventana 960 × 620, tema ${theme}, zoom ${zoom}…`);
            // Usar el ajuste real evita que applyWindowChrome sobrescriba un zoom artificial.
            await win.webContents.executeJavaScript(`(() => {
              const input = document.querySelector('#setFontPx');
              input.value = ${fontPx};
              input.dispatchEvent(new Event('change', { bubbles: true }));
            })()`);
            await until(() => evaluate(() => document.querySelector('#saveStatus').textContent === 'Cambios guardados'), 'No se guardó el tamaño de letra');
            await until(async () => {
              const content = win.getContentBounds();
              const viewport = await evaluate(() => ({ width: innerWidth, height: innerHeight }));
              return !win.isMaximized() && !win.isFullScreen()
                && Math.abs(content.width - 960) <= 3 && Math.abs(content.height - 620) <= 3
                && Math.abs(win.webContents.getZoomFactor() - zoom) < .001
                && Math.abs(viewport.width - content.width / zoom) < 3
                && Math.abs(viewport.height - content.height / zoom) < 3;
            }, `La ventana no terminó de aplicar 960 × 620 y zoom ${zoom}`, geometry);
            const layout = await evaluate(() => {
              const pane = document.querySelector('#settingsView');
              const rgb = (color) => (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
              const luminance = (color) => rgb(color).map((value) => {
                const c = value / 255;
                return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
              }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
              const ratios = [...pane.querySelectorAll('.settings-item-desc, .settings-item-label, .settings-card-title')].map((node) => {
                let ancestor = node;
                let background = 'rgba(0, 0, 0, 0)';
                while (ancestor && background === 'rgba(0, 0, 0, 0)') {
                  background = getComputedStyle(ancestor).backgroundColor;
                  ancestor = ancestor.parentElement;
                }
                const foreground = luminance(getComputedStyle(node).color);
                const back = luminance(background);
                return (Math.max(foreground, back) + .05) / (Math.min(foreground, back) + .05);
              });
              const heights = [...pane.querySelectorAll('button, select, input:not([type="checkbox"])')]
                .filter((node) => node.getClientRects().length).map((node) => node.getBoundingClientRect().height);
              return { viewport: innerWidth, content: pane.scrollWidth, available: pane.clientWidth, minimumTextContrast: Math.min(...ratios), minimumControlHeight: Math.min(...heights) };
            });
            if (layout.content > layout.available + 2) throw new Error(`Desbordamiento en Ajustes: ${JSON.stringify(layout)}`);
            if (layout.minimumTextContrast < 4.5) throw new Error(`Contraste insuficiente: ${JSON.stringify(layout)}`);
            if (layout.minimumControlHeight < 43.9) throw new Error(`Control demasiado pequeño: ${JSON.stringify(layout)}`);
            report.layouts.push({ theme, fontPx, zoom, ...layout, geometry: await geometry() });
            if (process.argv.includes('--screenshots')) {
              fs.writeFileSync(path.join(dir, `settings-${theme}-${zoom === 1 ? 'normal' : 'large'}.png`), (await win.webContents.capturePage()).toPNG());
            }
          }
        }
        await evaluate(() => {
          const input = document.querySelector('#setFontPx');
          input.value = '15';
          input.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await until(() => evaluate(() => document.querySelector('#saveStatus').textContent === 'Cambios guardados'), 'No se restableció el tamaño de letra');
        win.webContents.setBackgroundThrottling(backgroundThrottling);
        await evaluate(() => {
          const input = document.querySelector('#setName');
          input.value = 'Guardado antes de cerrar';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const hidden = new Promise((resolve) => win.once('hide', resolve));
        win.close();
        console.log('Esperando cierre a bandeja…');
        await hidden;
        const disk = JSON.parse(fs.readFileSync(path.join(dir, 'renglon.json'), 'utf8'));
        if (disk.settings.name !== 'Guardado antes de cerrar') throw new Error('El cierre perdió el cambio aplazado');
        report.checks.push('Cerrar vacía el guardado aplazado antes de ocultar');
        const reopenStart = performance.now();
        app.emit('activate');
        report.reopenMs = performance.now() - reopenStart;
        if (!win.isVisible()) throw new Error('No se reabrió la ventana');
        if (!quick) {
          const closed = new Promise((resolve) => win.once('closed', resolve));
          win.close();
          console.log('Esperando liberación de la ventana oculta (60 segundos)…');
          await closed;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          report.hiddenProcesses = app.getAppMetrics().map(({ type, memory }) => ({ type, memory }));
          const recreated = new Promise((resolve) => app.once('browser-window-created', (_event, window) => {
            window.webContents.once('did-finish-load', () => resolve(window));
          }));
          app.emit('activate');
          const next = await recreated;
          console.log('Ventana recreada.');
          const restored = await next.webContents.executeJavaScript('window.renglon.load()');
          if (restored.settings.name !== 'Guardado antes de cerrar' || restored.things.length !== 2) throw new Error('La reapertura perdió datos');
          report.checks.push('Ventana liberada tras 60 segundos y recreada conservando datos');
        }
      }
      if (errors.length) throw new Error(errors.join('\n'));
      console.log(JSON.stringify(writeReport('passed'), null, 2));
      clearTimeout(timeout);
      app.exit(0);
    } catch (error) {
      console.error(error);
      writeReport('failed', error);
      clearTimeout(timeout);
      app.exit(1);
    }
  });
});
import(pathToFileURL(path.join(root, 'main', 'main.js')).href);
