import test from 'node:test';
import assert from 'node:assert/strict';
import { createCalendarIndex } from '../ui/calendar-index.js';
import { occursOn, timedSegments, addDaysYmd } from '../ui/dates.js';
import { agendaContext } from '../ui/agenda-overview.js';

test('el índice conserva apariciones, tramos nocturnos, exclusiones y categorías archivadas', () => {
  const data = {
    subjects: [{ id: 'hidden', active: false }],
    things: [
      { id: 'long', day: '2026-12-01', start: 1380, minutes: 2880 },
      { id: 'repeat', day: '2026-12-01', start: 600, minutes: 60, repeat: { unit: 'day' }, skippedDates: ['2026-12-04'] },
      { id: 'hidden', subject: 'hidden', day: '2026-12-02', start: 600, minutes: 60 },
      { id: 'child', blockId: 'repeat', text: 'Subtarea' },
      { id: 'all', day: '2026-12-03' },
      { id: 'note', kind: 'nota', day: '2026-12-03' },
      { id: 'week', start: 900, minutes: 60, repeat: { unit: 'weekdays', days: [1, 3, 5] } },
    ],
  };
  const index = createCalendarIndex(data);
  const { isArchived } = agendaContext(data);
  const key = ({ thing, occurrenceDay, from }) => `${thing.id}:${occurrenceDay}:${from ?? ''}`;
  for (let i = 0; i < 10; i++) {
    const day = addDaysYmd('2026-12-01', i);
    const expected = data.things.filter((item) => !item.blockId && !['habito', 'nota', 'objetivo'].includes(item.kind) && !isArchived(item))
      .flatMap((thing) => thing.start == null
        ? occursOn(thing, day) ? [{ thing, occurrenceDay: day, from: null }] : []
        : timedSegments(thing, day).map((segment) => ({ thing, ...segment })));
    assert.deepEqual(index.entries(day).map(key).sort(), expected.map(key).sort());
  }
  assert.equal(index.children.get('repeat')[0].id, 'child');
});

test('las subtareas del calendario pertenecen a su aparición también en bloques desplazados y nocturnos', () => {
  const series = { id: 'series', day: '2026-12-01', start: 1380, minutes: 120, repeat: { unit: 'day' } };
  const moved = { id: 'moved', seriesId: 'series', day: '2026-12-05', start: 600, minutes: 60 };
  const data = {
    subjects: [{ id: 'archived', active: false }],
    things: [
      series, moved,
      { id: 'shared', blockId: 'series', day: null },
      { id: 'first', blockId: 'series', day: '2026-12-01' },
      { id: 'second', blockId: 'series', day: '2026-12-02' },
      { id: 'moved-task', blockId: 'series', day: '2026-12-05' },
      { id: 'done', blockId: 'series', day: '2026-12-01', struck: true },
      { id: 'hidden', blockId: 'series', subject: 'archived' },
    ],
  };
  const index = createCalendarIndex(data);
  const ids = (block, day) => index.childrenForDay(block, day).map((item) => item.id);
  assert.deepEqual(ids(series, '2026-12-01'), ['shared', 'first']);
  assert.deepEqual(ids(series, '2026-12-02'), ['shared', 'second']);
  assert.deepEqual(ids(moved, moved.day), ['shared', 'moved-task']);
  const continuation = index.entries('2026-12-02').find((entry) => entry.occurrenceDay === '2026-12-01');
  assert.deepEqual(ids(continuation.thing, continuation.occurrenceDay), ['shared', 'first']);
  assert.deepEqual(ids({ id: 'empty' }, '2026-12-01'), []);
});

test('activeUntil conserva el historial hasta esa fecha y oculta la categoría a partir del día siguiente', () => {
  const data = {
    subjects: [{ id: 'cuatri1', name: 'Sistemas Operativos', active: true, activeUntil: '2026-12-10' }],
    things: [
      { id: 'clase', subject: 'cuatri1', day: '2026-12-01', start: 600, minutes: 90, repeat: { unit: 'day' } },
      { id: 'tarea', blockId: 'clase', subject: 'cuatri1', text: 'Práctica 1' },
    ],
  };
  const index = createCalendarIndex(data);
  assert.equal(index.entries('2026-12-09').length, 1);
  assert.equal(index.entries('2026-12-10').length, 1);
  assert.equal(index.entries('2026-12-11').length, 0);
  assert.equal(index.childrenForDay(data.things[0], '2026-12-10').length, 1);
  assert.equal(index.childrenForDay(data.things[0], '2026-12-11').length, 0);
  assert.equal(agendaContext(data, '2026-12-10').isArchived(data.things[0]), false);
  assert.equal(agendaContext(data, '2026-12-11').isArchived(data.things[0]), true);
});

test('subtareas de un bloque repetido distinguen solo este día, todos los miércoles y toda la serie', () => {
  const gym = { id: 'gym', text: 'GYM', day: '2026-12-07', start: 780, minutes: 90, repeat: { unit: 'weekdays', days: [1, 3, 5] } };
  const data = {
    subjects: [],
    things: [
      gym,
      { id: 'onlyWed9', blockId: 'gym', day: '2026-12-09', repeat: null, text: 'Solo miércoles 9' },
      { id: 'everyWed', blockId: 'gym', day: null, repeat: { unit: 'weekdays', days: [3] }, doneDates: ['2026-12-09'], text: 'Pecho' },
      { id: 'allDays', blockId: 'gym', day: null, repeat: null, text: 'Botella de agua' },
    ],
  };
  const index = createCalendarIndex(data);
  const ids = (day) => index.childrenForDay(gym, day).map((x) => x.id);
  // Lunes 7: solo la de toda la serie
  assert.deepEqual(ids('2026-12-07'), ['allDays']);
  // Miércoles 9: onlyWed9 + allDays (everyWed ya completada ese día concreto)
  assert.deepEqual(ids('2026-12-09'), ['onlyWed9', 'allDays']);
  // Viernes 11: solo la de toda la serie
  assert.deepEqual(ids('2026-12-11'), ['allDays']);
  // Miércoles 16: everyWed vuelve a salir pendiente + allDays (onlyWed9 no)
  assert.deepEqual(ids('2026-12-16'), ['everyWed', 'allDays']);
});

test('repeat.until detiene la repetición del bloque a partir del día siguiente sin ocultar la categoría', () => {
  const clase = {
    id: 'clase',
    text: 'Sistemas Operativos',
    subject: 'so',
    day: '2026-12-07',
    start: 540,
    minutes: 120,
    repeat: { unit: 'weekdays', days: [1, 2], until: '2026-12-15' },
  };
  const estudio = {
    id: 'estudio',
    text: 'Estudiar SO',
    subject: 'so',
    day: '2026-12-21',
    start: 600,
    minutes: 120,
  };
  const data = {
    subjects: [{ id: 'so', name: 'Sistemas Operativos', active: true }],
    things: [clase, estudio],
  };
  const index = createCalendarIndex(data);
  assert.equal(index.entries('2026-12-14').length, 1); // lunes 14 <= 15
  assert.equal(index.entries('2026-12-15').length, 1); // martes 15 <= 15
  assert.equal(index.entries('2026-12-21').map((e) => e.thing.id).join(','), 'estudio'); // lunes 21: clase ya no sale, estudio sí
  assert.equal(index.entries('2026-12-22').length, 0); // martes 22: ya no sale
});
