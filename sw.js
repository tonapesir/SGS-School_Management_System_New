// SGS School Management System — Offline PWA App Shell + Photo Cache + CDN/Font Cache + Background Sync + Web Push (V30.16)
const CACHE_NAME = 'sgs-school-shell-v30.16';
const PHOTO_CACHE_NAME = 'sgs-photo-thumbs-v1';
const CDN_CACHE_NAME = 'sgs-cdn-libs-v1';
const BG_SYNC_TAG = 'sgs-offline-sync';
const IDB_NAME = 'sgs_school_db_v1';
const IDB_STORE = 'kv';
const PENDING_IDB_KEY = 'pending_queue_v1';
const PHOTO_QUEUE_IDB_KEY = 'pending_photos_v1';
const BG_SYNC_META_KEY = 'bg_sync_meta_v1';

const CORE_SHELL_URLS = [
  './',
  './index.html',
  './script.js?v=30.16',
  './style.css?v=30.16',
  './v30_features.js?v=30.16',
  './v30_features.css?v=30.16',
  './sheet_maint_v3007.js?v=30.16',
  './left_students_v3011.js?v=30.16',
  './push_v3016.js?v=30.16',
  './manifest.json'
];
const OPTIONAL_SHELL_URLS = [
  './icon-192.png',
  './icon-512.png'
];

function openSgsIdb_() {
  return new Promise(function (resolve) {
    try {
      var req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = function (ev) { resolve(ev.target.result); };
      req.onerror = function () { resolve(null); };
      req.onblocked = function () { resolve(null); };
    } catch (e) {
      resolve(null);
    }
  });
}

function idbGetSw_(key) {
  return openSgsIdb_().then(function (db) {
    if (!db) return null;
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(IDB_STORE, 'readonly');
        var req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = function () { resolve(req.result !== undefined ? req.result : null); };
        req.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
  });
}

function idbSetSw_(key, val) {
  return openSgsIdb_().then(function (db) {
    if (!db) return false;
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      } catch (e) { resolve(false); }
    });
  });
}

