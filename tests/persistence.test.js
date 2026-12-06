import test from 'node:test';
import assert from 'node:assert/strict';
import { createPersistence } from '../ui/persistence.js';

test('agrupa escritura aplazada y flush conserva el último cambio', async () => {
  let data = { value: 1 };
  const writes = [];
  const persistence = createPersistence({ getData: () => data, write: async (d) => writes.push(d), onStatus() {} });
  persistence.save({ delayed: true });
  data = { value: 2 };
  persistence.save({ delayed: true });
  assert.equal(await persistence.flush(), true);
  assert.deepEqual(writes, [{ value: 2 }]);
});

test('un fallo permite reintentar sin perder el contenido pendiente', async () => {
  let fail = true;
  const statuses = [];
  const persistence = createPersistence({
    getData: () => ({ value: 3 }),
    write: async () => { if (fail) throw new Error('disco no disponible'); },
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(await persistence.save(), false);
  fail = false;
  assert.equal(await persistence.flush(), true);
  assert.equal(statuses.at(-1), 'saved');
});

test('flush espera los cambios aplazados durante una escritura sin duplicar escrituras en cola', async () => {
  let data = { value: 1 };
  const writes = [];
  const releases = [];
  const persistence = createPersistence({
    getData: () => data,
    write: (snapshot) => {
      writes.push(snapshot);
      return new Promise((resolve) => releases.push(resolve));
    },
    onStatus() {},
  });
  await persistence.save({ delayed: true });
  let finished = false;
  const flushing = persistence.flush().then((result) => {
    finished = true;
    return result;
  });
  await new Promise(setImmediate);
  assert.deepEqual(writes, [{ value: 1 }]);

  data.value = 2;
  await persistence.save({ delayed: true });
  assert.equal(finished, false);
  releases[0](true);
  await new Promise(setImmediate);
  assert.equal(finished, false);
  assert.deepEqual(writes, [{ value: 1 }, { value: 2 }]);

  const queued = persistence.flush();
  releases[1](true);
  assert.equal(await flushing, true);
  assert.equal(await queued, true);
  assert.equal(await persistence.flush(), true);
  assert.equal(writes.length, 2);
});

test('un resultado false conserva la revisión pendiente para reintentar', async () => {
  let fail = true;
  const writes = [];
  const statuses = [];
  const persistence = createPersistence({
    getData: () => ({ value: 4 }),
    write: async (snapshot) => {
      writes.push(snapshot);
      return !fail;
    },
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(await persistence.save(), false);
  assert.equal(statuses.at(-1), 'error');
  fail = false;
  assert.equal(await persistence.flush(), true);
  assert.deepEqual(writes, [{ value: 4 }, { value: 4 }]);
  assert.equal(statuses.at(-1), 'saved');
});
