import { addDaysYmd, diffDays, fromYmd, isDone, isOccurrenceExcluded, occursOn, ymd } from '../ui/dates.js';
import { agendaContext } from '../ui/agenda-overview.js';
import { DEFAULT_NOTIFICATIONS, isQuietTime, normalizeNotifications } from '../ui/settings.js';

export const CHECK_INTERVAL = 60_000;
export const DEFAULT_NOTIFICATION_SETTINGS = DEFAULT_NOTIFICATIONS;

const MINUTE = 60_000;
const MORNING_TIME = 9 * 60;
const SENT_RETENTION = 7 * 24 * 60 * MINUTE;

function dayTime(day, minutes) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || !Number.isInteger(minutes) || minutes < 0 || minutes >= 1440) return null;
  const date = fromYmd(day);
  if (ymd(date) !== day) return null;
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

function startMinutes(start) {
  if (typeof start === 'number') return start;
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start ?? '')) return null;
  const [hours, minutes] = start.split(':').map(Number);
  return hours * 60 + minutes;
}

function repeatDays(repeat) {
  const every = repeat?.every ?? 1;
  if (!Number.isSafeInteger(every) || every < 1) return 0;
  if (repeat?.unit === 'day') return every;
  if (repeat?.unit === 'week') return every * 7;
  return 0;
}

function isPending(thing, day) {
  return !thing.struck && !isDone(thing, day);
}

function reminderFor(thing, lead) {
  if (thing.remindAt) {
    const local = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::([0-5]\d)(?:\.(\d{3}))?)?)?$/.exec(thing.remindAt);
    if (local) {
      const [, day, time, seconds = '0', milliseconds = '0'] = local;
      const minutes = time ? startMinutes(time) : MORNING_TIME;
      const date = dayTime(day, minutes);
      if (date) {
        date.setSeconds(+seconds, +milliseconds);
        return { date, day, minutes, advance: 0, type: 'reminder' };
      }
    } else {
      const date = new Date(thing.remindAt);
      if (Number.isFinite(+date)) {
        return { date, day: ymd(date), minutes: date.getHours() * 60 + date.getMinutes(), advance: 0, type: 'reminder' };
      }
    }
  }
  if (thing.kind === 'nota') {
    const created = new Date(Date.parse(thing.createdAt));
    const day = thing.day ?? (thing.repeat && Number.isFinite(+created) ? ymd(created) : null);
    const minutes = startMinutes(thing.start) ?? MORNING_TIME;
    const date = dayTime(day, minutes);
    if (date) return { date, day, minutes, advance: 0, type: 'reminder' };
  }
  if (lead >= 0 && thing.ink && ['cita', 'examen', 'tarea'].includes(thing.kind)) {
    const minutes = startMinutes(thing.start);
    if (minutes != null) {
      if (thing.repeat?.unit === 'weekdays') {
        return { date: null, day: thing.day || null, minutes, advance: lead * MINUTE, type: 'appointment', weekdays: true };
      }
      const date = dayTime(thing.day, minutes);
      if (date) return { date, day: thing.day, minutes, advance: lead * MINUTE, type: 'appointment' };
    }
  }
  if (thing.dueDate && !thing.repeat) {
    const date = dayTime(thing.dueDate, MORNING_TIME);
    if (date) return { date, day: thing.dueDate, minutes: MORNING_TIME, advance: 0, type: 'reminder' };
  }
  return null;
}

