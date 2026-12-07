import { addDaysYmd, occursOn, timedSegments } from './dates.js';
import { agendaContext } from './agenda-overview.js';

export function createCalendarIndex(data) {
  const byId = new Map(data.things.map((item) => [item.id, item]));
  const subjects = new Map((data.subjects || []).map((subject) => [subject.id, subject]));
  const children = new Map();
  const dated = new Map();
  const recurring = [];
  const { isArchived } = agendaContext(data);
  for (const item of data.things) {
    if (item.blockId) {
      if (!item.struck && subjects.get(item.subject)?.active !== false) {
        if (!children.has(item.blockId)) children.set(item.blockId, []);
        children.get(item.blockId).push(item);
      }
      continue;
    }
    if (item.draft || ['habito', 'nota', 'objetivo'].includes(item.kind) || isArchived(item)) continue;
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
        .filter((item) => item.day == null || item.day === day);
    },
    entries(day) {
      if (cache.has(day)) return cache.get(day);
      const entries = [];
      for (const item of candidates(day)) {
        if (item.start == null) {
          if (occursOn(item, day)) entries.push({ thing: item, occurrenceDay: day, from: null });
        } else {
          for (const segment of timedSegments(item, day)) entries.push({ thing: item, ...segment });
        }
      }
      entries.sort((a, b) => (a.from ?? -1) - (b.from ?? -1));
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(day, entries);
      return entries;
    },
  };
}
