import test from 'node:test';
import assert from 'node:assert/strict';
import { applySeriesChange, describeSeriesOptions } from '../ui/series-edit.js';
import { occursOn } from '../ui/dates.js';

test('cambiar «Todos los lunes» en una serie L+J separa solo los lunes al nuevo horario y conserva los jueves', () => {
  const ipo = {
    id: 'ipo',
    text: 'IPO',
    kind: 'tarea',
    day: '2026-12-07', // lunes
    start: 540,        // 09:00
    minutes: 105,      // 1h 45m
    repeat: { unit: 'weekdays', days: [1, 4] },
    exceptDates: ['2026-12-14', '2026-12-17'],
  };
  const data = { things: [ipo] };
  const changes = { day: '2026-12-07', start: 660, minutes: 120 }; // 11:00-13:00

  const opts = describeSeriesOptions(ipo, '2026-12-07', changes);
  assert.equal(opts.showWeekday, true);
  assert.equal(opts.showAll, true);
  assert.equal(opts.weekdayLabel, 'Todos los lunes');

  let seq = 0;
  applySeriesChange(data, ipo, '2026-12-07', changes, 'weekday', () => `new_${++seq}`);

  assert.equal(data.things.length, 2);
  // Serie original conserva solo los jueves a las 09:00
  assert.deepEqual(ipo.repeat.days, [4]);
  assert.equal(ipo.start, 540);
  assert.equal(ipo.minutes, 105);
  assert.deepEqual(ipo.exceptDates, ['2026-12-17']);
  assert.equal(occursOn(ipo, '2026-12-10'), true);  // jueves
  assert.equal(occursOn(ipo, '2026-12-07'), false); // lunes ya no

  // Nueva serie repite todos los lunes de 11:00 a 13:00
  const mondays = data.things[1];
  assert.deepEqual(mondays.repeat, { unit: 'weekdays', days: [1] });
  assert.equal(mondays.start, 660);
  assert.equal(mondays.minutes, 120);
  assert.deepEqual(mondays.exceptDates, ['2026-12-14']);
  assert.equal(occursOn(mondays, '2026-12-07'), true);  // lunes 7
  assert.equal(occursOn(mondays, '2026-12-21'), true);  // lunes 21
  assert.equal(occursOn(mondays, '2026-12-10'), false); // jueves no
});

test('en una serie de un único día de la semana, «Todos los lunes» actualiza la serie directamente sin duplicar', () => {
  const gym = {
    id: 'gym',
    text: 'GYM',
    kind: 'tarea',
    day: '2026-12-07',
    start: 600,
    minutes: 90,
    repeat: { unit: 'weekdays', days: [1] },
  };
  const data = { things: [gym] };
  const changes = { day: '2026-12-09', start: 720, minutes: 120 }; // movido a miércoles 12:00-14:00

  const opts = describeSeriesOptions(gym, '2026-12-07', changes);
  assert.equal(opts.showWeekday, true);
  assert.equal(opts.showAll, false);
  assert.equal(opts.weekdayLabel, 'Todos los lunes → miércoles');

  applySeriesChange(data, gym, '2026-12-07', changes, 'weekday', () => 'unused');
  assert.equal(data.things.length, 1);
  assert.deepEqual(gym.repeat, { unit: 'weekdays', days: [3] });
  assert.equal(gym.start, 720);
  assert.equal(gym.minutes, 120);
});

test('«Toda la serie» aplica la nueva hora y duración directamente a todos los días de la serie', () => {
  const ipo = {
    id: 'ipo',
    text: 'IPO',
    kind: 'tarea',
    day: '2026-12-07',
    start: 540,
    minutes: 105,
    repeat: { unit: 'weekdays', days: [1, 4] },
  };
  const data = { things: [ipo] };
  applySeriesChange(data, ipo, '2026-12-07', { start: 660, minutes: 120 }, 'all', () => 'unused');
  assert.equal(data.things.length, 1);
  assert.deepEqual(ipo.repeat.days, [1, 4]);
  assert.equal(ipo.start, 660);
  assert.equal(ipo.minutes, 120);
});
