import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../main/store.js';
import { createPersistence } from '../ui/persistence.js';
import { normalizeAgenda } from '../main/agenda-data.js';
import { collectNotifications, createScheduler } from '../main/scheduler.js';

function makeStore(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entrehora-reliability-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = new Store(dir);
  store.load();
  return store;
}

test('un error de lectura no renombra ni sustituye la agenda', (t) => {
  const store = makeStore(t);
  const original = fs.readFileSync(store.file, 'utf8');
  store._data = null;
  const read = fs.readFileSync;
  t.mock.method(fs, 'readFileSync', function (file, ...args) {
    if (file === store.file) throw Object.assign(new Error('ocupado'), { code: 'EACCES' });
    return read.call(this, file, ...args);
  });
  assert.throws(() => store.load(), { code: 'EACCES' });
  assert.equal(read(store.file, 'utf8'), original);
  assert.equal(fs.readdirSync(store.dir).some((name) => name.includes('.roto-')), false);
});

test('las copias manuales respetan el orden de escrituras y no colisionan', async (t) => {
  const store = makeStore(t);
  t.mock.method(Date, 'now', () => 1800000000000);
  const before = store.update((data) => ({ ...data, marker: 'antes' }));
  const first = store.createBackup();
  const second = store.createBackup();
  const after = store.update((data) => ({ ...data, marker: 'después' }));
  await Promise.all([before, after]);
  const names = await Promise.all([first, second]);
  assert.notEqual(names[0], names[1]);
  for (const name of names) assert.equal(store.readBackup(name).marker, 'antes');
  assert.equal(store.load().marker, 'después');
});

test('un fallo de escritura no publica datos ni bloquea actualizaciones posteriores', async (t) => {
  const store = makeStore(t);
  const rename = fs.promises.rename;
  let fail = true;
  t.mock.method(fs.promises, 'rename', async (...args) => {
    if (fail && args[1] === store.file) throw new Error('disco ocupado');
    return rename(...args);
  });
  await assert.rejects(store.update((data) => ({ ...data, marker: 'fallido' })));
  assert.equal(store.load().marker, undefined);
  fail = false;
  await store.update((data) => ({ ...data, marker: 'guardado' }));
  assert.equal(new Store(store.dir).load().marker, 'guardado');
});

test('guardar durante la misma hora actualiza la copia diaria sin volver a enumerar copias', async (t) => {
  const store = makeStore(t);
  await store.update((data) => ({ ...data, marker: 'primero' }));
  const scan = t.mock.method(store, 'backupFiles');
  await store.update((data) => ({ ...data, marker: 'último' }));
  assert.equal(scan.mock.callCount(), 0);
  const daily = fs.readdirSync(store.backupDir).find((name) => /^renglon-\d{4}-\d{2}-\d{2}\.json$/.test(name));
  assert.equal(JSON.parse(fs.readFileSync(path.join(store.backupDir, daily), 'utf8')).marker, 'último');
});

test('los flush concurrentes comparten un fallo y permiten reintento explícito', async () => {
  let attempts = 0;
  const persistence = createPersistence({
    getData: () => ({ text: 'pendiente' }),
    write: async () => ++attempts > 1,
    onStatus() {},
  });
  const first = persistence.save();
  const requests = Array.from({ length: 100 }, () => persistence.flush());
  assert.ok(requests.every((request) => request === first));
  assert.deepEqual(await Promise.all(requests), Array(100).fill(false));
  assert.equal(attempts, 1);
  assert.equal(await persistence.flush(), true);
  assert.equal(attempts, 2);
});

test('la normalización conserva extensiones y migra horarios y enlaces antiguos', () => {
  const data = normalizeAgenda({
    settings: {}, subjects: [], custom: { value: 'conservar' },
    things: [
      { id: 'block', text: 'Bloque', day: '2026-12-07', start: '08:30', extension: 7 },
      { id: 'task', text: 'Tarea', blockId: 'block' },
    ],
  });
  assert.deepEqual(data.custom, { value: 'conservar' });
  assert.equal(data.things[0].start, 510);
  assert.equal(data.things[0].extension, 7);
  assert.equal(data.things[1].blockId, 'block');
});

test('un horario inválido de resumen usa el valor predeterminado y respeta silencio y summaryReady', async () => {
  const { normalizeNotifications } = await import('../ui/settings.js');
  assert.equal(normalizeNotifications({ morningSummary: true, summaryMinutes: -1 }).summaryMinutes, 540);
  const at = +new Date(2026, 11, 7, 1);
  const data = { subjects: [], things: [], notificationSettings: { morningSummary: true, summaryMinutes: -1 } };
  assert.deepEqual(collectNotifications(data, at - 60000, at, { summaryReady: false }), []);
});

test('stop espera el guardado iniciado por una entrega síncrona', async () => {
  let release;
  let persisted = false;
  const at = +new Date(2026, 11, 7, 10);
  const scheduler = createScheduler({
    now: () => at,
    store: {
      load: () => ({ subjects: [], things: [], notificationSettings: { morningSummary: true } }),
      update: () => new Promise((resolve) => { release = () => { persisted = true; resolve(); }; }),
    },
    notify: () => true,
  });
  scheduler.start();
  let stopped = false;
  const stopping = scheduler.stop().then(() => { stopped = true; });
  await new Promise(setImmediate);
  assert.equal(stopped, false);
  release();
  await stopping;
  assert.equal(persisted, true);
});
