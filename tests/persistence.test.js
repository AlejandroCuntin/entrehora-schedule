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
