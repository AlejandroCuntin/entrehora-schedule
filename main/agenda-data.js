import { fromYmd, ymd } from '../ui/dates.js';
import { normalizeSettings, normalizeNotifications } from '../ui/settings.js';
import { normalizeSyncMeta } from '../ui/sync-merge.js';

const record = (value) => value && typeof value === 'object' && !Array.isArray(value);
const validId = (id) => typeof id === 'string' && id.trim().length > 0;
const validDay = (day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
  && ymd(fromYmd(day)) === day;
const legacyTime = (value) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function normalizeAgenda(data) {
  if (!record(data) || !record(data.settings) || !Array.isArray(data.things)
      || !Array.isArray(data.subjects) || (data.version != null && data.version !== 1)) {
    throw new Error('La copia no tiene un formato de Kora compatible.');
  }
  const { dayStart = 480, dayEnd = 1440 } = data.settings;
  if (!Number.isInteger(dayStart) || !Number.isInteger(dayEnd) || dayStart < 0
      || dayEnd > 1440 || dayEnd <= dayStart + 60) {
    throw new Error('La copia contiene un rango horario incorrecto.');
  }
  const ids = new Set();
  for (const item of data.things) {
    if (!record(item) || !validId(item.id) || ids.has(item.id) || typeof item.text !== 'string'
        || (item.day != null && item.day !== '' && !validDay(item.day))
        || (item.dueDate != null && item.dueDate !== '' && !validDay(item.dueDate))
        || (item.start != null && item.start !== '' && !legacyTime(item.start)
          && (!Number.isInteger(item.start) || item.start < 0 || item.start >= 1440))
        || (item.minutes != null && (!Number.isFinite(item.minutes) || item.minutes < 0 || item.minutes > 2880))
        || (item.remindAt != null && typeof item.remindAt !== 'string')
        || (item.doneDates != null && (!Array.isArray(item.doneDates) || !item.doneDates.every(validDay)))
        || (item.exceptDates != null && (!Array.isArray(item.exceptDates) || !item.exceptDates.every(validDay)))
        || (item.skippedDates != null && (!Array.isArray(item.skippedDates) || !item.skippedDates.every(validDay)))
        || (item.repeat != null && (!record(item.repeat) || !['day', 'week', 'weekdays'].includes(item.repeat.unit)
          || (item.repeat.every != null && (!Number.isSafeInteger(item.repeat.every) || item.repeat.every < 1))
          || (item.repeat.until != null && item.repeat.until !== '' && !validDay(item.repeat.until))))
        || (item.repeat?.unit === 'weekdays' && (!Array.isArray(item.repeat.days)
          || !item.repeat.days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)))) {
      throw new Error('La copia contiene tareas o bloques que no se pueden leer.');
    }
    ids.add(item.id);
  }
  const subjectIds = new Set();
  for (const subject of data.subjects) {
    if (!record(subject) || !validId(subject.id) || subjectIds.has(subject.id) || typeof subject.name !== 'string'
        || (subject.activeUntil != null && subject.activeUntil !== '' && !validDay(subject.activeUntil))) {
      throw new Error('La copia contiene actividades que no se pueden leer.');
    }
    subjectIds.add(subject.id);
  }
  const rawNotes = data.notes == null ? [] : data.notes;
  if (!Array.isArray(rawNotes)) {
    throw new Error('La copia contiene notas que no se pueden leer.');
  }
  const noteIds = new Set();
  const notes = [];
  for (const note of rawNotes) {
    if (!record(note) || !validId(note.id) || noteIds.has(note.id) || typeof note.title !== 'string'
        || (note.content != null && typeof note.content !== 'string')) {
      throw new Error('La copia contiene notas que no se pueden leer.');
    }
    noteIds.add(note.id);
    const color = typeof note.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(note.color.trim())
      ? note.color.trim().toLowerCase()
      : null;
    const icon = typeof note.icon === 'string' && /^[a-z0-9_-]{1,24}$/.test(note.icon.trim())
      ? note.icon.trim()
      : 'doc';
    const normalizedNote = {
      id: note.id,
      title: note.title,
      content: note.content ?? '',
      color,
      icon,
      createdAt: typeof note.createdAt === 'string' ? note.createdAt : '',
      updatedAt: typeof note.updatedAt === 'string' ? note.updatedAt : '',
    };
    if (record(note.attachments)) {
      const cleanAttachments = {};
      for (const [attId, att] of Object.entries(note.attachments)) {
        if (!/^[a-zA-Z0-9_-]{1,64}$/.test(attId) || !record(att)) continue;
        const dataUrl = typeof att.dataUrl === 'string' ? att.dataUrl.trim() : '';
        if (!/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) || dataUrl.length > 3_000_000) continue;
        const fallbackX = att.align === 'right' ? 100 : (att.align === 'center' ? 50 : 0);
        const x = typeof att.x === 'number' && Number.isFinite(att.x)
          ? Math.max(0, Math.min(100, Math.round(att.x * 10) / 10))
          : fallbackX;
        const y = typeof att.y === 'number' && Number.isFinite(att.y)
          ? Math.max(0, Math.min(10000, Math.round(att.y)))
          : 0;
        const w = typeof att.w === 'number' && Number.isFinite(att.w)
          ? Math.max(60, Math.min(2000, Math.round(att.w)))
          : 0;
        const h = w && typeof att.h === 'number' && Number.isFinite(att.h)
          ? Math.max(40, Math.min(2000, Math.round(att.h)))
          : 0;
        cleanAttachments[attId] = { dataUrl, x, y, ...(w ? { w } : {}), ...(h ? { h } : {}) };
      }
      if (Object.keys(cleanAttachments).length) normalizedNote.attachments = cleanAttachments;
    }
    notes.push(normalizedNote);
  }
  const parents = new Set(data.things.filter((item) => !item.blockId && (item.day || item.repeat)).map((item) => item.id));
  const settings = normalizeSettings({ ...data.settings, dayStart, dayEnd });
  delete settings.welcomeCompleted;
  return {
    ...data,
    version: 1,
    settings,
    notificationSettings: normalizeNotifications(data.notificationSettings),
    things: data.things.map((item) => {
      const fixed = { ...item };
      if (fixed.kind === 'entrega') fixed.kind = 'tarea';
      if (item.blockId && !parents.has(item.blockId)) fixed.blockId = null;
      if (item.seriesId && !parents.has(item.seriesId)) fixed.seriesId = null;
      if (legacyTime(item.start)) {
        const [hours, minutes] = item.start.split(':').map(Number);
        fixed.start = hours * 60 + minutes;
      } else if (item.start === '') fixed.start = null;
      return fixed;
    }),
    notes,
    syncMeta: normalizeSyncMeta(data.syncMeta),
    habits: Array.isArray(data.habits) ? data.habits : [],
    habitLog: record(data.habitLog)
      ? Object.fromEntries(Object.entries(data.habitLog).filter(([day, ids]) => validDay(day) && Array.isArray(ids)))
      : {},
    goals: record(data.goals) ? data.goals : {},
  };
}