function parseGasJsonText_(txt) {
  var clean = String(txt || '').trim();
  var m = clean.match(/^[^(]+\((.+)\);?\s*$/s);
  if (m) clean = m[1];
  if (!clean) return null;
  try { return JSON.parse(clean); } catch (e) { return null; }
}

function swPostGas_(url, params) {
  var body = new URLSearchParams();
  Object.keys(params || {}).forEach(function (k) {
    var v = params[k];
    body.append(k, v === null || v === undefined ? '' : String(v));
  });
  return fetch(url, {
    method: 'POST',
    mode: 'cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    redirect: 'follow'
  }).then(function (resp) {
    return resp.text().then(function (txt) {
      var parsed = parseGasJsonText_(txt);
      if (parsed) return parsed;
      return resp.ok ? { status: 'ok' } : { status: 'error', message: 'HTTP ' + resp.status };
    });
  });
}

var _swSyncPromise = null;
function flushOfflineQueuesInSw_() {
  if (_swSyncPromise) return _swSyncPromise;
  _swSyncPromise = (async function () {
    var meta = await idbGetSw_(BG_SYNC_META_KEY);
    if (!meta || !meta.url) return { sent: 0, photos: 0, skipped: 'no_meta' };

    var list = await idbGetSw_(PENDING_IDB_KEY);
    var photos = await idbGetSw_(PHOTO_QUEUE_IDB_KEY);
    list = Array.isArray(list) ? list : [];
    photos = Array.isArray(photos) ? photos : [];

    var sent = 0, photoSent = 0, failed = 0, authStopped = false;

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || item.failed || !item.data) continue;
      if (item.by && meta.username && item.by !== meta.username) continue;

      var payload = Object.assign({}, item.data);
      if (meta.token) payload.token = meta.token;
      if (!payload.requesterUser && meta.username) payload.requesterUser = meta.username;
      if (!payload.requesterRole && meta.role) payload.requesterRole = meta.role;

      var res;
      try {
        res = await swPostGas_(meta.url, payload);
      } catch (netErr) {
        item.tries = (item.tries || 0) + 1;
        item.lastTryAt = Date.now();
        item.lastError = 'Background network retry pending';
        await idbSetSw_(PENDING_IDB_KEY, list);
        throw netErr;
      }

      if (res && res.code === 'auth') {
        authStopped = true;
        break;
      }
      if (res && res.status === 'ok') {
        list.splice(i, 1);
        i--;
        sent++;
        await idbSetSw_(PENDING_IDB_KEY, list);
      } else {
        item.failed = true;
        item.isConflict = !!(res && res.code === 'conflict');
        item.tries = (item.tries || 0) + 1;
        item.lastTryAt = Date.now();
        item.lastError = (res && res.message) ? String(res.message).slice(0, 220) : 'Server rejected';
        failed++;
        await idbSetSw_(PENDING_IDB_KEY, list);
      }
    }

    if (!authStopped) {
      for (var j = 0; j < photos.length; j++) {
        var ph = photos[j];
        if (!ph || ph.failed || !ph.regNo || !ph.b64) continue;
        if (ph.by && meta.username && ph.by !== meta.username) continue;

        var phPayload = {
          action: 'uploadPhoto',
          regNo: ph.regNo,
          photoData: ph.b64,
          mimeType: ph.mimeType || 'image/jpeg',
          requesterUser: meta.username || '',
          requesterRole: meta.role || ''
        };
        if (meta.token) phPayload.token = meta.token;

        var phRes;
        try {
          phRes = await swPostGas_(meta.url, phPayload);
        } catch (phNetErr) {
          ph.tries = (ph.tries || 0) + 1;
          ph.lastTryAt = Date.now();
          ph.lastError = 'Background photo retry pending';
          await idbSetSw_(PHOTO_QUEUE_IDB_KEY, photos);
          throw phNetErr;
        }

        if (phRes && phRes.code === 'auth') {
          authStopped = true;
          break;
        }
        if (phRes && phRes.status === 'ok' && (phRes.photoUrl || phRes.url)) {
          photos.splice(j, 1);
          j--;
          photoSent++;
          await idbSetSw_(PHOTO_QUEUE_IDB_KEY, photos);
        } else {
          ph.failed = true;
          ph.tries = (ph.tries || 0) + 1;
          ph.lastTryAt = Date.now();
          ph.lastError = (phRes && phRes.message) ? String(phRes.message).slice(0, 200) : 'Photo upload failed';
          failed++;
          await idbSetSw_(PHOTO_QUEUE_IDB_KEY, photos);
        }
      }
    }

    if (sent > 0 || photoSent > 0 || failed > 0 || authStopped) {
      await idbSetSw_('bg_sync_last_result_v1', {
        at: Date.now(),
        sent: sent,
        photos: photoSent,
        failed: failed,
        authStopped: authStopped
      });
      try {
        var cls = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
        cls.forEach(function (client) {
          client.postMessage({
            type: 'SGS_BG_SYNC_DONE',
            sent: sent,
            photos: photoSent,
            failed: failed,
            authStopped: authStopped
          });
        });
      } catch (eCli) {}

      if ((sent > 0 || photoSent > 0) && self.registration && self.registration.showNotification && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          await self.registration.showNotification('SGS School System — सिंक पूर्ण', {
            body: '✅ बॅकग्राउंड सिंक: ' + sent + ' नोंदी' + (photoSent ? (' व ' + photoSent + ' फोटो') : '') + ' सर्व्हरवर जतन झाल्या.',
            icon: './icon-192.png',
            tag: 'sgs-bg-sync-ok'
          });
        } catch (eNotif) {}
      }
    }
    return { sent: sent, photos: photoSent, failed: failed, authStopped: authStopped };
  })().finally(function () {
    _swSyncPromise = null;
  });
  return _swSyncPromise;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_SHELL_URLS.map(function (u) {
          return fetch(new Request(u, { cache: 'reload' })).then(function (resp) {
            if (resp && resp.ok) return cache.put(u, resp);
          });
        })
      ).then(function () {
        return Promise.all(
          OPTIONAL_SHELL_URLS.map(function (u) {
            return fetch(u).then(function (resp) {
              if (resp && resp.ok) return cache.put(u, resp);
            }).catch(function () {});
          })
        );
      });
    }).then(function () {
      return self.skipWaiting();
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
    }).then(function () {
      return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        list.forEach(function (cl) {
          try { cl.postMessage({ type: 'SGS_SW_ACTIVATED', version: 'V30.16' }); } catch (eM) {}
        });
      });
    })
  );
});

