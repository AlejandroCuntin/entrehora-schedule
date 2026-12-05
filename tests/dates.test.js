import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOccurrence, occursOn, timedSegments } from '../ui/dates.js';

// Semana de referencia: 2026-04-06 (lun=1) .. 2026-04-12 (dom=0)

test('occursOn soporta repetición weekdays en múltiples días con fecha de inicio', () => {
  const t = { day: '2026-04-06', repeat: { unit: 'weekdays', days: [1, 3, 5] } };
  assert.equal(occursOn(t, '2026-04-06'), true);  // lun
  assert.equal(occursOn(t, '2026-04-07'), false); // mar
  assert.equal(occursOn(t, '2026-04-08'), true);  // mié
  assert.equal(occursOn(t, '2026-04-09'), false); // jue
  assert.equal(occursOn(t, '2026-04-10'), true);  // vie
  assert.equal(occursOn(t, '2026-04-11'), false); // sáb
  assert.equal(occursOn(t, '2026-04-12'), false); // dom
  assert.equal(occursOn(t, '2026-04-13'), true);  // siguiente lun
});

test('occursOn respeta la fecha de inicio t.day para weekdays', () => {
  const t = { day: '2026-04-08', repeat: { unit: 'weekdays', days: [1, 3, 5] } };
  assert.equal(occursOn(t, '2026-04-06'), false); // lun anterior a t.day
  assert.equal(occursOn(t, '2026-04-08'), true);  // mié (t.day)
  assert.equal(occursOn(t, '2026-04-10'), true);  // vie posterior
});

test('occursOn soporta weekdays sin fecha de inicio (t.day nulo o vacío)', () => {
  const tNull = { day: null, repeat: { unit: 'weekdays', days: [0, 2, 6] } };
  const tEmpty = { day: '', repeat: { unit: 'weekdays', days: [0, 2, 6] } };
  for (const t of [tNull, tEmpty]) {
    assert.equal(occursOn(t, '2026-04-05'), true);  // dom
    assert.equal(occursOn(t, '2026-04-06'), false); // lun
    assert.equal(occursOn(t, '2026-04-07'), true);  // mar
    assert.equal(occursOn(t, '2026-04-11'), true);  // sáb
  }
});

test('occursOn devuelve false para weekdays con days vacío o inválido', () => {
  assert.equal(occursOn({ day: '2026-04-06', repeat: { unit: 'weekdays', days: [] } }, '2026-04-06'), false);
  assert.equal(occursOn({ day: null, repeat: { unit: 'weekdays', days: null } }, '2026-04-06'), false);
});

test('occursOn mantiene compatibilidad con repeticiones day, week y sin repetición', () => {
  const single = { day: '2026-04-06' };
  assert.equal(occursOn(single, '2026-04-06'), true);
  assert.equal(occursOn(single, '2026-04-07'), false);
  assert.equal(occursOn({ day: null }, '2026-04-06'), false);

  const every2Days = { day: '2026-04-06', repeat: { unit: 'day', every: 2 } };
  assert.equal(occursOn(every2Days, '2026-04-05'), false);
  assert.equal(occursOn(every2Days, '2026-04-06'), true);
  assert.equal(occursOn(every2Days, '2026-04-07'), false);
  assert.equal(occursOn(every2Days, '2026-04-08'), true);

  const every2Weeks = { day: '2026-04-06', repeat: { unit: 'week', every: 2 } };
  assert.equal(occursOn(every2Weeks, '2026-03-23'), false);
  assert.equal(occursOn(every2Weeks, '2026-04-06'), true);
  assert.equal(occursOn(every2Weeks, '2026-04-13'), false);
  assert.equal(occursOn(every2Weeks, '2026-04-20'), true);
});

test('una fecha omitida se puede recuperar sin recuperar las apariciones desplazadas', () => {
  const series = {
    day: '2026-04-06', start: 1320, minutes: 180, repeat: { unit: 'weekdays', days: [2, 4, 5] },
    skippedDates: ['2026-04-10'], exceptDates: ['2026-04-09'],
  };
  assert.equal(occursOn(series, '2026-04-07'), true);
  assert.equal(nextOccurrence(series, '2026-04-09'), '2026-04-14');
  assert.deepEqual(timedSegments(series, '2026-04-11'), []);
  const restored = { ...series, skippedDates: [] };
  assert.equal(nextOccurrence(restored, '2026-04-09'), '2026-04-10');
  assert.deepEqual(timedSegments(restored, '2026-04-11'), [{ occurrenceDay: '2026-04-10', from: 0, to: 60 }]);
});
