import { normalizeNotifications, normalizeSettings } from './settings.js';
import { normalizeSyncMeta } from './sync-merge.js';

export const WEB_DATA_KEY = 'kora:web:data:v1';
const LEGACY_WEB_DATA_KEY = 'entrehora:web:data:v1';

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

export function createWebRenglonBridge(storage, { isPhone = false } = {}) {
  const readLocal = () => {
    try {
      const raw = storage?.getItem?.(WEB_DATA_KEY) ?? storage?.getItem?.(LEGACY_WEB_DATA_KEY);
      if (!raw) return defaultWebData(isPhone);
      const parsed = JSON.parse(raw);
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
    } catch {
      return defaultWebData(isPhone);
    }
  };

  const writeLocal = (data) => {
    try {
      storage?.setItem?.(WEB_DATA_KEY, JSON.stringify(data));
      storage?.removeItem?.(LEGACY_WEB_DATA_KEY);
      return true;
    } catch {
      return false;
    }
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
        const blob = new Blob([JSON.stringify(readLocal(), null, 2)], { type: 'application/json' });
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
        const cur = readLocal();
        const next = { ...cur, settings: normalizeSettings({ defaultView: isPhone ? 'day' : 'week' }) };
        writeLocal(next);
        return next;
      },
      getNotification: async () => readLocal().notificationSettings,
      updateNotification: async (changes) => {
        const cur = readLocal();
        cur.notificationSettings = normalizeNotifications({ ...cur.notificationSettings, ...changes });
        writeLocal(cur);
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
