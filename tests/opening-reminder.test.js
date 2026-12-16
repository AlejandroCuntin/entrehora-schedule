import test from 'node:test';
import assert from 'node:assert/strict';
import { openingPending } from '../ui/opening-reminder.js';

test('avisa de devoluciones y exámenes pendientes, incluida la forma imperativa', () => {
  const pending = openingPending([
    { kind: 'examen', text: 'Parcial', day: '2026-12-03' },
    { kind: 'tarea', text: 'Devuelve el libro' },
    { kind: 'tarea', text: 'Devolver la cámara', struck: true },
    { kind: 'tarea', text: 'Ir a comprar' },
  ], '2026-12-02');
  assert.deepEqual(pending.map(({ text }) => text), ['Devuelve el libro', 'Parcial']);
});

test('omite una aparición completada hoy y avanza una devolución semanal ya hecha', () => {
  const today = '2026-12-02';
  const pending = openingPending([
    { text: 'Devolver el portátil', day: today, repeat: { every: 1, unit: 'day' }, doneDates: [today] },
    { text: 'Devolución del equipo', day: '2026-12-01', repeat: { every: 1, unit: 'week' }, doneDates: ['2026-12-01'] },
  ], today);
  assert.deepEqual(pending.map(({ date }) => date), ['2026-12-08']);
});

test('elige un día real de una serie aunque la primera aparición esté desplazada', () => {
  const pending = openingPending([{
    text: 'Examen de los lunes', kind: 'examen', day: '2026-12-03',
    repeat: { unit: 'weekdays', days: [1] }, exceptDates: ['2026-12-07'],
  }], '2026-12-03');
  assert.equal(pending[0].date, '2026-12-14');
});


test('muestra solo exámenes dentro de los próximos 20 días', () => {
  const pending = openingPending([
    { id: 'near', text: 'Examen cercano', kind: 'examen', day: '2026-12-22' },
    { id: 'edge', text: 'Examen día 20', kind: 'examen', day: '2026-12-31' },
    { id: 'far', text: 'Examen lejano', kind: 'examen', day: '2027-01-01' },
  ], '2026-12-11');
  assert.deepEqual(pending.map(({ id }) => id), ['near', 'edge']);
});

test('incluye tareas pendientes con fecha límite dentro del horizonte o vencidas', () => {
  const pending = openingPending([
    { id: 'overdue', text: 'Entregar beca', kind: 'tarea', dueDate: '2026-12-15' },
    { id: 'soon', text: 'Rellenar Erasmus', kind: 'tarea', dueDate: '2026-12-20' },
    { id: 'far', text: 'Tarea lejana', kind: 'tarea', dueDate: '2027-02-01' },
    { id: 'done', text: 'Ya hecha', kind: 'tarea', dueDate: '2026-12-17', struck: true },
  ], '2026-12-16');
  assert.deepEqual(pending.map(({ id }) => id), ['overdue', 'soon']);
  assert.equal(pending[0].hasDueDate, true);
  assert.equal(pending[1].date, '2026-12-20');
});

test('respeta el horizonte personalizado de días (upcomingDays) para exámenes y fechas límite', () => {
  const items = [
    { id: 'dec', text: 'Examen diciembre', kind: 'examen', day: '2026-12-22' },
    { id: 'jan', text: 'Examen enero', kind: 'examen', day: '2027-01-18' },
    { id: 'feb', text: 'Entrega febrero', kind: 'tarea', dueDate: '2027-02-10' },
  ];
  assert.deepEqual(openingPending(items, '2026-12-16', 20).map(({ id }) => id), ['dec']);
  assert.deepEqual(openingPending(items, '2026-12-16', 45).map(({ id }) => id), ['dec', 'jan']);
  assert.deepEqual(openingPending(items, '2026-12-16', 90).map(({ id }) => id), ['dec', 'jan', 'feb']);
});
