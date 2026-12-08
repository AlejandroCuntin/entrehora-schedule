import { addDaysYmd, fromYmd, isDone, occursOn, timedSegments } from './dates.js';
import { agendaContext, isSubjectHiddenOn } from './agenda-overview.js';

export function subtaskAppliesToDay(task, day) {
  if (!task) return false;
  if (task.repeat?.unit === 'weekdays' && Array.isArray(task.repeat.days)) {
    if (!day) return true;
    return task.repeat.days.includes(fromYmd(day).getDay());
  }
  return task.day == null || task.day === day;
}

export function createCalendarIndex(data) {
  const byId = new Map(data.things.map((item) => [item.id, item]));
  const subjects = new Map((data.subjects || []).map((subject) => [subject.id, subject]));
  const children = new Map();
  const dated = new Map();
  const recurring = [];
  const { isArchived, parentOf } = agendaContext(data);
  const isPermanentlyHidden = (item) => subjects.get(item.subject)?.active === false
    || subjects.get(parentOf(item)?.subject)?.active === false;
  for (const item of data.things) {
    if (item.blockId) {
      if (!item.struck && subjects.get(item.subject)?.active !== false) {
        if (!children.has(item.blockId)) children.set(item.blockId, []);
        children.get(item.blockId).push(item);
      }
      continue;
    }
    if (item.draft || ['habito', 'nota', 'objetivo'].includes(item.kind) || isPermanentlyHidden(item)) continue;
    if (item.repeat) recurring.push(item);
    else if (item.day) {
      if (!dated.has(item.day)) dated.set(item.day, []);
      dated.get(item.day).push(item);
    }
  }
  const cache = new Map();
  const candidates = (day) => [
    ...(dated.get(day) || []),
    ...(dated.get(addDaysYmd(day, -1)) || []),
    ...(dated.get(addDaysYmd(day, -2)) || []),
    ...recurring,
  ];
  return {
    byId, subjects, children, candidates,
    childrenForDay(block, day) {
      return (children.get(block.seriesId || block.id) || [])
        .filter((item) => !isDone(item, day) && subtaskAppliesToDay(item, day) && !isSubjectHiddenOn(subjects.get(item.subject), day));
    },
    entries(day) {
      if (cache.has(day)) return cache.get(day);
      const entries = [];
      for (const item of candidates(day)) {
        if (item.start == null) {
          if (occursOn(item, day) && !isArchived(item, day)) entries.push({ thing: item, occurrenceDay: day, from: null });
        } else {
          for (const segment of timedSegments(item, day)) {
            if (!isArchived(item, segment.occurrenceDay)) entries.push({ thing: item, ...segment });
          }
        }
      }
      entries.sort((a, b) => (a.from ?? -1) - (b.from ?? -1));
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(day, entries);
      return entries;
    },
  };
}
