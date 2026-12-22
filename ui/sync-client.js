// Cliente de sincronización bidireccional con Supabase REST (sin SDK ni bundler).
import { mergeAgenda } from './sync-merge.js';

export const SYNC_CONFIG_KEY = 'kora:sync:config:v1';
const LEGACY_SYNC_CONFIG_KEY = 'entrehora:sync:config:v1';
const PRIMARY_SYNC_TABLE = 'kora_sync';
const LEGACY_SYNC_TABLE = 'entrehora_sync';

export const SUPABASE_SETUP_SQL = `create table if not exists public.kora_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.kora_sync enable row level security;

grant select, insert, update, delete on public.kora_sync to authenticated;

create policy "own_data" on public.kora_sync
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

function normalizeUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function agendaFingerprint(data) {
  if (!data || typeof data !== 'object') return '';
  return JSON.stringify({
    things: data.things || [],
    subjects: data.subjects || [],
    notes: data.notes || [],
    settings: data.settings || {},
    syncMeta: data.syncMeta || null,
  });
}

function readStoredConfig(storage) {
  try {
    const raw = storage?.getItem?.(SYNC_CONFIG_KEY) ?? storage?.getItem?.(LEGACY_SYNC_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredConfig(storage, cfg) {
  try {
    if (!storage?.setItem) return;
    if (!cfg) {
      storage.removeItem?.(SYNC_CONFIG_KEY);
      storage.removeItem?.(LEGACY_SYNC_CONFIG_KEY);
      return;
    }
    storage.setItem(SYNC_CONFIG_KEY, JSON.stringify(cfg));
    storage.removeItem?.(LEGACY_SYNC_CONFIG_KEY);
  } catch {
    // Ignorar cuotas o entornos sin storage
  }
}

function translateAuthError(status, payload) {
  const raw = String(payload?.error_description || payload?.msg || payload?.message || '').toLowerCase();
  if (raw.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (raw.includes('email not confirmed')) return 'Confirma tu correo en Supabase antes de conectar.';
  if (raw.includes('user already registered')) return 'Ese correo ya existe. Prueba a iniciar sesión.';
  if (raw.includes('password should be')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (status === 401 || status === 403) return 'Anon Key o sesión no válida.';
  return payload?.error_description || payload?.msg || payload?.message || `Error de autenticación (${status}).`;
}

function isMissingTableResponse(status, payload) {
  const code = String(payload?.code || '');
  return status === 404 || code === '42P01' || code === 'PGRST205';
}

function translateRestError(status, payload) {
  const msg = String(payload?.message || '');
  if (isMissingTableResponse(status, payload)) {
    return 'Falta crear la tabla kora_sync en Supabase (abre "Cómo configurarlo").';
  }
  if (status === 401 || status === 403) return 'Sesión caducada o sin permiso RLS. Vuelve a conectar.';
  return msg || `Error de sincronización (${status}).`;
}

export function createSyncClient({
  fetchImpl = (...args) => globalThis.fetch(...args),
  storage = globalThis.localStorage,
  getData,
  onRemoteData,
  onStatus,
  pollIntervalMs = 15000,
  pushDebounceMs = 1200,
} = {}) {
  let config = readStoredConfig(storage) || {
    url: '',
    anonKey: '',
    email: '',
    accessToken: '',
    refreshToken: '',
    userId: '',
    expiresAt: 0,
    lastSyncedAt: '',
  };

  let status = config.accessToken && config.url && config.anonKey ? 'idle' : 'disconnected';
  let message = status === 'disconnected' ? 'Sin conectar' : 'Conectado';
  let syncing = false;
  let pendingSync = false;
  let pushTimer = null;
  let pollTimer = null;
  let autoSyncAttached = false;

  const isConnected = () => Boolean(config.url && config.anonKey && config.accessToken && config.userId);

  function emit(nextStatus = status, nextMessage = message) {
    status = nextStatus;
    message = nextMessage;
    onStatus?.(getState());
  }

  function persistConfig() {
    writeStoredConfig(storage, config);
  }

  function getState() {
    return {
      configured: Boolean(config.url && config.anonKey),
      connected: isConnected(),
      status,
      message,
      url: config.url || '',
      anonKey: config.anonKey || '',
      email: config.email || '',
      lastSyncedAt: config.lastSyncedAt || '',
    };
  }

  async function requestJson(url, options = {}) {
    const res = await fetchImpl(url, options);
    const text = await res.text();
    let json = null;
    if (text) {
      try { json = JSON.parse(text); } catch { json = null; }
    }
    return { ok: res.ok, status: res.status, json, text };
  }

  async function refreshSession() {
    if (!config.url || !config.anonKey || !config.refreshToken) return false;
    const { ok, status: st, json } = await requestJson(
      `${config.url}/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: config.refreshToken }),
      },
    );
    if (!ok || !json?.access_token) {
      config.accessToken = '';
      config.refreshToken = '';
      config.expiresAt = 0;
      persistConfig();
      emit('error', translateAuthError(st, json));
      return false;
    }
    config.accessToken = json.access_token;
    config.refreshToken = json.refresh_token || config.refreshToken;
    config.userId = json.user?.id || config.userId;
    config.expiresAt = Date.now() + Number(json.expires_in || 3600) * 1000;
    persistConfig();
    return true;
  }

  async function ensureValidSession() {
    if (!isConnected()) return false;
    if (config.expiresAt && config.expiresAt - Date.now() < 60_000) {
      return refreshSession();
    }
    return true;
  }

  async function signIn({ url, anonKey, email, password, mode = 'signin' } = {}) {
    const cleanUrl = normalizeUrl(url);
    const cleanKey = String(anonKey || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanPass = String(password || '');

    if (!cleanUrl.startsWith('https://')) {
      emit('error', 'La URL de Supabase debe empezar por https://');
      return { ok: false, error: message };
    }
    if (!cleanKey || !cleanEmail || !cleanPass) {
      emit('error', 'Rellena URL, Anon Key, correo y contraseña.');
      return { ok: false, error: message };
    }

    emit('syncing', mode === 'signup' ? 'Creando cuenta…' : 'Conectando…');
    try {
      const endpoint = mode === 'signup'
        ? `${cleanUrl}/auth/v1/signup`
        : `${cleanUrl}/auth/v1/token?grant_type=password`;

      const { ok, status: st, json } = await requestJson(endpoint, {
        method: 'POST',
        headers: {
          apikey: cleanKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: cleanEmail, password: cleanPass }),
      });

      if (!ok) {
        const err = translateAuthError(st, json);
        emit('error', err);
        return { ok: false, error: err };
      }

      const session = json?.access_token ? json : json?.session;
      const user = json?.user || session?.user;

      config = {
        ...config,
        url: cleanUrl,
        anonKey: cleanKey,
        email: cleanEmail,
      };

      if (!session?.access_token || !user?.id) {
        persistConfig();
        const info = 'Cuenta creada. Revisa tu correo para confirmarla y luego pulsa Conectar.';
        emit('disconnected', info);
        return { ok: true, needsConfirmation: true, message: info };
      }

      config.accessToken = session.access_token;
      config.refreshToken = session.refresh_token || '';
      config.userId = user.id;
      config.expiresAt = Date.now() + Number(session.expires_in || 3600) * 1000;
      persistConfig();

      const syncRes = await syncNow();
      startAutoSync();
      return { ok: syncRes.ok, error: syncRes.error };
    } catch {
      const err = 'No se pudo contactar con Supabase. Comprueba la conexión y la URL.';
      emit('offline', err);
      return { ok: false, error: err };
    }
  }

  function signOut({ clearAll = false } = {}) {
    stopAutoSync();
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (clearAll) {
      config = {
        url: '', anonKey: '', email: '', accessToken: '',
        refreshToken: '', userId: '', expiresAt: 0, lastSyncedAt: '',
      };
    } else {
      config = {
        ...config,
        accessToken: '',
        refreshToken: '',
        userId: '',
        expiresAt: 0,
      };
    }
    persistConfig();
    emit('disconnected', 'Sesión cerrada');
  }

  async function syncNow() {
    if (!isConnected()) return { ok: false, skipped: true };
    if (syncing) {
      pendingSync = true;
      return { ok: true, queued: true };
    }

    syncing = true;
    emit('syncing', 'Sincronizando…');
    try {
      const valid = await ensureValidSession();
      if (!valid) return { ok: false, error: message };

      const authHeaders = {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      };

      let syncTable = config.syncTable || PRIMARY_SYNC_TABLE;
      const makePullUrl = (table) => `${config.url}/rest/v1/${table}?user_id=eq.${encodeURIComponent(config.userId)}&select=payload,updated_at`;
      let pullRes = await requestJson(makePullUrl(syncTable), { method: 'GET', headers: authHeaders });

      if (pullRes.status === 401 && config.refreshToken) {
        const refreshed = await refreshSession();
        if (refreshed) {
          authHeaders.Authorization = `Bearer ${config.accessToken}`;
          pullRes = await requestJson(makePullUrl(syncTable), { method: 'GET', headers: authHeaders });
        }
      }

      // Compatibilidad automática sin corte si el usuario creó previamente la tabla heredada.
      if (!pullRes.ok && syncTable === PRIMARY_SYNC_TABLE && isMissingTableResponse(pullRes.status, pullRes.json)) {
        const legacyRes = await requestJson(makePullUrl(LEGACY_SYNC_TABLE), { method: 'GET', headers: authHeaders });
        if (legacyRes.ok) {
          syncTable = LEGACY_SYNC_TABLE;
          config.syncTable = LEGACY_SYNC_TABLE;
          pullRes = legacyRes;
        }
      }

      if (!pullRes.ok) {
        const err = translateRestError(pullRes.status, pullRes.json);
        emit('error', err);
        return { ok: false, error: err };
      }

      const rows = Array.isArray(pullRes.json) ? pullRes.json : [];
      const remotePayload = rows[0]?.payload || null;
      const localData = getData ? getData() : null;

      if (!localData) {
        emit('idle', 'Sin datos locales');
        return { ok: false, error: 'Sin datos locales' };
      }

      const merged = remotePayload ? mergeAgenda(localData, remotePayload) : structuredClone(localData);
      const localChanged = agendaFingerprint(merged) !== agendaFingerprint(localData);
      const remoteNeedsPush = !remotePayload || agendaFingerprint(merged) !== agendaFingerprint(remotePayload);

      if (localChanged && onRemoteData) {
        await onRemoteData(merged);
      }

      if (remoteNeedsPush) {
        const pushRes = await requestJson(`${config.url}/rest/v1/${syncTable}`, {
          method: 'POST',
          headers: {
            ...authHeaders,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            user_id: config.userId,
            payload: merged,
            updated_at: new Date().toISOString(),
          }),
        });
        if (!pushRes.ok) {
          const err = translateRestError(pushRes.status, pushRes.json);
          emit('error', err);
          return { ok: false, error: err };
        }
      }

      config.lastSyncedAt = new Date().toISOString();
      persistConfig();
      emit('synced', 'Sincronizado');
      return { ok: true, localChanged, pushed: remoteNeedsPush };
    } catch {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const err = offline ? 'Sin conexión (se sincronizará al volver).' : 'Error de red al sincronizar.';
      emit('offline', err);
      return { ok: false, offline: true, error: err };
    } finally {
      syncing = false;
      if (pendingSync) {
        pendingSync = false;
        setTimeout(() => { syncNow(); }, 250);
      }
    }
  }

  function schedulePush() {
    if (!isConnected()) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      syncNow();
    }, pushDebounceMs);
  }

  function handleVisibility() {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible' && isConnected()) {
      syncNow();
    }
  }

  function handleOnline() {
    if (isConnected()) syncNow();
  }

  function startAutoSync() {
    if (!isConnected()) return;
    if (!pollTimer && pollIntervalMs > 0) {
      pollTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        syncNow();
      }, pollIntervalMs);
    }
    if (!autoSyncAttached && typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
      window.addEventListener('online', handleOnline);
      autoSyncAttached = true;
    }
  }

  function stopAutoSync() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (autoSyncAttached && typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      autoSyncAttached = false;
    }
  }

  return {
    getState,
    isConnected,
    signIn,
    signOut,
    syncNow,
    schedulePush,
    startAutoSync,
    stopAutoSync,
  };
}
