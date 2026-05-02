/* ─────────────────────────────────────────────
   Dilog Service Worker
   Strategy: Cache-first for all app assets.
   The app is fully self-contained (one HTML file)
   so it works 100 % offline after the first load.
───────────────────────────────────────────── */

const CACHE_NAME = 'dilog-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png'
];

/* ── Install: pre-cache all app shell assets ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

/* ── Activate: delete old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* ── Fetch: cache-first, fall back to network ── */
self.addEventListener('fetch', event => {
  // Only handle GET requests for same-origin / relative URLs
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        // Cache ok responses and opaque cross-origin responses
        if (!response || (!response.ok && response.type !== 'opaque')) return response;

        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        // For navigation requests return the cached app shell
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
