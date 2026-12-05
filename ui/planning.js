import { addDaysYmd, isDone, minutesOf, occursOn, timedSegments, ymd } from './dates.js';
import { agendaContext } from './agenda-overview.js';

const taskDuration = (t) => t.minutes > 0 ? t.minutes : 60;

function freeIntervals(start, end, busy) {
  const free = [];
  for (const [from, to] of busy.sort((a, b) => a[0] - b[0])) {
    if (from >= end) break;
    if (from > start) free.push([start, from]);
    start = Math.max(start, to);
  }
  if (start < end) free.push([start, end]);
  return free;
}

function occupiedIntervals(things, day, dayStart, dayEnd) {
  const busy = [];
  for (const t of things) {
    if (t.start == null) {
      if ((t.protected || t.kind === 'hueco') && occursOn(t, day) && !isDone(t, day)) {
        busy.push([dayStart, dayEnd]);
      }
      continue;
    }
    if (t.minutes === 0) continue;

    for (const { occurrenceDay, from, to } of timedSegments(t, day)) {
      if (!isDone(t, occurrenceDay)) busy.push([from, to]);
    }
  }
  return busy;
}

export function planningContext(data, first, count, now = new Date()) {
  const today = ymd(now);
  const nowMinute = minutesOf(now) + 1;
  const last = addDaysYmd(first, count - 1);
  const { dayStart, dayEnd } = data.settings;
  const { isArchived } = agendaContext(data);
  const active = data.things.filter((t) => !t.blockId && !t.draft && !isArchived(t)
    && !['nota', 'habito', 'objetivo'].includes(t.kind));
  const days = [];
  for (let day = first; day <= last; day = addDaysYmd(day, 1)) {
    if (day < today) continue;
    const start = day === today ? Math.max(dayStart, nowMinute) : dayStart;
    const items = active.filter((t) => occursOn(t, day) && !isDone(t, day));
    const busy = occupiedIntervals(active, day, dayStart, dayEnd);
    const free = freeIntervals(Math.min(start, dayEnd), dayEnd, busy);
    const available = free.reduce((total, [from, to]) => total + to - from, 0);
    const demand = items.filter((t) => t.kind === 'tarea' && !t.protected && t.start == null)
      .reduce((total, t) => total + taskDuration(t), 0);
    days.push({ day, free, available, demand });
  }
  return { days };
}
