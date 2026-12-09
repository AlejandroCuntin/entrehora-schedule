import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { collectNotifications, createScheduler, SUMMARY_DELAY } from '../main/scheduler.js';
import { Store } from '../main/store.js';

process.env.TZ = 'Europe/Madrid';

const time = (local) => +new Date(local);
const during = (data, start, end, options) => collectNotifications(data, time(start), time(end), options);

test('avisa de las citas en tinta con la antelación elegida, incluso el día anterior', () => {
  const data = {
    notificationSettings: { appointmentLeadMinutes: 30 },
    things: [
      { id: 'a', text: 'Dentista', kind: 'cita', ink: true, day: '2026-12-03', start: '00:15' },
      { id: 'b', text: 'Practicar', kind: 'tarea', day: '2026-12-03', start: 15 },
      { id: 'c', text: 'Otro dentista', kind: 'cita', ink: true, day: '2026-12-03', start: 15, struck: true },
    ],
  };
  const alerts = during(data, '2026-12-02T23:44:55', '2026-12-02T23:45:25');
  assert.deepEqual(alerts.map(({ type, id, day, at }) => ({ type, id, day, at })), [{
    type: 'appointment', id: 'a', day: '2026-12-03', at: time('2026-12-02T23:45'),
  }]);
});

test('avisa de una cita que se acaba de apuntar con menos margen del configurado', () => {
  const data = { things: [{
    id: 'a', text: 'Dentista', kind: 'cita', ink: true, day: '2026-12-02', start: 1020,
    createdAt: new Date('2026-12-02T16:55:01').toISOString(),
  }] };
  const [alert] = during(data, '2026-12-02T16:55:00', '2026-12-02T16:55:25');
  assert.equal(alert.at, time('2026-12-02T16:55:01'));
});

test('no avisa de una aparición desplazada si su serie pertenece a una categoría archivada', () => {
  const data = {
    subjects: [{ id: 'archived', active: false }],
    things: [
      { id: 'series', subject: 'archived', kind: 'cita', ink: true, day: '2026-12-01',
        start: 600, repeat: { unit: 'weekdays', days: [2] } },
      { id: 'moved', seriesId: 'series', kind: 'cita', ink: true, day: '2026-12-02', start: 600 },
    ],
  };
  const alerts = () => during(data, '2026-12-02T09:44', '2026-12-02T09:46');
  assert.deepEqual(alerts(), []);
  data.subjects[0].active = true;
  assert.deepEqual(alerts().map(({ id }) => id), ['moved']);
});

test('revisa notas con fecha y repeticiones sin avisar de apariciones tachadas', () => {
  const data = { things: [
    { id: 'a', text: 'Nota normal', kind: 'nota', remindAt: '2026-12-02T09:00' },
    {
      id: 'b', text: 'Cada dos semanas', kind: 'nota', remindAt: '2026-12-02T08:30',
      repeat: { every: 2, unit: 'week' }, doneDates: ['2026-12-16'],
    },
    {
      id: 'c', text: 'Cada dos días', kind: 'nota',
      createdAt: new Date('2026-12-26T08:00').toISOString(), repeat: { every: 2, unit: 'day' },
    },
    { id: 'd', text: 'Tachada', kind: 'nota', remindAt: '2026-12-02T09:00', repeat: { every: 1, unit: 'day' }, struck: true },
  ] };
  const alerts = during(data, '2026-12-02T08:00', '2026-12-30T09:00');
  assert.deepEqual(alerts.map(({ id, day }) => [id, day]), [
    ['b', '2026-12-02'], ['a', '2026-12-02'], ['c', '2026-12-26'],
    ['c', '2026-12-28'], ['b', '2026-12-30'], ['c', '2026-12-30'],
  ]);
});

test('mantiene la hora local de una nota recurrente al cambiar la hora', () => {
  const data = { things: [{
    id: 'a', text: 'Cada día', kind: 'nota', remindAt: '2026-03-29T02:30', repeat: { every: 1, unit: 'day' },
  }] };
  const alerts = during(data, '2026-03-29T00:00', '2026-03-30T03:00');
  assert.deepEqual(alerts.map(({ at }) => at), [time('2026-03-29T03:30'), time('2026-03-30T02:30')]);
});