function* thingAlerts(thing, since, now, lead) {
  if (!thing.id || thing.protected || thing.struck) return;
  const reminder = reminderFor(thing, lead);
  if (!reminder) return;
  const { date, day: anchor, minutes, advance, type, weekdays } = reminder;
  const firstDay = ymd(new Date(since));
  const lastDay = ymd(new Date(now + advance));
  const createdAt = Date.parse(thing.createdAt);

  if (weekdays || thing.repeat?.unit === 'weekdays') {
    const total = diffDays(firstDay, lastDay);
    const recurring = { ...thing, day: anchor };
    for (let offset = 0; offset <= total; offset += 1) {
      const day = addDaysYmd(firstDay, offset);
      if (!occursOn(recurring, day)) continue;
      const occurrence = dayTime(day, minutes);
      if (!occurrence) continue;
      if (date) occurrence.setSeconds(date.getSeconds(), date.getMilliseconds());
      let at = +occurrence - advance;
      if (at < createdAt) at = createdAt <= +occurrence ? createdAt : NaN;
      if (at > since && at <= now && isPending(thing, day)) {
        const key = JSON.stringify([type, thing.id, day, minutes, occurrence.getSeconds(), occurrence.getMilliseconds()]);
        yield { at, key, type, kind: thing.kind, id: thing.id, day, text: thing.text, start: startMinutes(thing.start) };
      }
    }
    return;
  }

  const step = repeatDays(thing.repeat);
  const elapsedDays = Math.max(0, diffDays(anchor, firstDay));
  const first = step ? Math.ceil(elapsedDays / step) * step : 0;
  const span = diffDays(anchor, lastDay);

  for (let offset = first; offset <= span; offset += step) {
    const day = addDaysYmd(anchor, offset);
    const occurrence = offset === 0 ? date : dayTime(day, minutes);
    if (offset > 0) occurrence.setSeconds(date.getSeconds(), date.getMilliseconds());
    let at = +occurrence - advance;
    if (offset === 0 && at < createdAt) {
      // Si se apunta con poco margen, avisa al guardarlo. No recrea avisos de días pasados.
      at = createdAt <= +occurrence || (type === 'reminder' && ymd(new Date(createdAt)) === day) ? createdAt : NaN;
    }
    if (at > since && at <= now && isPending(thing, day) && !isOccurrenceExcluded(thing, day)) {
      const key = JSON.stringify([type, thing.id, day, minutes, date.getSeconds(), date.getMilliseconds()]);
      yield { at, key, type, kind: thing.kind, id: thing.id, day, text: thing.text, start: startMinutes(thing.start) };
    }
    if (!step) break;
  }
}

export function collectNotifications(data, since, now, { catchUp = false, summaryReady = true, leadChanged = false } = {}) {
  const { isArchived } = agendaContext(data);
  const things = (data.things ?? []).filter((t) => !t.draft && !isArchived(t));
  const settings = normalizeNotifications(data.notificationSettings);
  const configuredLead = settings.appointmentLeadMinutes;
  const lead = Number.isInteger(configuredLead) && configuredLead >= -1 && configuredLead <= 1440
    ? configuredLead : DEFAULT_NOTIFICATION_SETTINGS.appointmentLeadMinutes;
  const sent = data.reminderState?.sent ?? {};
  const appointmentSince = leadChanged && lead >= 0 ? Math.min(since, now - lead * MINUTE - 1) : since;
  const alerts = things.flatMap((thing) => [...thingAlerts(thing, appointmentSince, now, lead)])
    .filter(({ key, at, type, day, start }) => !Object.hasOwn(sent, key)
      && !isQuietTime(settings, new Date(at))
      && (at > since || (type === 'appointment' && +dayTime(day, start) >= now)));
  alerts.sort((a, b) => a.at - b.at);
  const notifications = catchUp && alerts.length ? [{ type: 'missed', alerts }] : alerts;

  const today = ymd(new Date(now));
  const summaryKey = `summary:${today}`;
  if (settings.morningSummary && summaryReady
      && !isQuietTime(settings, new Date(now)) && !Object.hasOwn(sent, summaryKey)) {
    const agenda = things
      .filter((thing) => !thing.protected && thing.kind !== 'hueco' && (occursOn(thing, today) || (thing.dueDate && thing.dueDate <= today)) && isPending(thing, today))
      .sort((a, b) => (startMinutes(a.start) ?? 1440) - (startMinutes(b.start) ?? 1440));
    notifications.push({ type: 'summary', key: summaryKey, day: today, things: agenda });
  }
  return notifications;
}

export const SUMMARY_DELAY = 4 * MINUTE;

