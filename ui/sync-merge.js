// Fusión determinista por elemento entre dispositivos (PC ↔ móvil) sin pérdida de cambios.

const COLLECTIONS = ['things', 'subjects', 'notes'];
const TOMBSTONE_TTL_MS = 60 * 24 * 60 * 60 * 1000;
const SHARED_SETTINGS_KEYS = [
  'name', 'theme', 'palette', 'normalColor',
  'dayStart', 'dayEnd', 'defaultMinutes', 'snapMinutes', 'upcomingDays', 'visibleDays',
  'openingReminder', 'openingFrequency', 'openingMaxPerDay', 'openingWindowStart', 'openingWindowEnd',
];

const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));

function stripTimestamp(item) {
  if (!isObj(item)) return item;
  const copy = { ...item };
  delete copy.updatedAt;
  return copy;
}

function sameContent(a, b) {
  return JSON.stringify(stripTimestamp(a)) === JSON.stringify(stripTimestamp(b));
}

function normalizeDeleted(raw, cutoffMs) {
  const out = { things: {}, subjects: {}, notes: {} };
  if (!isObj(raw)) return out;
  for (const col of COLLECTIONS) {
    const src = raw[col];
    if (!isObj(src)) continue;
    for (const [id, ts] of Object.entries(src)) {
      if (typeof ts !== 'string') continue;
      const ms = Date.parse(ts);
      if (Number.isFinite(ms) && ms >= cutoffMs) out[col][id] = ts;
    }
  }
  return out;
}

export function normalizeSyncMeta(raw, nowMs = Date.now()) {
  const src = isObj(raw) ? raw : {};
  const cutoffMs = nowMs - TOMBSTONE_TTL_MS;
  return {
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
    settingsUpdatedAt: typeof src.settingsUpdatedAt === 'string' ? src.settingsUpdatedAt : '',
    deleted: normalizeDeleted(src.deleted, cutoffMs),
  };
}

/**
 * Actualiza `updatedAt` en elementos nuevos/modificados y registra borrados en `syncMeta.deleted`.
 */
export function stampAgendaChanges(prev, next, nowIso = new Date().toISOString()) {
  const nowMs = Date.parse(nowIso) || Date.now();
  const prevMeta = normalizeSyncMeta(prev?.syncMeta, nowMs);
  const nextMeta = normalizeSyncMeta(next?.syncMeta ?? prevMeta, nowMs);
  const stamped = { ...next, syncMeta: nextMeta };
  let anyChanged = false;

  for (const col of COLLECTIONS) {
    const prevArr = Array.isArray(prev?.[col]) ? prev[col] : [];
    const nextArr = Array.isArray(next?.[col]) ? next[col] : [];
    const prevMap = new Map(prevArr.map((item) => [item.id, item]));
    const nextIds = new Set();

    stamped[col] = nextArr.map((item) => {
      nextIds.add(item.id);
      if (nextMeta.deleted[col][item.id]) delete nextMeta.deleted[col][item.id];
      const former = prevMap.get(item.id);
      if (!former) {
        anyChanged = true;
        return item.updatedAt ? item : { ...item, updatedAt: nowIso };
      }
      if (!sameContent(former, item)) {
        anyChanged = true;
        return { ...item, updatedAt: nowIso };
      }
      return item.updatedAt ? item : { ...item, updatedAt: former.updatedAt || item.createdAt || nowIso };
    });

    for (const oldItem of prevArr) {
      if (!nextIds.has(oldItem.id)) {
        nextMeta.deleted[col][oldItem.id] = nowIso;
        anyChanged = true;
      }
    }
  }

  const prevSet = prev?.settings || {};
  const nextSet = next?.settings || {};
  const settingsChanged = SHARED_SETTINGS_KEYS.some((k) => JSON.stringify(prevSet[k]) !== JSON.stringify(nextSet[k]));
  if (settingsChanged) {
    nextMeta.settingsUpdatedAt = nowIso;
    anyChanged = true;
  }
  if (anyChanged || !nextMeta.updatedAt) nextMeta.updatedAt = nowIso;
  return stamped;
}

function itemTimestamp(item) {
  return String(item?.updatedAt || item?.createdAt || '');
}

function mergeCollection(localArr = [], remoteArr = [], localDel = {}, remoteDel = {}) {
  const localMap = new Map(localArr.map((item) => [item.id, item]));
  const remoteMap = new Map(remoteArr.map((item) => [item.id, item]));
  const mergedDel = {};

  const allDelIds = new Set([...Object.keys(localDel), ...Object.keys(remoteDel)]);
  for (const id of allDelIds) {
    const lts = localDel[id] || '';
    const rts = remoteDel[id] || '';
    mergedDel[id] = rts > lts ? rts : lts;
  }

  const orderedIds = [];
  const seen = new Set();
  for (const item of localArr) {
    if (!seen.has(item.id)) { seen.add(item.id); orderedIds.push(item.id); }
  }
  for (const item of remoteArr) {
    if (!seen.has(item.id)) { seen.add(item.id); orderedIds.push(item.id); }
  }

  const merged = [];
  for (const id of orderedIds) {
    const localItem = localMap.get(id);
    const remoteItem = remoteMap.get(id);
    const delTs = mergedDel[id] || '';

    let winner = null;
    if (localItem && remoteItem) {
      winner = itemTimestamp(remoteItem) > itemTimestamp(localItem) ? remoteItem : localItem;
    } else {
      winner = localItem || remoteItem;
    }

    if (!winner) continue;
    const winTs = itemTimestamp(winner);
    if (delTs && delTs >= winTs) {
      // El borrado es más reciente que la última edición del elemento
      continue;
    }
    if (delTs && winTs > delTs) {
      delete mergedDel[id];
    }
    merged.push(structuredClone(winner));
  }

  return { items: merged, deleted: mergedDel };
}

/**
 * Fusiona datos locales y remotos preservando ajustes propios de cada dispositivo.
 */
export function mergeAgenda(local, remote, nowMs = Date.now()) {
  if (!remote) return structuredClone(local);
  if (!local) return structuredClone(remote);

  const lMeta = normalizeSyncMeta(local.syncMeta, nowMs);
  const rMeta = normalizeSyncMeta(remote.syncMeta, nowMs);
  const mergedDeleted = { things: {}, subjects: {}, notes: {} };
  const mergedCols = {};

  for (const col of COLLECTIONS) {
    const res = mergeCollection(
      Array.isArray(local[col]) ? local[col] : [],
      Array.isArray(remote[col]) ? remote[col] : [],
      lMeta.deleted[col],
      rMeta.deleted[col],
    );
    mergedCols[col] = res.items;
    mergedDeleted[col] = res.deleted;
  }

  const mergedSettings = { ...(local.settings || {}) };
  const remoteSettingsNewer = rMeta.settingsUpdatedAt > lMeta.settingsUpdatedAt;
  if (remoteSettingsNewer && isObj(remote.settings)) {
    for (const key of SHARED_SETTINGS_KEYS) {
      if (Object.hasOwn(remote.settings, key)) mergedSettings[key] = structuredClone(remote.settings[key]);
    }
  }

  const latestUpdatedAt = rMeta.updatedAt > lMeta.updatedAt ? rMeta.updatedAt : lMeta.updatedAt;
  const latestSettingsAt = remoteSettingsNewer ? rMeta.settingsUpdatedAt : lMeta.settingsUpdatedAt;

  return {
    ...local,
    ...mergedCols,
    settings: mergedSettings,
    syncMeta: {
      updatedAt: latestUpdatedAt,
      settingsUpdatedAt: latestSettingsAt,
      deleted: mergedDeleted,
    },
  };
}
