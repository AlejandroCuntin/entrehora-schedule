import { normalizeNotifications, normalizeSettings } from './settings.js';
import { normalizeSyncMeta } from './sync-merge.js';

export const WEB_DATA_KEY = 'kora:web:data:v1';
const LEGACY_WEB_DATA_KEY = 'entrehora:web:data:v1';
const IDB_NAME = 'kora-web-store';
const IDB_STORE = 'kv';

function openIdb(idbFactory) {
  if (!idbFactory || typeof idbFactory.open !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = idbFactory.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(idbFactory, key) {
  const db = await openIdb(idbFactory);
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => { db.close(); resolve(req.result ?? null); };
      req.onerror = () => { db.close(); resolve(null); };
    } catch {
      try { db.close(); } catch {}
      resolve(null);
    }
  });
}

async function idbSet(idbFactory, key, value) {
  const db = await openIdb(idbFactory);
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
      tx.onabort = () => { db.close(); resolve(false); };
    } catch {
      try { db.close(); } catch {}
      resolve(false);
    }
  });
}

export function defaultWebData(isPhone = false) {
  return {
    version: 1,
    settings: normalizeSettings({ defaultView: isPhone ? 'day' : 'week', fullscreenOnStart: false }),
    notificationSettings: normalizeNotifications(),
    subjects: [],
    things: [],
    notes: [],
    syncMeta: normalizeSyncMeta(),
    habits: [],
    habitLog: {},
    goals: {},
    sessions: [],
    titleMemory: {},
  };
}

function normalizeParsedWebData(parsed, isPhone) {
  if (!parsed || typeof parsed !== 'object') return defaultWebData(isPhone);
  return {
    ...defaultWebData(isPhone),
    ...parsed,
    settings: normalizeSettings(parsed.settings),
    notificationSettings: normalizeNotifications(parsed.notificationSettings),
    syncMeta: normalizeSyncMeta(parsed.syncMeta),
    subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
    things: Array.isArray(parsed.things) ? parsed.things : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
  };
}

export function createWebRenglonBridge(storage, { isPhone = false, idb = (typeof indexedDB !== 'undefined' ? indexedDB : null) } = {}) {
  let memoryCache = null;

  const readLocalSync = () => {
    try {
      const raw = storage?.getItem?.(WEB_DATA_KEY) ?? storage?.getItem?.(LEGACY_WEB_DATA_KEY);
      if (!raw) return null;
      return normalizeParsedWebData(JSON.parse(raw), isPhone);
    } catch {
      return null;
    }
  };

  const readLocal = async () => {
    if (memoryCache) return structuredClone(memoryCache);
    const fromLs = readLocalSync();
    const fromIdbRaw = await idbGet(idb, WEB_DATA_KEY);
    const fromIdb = fromIdbRaw ? normalizeParsedWebData(fromIdbRaw, isPhone) : null;
    let chosen = fromLs || fromIdb || defaultWebData(isPhone);
    if (fromLs && fromIdb) {
      const lsTs = String(fromLs.syncMeta?.updatedAt || '');
      const idbTs = String(fromIdb.syncMeta?.updatedAt || '');
      chosen = idbTs >= lsTs ? fromIdb : fromLs;
    }
    memoryCache = structuredClone(chosen);
    return structuredClone(chosen);
  };

  const writeLocal = async (data) => {
    memoryCache = structuredClone(data);
    let lsOk = false;
    try {
      storage?.setItem?.(WEB_DATA_KEY, JSON.stringify(data));
      storage?.removeItem?.(LEGACY_WEB_DATA_KEY);
      lsOk = true;
    } catch {
      lsOk = false;
    }
    // IndexedDB ofrece cientos de MB en móvil/web (ideal cuando hay imágenes en Notas).
    const idbOk = await idbSet(idb, WEB_DATA_KEY, memoryCache);
    return lsOk || idbOk;
  };

  let openingCb = null;
  let openingTriggered = false;

  return {
    isWeb: true,
    load: async () => readLocal(),
    save: async (data) => writeLocal(data),
    system: {
      info: async () => ({ version: '1.0.0 (Web/PWA)', folder: 'Almacenamiento del navegador', loginAvailable: false }),
      diagnostics: async () => false,
    },
    onPrepareClose: () => {},
    onCloseCanceled: () => {},
    backup: {
      openFolder: async () => {},
      exportFile: async () => {
        if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
        const current = await readLocal();
        const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kora-copia-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
      },
      importFile: async () => false,
      list: async () => [],
      create: async () => false,
      preview: async () => null,
      restore: async () => null,
    },
    settings: {
      reset: async () => {
        const cur = await readLocal();
        const next = { ...cur, settings: normalizeSettings({ defaultView: isPhone ? 'day' : 'week' }) };
        await writeLocal(next);
        return next;
      },
      getNotification: async () => (await readLocal()).notificationSettings,
      updateNotification: async (changes) => {
        const cur = await readLocal();
        cur.notificationSettings = normalizeNotifications({ ...cur.notificationSettings, ...changes });
        await writeLocal(cur);
        return cur.notificationSettings;
      },
    },
    win: {
      minimize: () => {},
      toggleFullscreen: () => {},
      close: () => {},
      isFullscreen: async () => false,
      onFullscreenChange: () => {},
      onReset: () => {},
    },
    notifications: {
      onOpen: () => {},
      onOpening: (cb) => { openingCb = typeof cb === 'function' ? cb : null; },
      ready: () => {
        if (openingTriggered || !openingCb) return;
        openingTriggered = true;
        setTimeout(() => openingCb?.(), 150);
      },
      test: async () => false,
    },
  };
}

export function ensureWebBridge() {
  if (typeof window === 'undefined') return false;
  if (window.renglon) {
    document.documentElement.dataset.env = 'desktop';
    return false;
  }

  document.documentElement.dataset.env = 'web';
  const isPhone = window.innerWidth <= 768;
  window.renglon = createWebRenglonBridge(window.localStorage, { isPhone });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  }

  return true;
}
