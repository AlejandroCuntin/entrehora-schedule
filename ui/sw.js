const CACHE_NAME = 'entrehora-pwa-v22';
const ASSETS = [
  './',
  './index.html',
  './paper.css',
  './views.css',
  './app.js',
  './web-bridge.js',
  './sync-merge.js',
  './sync-client.js',
  './dates.js',
  './settings.js',
  './notes-view.js',
  './tasks-view.js',
  './deadlines-view.js',
  './subjects-view.js',
  './add-modal.js',
  './block-view.js',
  './auto-complete.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
    )),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request)),
  );
});
