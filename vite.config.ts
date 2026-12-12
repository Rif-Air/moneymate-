import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';

const basePath = process.env.VITE_BASE_PATH || '/';
const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

/**
 * Generates a production Service Worker (dist/sw.js) and version.json
 * so MoneyMate works 100% offline and supports in-app version update checks.
 */
function offlinePwaPlugin(base: string): Plugin {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return {
    name: 'moneymate-offline-pwa',
    apply: 'build',
    generateBundle(_options, bundle) {
      const precacheUrls = new Set<string>([
        prefix,
        `${prefix}index.html`,
        `${prefix}manifest.json`,
        `${prefix}logo.png`,
        `${prefix}icon-192.png`,
        `${prefix}icon-512.png`,
        `${prefix}icon.svg`,
      ]);

      for (const fileName of Object.keys(bundle)) {
        if (!fileName.endsWith('.map')) {
          precacheUrls.add(`${prefix}${fileName.replace(/^\/+/, '')}`);
        }
      }

      const versionMeta = {
        version: pkg.version,
        builtAt: new Date().toISOString(),
        otaBundleUrl: 'https://rif-air.github.io/moneymate-/moneymate-ota.zip',
        apkUrl: 'https://github.com/Rif-Air/moneymate-/releases/latest/download/MoneyMate.apk',
        releasePage: 'https://github.com/Rif-Air/moneymate-/releases/latest',
        notes: 'Google Sign-In across Android & Web, Email & Password sync, Change Login Credentials in Profile, and 1-tap OTA updates',
      };

      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(versionMeta, null, 2),
      });

      const cacheVersion = `moneymate-offline-${Date.now()}`;
      const swSource = `// MoneyMate Production Offline Service Worker
const CACHE_NAME = '${cacheVersion}';
const PRECACHE_ASSETS = ${JSON.stringify(Array.from(precacheUrls), null, 2)};
const INDEX_URL = '${prefix}index.html';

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
          caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, clone));
          return res;
        })
        .catch(() => caches.match(INDEX_URL).then((r) => r || caches.match('${prefix}')))
    );
    return;
  }

  // Cache-first for all app JS/CSS/icons/manifest so offline load is instant
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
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
  base: basePath,
  plugins: [react(), offlinePwaPlugin(basePath)],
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
