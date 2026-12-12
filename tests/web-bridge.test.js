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