test('omite el aviso de la fecha eliminada y vuelve a considerarlo al restaurarla', () => {
  for (const repeat of [{ unit: 'day' }, { unit: 'weekdays', days: [2, 4, 5] }]) {
    const block = { id: 'library', kind: 'tarea', ink: true, day: '2026-12-01',
      start: 600, repeat, skippedDates: ['2026-12-04'] };
    const data = { things: [block] };
    const alerts = () => during(data, '2026-12-04T09:44', '2026-12-04T09:46');
    assert.deepEqual(alerts(), []);
    block.skippedDates = [];
    assert.deepEqual(alerts().map(({ day }) => day), ['2026-12-04']);
  }
});

test('el resumen sale una vez al día con lo pendiente de hoy cuando ya pasó la espera tras iniciar', () => {
  const things = [
    { id: 'a', kind: 'cita', ink: true, day: '2026-12-02', start: 900 },
    { id: 'b', kind: 'tarea', day: '2026-12-02', struck: true },
    { id: 'c', kind: 'hueco', day: '2026-12-02', protected: true },
    { id: 'd', kind: 'tarea', day: '2026-12-01', start: 720, repeat: { every: 1, unit: 'day' } },
    { id: 'e', kind: 'nota', day: null },
  ];
  assert.deepEqual(during({ things }, '2026-12-02T08:59', '2026-12-02T09:01'), []);
  const data = { things, notificationSettings: { morningSummary: true } };
  assert.deepEqual(during(data, '2026-12-02T07:00', '2026-12-02T07:03', { summaryReady: false }), []);
  const summary = during(data, '2026-12-02T07:00', '2026-12-02T07:04', { summaryReady: true }).find((n) => n.type === 'summary');
  assert.ok(summary);
  assert.equal(summary.day, '2026-12-02');
  assert.deepEqual(summary.things.map(({ id }) => id), ['d', 'a']);
  const alreadySent = { ...data, reminderState: { sent: { 'summary:2026-12-02': time('2026-12-02T07:04') } } };
  assert.deepEqual(during(alreadySent, '2026-12-02T07:04', '2026-12-02T17:00').filter((n) => n.type === 'summary'), []);
});

test('el resumen diario espera 4 minutos tras encender y solo sale una vez al día', async (t) => {
  assert.equal(SUMMARY_DELAY, 4 * 60_000);
  let data = {
    things: [{ id: 'a', text: 'Clase', kind: 'tarea', day: '2026-12-02', start: 600 }],
    notificationSettings: { morningSummary: true },
  };
  const store = { load: () => structuredClone(data), save: (next) => { data = next; } };
  const delivered = [];
  let at = time('2026-12-02T08:00:00');
  const scheduler = createScheduler({ store, now: () => at, notify: (notice) => delivered.push(notice) });
  t.after(scheduler.stop);
  scheduler.start();
  assert.equal(delivered.length, 0);

  at = time('2026-12-02T08:03:59');
  scheduler.settingsChanged();
  assert.equal(delivered.length, 0);

  at = time('2026-12-02T08:04:00');
  scheduler.settingsChanged();
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].type, 'summary');
  assert.deepEqual(delivered[0].things.map(({ id }) => id), ['a']);

  at = time('2026-12-02T08:10:00');
  scheduler.settingsChanged();
  assert.equal(delivered.length, 1);
});

test('el resumen espera al final del silencio si se enciende durante el horario de silencio', () => {
  const data = { things: [], notificationSettings: {
    morningSummary: true, quietEnabled: true, quietStart: 1320, quietEnd: 480,
  } };
  assert.deepEqual(during(data, '2026-12-02T06:59', '2026-12-02T07:05'), []);
  assert.equal(during(data, '2026-12-02T07:59', '2026-12-02T08:00')[0].type, 'summary');
});

test('no recupera tras reanudar los avisos que correspondían al horario de silencio', () => {
  const data = {
    things: [{ id: 'quiet', text: 'Aviso nocturno', kind: 'nota', remindAt: '2026-12-02T23:00' }],
    notificationSettings: { quietEnabled: true, quietStart: 1320, quietEnd: 480 },
  };
  assert.deepEqual(during(data, '2026-12-02T21:00', '2026-12-03T09:00', { catchUp: true }), []);
});

test('salir espera la entrega en curso y guarda su estado antes de resolver', async () => {
  let data = { things: [{ id: 'a', text: 'Nota', kind: 'nota', remindAt: '2026-12-02T10:00' }] };
  let deliver;
  const scheduler = createScheduler({
    now: () => time('2026-12-02T10:00'),
    store: { load: () => structuredClone(data), save: (value) => { data = value; } },
    notify: () => new Promise((resolve) => { deliver = resolve; }),
  });
  scheduler.start();
  const stopped = scheduler.stop();
  deliver(true);
  await stopped;
  assert.equal(Object.keys(data.reminderState.sent).length, 1);
});

