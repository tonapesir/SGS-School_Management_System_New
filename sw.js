// SGS School Management System — Offline PWA App Shell + 2-Tier Photo Thumbnail Cache (V19.68c)
const CACHE_NAME = 'sgs-school-shell-v19.68c';
const PHOTO_CACHE_NAME = 'sgs-photo-thumbs-v1';
const CORE_SHELL_URLS = [
  './',
  './index.html',
  './script.js',
  './style.css',
  './manifest.json'
];
const OPTIONAL_SHELL_URLS = [
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_SHELL_URLS).then(function () {
        return Promise.all(
          OPTIONAL_SHELL_URLS.map(function (u) {
            return fetch(u).then(function (resp) {
              if (resp && resp.ok) return cache.put(u, resp);
            }).catch(function () {});
          })
        );
      });
    }).then(function () {
      if (!self.registration || !self.registration.active) {
        return self.skipWaiting();
      }
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k.indexOf('sgs-school-shell-') === 0 && k !== CACHE_NAME) {
            return caches.delete(k);
          }
          // Preserve PHOTO_CACHE_NAME across app-shell updates for offline class thumbnails
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 2-Tier Photo Thumbnail Caching: Cache-First with background refresh for Google Drive thumbnails (w300)
  if (url.hostname === 'drive.google.com' && url.pathname.indexOf('/thumbnail') === 0) {
    event.respondWith(
      caches.open(PHOTO_CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var netFetch = fetch(req).then(function (netResp) {
            if (netResp && (netResp.ok || netResp.type === 'opaque')) {
              cache.put(req, netResp.clone()).catch(function () {});
            }
            return netResp;
          }).catch(function () {
            return cached || new Response('', { status: 504, statusText: 'Photo Offline' });
          });
          return cached || netFetch;
        });
      })
    );
    return;
  }

  // Never intercept Google Apps Script API, Firebase, or other cross-origin dynamic endpoints
  if (url.origin !== self.location.origin) {
    return;
  }

  // Same-origin App Shell: Network-First so code updates apply immediately, falling back to cache offline
  event.respondWith(
    fetch(req).then(function (networkResp) {
      if (networkResp && networkResp.ok && networkResp.type === 'basic') {
        var copy = networkResp.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy);
        }).catch(function () {});
      }
      return networkResp;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
