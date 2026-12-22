import test from 'node:test';
import assert from 'node:assert/strict';
import { createWebRenglonBridge } from '../ui/web-bridge.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('createWebRenglonBridge carga valores por defecto de móvil y persiste cambios en storage', async () => {
  const storage = memoryStorage();
  const bridge = createWebRenglonBridge(storage, { isPhone: true });
  assert.equal(bridge.isWeb, true);

  const initial = await bridge.load();
  assert.equal(initial.settings.defaultView, 'day');
  assert.deepEqual(initial.notes, []);

  initial.notes.push({ id: 'n1', title: 'Películas', content: '- [ ] Dune', color: null, icon: 'movies' });
  assert.equal(await bridge.save(initial), true);

  const reloaded = await bridge.load();
  assert.equal(reloaded.notes.length, 1);
  assert.equal(reloaded.notes[0].title, 'Películas');
});

test('createWebRenglonBridge restablece ajustes y actualiza preferencias de notificación', async () => {
  const storage = memoryStorage();
  const bridge = createWebRenglonBridge(storage, { isPhone: true });
  const data = await bridge.load();
  data.settings.palette = 'blue';
  await bridge.save(data);

  const reset = await bridge.settings.reset();
  assert.equal(reset.settings.palette, 'amber');
  assert.equal(reset.settings.defaultView, 'day');

  const updatedNotif = await bridge.settings.updateNotification({ appointmentLeadMinutes: 10, sound: false });
  assert.equal(updatedNotif.appointmentLeadMinutes, 10);
  assert.equal(updatedNotif.sound, false);
  const readBack = await bridge.settings.getNotification();
  assert.equal(readBack.appointmentLeadMinutes, 10);
});

test('createWebRenglonBridge dispara onOpening una sola vez tras ready()', async () => {
  const storage = memoryStorage();
  const bridge = createWebRenglonBridge(storage, { isPhone: true });
  let count = 0;
  bridge.notifications.onOpening(() => { count += 1; });
  bridge.notifications.ready();
  bridge.notifications.ready();
  await new Promise((r) => setTimeout(r, 220));
  assert.equal(count, 1);
});

test('createWebRenglonBridge migra datos guardados bajo la clave heredada sin perderlos', async () => {
  const map = new Map([['entrehora:web:data:v1', JSON.stringify({ notes: [{ id: 'n1', title: 'Guardada', content: 'ok' }] })]]);
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  const bridge = createWebRenglonBridge(storage, { isPhone: true });
  const loaded = await bridge.load();
  assert.equal(loaded.notes.length, 1);
  assert.equal(loaded.notes[0].title, 'Guardada');
  await bridge.save(loaded);
  assert.equal(map.has('kora:web:data:v1'), true);
  assert.equal(map.has('entrehora:web:data:v1'), false);
});
