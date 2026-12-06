import test from 'node:test';
import assert from 'node:assert/strict';
import { groupPendingTasksByBlock } from '../ui/tasks-view.js';

test('agrupa tareas pendientes por bloque en una pasada y excluye elementos sueltos o completados', () => {
  const items = [
    { id: 'a', blockId: 'one' },
    { id: 'b', blockId: 'one' },
    { id: 'done', blockId: 'one', struck: true },
    { id: 'other', blockId: 'two' },
    { id: 'loose', blockId: null },
  ];
  const groups = groupPendingTasksByBlock(items);
  assert.deepEqual(groups.get('one').map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(groups.get('two').map(({ id }) => id), ['other']);
  assert.equal(groups.has(null), false);
  assert.equal(groups.has('missing'), false);
});