test('agrupa lo perdido tras reiniciar y guarda el punto de control sin repetir avisos', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'renglon-scheduler-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = new Store(dir);
  store.save({ ...store.load(), things: [
    { id: 'a', text: 'Nota A', kind: 'nota', remindAt: '2026-12-02T09:00' },
    { id: 'b', text: 'Nota B', kind: 'nota', remindAt: '2026-12-02T10:00', repeat: { every: 1, unit: 'day' } },
    { id: 'c', text: 'Nota C', kind: 'nota', remindAt: '2026-12-01T10:00' },
  ] });
  const delivered = [];
  let at = time('2026-12-02T08:00');
  const run = async () => {
    const scheduler = createScheduler({ store: new Store(dir), now: () => at, notify: (notice) => delivered.push(notice) });
    scheduler.start();
    await scheduler.stop();
  };
  await run();
  assert.deepEqual(delivered, []);
  at = time('2026-12-04T08:00');
  await run();
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].type, 'missed');
  assert.deepEqual(delivered[0].alerts.map(({ id, day }) => [id, day]), [
    ['a', '2026-12-02'], ['b', '2026-12-02'], ['b', '2026-12-03'],
  ]);
  at += 1000;
  await run();
  assert.equal(delivered.length, 1);
  assert.equal(store.load().reminderState.lastCheckedAt, at);
});

test('un cambio de antelación no vuelve a avisar de la misma cita después de reanudar', (t) => {
  let data = {
    things: [{ id: 'a', kind: 'cita', ink: true, day: '2026-12-02', start: 900 }],
    notificationSettings: { appointmentLeadMinutes: 30 },
  };
  const store = { load: () => data, save: (next) => { data = next; } };
  const delivered = [];
  let at = time('2026-12-02T14:30:10');
  const scheduler = createScheduler({ store, now: () => at, notify: (notice) => delivered.push(notice) });
  t.after(scheduler.stop);
  scheduler.start();
  assert.equal(delivered.length, 1);

  data.notificationSettings.appointmentLeadMinutes = 0;
  at = time('2026-12-02T15:00:10');
  scheduler.resume();
  assert.equal(delivered.length, 1);

  data.things[0].start = 930;
  at = time('2026-12-02T15:30:10');
  scheduler.resume();
  assert.equal(delivered.length, 2);
  assert.equal(delivered[1].type, 'missed');
});

test('no escribe en disco en comprobaciones vacías en segundo plano y vuelca al parar', async () => {
  let saves = 0;
  let data = { things: [] };
  const store = {
    loadRef: () => data,
    load: () => structuredClone(data),
    save: (next) => { saves += 1; data = next; return true; },
  };
  let at = time('2026-12-03T10:00:00');
  const scheduler = createScheduler({ store, now: () => at, notify: () => {} });
  scheduler.start();
  assert.equal(saves, 0);
  at += 60_000;
  scheduler.resume();
  assert.equal(saves, 0);
  await scheduler.stop();
  assert.equal(saves, 1);
  assert.equal(data.reminderState.lastCheckedAt, at);
});

test('recalcula una cita futura al aumentar la antelación y reintenta si Windows la rechaza', async (t) => {
  let at = time('2026-12-02T09:44:00');
  let data = {
    things: [{ id: 'a', text: 'Cita', kind: 'cita', ink: true, day: '2026-12-02', start: 600 }],
    notificationSettings: { appointmentLeadMinutes: 15 },
  };
  const store = { load: () => structuredClone(data), save: (next) => { data = next; } };
  let attempts = 0;
  const scheduler = createScheduler({ store, now: () => at, notify: async () => ++attempts > 1 });
  t.after(scheduler.stop);
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  scheduler.start();
  assert.equal(attempts, 0);
  data.notificationSettings.appointmentLeadMinutes = 30;
  scheduler.settingsChanged();
  await settle();
  assert.equal(attempts, 1);
  assert.deepEqual(scheduler.getState().sent, {});
  at += 30_000;
  scheduler.resume();
  await settle();
  assert.equal(attempts, 2);
  assert.equal(Object.keys(scheduler.getState().sent).length, 1);
  at += 60_000;
  scheduler.resume();
  assert.equal(attempts, 2);
});
