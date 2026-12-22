const CACHE_NAME = 'cadencea-web-v19';
const APP_FILES = [
  './',
  './index.html',
  './cadei.html',
  './home.css',
  './style.css',
  './cadei.css',
  './script.js',
  './artwork.js',
  './manifest.json',
  './cadencea-banner.png',
  './cadencea-logo-hero-transparent.png',
  './favicon.ico',
  './favicon.png',
  './cadencea-16.png',
  './cadencea-32.png',
  './cadencea-48.png',
  './cadencea-180.png',
  './cadencea-192.png',
  './cadencea-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('cadencea-web-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }))
  );
});
