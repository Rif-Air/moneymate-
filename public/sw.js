// Service Worker for MoneyMate PWA
const CACHE_NAME = 'moneymate-cache-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    })
  );
  self.clients.claim();
});

// Pass-through fetch to prevent blocking ES modules / Vite dynamic chunks
self.addEventListener('fetch', (event) => {
  // Let the browser fetch normally; do not intercept vite or dynamic scripts
  return;
});