self.addEventListener('sync', function (event) {
  if (event && event.tag === BG_SYNC_TAG) {
    event.waitUntil(flushOfflineQueuesInSw_());
  }
});

self.addEventListener('periodicsync', function (event) {
  if (event && event.tag === BG_SYNC_TAG) {
    event.waitUntil(flushOfflineQueuesInSw_());
  }
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 2-Tier Photo Thumbnail Caching: Cache-First with background refresh for Google Drive thumbnails (w500)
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

  // Cache-First for immutable CDN libraries & Google Fonts (cuts repeat load latency dramatically)
  if (url.hostname === 'cdnjs.cloudflare.com' ||
      url.hostname === 'cdn.jsdelivr.net' ||
      url.hostname === 'fonts.googleapis.com' ||
      url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CDN_CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (netResp) {
            if (netResp && (netResp.ok || netResp.type === 'opaque')) {
              cache.put(req, netResp.clone()).catch(function () {});
            }
            return netResp;
          });
        });
      })
    );
    return;
  }

  // Never intercept Google Apps Script API, Firebase, or other cross-origin dynamic endpoints
  if (url.origin !== self.location.origin) {
    return;
  }

  // Versioned static app assets (?v=30.XX) are immutable per release -> Cache-First for instant repeat loads
  var isVersionedAsset = /\.(js|css)$/i.test(url.pathname) && url.search.indexOf('v=') !== -1;
  if (isVersionedAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req.url, { cache: 'default', credentials: 'same-origin' }).then(function (networkResp) {
            if (networkResp && networkResp.ok && networkResp.type === 'basic') {
              cache.put(req, networkResp.clone()).catch(function () {});
            }
            return networkResp;
          });
        });
      })
    );
    return;
  }

  // HTML / unversioned navigation: Network-First so new versions always show immediately, with offline fallback
  event.respondWith(
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (networkResp) {
      if (networkResp && networkResp.ok && networkResp.type === 'basic') {
        var copy = networkResp.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy);
        }).catch(function () {});
      }
      return networkResp;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (cached) {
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
  if (!event || !event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'FLUSH_OFFLINE_SYNC') {
    event.waitUntil(flushOfflineQueuesInSw_());
  }
});

// V30.16: WhatsApp-style Background Web Push handler (works even when browser tab is closed)
self.addEventListener('push', function (event) {
  var payload = {};
  try {
    payload = event && event.data ? event.data.json() : {};
  } catch (e) {
    try { payload = { notification: { title: 'SGS शाळा सूचना', body: event.data.text() } }; } catch (e2) {}
  }
  var notif = payload.notification || {};
  var data = payload.data || {};
  var title = notif.title || data.title || 'SGS शाळा सूचना';
  var body = notif.body || data.body || '';
  var tag = data.tag || notif.tag || data.channelId || 'sgs_push';
  var targetPage = data.targetPage || '';
  var urgent = data.urgent === '1' || data.urgent === true;
  var targetUrl = (payload.fcmOptions && payload.fcmOptions.link) ||
    (targetPage ? ('./?target=' + encodeURIComponent(targetPage)) : './');

  event.waitUntil(
    self.registration.showNotification(title, {
      body: body,
      icon: notif.icon || './icon-192.png',
      badge: notif.badge || './icon-192.png',
      tag: tag,
      renotify: urgent,
      requireInteraction: urgent,
      vibrate: urgent ? [180, 80, 180] : undefined,
      data: { targetPage: targetPage, url: targetUrl }
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var d = (event.notification && event.notification.data) || {};
  var targetPage = d.targetPage || '';
  var targetUrl = d.url || (targetPage ? ('./?target=' + encodeURIComponent(targetPage)) : './');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if ('focus' in client) {
          client.focus();
          try { client.postMessage({ type: 'SGS_OPEN_TARGET', targetPage: targetPage }); } catch (ePm) {}
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
