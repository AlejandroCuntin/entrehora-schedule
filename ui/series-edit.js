import * as D from './dates.js';

const WEEKDAY_PLURAL = {
  0: 'domingos',
  1: 'lunes',
  2: 'martes',
  3: 'miércoles',
  4: 'jueves',
  5: 'viernes',
  6: 'sábados',
};

function timeSummary(t, changes) {
  const start = 'start' in changes ? changes.start : t.start;
  const minutes = 'minutes' in changes ? changes.minutes : t.minutes;
  if (start == null) return '';
  const end = minutes ? `–${D.endTimeLabel(start + minutes)}` : '';
  return `${D.hhmm(start)}${end}`;
}

function isSingleWeekdaySeries(t) {
  if (!t?.repeat) return false;
  if (t.repeat.unit === 'week') return true;
  return t.repeat.unit === 'weekdays' && Array.isArray(t.repeat.days) && t.repeat.days.length === 1;
}

function isMultiWeekdaySeries(t) {
  return Boolean(t?.repeat?.unit === 'weekdays' && Array.isArray(t.repeat.days) && t.repeat.days.length > 1);
}

export function describeSeriesOptions(t, day, changes) {
  const fromDow = D.fromYmd(day).getDay();
  const targetDay = changes.day === null ? null : (changes.day || day);
  const toDow = targetDay ? D.fromYmd(targetDay).getDay() : fromDow;
  const fromPlural = WEEKDAY_PLURAL[fromDow] || D.DAY_LONG[fromDow];
  const toPlural = WEEKDAY_PLURAL[toDow] || D.DAY_LONG[toDow];
  const time = timeSummary(t, changes);
  const timeBit = time ? ` (${time})` : '';

  const showWeekday = Boolean(targetDay && (isSingleWeekdaySeries(t) || isMultiWeekdaySeries(t)));
  const showAll = Boolean(!targetDay || (isMultiWeekdaySeries(t) && toDow === fromDow) || t?.repeat?.unit === 'day');
  const weekdayLabel = toDow !== fromDow
    ? `Todos los ${fromPlural} → ${toPlural}`
    : `Todos los ${fromPlural}`;

  let description;
  if (!targetDay) {
    description = 'Puedes quitar solo este bloque o toda la serie del horario.';
  } else if (showWeekday && showAll) {
    description = toDow !== fromDow
      ? `Puedes mover solo este bloque, cambiar todos los ${fromPlural} a ${toPlural}${timeBit} o aplicarlo a toda la serie.`
      : `Puedes aplicar el cambio${timeBit} solo a este bloque, a todos los ${fromPlural} o a toda la serie.`;
  } else if (showWeekday) {
    description = toDow !== fromDow
      ? `Puedes mover solo este bloque o cambiar todos los ${fromPlural} a ${toPlural}${timeBit}.`
      : `Puedes aplicar el cambio${timeBit} solo a este bloque o a todos los ${fromPlural}.`;
  } else {
    description = `Puedes aplicar el cambio${timeBit} solo a este bloque o a toda la serie.`;
  }

  return { weekdayLabel, showWeekday, showAll, description };
}

function splitDatesByDow(dates, dow) {
  if (!Array.isArray(dates) || !dates.length) return { keep: undefined, move: undefined };
  const keep = [];
  const move = [];
  for (const d of dates) {
    if (D.fromYmd(d).getDay() === dow) move.push(d);
    else keep.push(d);
  }
  return {
    keep: keep.length ? keep : undefined,
    move: move.length ? move : undefined,
  };
}

