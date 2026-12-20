const CACHE_NAME = 'vijar-offline-v2';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './src/styles/themes.css',
  './src/styles/base.css',
  './src/styles/components.css',
  './src/styles/reader.css',
  './src/styles/mahak.css',
  './src/styles/context-menu.css',
  './src/styles/settings.css',
  './src/js/app.js',
  './src/js/utils.js',
  './src/js/state.js',
  './src/js/storage.js',
  './src/js/ink.js',
  './src/js/home.js',
  './src/js/context-menu.js',
  './src/js/reader.js',
  './src/js/mahak.js',
  './src/js/sheets.js',
  './src/js/settings.js',
  './src/js/vina-service.js',
  './src/assets/vijar-header-dark.png',
  './src/assets/vijar-header-light.png',
  './src/assets/vijar-footer-logo.png',
  './src/assets/soha-character.png',
  './src/assets/icons/icon-192.png',
  './src/assets/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // درخواست‌های API هوش مصنوعی و دامنه‌های خارجی همیشه آنلاین هستند
  if (url.origin !== location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(res => {
      const clone = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
      return res;
    }))
  );
});
