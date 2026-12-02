import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Generates a production Service Worker (dist/sw.js) that precaches all built
 * JS, CSS, HTML, and PWA icon assets so MoneyMate works 100% offline.
 */
function offlinePwaPlugin(): Plugin {
  return {
    name: 'moneymate-offline-pwa',
    apply: 'build',
    generateBundle(_options, bundle) {
      const precacheUrls = new Set<string>([
        '/',
        '/index.html',
        '/manifest.json',
        '/icon-192.png',
        '/icon-512.png',
        '/icon.svg',
      ]);

      for (const fileName of Object.keys(bundle)) {
        if (!fileName.endsWith('.map')) {
          precacheUrls.add('/' + fileName.replace(/^\/+/, ''));
        }
      }

      const cacheVersion = `moneymate-offline-${Date.now()}`;
      const swSource = `// MoneyMate Production Offline Service Worker
const CACHE_NAME = '${cacheVersion}';
const PRECACHE_ASSETS = ${JSON.stringify(Array.from(precacheUrls), null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // For page navigation, serve cached index.html immediately if offline
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Cache-first for all app JS/CSS/icons/manifest so offline load is instant
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkRes;
      });
    })
  );
});
`;

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: swSource,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), offlinePwaPlugin()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: true,
  },
});
