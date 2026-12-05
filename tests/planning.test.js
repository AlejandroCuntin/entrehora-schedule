import test from 'node:test';
import assert from 'node:assert/strict';
import { planningContext } from '../ui/planning.js';

const now = new Date(2026, 11, 2, 9);
const day = '2026-12-02';
const tomorrow = '2026-12-03';
const data = (things) => ({ settings: { dayStart: 480, dayEnd: 1080 }, things });

test('descuenta del tiempo libre las horas pasadas, citas, descansos y repeticiones', () => {
  const context = planningContext(data([
    { kind: 'cita', day, start: 600, minutes: 45, ink: true },
    { kind: 'tarea', day: '2026-12-01', start: 660, minutes: 60, repeat: { every: 1, unit: 'day' } },
    { kind: 'hueco', day, start: 720, minutes: 60 },
    { kind: 'hueco', day: tomorrow, start: null },
    { id: 'a', text: 'escribir', kind: 'tarea', minutes: 60 },
  ]), day, 7, now);
  assert.deepEqual(context.days[0].free, [[541, 600], [645, 660], [780, 1080]]);
  assert.deepEqual(context.days[1].free, []);
});

test('distingue la demanda del día de las tareas que siguen en la bandeja general', () => {
  const { days } = planningContext(data([
    { kind: 'tarea', day, minutes: 120 },
    { kind: 'tarea', day, minutes: 90, struck: true },
    { kind: 'tarea', minutes: 60 },
    { kind: 'cita', day, start: 600, minutes: 420 },
    { kind: 'hueco', day, start: 1000, minutes: 50 },
  ]), day, 1, now);
  assert.equal(days[0].demand, 120);
  assert.equal(days[0].available, 89);
});

test('respeta el descanso protegido que viene de la noche anterior', () => {
  const { days } = planningContext(data([
    { kind: 'hueco', day, start: 1320, minutes: 720 },
  ]), tomorrow, 1, now);
  assert.deepEqual(days[0].free, [[600, 1080]]);
});

test('reserva las series sin ancla y une los solapes de una aparición desplazada', () => {
  const { days } = planningContext(data([
    { kind: 'tarea', repeat: { unit: 'weekdays', days: [3] }, start: 600, minutes: 60 },
    { kind: 'cita', day, start: 630, minutes: 60 },
    { kind: 'tarea', repeat: { unit: 'weekdays', days: [3, 4] }, exceptDates: [day], start: 690, minutes: 60 },
  ]), day, 2, now);
  assert.deepEqual(days[0].free, [[541, 600], [690, 1080]]);
  assert.deepEqual(days[1].free, [[480, 690], [750, 1080]]);
});
