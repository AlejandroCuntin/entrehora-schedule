import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBackupSettings } from '../ui/backup-settings.js';

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function setup(t, api) {
  const nodes = new Map();
  const node = (selector) => {
    if (!nodes.has(selector)) nodes.set(selector, {
      value: '', options: [], open: false, listeners: {},
      replaceChildren() { this.options = []; this.value = ''; },
      add(option) { this.options.push(option); this.value ||= option.value; },
      showModal() { this.open = true; },
      close() { this.open = false; this.listeners.close?.(); },
      addEventListener(name, callback) { this.listeners[name] = callback; },
    });
    return nodes.get(selector);
  };
  const originals = Object.fromEntries(['window', 'document', 'Option'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  globalThis.window = { renglon: { backup: api } };
  globalThis.document = { querySelector: node };
  globalThis.Option = class { constructor(text, value) { this.text = text; this.value = value; } };
  t.after(() => {
    for (const [key, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  setupBackupSettings({ flush: async () => true, acceptData() {}, toast() {}, runExclusive: (action) => action() });
  return node;
}

const copies = (name) => ({ copies: [{ name, modified: 0 }], folder: 'copias' });

test('reabrir copias invalida la vista previa anterior antes de cargar la lista', async (t) => {
  const oldPreview = deferred();
  const newList = deferred();
  let lists = 0;
  const restored = [];
  const node = setup(t, {
    list: () => ++lists === 1 ? Promise.resolve(copies('antigua')) : newList.promise,
    preview: (name) => name === 'antigua' ? oldPreview.promise : Promise.resolve({ things: 2, subjects: 1 }),
    restore: async (name) => { restored.push(name); return { canceled: true }; },
  });
  const first = node('#showBackups').onclick();
  await new Promise(setImmediate);
  node('#backupDialog').close();
  const second = node('#showBackups').onclick();
  oldPreview.resolve({ things: 1, subjects: 1 });
  await first;
  assert.equal(node('#restoreBackup').disabled, true);
  await node('#restoreBackup').onclick();
  assert.deepEqual(restored, []);
  newList.resolve(copies('nueva'));
  await second;
  await node('#restoreBackup').onclick();
  assert.deepEqual(restored, ['nueva']);
});

test('una lista antigua no se mezcla con la de un diálogo reabierto', async (t) => {
  const oldList = deferred();
  let lists = 0;
  const node = setup(t, {
    list: () => ++lists === 1 ? oldList.promise : Promise.resolve(copies('nueva')),
    preview: async () => ({ things: 2, subjects: 1 }),
  });
  const first = node('#showBackups').onclick();
  node('#backupDialog').close();
  await node('#showBackups').onclick();
  oldList.resolve(copies('antigua'));
  await first;
  assert.deepEqual(node('#backupSelect').options.map((option) => option.value), ['nueva']);
});
