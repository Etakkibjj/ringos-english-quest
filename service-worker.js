const CACHE_NAME = 'ringo-english-quest-v2';
const APP_ROOT = new URL('./', self.registration.scope);
const INDEX_URL = new URL('index.html', APP_ROOT);
const APP_FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './curriculum.js',
  './manifest.webmanifest',
  './favicon.ico',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png'
].map(path => new URL(path, APP_ROOT).href);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('ringo-english-quest-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const rootPath = APP_ROOT.pathname.endsWith('/') ? APP_ROOT.pathname : `${APP_ROOT.pathname}/`;
  if (url.origin !== APP_ROOT.origin || !url.pathname.startsWith(rootPath)) return;

  // Keep navigation fresh online and show the cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            return caches.open(CACHE_NAME)
              .then(cache => cache.put(INDEX_URL.href, copy))
              .then(() => response);
          }
          return response;
        })
        .catch(() => caches.match(INDEX_URL.href))
    );
    return;
  }

  // App files are cached first; missing resources are fetched and cached.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          return caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy))
            .then(() => response);
        }
        return response;
      });
    }).catch(() => caches.match(request))
  );
});
