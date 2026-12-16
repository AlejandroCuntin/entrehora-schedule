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

export function openingPending(things, today, horizonDays = EXAM_HORIZON_DAYS) {
  const parsed = Number(horizonDays);
  const horizon = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : EXAM_HORIZON_DAYS;
  const pending = [];
  for (const thing of things) {
    if (thing.struck || (thing.repeat && isDone(thing, today))) continue;
    const returning = /\b(?:devolv|devuelv|devoluci)/i.test(thing.text);
    const hasDueDate = Boolean(thing.dueDate);
    if (!returning && thing.kind !== 'examen' && !hasDueDate) continue;
    const date = thing.dueDate || pendingDate(thing, today);
    if ((thing.kind === 'examen' || hasDueDate) && !returning && date && diffDays(today, date) > horizon) continue;
    pending.push({ id: thing.id, text: thing.text, kind: thing.kind, date, returning, hasDueDate });
  }
  return pending.sort((a, b) => Number(b.returning) - Number(a.returning)
    || (a.date || '9999').localeCompare(b.date || '9999'));
}
