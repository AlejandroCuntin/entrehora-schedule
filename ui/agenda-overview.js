import { addDaysYmd, isDone, minutesOf, nextOccurrence, occursOn, timedSegments, ymd } from './dates.js';

const isDeadline = ({ kind }) => kind === 'examen';
export const isInboxItem = (item) => !item.blockId && (item.kind === 'nota'
  || (!item.day && !item.repeat && !['habito', 'objetivo', 'hueco'].includes(item.kind)));
const normalized = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const subjectAliases = (subject) => Array.isArray(subject?.short) ? subject.short.join(' ') : subject?.short;

export function isSubjectHiddenOn(subject, day = ymd(new Date())) {
  if (!subject) return false;
  if (subject.active === false) return true;
  return Boolean(subject.activeUntil && day && day > subject.activeUntil);
}

export function agendaContext(data, day = ymd(new Date())) {
  const subjects = new Map((data.subjects ?? []).map((subject) => [subject.id, subject]));
  const blocks = new Map();
  for (const item of data.things ?? []) {
    if (!item.blockId) blocks.set(item.id, item);
  }
  const parentOf = (item) => blocks.get(item.blockId || item.seriesId);
  const isArchived = (item, targetDay = day) => isSubjectHiddenOn(subjects.get(item.subject), targetDay)
    || isSubjectHiddenOn(subjects.get(parentOf(item)?.subject), targetDay);
  return { subjects, parentOf, isArchived };
}

export function searchAgenda(data, { query, type, status }, today) {
  const { subjects, parentOf, isArchived } = agendaContext(data, today);
  const words = normalized(query).trim().split(/\s+/).filter(Boolean);
  const matchesFilter = (entryType, entryStatus) => (type === 'all' || type === entryType)
    && (status === 'all' || status === entryStatus);
  const entries = [];
  const titlePrefixes = new Map();
  const addEntry = (entry) => {
    titlePrefixes.set(entry, normalized(entry.title).startsWith(words[0] || ''));
    entries.push(entry);
  };
  for (const item of data.things) {
    if (item.draft || item.kind === 'habito' || item.kind === 'objetivo') continue;
    const entryType = item.blockId || isInboxItem(item) ? 'task' : 'block';
    if (type !== 'all' && type !== entryType) continue;
    const entryStatus = isArchived(item) ? 'archived' : item.struck ? 'completed' : 'active';
    if (!matchesFilter(entryType, entryStatus)) continue;
    const parent = parentOf(item);
    const subject = subjects.get(item.subject || parent?.subject);
    const searchText = normalized([item.text, item.notes, subject?.name, subjectAliases(subject), parent?.text].join(' '));
    if (!words.every((word) => searchText.includes(word))) continue;
    const entry = {
      id: item.id,
      type: entryType,
      status: entryStatus,
      title: item.text, subjectName: subject?.name, parentName: parent?.text, parentId: parent?.id,
      notes: item.notes, day: item.repeat ? nextOccurrence(item, today) : item.day || item.remindAt?.slice(0, 10),
      start: item.start,
      searchText,
    };
    addEntry(entry);
  }
  for (const subject of data.subjects) {
    const entry = { id: subject.id, type: 'subject', status: isSubjectHiddenOn(subject, today) ? 'archived' : 'active', title: subject.name };
    if (!matchesFilter(entry.type, entry.status)) continue;
    entry.searchText = normalized([entry.title, subjectAliases(subject)].join(' '));
    if (words.every((word) => entry.searchText.includes(word))) addEntry(entry);
  }
  for (const note of data.notes || []) {
    const cleanLines = String(note.content || '').split(/\r?\n/).map((line) => {
      const imgMatch = /^!\[([^\]]*)\]\(kora-img:\/\/[a-zA-Z0-9_-]+\)$/.exec(line.trim());
      return imgMatch ? imgMatch[1].trim() : line;
    });
    const firstLine = cleanLines.find((l) => l.trim() && !/^-{3,}$/.test(l.trim())) || '';
    const snippet = firstLine.replace(/^-\s*\[[ xX]\]\s?/, '').replace(/^#{1,3}\s+/, '').replace(/^[-*]\s+/, '').slice(0, 110);
    const entry = { id: note.id, type: 'note', status: 'active', title: note.title || 'Sin título', notes: snippet };
    if (!matchesFilter(entry.type, entry.status)) continue;
    entry.searchText = normalized([entry.title, cleanLines.join(' ')].join(' '));
    if (words.every((word) => entry.searchText.includes(word))) addEntry(entry);
  }
  return entries.sort((a, b) => Number(titlePrefixes.get(b))
    - Number(titlePrefixes.get(a)) || a.title.localeCompare(b.title, 'es'));
}

export function overviewForToday(data, now = new Date()) {
  const day = ymd(now);
  const lastDay = addDaysYmd(day, 7);
  const nowMinute = minutesOf(now);
  const { subjects, isArchived, parentOf } = agendaContext(data);
  const blocks = [];
  const deadlines = [];
  const tasks = [];
  const parentDays = new Map();
  for (const item of data.things) {
    if (item.struck || item.draft || isArchived(item)) continue;
    const parent = parentOf(item);
    const base = { id: item.id, title: item.text, subjectName: subjects.get(item.subject || parent?.subject)?.name };
    if (isDeadline(item)) {
      const occurrence = item.repeat ? nextOccurrence(item, day, { pending: true }) : item.day;
      if (occurrence && occurrence <= lastDay) deadlines.push({ ...base, day: occurrence, start: item.start, kind: item.kind });
      if (item.start == null) continue;
    }
    if (item.kind === 'tarea' && (item.blockId || item.start == null)) {
      if (parent && !parentDays.has(parent)) {
        parentDays.set(parent, parent.repeat ? nextOccurrence(parent, day) : parent.day);
      }
      const parentDay = parentDays.get(parent);
      const isDue = parent?.struck || !parentDay || parentDay <= day;
      const recordDue = item.repeat ? occursOn(item, day) : !item.day || item.day <= day;
      if (isDue && recordDue && !isDone(item, day)) tasks.push({
        ...base,
        day: item.repeat ? day : (item.day || parentDay || null),
        parentId: parent?.id,
        parentName: parent?.text,
      });
      continue;
    }
    if (item.start == null || ['nota', 'habito', 'objetivo', 'hueco'].includes(item.kind) || item.protected) continue;
    for (const segment of timedSegments(item, day)) {
      if (segment.to > nowMinute && !isDone(item, segment.occurrenceDay)) {
        blocks.push({ ...base, ...segment, ongoing: segment.from <= nowMinute });
      }
    }
  }
  blocks.sort((a, b) => a.from - b.from);
  deadlines.sort((a, b) => a.day.localeCompare(b.day) || (a.start ?? 1440) - (b.start ?? 1440));
  tasks.sort((a, b) => (a.day || '9999').localeCompare(b.day || '9999') || a.title.localeCompare(b.title, 'es'));
  return { day, blocks, deadlines, tasks };
}
