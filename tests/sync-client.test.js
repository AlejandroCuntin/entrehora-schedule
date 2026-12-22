import test from 'node:test';
import assert from 'node:assert/strict';
import { createSyncClient, SYNC_CONFIG_KEY } from '../ui/sync-client.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return body === undefined ? '' : JSON.stringify(body);
    },
  };
}

test('signIn conecta con Supabase, fusiona datos remotos y sube cambios locales', async () => {
  const storage = createMemoryStorage();
  let localData = {
    version: 1,
    things: [{ id: 'local-1', title: 'Local', updatedAt: '2026-12-12T10:00:00.000Z' }],
    subjects: [],
    notes: [],
    settings: { theme: 'dark', name: 'Alejandro' },
    syncMeta: { updatedAt: '2026-12-12T10:00:00.000Z', settingsUpdatedAt: '', deleted: { things: {}, subjects: {}, notes: {} } },
  };
  let pushedBody = null;
  const statuses = [];

  const fetchImpl = async (url, opts = {}) => {
    if (url.endsWith('/auth/v1/token?grant_type=password')) {
      return mockResponse(200, {
        access_token: 'tok-1',
        refresh_token: 'ref-1',
        expires_in: 3600,
        user: { id: 'user-abc' },
      });
    }
    if (url.includes('/rest/v1/kora_sync?user_id=eq.user-abc') && opts.method === 'GET') {
      return mockResponse(200, [{
        payload: {
          version: 1,
          things: [{ id: 'mobile-1', title: 'Desde móvil', updatedAt: '2026-12-12T10:05:00.000Z' }],
          subjects: [],
          notes: [],
          settings: { theme: 'dark', name: 'Alejandro' },
          syncMeta: { updatedAt: '2026-12-12T10:05:00.000Z', settingsUpdatedAt: '', deleted: { things: {}, subjects: {}, notes: {} } },
        },
      }]);
    }
    if (url.endsWith('/rest/v1/kora_sync') && opts.method === 'POST') {
      pushedBody = JSON.parse(opts.body);
      return mockResponse(201, '');
    }
    throw new Error(`Unexpected fetch: ${opts.method} ${url}`);
  };

  const client = createSyncClient({
    fetchImpl,
    storage,
    pollIntervalMs: 0,
    getData: () => localData,
    onRemoteData: async (merged) => { localData = merged; },
    onStatus: (s) => statuses.push(s.status),
  });

  const res = await client.signIn({
    url: 'https://demo.supabase.co/',
    anonKey: 'anon-key-123',
    email: 'alejandro@example.com',
    password: 'secret-password',
  });

  assert.equal(res.ok, true);
  assert.equal(client.isConnected(), true);
  assert.deepEqual(localData.things.map((t) => t.id), ['local-1', 'mobile-1']);
  assert.equal(pushedBody.user_id, 'user-abc');
  assert.deepEqual(pushedBody.payload.things.map((t) => t.id), ['local-1', 'mobile-1']);
  assert.equal(client.getState().status, 'synced');
  assert.ok(storage.getItem(SYNC_CONFIG_KEY));

  client.signOut();
  assert.equal(client.isConnected(), false);
  assert.equal(client.getState().status, 'disconnected');
});

test('syncNow maneja errores de red sin romper ni perder sesión', async () => {
  const storage = createMemoryStorage();
  storage.setItem(SYNC_CONFIG_KEY, JSON.stringify({
    url: 'https://demo.supabase.co',
    anonKey: 'anon-key',
    email: 'a@b.com',
    accessToken: 'tok-1',
    refreshToken: 'ref-1',
    userId: 'user-1',
    expiresAt: Date.now() + 3600_000,
    lastSyncedAt: '',
  }));

  const client = createSyncClient({
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
    storage,
    pollIntervalMs: 0,
    getData: () => ({ things: [], subjects: [], notes: [], settings: {} }),
  });

  const res = await client.syncNow();
  assert.equal(res.ok, false);
  assert.equal(res.offline, true);
  assert.equal(client.isConnected(), true);
  assert.equal(client.getState().status, 'offline');
});

test('syncNow muestra error claro si falta crear la tabla kora_sync', async () => {
  const storage = createMemoryStorage();
  storage.setItem(SYNC_CONFIG_KEY, JSON.stringify({
    url: 'https://demo.supabase.co',
    anonKey: 'anon-key',
    email: 'a@b.com',
    accessToken: 'tok-1',
    refreshToken: 'ref-1',
    userId: 'user-1',
    expiresAt: Date.now() + 3600_000,
    lastSyncedAt: '',
  }));

  const client = createSyncClient({
    fetchImpl: async () => mockResponse(404, { code: 'PGRST205', message: 'Not found' }),
    storage,
    pollIntervalMs: 0,
    getData: () => ({ things: [], subjects: [], notes: [], settings: {} }),
  });

  const res = await client.syncNow();
  assert.equal(res.ok, false);
  assert.match(res.error, /kora_sync/);
  assert.equal(client.getState().status, 'error');
});

