import * as D from './dates.js';

const NON_BLOCK_KINDS = new Set(['nota', 'habito', 'objetivo', 'hueco']);

export function blockEndMinutes(block) {
  if (typeof block?.start !== 'number') return null;
  const duration = typeof block.minutes === 'number' && block.minutes > 0 ? block.minutes : 60;
  return block.start + duration;
}

export function isBlockTimePassed(block, day, now = new Date()) {
  if (!block || typeof block.start !== 'number') return false;
  const today = D.ymd(now);
  if (!day) return false;
  if (day < today) return true;
  if (day > today) return false;
  const nowMin = D.minutesOf(now);
  const endMin = blockEndMinutes(block);
  return endMin != null && nowMin >= endMin;
}

function markSubtasksDone(things, block, targetDay, nowIso) {
  let changed = false;
  const blockIds = new Set([block.id, ...(block.seriesId ? [block.seriesId] : [])]);
  for (const sub of things) {
    if (!sub.blockId || !blockIds.has(sub.blockId) || sub.draft) continue;
    if (!block.repeat) {
      if (!sub.struck) {
        sub.struck = true;
        sub.struckAt = nowIso;
        changed = true;
      }
    } else if (targetDay) {
      if (sub.day && sub.day === targetDay && !sub.repeat) {
        if (!sub.struck) {
          sub.struck = true;
          sub.struckAt = nowIso;
          changed = true;
        }
      } else if (sub.repeat && D.occursOn(sub, targetDay)) {
        sub.doneDates ||= [];
        if (!sub.doneDates.includes(targetDay)) {
          sub.doneDates.push(targetDay);
          changed = true;
        }
      }
    }
  }
  return changed;
}

/**
 * Marca automáticamente como completados los bloques cuya hora de fin ya ha pasado.
 * Respeta cualquier bloque o fecha que el usuario haya desmarcado manualmente (`autoSkip` / `autoSkipDates`).
 */
export function autoCompletePassedBlocks(data, now = new Date()) {
  const things = data?.things;
  if (!Array.isArray(things) || !things.length) return false;
  const today = D.ymd(now);
  const nowMin = D.minutesOf(now);
  const nowIso = now.toISOString();
  let changed = false;

  for (const block of things) {
    if (block.draft || block.blockId || block.protected) continue;
    if (NON_BLOCK_KINDS.has(block.kind)) continue;
    if (typeof block.start !== 'number') continue;
    const endMin = blockEndMinutes(block);
    if (endMin == null) continue;

    if (!block.repeat) {
      if (block.struck || block.autoSkip || !block.day) continue;
      if (block.day < today || (block.day === today && nowMin >= endMin)) {
        block.struck = true;
        block.struckAt = nowIso;
        markSubtasksDone(things, block, block.day, nowIso);
        changed = true;
      }
      continue;
    }

    // Bloque recurrente: marca la aparición de hoy cuando pasa su hora de fin
    if (D.occursOn(block, today) && nowMin >= endMin && !D.isDone(block, today)) {
      if (!Array.isArray(block.autoSkipDates) || !block.autoSkipDates.includes(today)) {
        block.doneDates ||= [];
        block.doneDates.push(today);
        markSubtasksDone(things, block, today, nowIso);
        changed = true;
      }
    }

    // Subtareas de un solo día ya pasadas dentro de un bloque recurrente
    const skipDates = new Set(Array.isArray(block.autoSkipDates) ? block.autoSkipDates : []);
    for (const sub of things) {
      if (sub.blockId !== block.id || sub.draft || sub.struck || sub.repeat || !sub.day) continue;
      if (sub.day < today && !skipDates.has(sub.day)) {
        sub.struck = true;
        sub.struckAt = nowIso;
        changed = true;
      }
    }
  }

  return changed;
}
