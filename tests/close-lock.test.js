import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('una respuesta de cierre caducada no desbloquea el siguiente intento', async () => {
  const source = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
  const locks = source.slice(source.indexOf('let agendaOperation ='), source.indexOf("document.addEventListener('keydown'"));
  const registration = source.slice(source.indexOf('  window.renglon.onPrepareClose('), source.indexOf("  $('#retrySave').onclick"));
  const pending = [];
  let prepare;
  let cancel;
  const document = { body: { inert: false }, querySelectorAll: () => [] };
  vm.runInNewContext(`${locks}\n${registration}`, {
    document,
    flushNoteSave() {},
    syncClient: null,
    window: { renglon: {
      onPrepareClose: (callback) => { prepare = callback; },
      onCloseCanceled: (callback) => { cancel = callback; },
    } },
    persistence: { flush: () => new Promise((resolve) => pending.push(resolve)) },
  });
  const first = prepare();
  await new Promise(setImmediate);
  cancel();
  assert.equal(document.body.inert, false);
  const second = prepare();
  await new Promise(setImmediate);
  assert.equal(document.body.inert, true);
  pending[0](false);
  assert.equal(await first, false);
  assert.equal(document.body.inert, true);
  pending[1](true);
  assert.equal(await second, true);
  assert.equal(document.body.inert, true);
  cancel();
  assert.equal(document.body.inert, false);
});

test('un redimensionado iniciado antes del bloqueo no escribe tras restaurar o cerrar', () => {
  const source = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
  const locks = source.slice(source.indexOf('let agendaOperation ='), source.indexOf("document.addEventListener('keydown'"));
  const resizeStart = source.indexOf('function startResize(');
  const resize = source.slice(resizeStart, source.indexOf('\n}', resizeStart) + 2);
  const listeners = new Map();
  const writes = [];
  const context = vm.createContext({
    document: { body: {}, querySelectorAll: () => [] },
    window: {
      addEventListener: (name, callback) => listeners.set(name, callback),
      removeEventListener: (name) => listeners.delete(name),
    },
    data: { settings: { dayStart: 0, dayEnd: 1440, snapMinutes: 15 } },
    dragging: false,
    span: () => 1440,
    render() {},
    changeOccurrence: (...args) => writes.push(args),
    card: {
      closest: () => ({ getBoundingClientRect: () => ({ top: 0, height: 1440 }), clientHeight: 1440 }),
      style: {}, dataset: { day: '2026-12-06' }, querySelector: () => null,
    },
  });
  vm.runInContext(`${locks}\n${resize}\nstartResize({ pointerId: 1 }, card, { start: 60, minutes: 60 });`, context);
  listeners.get('pointermove')({ pointerId: 1, clientY: 180 });
  vm.runInContext('lockInterface()();', context);
  listeners.get('pointerup')({ pointerId: 1, type: 'pointerup' });
  assert.equal(writes.length, 0);
  assert.equal(listeners.size, 0);
  assert.equal(context.dragging, false);
});
