import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { EventEmitter } from 'node:events';

const source = fs.readFileSync(new URL('../main/main.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));

function harness() {
  const ipcMain = new EventEmitter();
  const app = new EventEmitter();
  const window = new EventEmitter();
  const sent = [];
  let token;
  let locked = false;
  let hidden = 0;
  let releases = 0;
  window.webContents = {
    send(name, value) {
      sent.push(name);
      if (name === 'data:prepareClose') { token = value; locked = true; }
      if (name === 'data:closeCanceled' || name === 'window:reset') locked = false;
    },
  };
  Object.assign(window, {
    isDestroyed: () => false, isVisible: () => true, isMinimized: () => false,
    isFullScreen: () => false, isMaximized: () => false,
    setFullScreen() {}, unmaximize() {}, maximize() {}, setBounds() {},
    show() {}, focus() {}, hide() { hidden++; }, setIcon() {},
  });
  const context = vm.createContext({
    ipcMain, app, window, currentWin: window, setTimeout, clearTimeout,
    LOGIN_ARG: '--renglon-login', SCREENSHOT: false, WINDOWS_ICON: '',
    process: { platform: 'linux' },
    screen: {
      getAllDisplays: () => [{ id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } }],
      getPrimaryDisplay: () => ({ id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } }),
      getCursorScreenPoint: () => ({ x: 100, y: 100 }),
      getDisplayNearestPoint: () => ({ id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } }),
    },
    testStore: { loadRef: () => ({ settings: { closeAction: 'tray', rememberWindow: false } }) },
    scheduleHiddenRelease() { releases++; },
    dialog: { showMessageBox: async () => ({}) },
  });
  vm.runInContext(`
    ${section('let win = null;', '\nfunction mergeWithSchedulerState')}
    win = window; store = testStore; tray = {}; rendererReady = true; windowPainted = true;
    ${section('function showWindow()', '\nfunction windowChromeColors')}
    ${section('function openFromNotification(', '\nfunction ensureWindowsShortcuts')}
    ${section("  app.on('second-instance'", '\n\n  app.whenReady')}
    ${section("  currentWin.on('close',", "\n  currentWin.on('closed'")}
  `, context);
  return {
    context, app, sent,
    close() { window.emit('close', { preventDefault() {} }); },
    complete() { ipcMain.emit('data:closeReady', { sender: window.webContents }, token, true); },
    state: () => ({ locked, hidden, releases }),
  };
}

for (const reopen of ['notification', 'second-instance']) {
  test(`reabrir por ${reopen} durante guardado impide ocultar y libera el renderer al terminar`, async () => {
    const h = harness();
    h.close();
    assert.equal(h.state().locked, true);
    if (reopen === 'notification') vm.runInContext("openFromNotification({ id: 'tarea', day: '2026-12-07' });", h.context);
    else h.app.emit('second-instance', {}, []);
    assert.equal(h.state().locked, true);
    assert.equal(h.sent.includes('data:closeCanceled'), false);
    h.complete();
    await new Promise(setImmediate);
    assert.deepEqual(h.state(), { locked: false, hidden: 0, releases: 0 });
    assert.equal(h.sent.includes('window:reset'), false);
    assert.equal(h.sent.filter((name) => name === 'data:closeCanceled').length, 1);
    if (reopen === 'notification') assert.ok(h.sent.includes('notifications:open'));

    h.close();
    assert.equal(h.state().locked, true);
    h.complete();
    await new Promise(setImmediate);
    assert.deepEqual(h.state(), { locked: false, hidden: 1, releases: 1 });
    assert.equal(h.sent.filter((name) => name === 'window:reset').length, 1);
  });
}

test('importar espera lectura asíncrona antes de validar y pedir confirmación', async () => {
  let handler;
  let release;
  let validated = false;
  let confirmed = false;
  const context = vm.createContext({
    win: {},
    ipcMain: { handle: (_name, callback) => { handler = callback; } },
    fs: {
      readFileSync() { throw new Error('lectura bloqueante'); },
      promises: { readFile: () => new Promise((resolve) => { release = resolve; }) },
    },
    normalizeAgenda(data) { validated = true; return data; },
    dialog: {
      showOpenDialog: async () => ({ filePaths: ['copia.json'] }),
      showMessageBox: async () => { confirmed = true; return { response: 0 }; },
    },
  });
  vm.runInContext(section("    ipcMain.handle('data:import'", "\n    ipcMain.on('notifications:ready'"), context);
  const importing = handler();
  await new Promise(setImmediate);
  assert.equal(validated, false);
  assert.equal(confirmed, false);
  release(JSON.stringify({ things: [], subjects: [] }));
  assert.equal((await importing).canceled, true);
  assert.equal(validated, true);
  assert.equal(confirmed, true);
});
