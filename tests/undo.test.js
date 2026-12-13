import test from 'node:test';
import assert from 'node:assert/strict';
import { recordChanges, undoRecordChanges } from '../ui/undo.js';
import { stampAgendaChanges } from '../ui/sync-merge.js';

test('undoRecordChanges deshace correctamente tras sellar updatedAt con stampAgendaChanges', () => {
  const prevAgenda = {
    things: [{ id: 'b1', text: 'Estudio', start: 600, minutes: 60 }],
    subjects: [],
    notes: [],
    settings: {},
  };
  const nextAgenda = {
    ...prevAgenda,
    things: [{ id: 'b1', text: 'Estudio', start: 600, minutes: 90 }],
  };

  const changes = recordChanges(prevAgenda.things, nextAgenda.things);
  assert.equal(changes.length, 1);

  const stamped = stampAgendaChanges(prevAgenda, nextAgenda, '2026-12-13T16:52:00.000Z');
  assert.equal(stamped.things[0].updatedAt, '2026-12-13T16:52:00.000Z');

  const restored = undoRecordChanges(stamped.things, changes);
  assert.ok(restored, 'Debe permitir deshacer aunque updatedAt haya cambiado al guardar');
  assert.equal(restored[0].minutes, 60);
});
