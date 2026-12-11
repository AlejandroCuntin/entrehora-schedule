import { addDaysYmd, diffDays, isDone, nextOccurrence, occursOn } from './dates.js';

function pendingDate(thing, today) {
  const first = thing.day || thing.remindAt?.slice(0, 10);
  const { repeat } = thing;
  if (!repeat) return first;
  if (repeat.unit === 'weekdays') {
    return nextOccurrence({ ...thing, day: first }, today, { pending: true });
  }
  if (!first) return null;
  const step = Math.max(1, repeat.every || 1) * (repeat.unit === 'week' ? 7 : 1);
  const elapsed = Math.max(0, diffDays(first, today));
  let date = addDaysYmd(first, Math.floor(elapsed / step) * step);
  const anchored = { ...thing, day: first };
  return occursOn(anchored, date) && !isDone(anchored, date)
    ? date : nextOccurrence(anchored, date, { pending: true });
}

export const EXAM_HORIZON_DAYS = 20;

export function openingPending(things, today) {
  const pending = [];
  for (const thing of things) {
    if (thing.struck || (thing.repeat && isDone(thing, today))) continue;
    const returning = /\b(?:devolv|devuelv|devoluci)/i.test(thing.text);
    if (!returning && thing.kind !== 'entrega' && thing.kind !== 'examen') continue;
    const date = pendingDate(thing, today);
    if (thing.kind === 'examen' && date && diffDays(today, date) > EXAM_HORIZON_DAYS) continue;
    pending.push({ id: thing.id, text: thing.text, kind: thing.kind, date, returning });
  }
  return pending.sort((a, b) => Number(b.returning) - Number(a.returning)
    || (a.date || '9999').localeCompare(b.date || '9999'));
}
