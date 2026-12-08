// Utilidades de fechas en hora local (nunca UTC).
export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addDaysYmd = (s, n) => ymd(addDays(fromYmd(s), n));
export const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
/** días de a hasta b (b - a), ambos 'YYYY-MM-DD' */
export const diffDays = (a, b) => Math.round((fromYmd(b) - fromYmd(a)) / 86400000);
export const minutesOf = (d) => d.getHours() * 60 + d.getMinutes();
export const hhmm = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
export const endTimeLabel = (minute) => minute === 1440 ? '24:00'
  : minute > 1440 ? `${hhmm(minute)} (+${Math.floor(minute / 1440)} d)` : hhmm(minute);

export const DAY_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const DAY_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function prettyDay(s, todayStr) {
  if (todayStr) {
    const dd = diffDays(todayStr, s);
    if (dd === 0) return 'hoy';
    if (dd === 1) return 'mañana';
  }
  const d = fromYmd(s);
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

export function isOccurrenceExcluded(thing, day) {
  return Boolean(thing.repeat && (thing.exceptDates?.includes(day) || thing.skippedDates?.includes(day)));
}

/** ¿Una cosa (posiblemente repetida) ocurre el día dado? */
export function occursOn(t, day) {
  if (isOccurrenceExcluded(t, day)) return false;
  if (t.repeat?.until && day > t.repeat.until) return false;
  if (t.repeat?.unit === 'weekdays') {
    if (!Array.isArray(t.repeat.days) || !t.repeat.days.length) return false;
    if (t.day && diffDays(t.day, day) < 0) return false;
    return t.repeat.days.includes(fromYmd(day).getDay());
  }
  if (!t.day) return false;
  if (!t.repeat) return t.day === day;
  const dd = diffDays(t.day, day);
  if (dd < 0) return false;
  const every = t.repeat.every || 1;
  if (t.repeat.unit === 'day') return dd % every === 0;
  if (t.repeat.unit === 'week') return dd % 7 === 0 && (dd / 7) % every === 0;
  return false;
}

export const isDone = (t, day) => (t.repeat ? (t.doneDates || []).includes(day) : !!t.struck);

export function nextOccurrence(thing, from, { pending = false } = {}) {
  if (!thing.repeat) return thing.day || null;
  const { unit, every = 1, until } = thing.repeat;
  const anchor = thing.day;
  const first = anchor && anchor > from ? anchor : from;
  if (until && first > until) return null;
  const missed = (thing.exceptDates?.length || 0) + (thing.skippedDates?.length || 0)
    + (pending ? thing.doneDates?.length || 0 : 0);
  const available = (day) => occursOn(thing, day) && (!pending || !isDone(thing, day));
  if (unit === 'weekdays') {
    for (let i = 0; i < (missed + 1) * 7; i++) {
      const day = addDaysYmd(first, i);
      if (until && day > until) return null;
      if (available(day)) return day;
    }
    return null;
  }
  if (!anchor || !Number.isSafeInteger(every) || every < 1 || !['day', 'week'].includes(unit)) return null;
  const step = every * (unit === 'week' ? 7 : 1);
  const offset = Math.ceil(diffDays(anchor, first) / step) * step;
  for (let i = 0; i <= missed; i++) {
    const day = addDaysYmd(anchor, offset + i * step);
    if (until && day > until) return null;
    if (available(day)) return day;
  }
  return null;
}

export function timedSegments(thing, day) {
  const end = thing.start + (thing.minutes || 60);
  const segments = [];
  for (let offset = 0; offset <= Math.floor((end - 1) / 1440); offset++) {
    const occurrenceDay = offset ? addDaysYmd(day, -offset) : day;
    if (!occursOn(thing, occurrenceDay)) continue;
    segments.push({ occurrenceDay, from: offset ? 0 : thing.start, to: Math.min(1440, end - offset * 1440) });
  }
  return segments;
}
