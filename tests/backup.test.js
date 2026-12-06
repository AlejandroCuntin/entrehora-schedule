import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../main/store.js';

test('guardados en cola conservan cambios independientes y una copia diaria reciente', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entrehora-queue-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = new Store(dir);
  store.load();
  await Promise.all([
    store.update((data) => ({ ...data, things: [{ id: 'a', text: 'Primera' }] })),
    store.update((data) => ({ ...data, settings: { ...data.settings, name: 'Nombre' } })),
  ]);
  assert.equal(store.load().things.length, 1);
  assert.equal(store.load().settings.name, 'Nombre');
  const daily = store.listBackups().find(({ name }) => /^renglon-\d{4}-\d{2}-\d{2}\.json$/.test(name));
  assert.equal(store.readBackup(daily.name).settings.name, 'Nombre');
  const manual = await store.createBackup();
  assert.equal(store.readBackup(manual).things.length, 1);
  assert.throws(() => store.readBackup('../renglon.json'));
});

test('una escritura fallida no bloquea la cola ni reemplaza la agenda anterior', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entrehora-failure-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = new Store(dir);
  store.load();
  fs.mkdirSync(`${store.file}.tmp`);
  await assert.rejects(store.update((data) => ({ ...data, things: [{ id: 'a', text: 'No guardada' }] })));
  assert.equal(store.load().things.length, 0);
  fs.rmdirSync(`${store.file}.tmp`);
  await store.update((data) => ({ ...data, things: [{ id: 'b', text: 'Reintento' }] }));
  assert.equal(new Store(dir).load().things[0].id, 'b');
});
