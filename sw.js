// QuestOS v4 — Offline-First Cache-First Service Worker ("Living Sanctuary + Depth/3D")
// Strictly bypasses /api/*, /media/*, and cross-origin api.github.com so live sync never goes stale.
// Lazy 3D assets (vendor/three/*, src/sanctuary_3d.js, assets/models/*.glb) are runtime-cached on first use.

const CACHE_NAME = 'quest-os-v4-depth-3d';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './fonts/InstrumentSerif-Regular.woff2',
  './fonts/InstrumentSerif-Italic.woff2',
  './fonts/Geist-Variable.woff2',
  './fonts/GeistMono-Variable.woff2',
  './assets/worlds/seeded_clearing.jpg',
  './assets/worlds/seeded_clearing_depth.jpg',
  './assets/worlds/sunlit_grove.jpg',
  './assets/worlds/sunlit_grove_depth.jpg',
  './assets/worlds/terrace_homestead.jpg',
  './assets/worlds/terrace_homestead_depth.jpg',
  './assets/worlds/sacred_valley.jpg',
  './assets/worlds/sacred_valley_depth.jpg',
  './src/model.js',
  './src/icons.js',
  './src/components.js',
  './src/sanctuary_depth.js',
  './src/audio.js',
  './src/agent_bridge.js',
  './src/storage.js',
  './src/cloud_sync.js',
  './src/qr.js',
  './src/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.hostname === 'api.github.com') return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/')) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
