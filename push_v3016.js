/* =====================================================================
 * SGS School Management System — V30.16
 * Zero-Cost WhatsApp-Style FCM Web Push Notifications (PWA)
 * - Uses Firebase Cloud Messaging (HTTP v1 via Code.gs Script Properties)
 * - ZERO private keys in client code; public config fetched from server
 * - Always authenticates with currentUser.token (via jsonpRequest / POST)
 * - Battery-safe: event-driven Web Push via Service Worker (no polling)
 * ===================================================================== */
(function () {
  'use strict';

  var LS_TOKEN_KEY = 'sgs_fcm_web_token_v1';
  var LS_OPT_OUT_KEY = 'sgs_fcm_web_optout_v1';
  var _pushState = {
    inited: false,
    config: null,
    token: '',
    messaging: null,
    busy: false,
    lastErr: ''
  };

  function getGasUrl_() {
    try {
      var el = document.getElementById('sheetsUrl');
      if (el && el.value) return el.value.trim();
      return (localStorage.getItem('sgs_sheets_url') || '').trim();
    } catch (e) {
      return '';
    }
  }

  function getAuthToken_() {
    try {
      return (typeof currentUser !== 'undefined' && currentUser && currentUser.token) ? String(currentUser.token) : '';
    } catch (e) {
      return '';
    }
  }

  function getCurrentRole_() {
    try {
      return (typeof currentUser !== 'undefined' && currentUser && currentUser.role) ? String(currentUser.role).toLowerCase() : '';
    } catch (e) {
      return '';
    }
  }

  function getCurrentUsername_() {
    try {
      return (typeof currentUser !== 'undefined' && currentUser && currentUser.username) ? String(currentUser.username) : '';
    } catch (e) {
      return '';
    }
  }

  function pushGet_(params) {
    return new Promise(function (resolve) {
      var req = Object.assign({}, params || {});
      var tok = getAuthToken_();
      if (tok && !req.token) req.token = tok;
      if (typeof window.jsonpRequest === 'function') {
        try {
          window.jsonpRequest(req, function (r) { resolve(r || { status: 'error', message: 'Empty response' }); });
          return;
        } catch (e) {}
      }
      var url = getGasUrl_();
      if (!url) return resolve({ status: 'error', message: 'GAS URL सेट नाही.' });
      var qs = Object.keys(req).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(req[k] == null ? '' : String(req[k]));
      }).join('&');
      fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + qs)
        .then(function (r) { return r.json(); })
        .then(resolve)
        .catch(function (err) { resolve({ status: 'error', message: String(err) }); });
    });
  }

  function pushPost_(params) {
    return new Promise(function (resolve) {
      var url = getGasUrl_();
      if (!url) return resolve({ status: 'error', message: 'GAS URL सेट नाही.' });
      var req = Object.assign({}, params || {});
      var tok = getAuthToken_();
      if (tok && !req.token) req.token = tok;
      if (typeof currentUser !== 'undefined' && currentUser) {
        if (!req.requesterUser && currentUser.username) req.requesterUser = currentUser.username;
        if (!req.requesterRole && currentUser.role) req.requesterRole = currentUser.role;
      }
      var body = new URLSearchParams();
      Object.keys(req).forEach(function (k) {
        body.append(k, req[k] == null ? '' : String(req[k]));
      });
      fetch(url, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        redirect: 'follow'
      }).then(function (resp) {
        return resp.text().then(function (txt) {
          var clean = String(txt || '').trim();
          var m = clean.match(/^[^(]+\((.+)\);?\s*$/s);
          if (m) clean = m[1];
          try { resolve(JSON.parse(clean)); } catch (e) { resolve(resp.ok ? { status: 'ok' } : { status: 'error', message: 'HTTP ' + resp.status }); }
        });
      }).catch(function (err) {
        // Fallback to jsonpRequest if CORS POST fails
        pushGet_(req).then(resolve);
      });
    });
  }

  function loadScriptOnce_(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-sgs-src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') return resolve();
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', reject);
        return;
      }
      var sc = document.createElement('script');
      sc.src = src;
      sc.async = true;
      sc.setAttribute('data-sgs-src', src);
      sc.onload = function () { sc.setAttribute('data-loaded', '1'); resolve(); };
      sc.onerror = function () { reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(sc);
    });
  }

  function ensureFirebaseMessaging_(cfg) {
    if (_pushState.messaging) return Promise.resolve(_pushState.messaging);
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.messagingSenderId || !cfg.webAppId) {
      return Promise.reject(new Error('Web Firebase config अपूर्ण आहे (FCM_WEB_API_KEY / FCM_WEB_APP_ID / FCM_VAPID_PUBLIC_KEY).'));
    }
    var base = 'https://www.gstatic.com/firebasejs/10.14.1/';
    return loadScriptOnce_(base + 'firebase-app-compat.js')
      .then(function () { return loadScriptOnce_(base + 'firebase-messaging-compat.js'); })
      .then(function () {
        if (!window.firebase) throw new Error('Firebase SDK लोड झाले नाही.');
        var appName = 'sgs-push-app';
        var app = null;
        try {
          app = (window.firebase.apps || []).find(function (a) { return a.name === appName; }) || null;
        } catch (e) {}
        if (!app) {
          app = window.firebase.initializeApp({
            apiKey: cfg.apiKey,
            authDomain: cfg.authDomain || (cfg.projectId + '.firebaseapp.com'),
            projectId: cfg.projectId,
            storageBucket: cfg.storageBucket || '',
            messagingSenderId: cfg.messagingSenderId,
            appId: cfg.webAppId
          }, appName);
        }
        var msg = window.firebase.messaging(app);
        _pushState.messaging = msg;
        try {
          msg.onMessage(function (payload) {
            var n = (payload && payload.notification) || {};
            var d = (payload && payload.data) || {};
            var title = n.title || d.title || 'SGS शाळा सूचना';
            var body = n.body || d.body || '';
            var target = d.targetPage || '';
            if (typeof window.showCacheToast === 'function') {
              window.showCacheToast('🔔 ' + title + (body ? (' — ' + body) : ''), '#0f2d52', '#ffe082');
            }
            if (target && typeof Notification !== 'undefined' && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.controller) {
              try {
                navigator.serviceWorker.ready.then(function (reg) {
                  reg.showNotification(title, {
                    body: body,
                    icon: './icon-192.png',
                    badge: './icon-192.png',
                    tag: d.tag || d.channelId || 'sgs_push',
                    data: { targetPage: target, url: './?target=' + encodeURIComponent(target) }
                  });
                });
              } catch (eSn) {}
            }
          });
        } catch (eOm) {}
        return msg;
      });
  }

  function registerTokenWithServer_(fcmToken) {
    var info = (navigator.platform || 'Web') + ' • ' + ((navigator.userAgent || '').slice(0, 60));
    return pushPost_({
      action: 'registerDeviceToken',
      deviceToken: fcmToken,
      platform: 'web',
      iyatta: (typeof currentUser !== 'undefined' && currentUser && currentUser.iyatta) || '',
      tukdi: (typeof currentUser !== 'undefined' && currentUser && currentUser.tukdi) || '',
      deviceInfo: info
    }).then(function (res) {
      if (res && res.status === 'ok') {
        _pushState.token = fcmToken;
        try { localStorage.setItem(LS_TOKEN_KEY, fcmToken); } catch (e) {}
      }
      return res;
    });
  }

  function enableWebPush(interactive) {
    if (_pushState.busy) return Promise.resolve({ status: 'busy' });
    if (!getAuthToken_()) return Promise.resolve({ status: 'error', message: 'कृपया आधी Login करा.' });
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
      return Promise.resolve({ status: 'unsupported', message: 'या ब्राउझरमध्ये Web Push उपलब्ध नाही.' });
    }
    _pushState.busy = true;
    _pushState.lastErr = '';
    updatePushChip_();

    return pushGet_({ action: 'getPushPublicConfig' }).then(function (cfg) {
      _pushState.config = cfg;
      if (!cfg || cfg.status !== 'ok') {
        throw new Error((cfg && cfg.message) || 'Push config वाचता आली नाही.');
      }
      if (!cfg.configured) {
        throw new Error('सर्व्हरवर Firebase Service Account (FCM_SERVICE_ACCOUNT_JSON) अजून जोडलेले नाही.');
      }
      if (!cfg.webReady || !cfg.vapidPublicKey) {
        throw new Error('Web Push साठी Apps Script Script Properties मध्ये FCM_WEB_API_KEY, FCM_WEB_APP_ID व FCM_VAPID_PUBLIC_KEY जोडा.');
      }
      var permPromise = (Notification.permission === 'granted')
        ? Promise.resolve('granted')
        : (interactive ? Notification.requestPermission() : Promise.resolve(Notification.permission));
      return permPromise.then(function (perm) {
        if (perm !== 'granted') {
          throw new Error(perm === 'denied' ? 'ब्राउझरमध्ये Notification परवानगी नाकारली आहे.' : 'Notification परवानगी दिलेली नाही.');
        }
        return Promise.all([
          ensureFirebaseMessaging_(cfg),
          navigator.serviceWorker.ready
        ]);
      }).then(function (pair) {
        var messaging = pair[0];
        var swReg = pair[1];
        return messaging.getToken({
          vapidKey: cfg.vapidPublicKey,
          serviceWorkerRegistration: swReg
        });
      }).then(function (fcmToken) {
        if (!fcmToken) throw new Error('FCM Web Token मिळाला नाही.');
        try { localStorage.removeItem(LS_OPT_OUT_KEY); } catch (e) {}
        return registerTokenWithServer_(fcmToken);
      });
    }).then(function (res) {
      _pushState.busy = false;
      updatePushChip_();
      if (interactive && res && res.status === 'ok' && typeof window.showSaveNotif === 'function') {
        window.showSaveNotif('🔔', 'Web Push सुरू झाले!', 'FCM', 'स्थिती', 'आता ब्राउझर बंद असतानाही LC, नाव कमी, गेट पास व सूचना मिळतील.', 6000);
      }
      return res;
    }).catch(function (err) {
      _pushState.busy = false;
      _pushState.lastErr = String(err && err.message ? err.message : err);
      updatePushChip_();
      if (interactive && typeof window.showSaveNotif === 'function') {
        window.showSaveNotif('⚠️', 'Push Notification स्थिती', '', '', _pushState.lastErr, 9000);
      }
      return { status: 'error', message: _pushState.lastErr };
    });
  }

  function disableWebPush() {
    var tok = _pushState.token;
    try { if (!tok) tok = localStorage.getItem(LS_TOKEN_KEY) || ''; } catch (e) {}
    try { localStorage.setItem(LS_OPT_OUT_KEY, '1'); } catch (e) {}
    _pushState.token = '';
    updatePushChip_();
    if (!tok) return Promise.resolve({ status: 'ok' });
    return pushPost_({ action: 'unregisterDeviceToken', deviceToken: tok }).then(function (r) {
      try { localStorage.removeItem(LS_TOKEN_KEY); } catch (e) {}
      return r;
    });
  }

  function sgsPushNavigateTarget(rawTarget) {
    var t = String(rawTarget || '').trim().toLowerCase();
    if (!t) return;
    var role = getCurrentRole_();
    if (!role) {
      try { sessionStorage.setItem('sgs_pending_push_target', t); } catch (e) {}
      return;
    }
    var page = 'dashboard';
    var tchTab = null;
    if (t === 'lc') page = (role === 'teacher') ? 'teacher' : 'lc';
    else if (t === 'leftstudents' || t === 'left') page = 'leftstudents';
    else if (t === 'earlyleave' || t === 'gatepass') page = 'earlyleave';
    else if (t === 'notices' || t === 'notice') { page = (role === 'teacher') ? 'teacher' : 'dashboard'; tchTab = (role === 'teacher') ? 'notices' : null; }
    else if (t === 'sheetmaint' || t === 'maintenance') page = (role === 'super' || role === 'master') ? 'maintenance' : 'dashboard';
    else if (t === 'attendance') { page = (role === 'teacher') ? 'teacher' : 'attanalytics'; tchTab = (role === 'teacher') ? 'att' : null; }

    try {
      if (typeof window.showPage === 'function') {
        var btn = document.querySelector('.navbtn[data-page="' + page + '"]');
        window.showPage(page, btn || undefined);
      }
      if (tchTab && typeof window.tchNav === 'function') {
        var tBtn = document.querySelector('.tch-nav[data-tchtab="' + tchTab + '"]');
        setTimeout(function () { window.tchNav(tchTab, tBtn || undefined); }, 150);
      }
    } catch (eNav) {}
  }

  function ensurePushChip_() {
    var chip = document.getElementById('sgsPushNavBtn');
    if (chip) return chip;
    var userChip = document.getElementById('authUserChip');
    if (!userChip || !userChip.parentNode) return null;
    chip = document.createElement('button');
    chip.id = 'sgsPushNavBtn';
    chip.type = 'button';
    chip.className = 'logout-btn';
    chip.style.cssText = 'background:#163a5c;border:1px solid rgba(212,144,42,.55);color:#ffe082;margin-right:4px;font-size:11.5px;padding:6px 10px;min-height:36px';
    chip.title = 'Push Notification स्थिती व चाचणी';
    chip.onclick = openPushStatusModal_;
    userChip.parentNode.insertBefore(chip, userChip);
    return chip;
  }

  function updatePushChip_() {
    var chip = ensurePushChip_();
    if (!chip) return;
    if (!getAuthToken_()) { chip.style.display = 'none'; return; }
    chip.style.display = 'inline-flex';
    chip.style.alignItems = 'center';
    chip.style.gap = '4px';
    if (_pushState.busy) {
      chip.textContent = '⏳ अलर्ट...';
    } else if (_pushState.token && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      chip.textContent = '🔔 अलर्ट चालू';
      chip.style.borderColor = '#4caf50';
      chip.style.color = '#86efac';
    } else {
      chip.textContent = '🔕 अलर्ट बंद';
      chip.style.borderColor = 'rgba(212,144,42,.55)';
      chip.style.color = '#ffe082';
    }
  }

  function openPushStatusModal_() {
    var old = document.getElementById('sgsPushModal');
    if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'sgsPushModal';
    modal.className = 'mc-modal';
    modal.style.display = 'flex';
    modal.onclick = function (ev) { if (ev.target === modal) modal.remove(); };

    var isAdmin = (getCurrentRole_() === 'super' || getCurrentRole_() === 'master');
    var activeLocal = !!(_pushState.token && typeof Notification !== 'undefined' && Notification.permission === 'granted');
    modal.innerHTML =
      '<div class="mc-box" style="max-width:520px;width:94vw" role="dialog" aria-modal="true">' +
      '  <div class="mc-head">' +
      '    <div><h3>🔔 WhatsApp-धर्तीवर Push Notifications (V30.16)</h3>' +
      '      <div class="mc-sub">₹0 खर्च • बॅटरी-सुरक्षित • अ‍ॅप बंद असतानाही त्वरित सूचना</div></div>' +
      '    <button type="button" class="cert-close" id="sgsPushCloseBtn">✕ बंद</button>' +
      '  </div>' +
      '  <div style="padding:14px;display:flex;flex-direction:column;gap:10px;font-size:13px;color:#e2e8f0">' +
      '    <div style="background:#0d1b35;border:1px solid #2b4368;border-radius:8px;padding:10px">' +
      '      <b>या ब्राउझरची स्थिती:</b> ' + (activeLocal ? '<span style="color:#86efac">✅ चालू (नोंदणीकृत)</span>' : '<span style="color:#fcd34d">🔕 बंद / परवानगी बाकी</span>') +
      (_pushState.lastErr ? '<div style="margin-top:6px;color:#fca5a5;font-size:12px">⚠️ ' + escPush_(_pushState.lastErr) + '</div>' : '') +
      '    </div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '      <button type="button" class="btn btn-gold" id="sgsPushEnableBtn" style="flex:1;min-height:42px">🔔 Notification चालू करा</button>' +
      (activeLocal ? '      <button type="button" class="btn btn-gray" id="sgsPushDisableBtn" style="min-height:42px">🔕 बंद करा</button>' : '') +
      '    </div>' +
      '    <div id="sgsPushAdminBox" style="background:#112240;border:1px solid #2b4368;border-radius:8px;padding:10px;font-size:12px;display:' + (isAdmin ? 'block' : 'none') + '">⏳ सर्व्हर स्थिती तपासत आहे...</div>' +
      '    <div style="font-size:11.5px;color:#94a3b8;line-height:1.5">' +
      '      🔒 कोणतीही खाजगी की (Private Key) येथे साठवलेली नाही. सर्व सुरक्षित संदेश Google Apps Script (Script Properties) मधून Firebase HTTP v1 द्वारे पाठवले जातात.' +
      '    </div>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.querySelector('#sgsPushCloseBtn').onclick = function () { modal.remove(); };
    modal.querySelector('#sgsPushEnableBtn').onclick = function () {
      enableWebPush(true).then(function () { openPushStatusModal_(); });
    };
    var disBtn = modal.querySelector('#sgsPushDisableBtn');
    if (disBtn) {
      disBtn.onclick = function () {
        disableWebPush().then(function () { openPushStatusModal_(); });
      };
    }

    if (isAdmin) {
      var box = modal.querySelector('#sgsPushAdminBox');
      pushGet_({ action: 'getPushStatus' }).then(function (st) {
        if (!st || st.status !== 'ok') {
          box.innerHTML = '⚠️ सर्व्हर स्थिती मिळाली नाही: ' + escPush_((st && st.message) || 'Unknown');
          return;
        }
        var tc = st.tokenCounts || {};
        box.innerHTML =
          '<div style="font-weight:700;color:#ffe082;margin-bottom:6px">🛡️ सर्व्हर (Apps Script) Push स्थिती</div>' +
          '<div>Service Account (JSON): ' + (st.configured ? '<b style="color:#86efac">✅ सेट</b>' : '<b style="color:#fca5a5">❌ सेट नाही</b>') + '</div>' +
          '<div>Web VAPID Key: ' + (st.hasVapidKey ? '<b style="color:#86efac">✅ सेट</b>' : '<b style="color:#fcd34d">❌ बाकी</b>') +
          ' • Web App ID: ' + (st.hasWebAppId ? '<b style="color:#86efac">✅ सेट</b>' : '<b style="color:#fcd34d">❌ बाकी</b>') +
          ' • Web API Key: ' + (st.hasWebApiKey ? '<b style="color:#86efac">✅ सेट</b>' : '<b style="color:#fcd34d">❌ बाकी</b>') + '</div>' +
          '<div>नोंदणीकृत सक्रिय डिव्हाइस: <b>' + (tc.active || 0) + '</b> (Android: ' + (tc.android || 0) + ', Web: ' + (tc.web || 0) + ')</div>' +
          '<div>शांत तास: ' + escPush_(st.quietHours || '21:00–07:00 IST') + '</div>' +
          '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
          '  <button type="button" class="btn btn-sm" id="sgsPushTestSelfBtn" style="background:#1565c0;color:#fff;min-height:38px">🧪 मला Test Push पाठवा</button>' +
          '  <button type="button" class="btn btn-sm" id="sgsPushTestAllBtn" style="background:#2e7d32;color:#fff;min-height:38px">📣 सर्व डिव्हाइसवर Test</button>' +
          '</div>';
        var tsBtn = box.querySelector('#sgsPushTestSelfBtn');
        var taBtn = box.querySelector('#sgsPushTestAllBtn');
        if (tsBtn) tsBtn.onclick = function () { runTestPush_('self'); };
        if (taBtn) taBtn.onclick = function () {
          if (confirm('सर्व सक्रिय Android व Web डिव्हाइसवर चाचणी Notification पाठवायचे का?')) runTestPush_('all');
        };
      });
    }
  }

  function runTestPush_(scope) {
    pushPost_({ action: 'sendTestPush', scope: scope }).then(function (r) {
      if (typeof window.showSaveNotif === 'function') {
        window.showSaveNotif(r && r.status === 'ok' ? '✅' : '⚠️', 'Test Push निकाल', '', '', (r && r.message) || 'प्रक्रिया पूर्ण.', 8000);
      } else {
        alert((r && r.message) || 'Done');
      }
    });
  }

  function escPush_(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function sgsPushOnLogin() {
    updatePushChip_();
    try {
      var pend = sessionStorage.getItem('sgs_pending_push_target');
      if (pend) {
        sessionStorage.removeItem('sgs_pending_push_target');
        setTimeout(function () { sgsPushNavigateTarget(pend); }, 400);
      }
    } catch (e) {}
    // Check ?target= URL param when opened from a closed-tab notification click
    try {
      var urlT = new URLSearchParams(window.location.search || '').get('target');
      if (urlT) {
        setTimeout(function () { sgsPushNavigateTarget(urlT); }, 450);
        try {
          var cleanUrl = window.location.pathname + window.location.hash;
          window.history.replaceState({}, document.title, cleanUrl);
        } catch (eHr) {}
      }
    } catch (eQp) {}
    var optOut = false;
    try { optOut = localStorage.getItem(LS_OPT_OUT_KEY) === '1'; } catch (e) {}
    if (!optOut && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      setTimeout(function () { enableWebPush(false); }, 1800);
    }
  }

  function sgsPushOnLogout() {
    var tok = _pushState.token;
    try { if (!tok) tok = localStorage.getItem(LS_TOKEN_KEY) || ''; } catch (e) {}
    if (tok && getAuthToken_()) {
      try {
        pushPost_({ action: 'unregisterDeviceToken', deviceToken: tok });
      } catch (e) {}
    }
    _pushState.token = '';
    try { localStorage.removeItem(LS_TOKEN_KEY); } catch (e) {}
    var chip = document.getElementById('sgsPushNavBtn');
    if (chip) chip.style.display = 'none';
  }

  function bindSwMessages_() {
    if (_pushState.inited) return;
    _pushState.inited = true;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        if (!ev || !ev.data) return;
        if (ev.data.type === 'SGS_OPEN_TARGET' && ev.data.targetPage) {
          sgsPushNavigateTarget(ev.data.targetPage);
        }
      });
    }
  }

  bindSwMessages_();

  window.sgsPushOnLogin = sgsPushOnLogin;
  window.sgsPushOnLogout = sgsPushOnLogout;
  window.sgsPushEnable = function () { return enableWebPush(true); };
  window.sgsPushDisable = disableWebPush;
  window.sgsPushOpenModal = openPushStatusModal_;
  window.sgsPushNavigateTarget = sgsPushNavigateTarget;
})();
