import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const electronMock = 'data:text/javascript,' + encodeURIComponent(`
  import { EventEmitter } from 'node:events';
  export class Notification extends EventEmitter {
    static instances = [];
    static supported = true;
    static fail = false;
    static isSupported() { return this.supported; }
    constructor(options) {
      super();
      this.options = options;
      Notification.instances.push(this);
    }
    show() {
      if (Notification.fail) throw new Error('native failure');
      this.emit('show');
    }
  }
`);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return specifier === 'electron'
      ? { url: electronMock, shortCircuit: true }
      : next(specifier, context);
  },
});
const { createNotifier } = await import('../main/notifications.js');
const { Notification } = await import(electronMock);
hooks.deregister();

test('la notificación abre su destino y libera sus listeners tras el clic', async () => {
  const opened = [];
  const notify = createNotifier({ open: (target) => opened.push(target) });
  assert.equal(await notify({ type: 'reminder', id: 'a', day: '2026-12-07', text: 'Tarea' }), true);
  const toast = Notification.instances.at(-1);
  toast.emit('click');
  toast.emit('click');
  assert.deepEqual(opened, [{ id: 'a', day: '2026-12-07' }]);
  assert.deepEqual(toast.eventNames(), []);
});

test('un fallo nativo libera listeners y devuelve false', async () => {
  Notification.fail = true;
  try {
    const notify = createNotifier({ open() {} });
    assert.equal(await notify({ type: 'test' }), false);
    assert.deepEqual(Notification.instances.at(-1).eventNames(), []);
  } finally {
    Notification.fail = false;
  }
});

test('Windows escapa texto y elimina controles incompatibles con XML', { skip: process.platform !== 'win32' }, async () => {
  const notify = createNotifier({ open() {} });
  assert.equal(await notify({ type: 'reminder', text: 'A\u0000B < C & D' }), true);
  const toast = Notification.instances.at(-1);
  assert.ok(toast.options.toastXml.includes('AB &lt; C &amp; D'));
  assert.equal(toast.options.toastXml.includes('\u0000'), false);
  toast.emit('click');
});