export function createScheduler({ store, notify, now = Date.now }) {
  let timer;
  let state;
  let dirty = false;
  let needsCatchUp = true;
  let startedAt = null;
  let inFlight = false;
  let delivery = Promise.resolve();
  let leadChanged = false;
  const failures = new Map();

  function readData() {
    return typeof store.loadRef === 'function' ? store.loadRef() : store.load();
  }

  async function flush() {
    if (!dirty || !state) return;
    const snapshot = structuredClone(state);
    dirty = false;
    try {
      if (store.update) await store.update((data) => ({ ...data, reminderState: snapshot }));
      else store.save({ ...store.load(), reminderState: snapshot });
    } catch (error) {
      dirty = true;
      console.error('No se pudo guardar el estado de avisos de Entrehora:', error);
    }
  }

  function check() {
    if (inFlight) return;
    const at = now();
    if (startedAt == null) startedAt = at;
    const data = readData();
    const previousState = state ?? data.reminderState;
    const previous = previousState?.lastCheckedAt;
    if (at < startedAt) startedAt = at;
    const since = Number.isFinite(previous) && previous <= at ? previous : at - CHECK_INTERVAL;
    if (at === since && !leadChanged) return;
    const catchUp = (needsCatchUp && Number.isFinite(previous)) || at - since > CHECK_INTERVAL * 2;
    const summaryReady = at - startedAt >= SUMMARY_DELAY;
    const sent = Object.fromEntries(Object.entries(previousState?.sent ?? {}).filter(([, delivered]) => delivered >= at - SENT_RETENTION));
    const current = { ...data, reminderState: { sent } };
    const changingLead = leadChanged;
    const notifications = collectNotifications(current, since, at, { catchUp, summaryReady, leadChanged: changingLead });
    const activeKeys = new Set(notifications.flatMap((n) => (n.alerts ?? [n]).map((alert) => alert.key)));
    for (const key of failures.keys()) {
      if (!activeKeys.has(key)) failures.delete(key);
    }
    leadChanged = false;
    let retry = false;
    let delivered = false;
    const record = (notification, result) => {
      for (const { key } of notification.alerts ?? [notification]) {
        if (result !== false) {
          sent[key] = at;
          failures.delete(key);
          delivered = true;
        } else {
          const attempts = (failures.get(key) ?? 0) + 1;
          failures.set(key, attempts);
          if (attempts < 3) retry = true;
        }
      }
    };
    const finish = async () => {
      inFlight = false;
      state = { lastCheckedAt: retry ? since : at, sent };
      if (retry && changingLead) leadChanged = true;
      needsCatchUp = false;
      dirty = true;
      if (delivered) await flush();
    };
    inFlight = true;
    const pending = [];
    for (const notification of notifications) {
      const alerts = (notification.alerts ?? [notification]).filter(({ key }) => (failures.get(key) ?? 0) < 3);
      if (!alerts.length) continue;
      const candidate = notification.alerts ? { ...notification, alerts } : notification;
      try {
        const result = notify(candidate);
        if (typeof result?.then === 'function') {
          pending.push(Promise.resolve(result).then(
            (shown) => record(candidate, shown),
            () => record(candidate, false),
          ));
        } else record(candidate, result);
      } catch {
        record(candidate, false);
      }
    }
    if (pending.length) delivery = Promise.all(pending).then(finish);
    else delivery = finish();
  }

  function tick() {
    try { check(); }
    catch (error) { console.error('No se pudieron comprobar los avisos de Entrehora:', error); }
  }

  function scheduleNext() {
    clearTimeout(timer);
    const delay = Math.max(1000, CHECK_INTERVAL - (now() % CHECK_INTERVAL) + 50);
    timer = setTimeout(() => {
      tick();
      if (timer) scheduleNext();
    }, delay);
    timer.unref?.();
  }

  return {
    start() {
      if (timer) return;
      startedAt = now();
      tick();
      scheduleNext();
    },
    resume() {
      startedAt = now();
      needsCatchUp = true;
      tick();
      scheduleNext();
    },
    suspend() {
      clearTimeout(timer);
      timer = undefined;
      needsCatchUp = true;
      flush();
    },
    async stop() {
      clearTimeout(timer);
      timer = undefined;
      needsCatchUp = true;
      await delivery;
      await flush();
      await store.idle?.();
    },
    getState() {
      return state;
    },
    settingsChanged() {
      leadChanged = true;
      tick();
    },
  };
}
