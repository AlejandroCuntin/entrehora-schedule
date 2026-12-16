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


test('groupInboxTasksByKind divide la bandeja general en exámenes y normal', async () => {
  const { groupInboxTasksByKind } = await import('../ui/tasks-view.js');
  const grouped = groupInboxTasksByKind([
    { id: 'n1', text: 'Comprar cuaderno', kind: 'tarea' },
    { id: 'e1', text: 'Estudiar parcial', kind: 'examen' },
    { id: 'n2', text: 'Nota suelta', kind: 'nota' },
  ]);
  assert.deepEqual(grouped.exams.map((t) => t.id), ['e1']);
  assert.deepEqual(grouped.normal.map((t) => t.id), ['n1', 'n2']);
});


test('splitBlocksBySchedule separa bloques de hoy y próximos ordenados por fecha y hora', async () => {
  const { splitBlocksBySchedule } = await import('../ui/tasks-view.js');
  const { todayBlocks, upcomingBlocks } = splitBlocksBySchedule([
    { id: 'bLater', text: 'Clase tarde', day: '2026-12-10', start: 960 },
    { id: 'bMorning', text: 'Clase mañana', day: '2026-12-10', start: 540 },
    { id: 'bNextWeek', text: 'Examen lunes', day: '2026-12-14', start: 600 },
    { id: 'bTomorrow', text: 'Tutoría', day: '2026-12-11', start: 720 },
  ], '2026-12-10');
  assert.deepEqual(todayBlocks.map((e) => e.block.id), ['bMorning', 'bLater']);
  assert.deepEqual(upcomingBlocks.map((e) => e.block.id), ['bTomorrow', 'bNextWeek']);
});


test('splitBlocksBySchedule saca de Hoy un bloque recurrente cuya aparición de hoy ya está completada', async () => {
  const { splitBlocksBySchedule } = await import('../ui/tasks-view.js');
  const { todayBlocks, upcomingBlocks } = splitBlocksBySchedule([
    {
      id: 'bRecDone',
      text: 'IPO',
      day: '2026-12-03',
      start: 540,
      repeat: { unit: 'weekdays', days: [4] },
      doneDates: ['2026-12-10'],
    },
  ], '2026-12-10');
  assert.deepEqual(todayBlocks, []);
  assert.equal(upcomingBlocks.length, 1);
  assert.equal(upcomingBlocks[0].nextDay, '2026-12-17');
});


test('splitBlocksBySchedule excluye bloques recurrentes cuyas únicas tareas son de días ya pasados', async () => {
  const { splitBlocksBySchedule } = await import('../ui/tasks-view.js');
  const gym = {
    id: 'gym',
    text: 'GYM',
    day: '2026-12-11',
    start: 825,
    repeat: { unit: 'weekdays', days: [5] },
  };
  const exam = {
    id: 'seg',
    text: 'Seguridad Informática',
    day: '2026-12-22',
    start: 540,
  };
  const linked = new Map([
    ['gym', [{ id: 't1', text: 'Tríceps', blockId: 'gym', day: '2026-12-11', struck: false }]],
    ['seg', [{ id: 't2', text: 'Práctica 2', blockId: 'seg', day: null, struck: false }]],
  ]);
  const { todayBlocks, upcomingBlocks } = splitBlocksBySchedule([gym, exam], '2026-12-12', linked);
  assert.deepEqual(todayBlocks, []);
  assert.deepEqual(upcomingBlocks.map((e) => e.block.id), ['seg']);
  assert.equal(upcomingBlocks[0].nextDay, '2026-12-22');
});

test('splitBlocksBySchedule filtra próximos bloques según horizonDays', async () => {
  const { splitBlocksBySchedule } = await import('../ui/tasks-view.js');
  const blocks = [
    { id: 'decExam', text: 'Seguridad', kind: 'examen', day: '2026-12-22', start: 540 },
    { id: 'janExam', text: 'Sistemas', kind: 'examen', day: '2027-01-18', start: 600 },
  ];
  const r20 = splitBlocksBySchedule(blocks, '2026-12-16', null, { horizonDays: 20 });
  assert.deepEqual(r20.upcomingBlocks.map((e) => e.block.id), ['decExam']);
  const r45 = splitBlocksBySchedule(blocks, '2026-12-16', null, { horizonDays: 45 });
  assert.deepEqual(r45.upcomingBlocks.map((e) => e.block.id), ['decExam', 'janExam']);
});