export function applySeriesChange(data, t, day, changes, scope, makeId) {
  if (!t || !day) return false;

  if (scope === 'one') {
    if (!D.occursOn(t, day)) return false;
    const struck = D.isDone(t, day);
    t.exceptDates = [...(t.exceptDates || []), day];
    data.things.push({
      ...t,
      id: makeId(),
      seriesId: t.id,
      day,
      ...changes,
      repeat: null,
      exceptDates: undefined,
      skippedDates: undefined,
      doneDates: undefined,
      struck,
      struckAt: struck ? t.struckAt || null : null,
      remindAt: null,
      createdAt: new Date().toISOString(),
    });
    if (changes.day && changes.day !== day) {
      for (const task of data.things) {
        if (task.blockId === t.id && task.day === day && !task.repeat) {
          task.day = changes.day;
        }
      }
    }
    return true;
  }

  const timePatch = {};
  if ('start' in changes) timePatch.start = changes.start;
  if ('minutes' in changes) timePatch.minutes = changes.minutes;
  if ('kind' in changes) timePatch.kind = changes.kind;

  if (scope === 'weekday') {
    const targetDay = changes.day || day;
    const fromDow = D.fromYmd(day).getDay();
    const toDow = D.fromYmd(targetDay).getDay();

    if (isMultiWeekdaySeries(t)) {
      const remaining = t.repeat.days.filter((d) => d !== fromDow);
      t.repeat = { ...t.repeat, days: remaining };

      const sameDow = toDow === fromDow;
      const ex = splitDatesByDow(t.exceptDates, fromDow);
      const sk = splitDatesByDow(t.skippedDates, fromDow);
      const dn = splitDatesByDow(t.doneDates, fromDow);
      if (t.exceptDates) t.exceptDates = ex.keep;
      if (t.skippedDates) t.skippedDates = sk.keep;
      if (t.doneDates) t.doneDates = dn.keep;

      const startDay = t.day && targetDay < t.day ? targetDay : t.day;
      data.things.push({
        ...t,
        ...timePatch,
        id: makeId(),
        day: startDay ?? null,
        repeat: { unit: 'weekdays', days: [toDow] },
        exceptDates: sameDow ? ex.move : undefined,
        skippedDates: sameDow ? sk.move : undefined,
        doneDates: sameDow ? dn.move : undefined,
        remindAt: null,
        createdAt: new Date().toISOString(),
      });
      return true;
    }

    // Serie de un único día de la semana (unit === 'week' o weekdays de 1 día)
    Object.assign(t, timePatch);
    if (toDow !== fromDow) {
      if (t.repeat?.unit === 'weekdays') {
        t.repeat = { ...t.repeat, days: [toDow] };
      } else if (t.repeat?.unit === 'week' && t.day) {
        const delta = D.diffDays(day, targetDay);
        t.day = D.addDaysYmd(t.day, delta);
      }
    }
    return true;
  }

  if (scope === 'all') {
    if (changes.day === null) {
      Object.assign(t, changes);
      for (const task of data.things) {
        if (task.blockId === t.id) task.blockId = null;
      }
      return true;
    }
    Object.assign(t, timePatch);
    return true;
  }

  return false;
}

export function pinRecurringBlockTasks(agenda, today) {
  const things = Array.isArray(agenda?.things) ? agenda.things : [];
  if (!things.length) return false;
  const byId = new Map(things.map((item) => [item.id, item]));
  let changed = false;
  for (const item of things) {
    if (!item?.blockId) continue;
    const parent = byId.get(item.blockId);
    if (!parent) continue;
    const root = parent.seriesId ? (byId.get(parent.seriesId) || parent) : parent;
    if (!root?.repeat) continue;
    if (item.day && !item.repeat) continue;
    const createdDay = typeof item.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(item.createdAt)
      ? item.createdAt.slice(0, 10)
      : today;
    let resolvedDay = null;
    if (item.repeat?.unit === 'weekdays' && Array.isArray(item.repeat.days) && item.repeat.days.length) {
      resolvedDay = D.nextOccurrence(item, createdDay) || D.nextOccurrence(item, today);
    }
    if (!resolvedDay) {
      resolvedDay = D.nextOccurrence(root, createdDay) || D.nextOccurrence(root, today) || root.day || today;
    }
    item.day = resolvedDay;
    item.repeat = null;
    if (Array.isArray(item.doneDates)) {
      if (item.doneDates.includes(resolvedDay)) item.struck = true;
      delete item.doneDates;
    }
    changed = true;
  }
  return changed;
}