test('syncNow mantiene compatibilidad automática si solo existe la tabla heredada entrehora_sync', async () => {
  const storage = createMemoryStorage();
  storage.setItem('entrehora:sync:config:v1', JSON.stringify({
    url: 'https://demo.supabase.co',
    anonKey: 'anon-key',
    email: 'a@b.com',
    accessToken: 'tok-1',
    refreshToken: 'ref-1',
    userId: 'user-1',
    expiresAt: Date.now() + 3600_000,
    lastSyncedAt: '',
  }));

  let pushedLegacy = false;
  const client = createSyncClient({
    fetchImpl: async (url, opts = {}) => {
      if (url.includes('/rest/v1/kora_sync')) {
        return mockResponse(404, { code: 'PGRST205', message: 'Not found' });
      }
      if (url.includes('/rest/v1/entrehora_sync?user_id=eq.user-1') && opts.method === 'GET') {
        return mockResponse(200, []);
      }
      if (url.endsWith('/rest/v1/entrehora_sync') && opts.method === 'POST') {
        pushedLegacy = true;
        return mockResponse(201, '');
      }
      throw new Error(`Unexpected fetch: ${opts.method} ${url}`);
    },
    storage,
    pollIntervalMs: 0,
    getData: () => ({ things: [], subjects: [], notes: [], settings: {} }),
  });

  const res = await client.syncNow();
  assert.equal(res.ok, true);
  assert.equal(pushedLegacy, true);
  assert.ok(storage.getItem(SYNC_CONFIG_KEY));
});

test('syncNow renueva automáticamente el token caducado usando refresh_token', async () => {
  const storage = createMemoryStorage();
  storage.setItem(SYNC_CONFIG_KEY, JSON.stringify({
    url: 'https://demo.supabase.co',
    anonKey: 'anon-key',
    email: 'a@b.com',
    accessToken: 'expired-tok',
    refreshToken: 'ref-valid',
    userId: 'user-1',
    expiresAt: Date.now() - 10_000,
    lastSyncedAt: '',
  }));

  let refreshed = false;
  let seenAuth = '';

  const client = createSyncClient({
    fetchImpl: async (url, opts = {}) => {
      if (url.endsWith('/auth/v1/token?grant_type=refresh_token')) {
        refreshed = true;
        return mockResponse(200, {
          access_token: 'fresh-tok',
          refresh_token: 'ref-next',
          expires_in: 3600,
          user: { id: 'user-1' },
        });
      }
      if (url.includes('/rest/v1/kora_sync?user_id=eq.user-1') && opts.method === 'GET') {
        seenAuth = opts.headers.Authorization;
        return mockResponse(200, []);
      }
      if (url.endsWith('/rest/v1/kora_sync') && opts.method === 'POST') {
        return mockResponse(201, '');
      }
      throw new Error(`Unexpected fetch: ${opts.method} ${url}`);
    },
    storage,
    pollIntervalMs: 0,
    getData: () => ({ things: [], subjects: [], notes: [], settings: {} }),
  });

  const res = await client.syncNow();
  assert.equal(res.ok, true);
  assert.equal(refreshed, true);
  assert.equal(seenAuth, 'Bearer fresh-tok');
  assert.equal(client.getState().status, 'synced');
  const saved = JSON.parse(storage.getItem(SYNC_CONFIG_KEY));
  assert.equal(saved.accessToken, 'fresh-tok');
  assert.equal(saved.refreshToken, 'ref-next');
});

test('signIn traduce credenciales incorrectas y signOut clearAll limpia la configuración', async () => {
  const storage = createMemoryStorage();
  const client = createSyncClient({
    fetchImpl: async () => mockResponse(400, { error_description: 'Invalid login credentials' }),
    storage,
    pollIntervalMs: 0,
    getData: () => ({ things: [], subjects: [], notes: [], settings: {} }),
  });

  const res = await client.signIn({
    url: 'https://demo.supabase.co',
    anonKey: 'anon-key',
    email: 'a@b.com',
    password: 'wrong',
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /incorrectos/i);
  assert.equal(client.getState().status, 'error');

  client.signOut({ clearAll: true });
  assert.equal(client.getState().configured, false);
  assert.equal(client.getState().url, '');
});
