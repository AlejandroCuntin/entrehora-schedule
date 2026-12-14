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

test('undoRecordChanges restaura notas borradas y revierte bloques añadidos tras guardar', () => {
  const beforeNotes = [
    { id: 'n1', title: 'Películas', content: 'A' },
    { id: 'n2', title: 'Ideas', content: 'B' },
  ];
  const afterNotes = [{ id: 'n2', title: 'Ideas', content: 'B' }];
  const noteChanges = recordChanges(beforeNotes, afterNotes);
  const restoredNotes = undoRecordChanges(afterNotes, noteChanges);
  assert.deepEqual(restoredNotes.map((n) => n.id), ['n1', 'n2']);

  const prevAgenda = { things: [], subjects: [], notes: [], settings: {} };
  const nextAgenda = {
    ...prevAgenda,
    things: [{ id: 'b2', text: 'Repaso', start: 720, minutes: 45 }],
  };
  const addChanges = recordChanges(prevAgenda.things, nextAgenda.things);
  const stamped = stampAgendaChanges(prevAgenda, nextAgenda, '2026-12-14T23:00:00.000Z');
  const reverted = undoRecordChanges(stamped.things, addChanges);
  assert.deepEqual(reverted, []);
});
