import test from 'node:test';
import assert from 'node:assert/strict';
import { autoCompletePassedBlocks, isBlockTimePassed } from '../ui/auto-complete.js';

test('autoCompletePassedBlocks marca bloques cuya hora de fin ya pasó y sus subtareas vinculadas', () => {
  const now = new Date(2026, 11, 12, 14, 0, 0); // sáb 12 dic 2026 14:00
  const data = {
    things: [
      { id: 'pastDay', text: 'Bloque de ayer', kind: 'tarea', day: '2026-12-11', start: 600, minutes: 60, struck: false },
      { id: 'passedToday', text: 'Gym', kind: 'tarea', day: '2026-12-12', start: 720, minutes: 90, struck: false }, // 12:00-13:30
      { id: 'subGym', text: 'Espalda', kind: 'tarea', blockId: 'passedToday', struck: false },
      { id: 'ongoing', text: 'Estudio', kind: 'tarea', day: '2026-12-12', start: 810, minutes: 60, struck: false }, // 13:30-14:30
      { id: 'future', text: 'Cena', kind: 'tarea', day: '2026-12-12', start: 1200, minutes: 60, struck: false },
      { id: 'inbox', text: 'Tarea suelta', kind: 'tarea', struck: false },
    ],
  };

  const changed = autoCompletePassedBlocks(data, now);
  assert.equal(changed, true);
  assert.equal(data.things.find((t) => t.id === 'pastDay').struck, true);
  assert.equal(data.things.find((t) => t.id === 'passedToday').struck, true);
  assert.equal(data.things.find((t) => t.id === 'subGym').struck, true);
  assert.equal(data.things.find((t) => t.id === 'ongoing').struck, false);
  assert.equal(data.things.find((t) => t.id === 'future').struck, false);
  assert.equal(data.things.find((t) => t.id === 'inbox').struck, false);
});

test('autoCompletePassedBlocks marca la aparición de hoy en bloques recurrentes y respeta autoSkip manual', () => {
  const now = new Date(2026, 11, 12, 11, 30, 0); // sáb 12 dic 2026 11:30 (dow = 6)
  const data = {
    things: [
      {
        id: 'recPassed',
        text: 'Inglés',
        kind: 'tarea',
        day: '2026-12-05',
        start: 540,
        minutes: 60, // 09:00-10:00
        repeat: { unit: 'weekdays', days: [6] },
        struck: false,
      },
      { id: 'subToday', text: 'Redacción', kind: 'tarea', blockId: 'recPassed', day: '2026-12-12', struck: false },
      {
        id: 'manualSkip',
        text: 'Desmarcado a mano',
        kind: 'tarea',
        day: '2026-12-12',
        start: 540,
        minutes: 60,
        struck: false,
        autoSkip: true,
      },
    ],
  };

  const changed = autoCompletePassedBlocks(data, now);
  assert.equal(changed, true);
  assert.deepEqual(data.things[0].doneDates, ['2026-12-12']);
  assert.equal(data.things[1].struck, true);
  assert.equal(data.things[2].struck, false);
  assert.equal(isBlockTimePassed(data.things[2], '2026-12-12', now), true);
  assert.equal(autoCompletePassedBlocks(data, now), false);
});
