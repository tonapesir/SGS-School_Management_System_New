/* =====================================================================
 * SGS School Management System — V30.11 Modular Feature Suite (All PDFs Noto Serif Devanagari, Staff Leave Removed, Reg No Duplicate Check Hardened)
 * Compatible with existing script.js & Code.gs (zero breaking changes).
 * ===================================================================== */
(function () {
  'use strict';

  var V30_FONT_KEY = 'sgs_v30_font_scale';
  var V30_FAV_KEY = 'sgs_v30_favorites_';
  var V30_WA_TPL_KEY = 'sgs_v30_wa_templates';
  var V30_GATE_KEY = 'sgs_v30_peon_gate';
  var V30_LAST_RETRY = null;
  var _v30SlowTimer = null;

  var V30_PAGE_META = {
    dashboard: { ic: '🏠', lbl: 'मुख्यपृष्ठ' },
    teacher: { ic: '🏫', lbl: 'वर्ग शिक्षक' },
    student: { ic: '👤', lbl: 'विद्यार्थी माहिती' },
    lc: { ic: '📋', lbl: 'LC Issue' },
    bonafide: { ic: '📄', lbl: 'बोनाफाईड' },
    attendance: { ic: '✅', lbl: 'उपस्थिती प्रमाणपत्र' },
    search: { ic: '🔍', lbl: 'विद्यार्थी शोधा' },
    history: { ic: '📁', lbl: 'History' },
    profile: { ic: '🪪', lbl: 'Profile' },
    stats: { ic: '📊', lbl: 'सांख्यिकी' },
    report: { ic: '📑', lbl: 'रिपोर्ट' },
    earlyleave: { ic: '🚪', lbl: 'घरी जाणारे' },
    scholarship: { ic: '🎓', lbl: 'शिष्यवृत्ती' },
    salarycert: { ic: '💼', lbl: 'पगार दाखला' },
    maintenance: { ic: '🔧', lbl: 'मेंटेनन्स' },
    dataqc: { ic: '🔎', lbl: 'डेटा तपासणी' }
  };

  function esc_(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function currentRole_() {
    return (window.currentUser && window.currentUser.role) ? String(window.currentUser.role).toLowerCase() : '';
  }

  function currentUserKey_() {
    return (window.currentUser && window.currentUser.username) ? String(window.currentUser.username).toLowerCase() : 'guest';
  }

  // ===== #13 Auto Cache & Offline Storage Self-Cleanup =====
  function v30PruneStaleCaches() {
    try {
      var now = Date.now();
      var maxAge = 3 * 24 * 3600 * 1000;
      var keysToDrop = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k) continue;
        if (k.indexOf('sgs_swr:') === 0) {
          var raw = localStorage.getItem(k) || '';
          try {
            var obj = JSON.parse(raw);
            var ts = Number(obj.ts || obj.savedAt || 0);
            if ((ts && (now - ts) > maxAge) || raw.length > 320 * 1024) keysToDrop.push(k);
          } catch (e) { keysToDrop.push(k); }
        }
      }
      keysToDrop.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    } catch (e) {}
  }

  // ===== #16 Senior Teacher Comfort Mode (लहान / मध्यम / मोठे — Maintenance Card) =====
  window.v30SetFontMode = function (mode) {
    var m = (mode === 'sm' || mode === 'lg') ? mode : 'md';
    document.body.classList.remove('v30-font-sm', 'v30-font-md', 'v30-font-lg');
    document.body.classList.add('v30-font-' + m);
    try { localStorage.setItem(V30_FONT_KEY, m); } catch (e) {}
    document.querySelectorAll('.v30-pill[data-fm]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-fm') === m);
    });
  };

  function v30InitFontMode_() {
    var saved = 'md';
    try { saved = localStorage.getItem(V30_FONT_KEY) || 'md'; } catch (e) {}
    window.v30SetFontMode(saved);
  }

  function v30MountMaintFontCard_() {
    var pg = document.getElementById('pg-maintenance');
    if (!pg || document.getElementById('v30_maintFontCard')) return;
    var c = document.createElement('div');
    c.id = 'v30_maintFontCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>🔠 अक्षर आकार व बटण सोय मोड</span></div>' +
      '<div class="v30-font-pills">' +
        '<span style="font-size:12.5px;opacity:.9;margin-right:4px">अक्षर:</span>' +
        '<button type="button" class="v30-pill" data-fm="sm" onclick="v30SetFontMode(\'sm\')">लहान</button>' +
        '<button type="button" class="v30-pill" data-fm="md" onclick="v30SetFontMode(\'md\')">मध्यम</button>' +
        '<button type="button" class="v30-pill" data-fm="lg" onclick="v30SetFontMode(\'lg\')">मोठे</button>' +
      '</div>';
    pg.insertBefore(c, pg.firstChild);
    v30InitFontMode_();
  }

  // ===== #18 Favorite Pinned Shortcuts per User =====
  function v30GetFavs_() {
    try {
      var arr = JSON.parse(localStorage.getItem(V30_FAV_KEY + currentUserKey_()) || '[]');
      return Array.isArray(arr) ? arr.slice(0, 4) : [];
    } catch (e) { return []; }
  }
  window.v30ToggleFavPage = function (pg) {
    if (!pg || !V30_PAGE_META[pg]) return;
    var favs = v30GetFavs_();
    var idx = favs.indexOf(pg);
    if (idx !== -1) favs.splice(idx, 1);
    else { favs.unshift(pg); favs = favs.slice(0, 4); }
    try { localStorage.setItem(V30_FAV_KEY + currentUserKey_(), JSON.stringify(favs)); } catch (e) {}
    v30RenderFavBar_();
  };
  function v30RenderFavBar_() {
    var bar = document.getElementById('v30_favBar');
    if (!bar) return;
    var favs = v30GetFavs_();
    var html = favs.map(function (pg) {
      var m = V30_PAGE_META[pg] || { ic: '📌', lbl: pg };
      return '<button type="button" class="v30-fav-chip" onclick="if(typeof showPage===\'function\')showPage(\'' + pg + '\')">' + m.ic + ' ' + esc_(m.lbl) + '</button>';
    }).join('');
    // V30.02: Pin button hidden on all pages
    bar.innerHTML = html;
    bar.style.display = html ? '' : 'none';
  }

  // ===== Top Quick Bar (V30.02: Quick Search button hidden on all pages; Ctrl+K shortcut still works) =====
  window.v30SyncPageVisibility_ = function () {
    var qbar = document.getElementById('v30_quickBar');
    if (qbar) qbar.remove();
    v30RenderFavBar_();
  };

  function v30MountQuickBar_() {
    if (!window.currentUser) return;
    var oldQ = document.getElementById('v30_quickBar');
    if (oldQ) oldQ.remove();
    if (!document.getElementById('v30_favBar')) {
      var host = document.querySelector('.main') || document.querySelector('.content') || document.body;
      if (!host) return;
      var wrap = document.createElement('div');
      wrap.id = 'v30_quickBarWrap';
      wrap.innerHTML = '<div id="v30_favBar"></div>';
      host.insertBefore(wrap, host.firstChild);
    }
    v30InitFontMode_();
    window.v30SyncPageVisibility_();
  }

  // ===== #12 Slow Network Progress & Retry Bar =====
  function v30MountSlowNetBar_() {
    if (document.getElementById('v30_slowNetBar')) return;
    var d = document.createElement('div');
    d.id = 'v30_slowNetBar';
    d.innerHTML = '<span>⏳ नेटवर्क संथ आहे — माहिती जतन/लोड होत आहे...</span>' +
      '<button type="button" class="btn btn-gold btn-sm" onclick="v30RetryLastAction()">🔄 पुन्हा प्रयत्न</button>' +
      '<button type="button" class="btn btn-sm" style="background:transparent;color:#fde68a;border:none" onclick="v30HideSlowNet()">✕</button>';
    document.body.appendChild(d);
  }
  window.v30NotifyRequestStart = function (retryFn) {
    V30_LAST_RETRY = retryFn || null;
    if (_v30SlowTimer) clearTimeout(_v30SlowTimer);
    _v30SlowTimer = setTimeout(function () {
      var b = document.getElementById('v30_slowNetBar');
      if (b) b.classList.add('show');
    }, 6500);
  };
  window.v30NotifyRequestEnd = function () {
    if (_v30SlowTimer) { clearTimeout(_v30SlowTimer); _v30SlowTimer = null; }
    window.v30HideSlowNet();
  };
  window.v30HideSlowNet = function () {
    var b = document.getElementById('v30_slowNetBar');
    if (b) b.classList.remove('show');
  };
  window.v30RetryLastAction = function () {
    window.v30HideSlowNet();
    if (typeof V30_LAST_RETRY === 'function') V30_LAST_RETRY();
    else location.reload();
  };

  // ===== #17 Missing Required Field Highlighter =====
  window.v30HighlightMissingFields = function (fieldIds) {
    var firstEl = null;
    (fieldIds || []).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('v30-field-missing');
      if (!String(el.value || '').trim()) {
        el.classList.add('v30-field-missing');
        if (!firstEl) firstEl = el;
        el.addEventListener('input', function clr() {
          if (String(el.value || '').trim()) {
            el.classList.remove('v30-field-missing');
            el.removeEventListener('input', clr);
          }
        });
      }
    });
    if (firstEl) {
      try { firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); firstEl.focus(); } catch (e) {}
      return false;
    }
    return true;
  };

  // ===== #1 Custom WhatsApp Message Templates (Class Teacher) =====
  var V30_DEFAULT_WA_TPLS = [
    { id: 't1', title: 'गैरहजर पालक सूचना', body: 'नमस्कार पालक, {नाव} ({वर्ग}) हा/ही आज दि. {तारीख} रोजी शाळेत गैरहजर आहे. कृपया कारण कळवावे. — वर्गशिक्षक' },
    { id: 't2', title: 'सलग गैरहजेरी आठवण', body: 'महत्त्वाची सूचना: {नाव} ({वर्ग}) सतत गैरहजर आहे. कृपया त्वरित शाळेत संपर्क साधावा. — श्री. गो. से. हायस्कूल, पाचोरा' },
    { id: 't3', title: 'अभ्यास / सूचना', body: 'पालकांना विनंती: {नाव} ({वर्ग}) चा/ची अभ्यास व उपस्थिती नियमित ठेवावी. धन्यवाद! — वर्गशिक्षक' }
  ];
  function v30GetWaTpls_() {
    try {
      var a = JSON.parse(localStorage.getItem(V30_WA_TPL_KEY) || 'null');
      return (Array.isArray(a) && a.length) ? a : V30_DEFAULT_WA_TPLS.slice();
    } catch (e) { return V30_DEFAULT_WA_TPLS.slice(); }
  }
  window.v30SaveWaTemplate = function () {
    var titleEl = document.getElementById('v30_tplTitle');
    var bodyEl = document.getElementById('v30_tplBody');
    if (!window.v30HighlightMissingFields(['v30_tplTitle', 'v30_tplBody'])) return;
    var list = v30GetWaTpls_();
    list.unshift({ id: 't_' + Date.now(), title: titleEl.value.trim().slice(0, 40), body: bodyEl.value.trim() });
    list = list.slice(0, 5);
    try { localStorage.setItem(V30_WA_TPL_KEY, JSON.stringify(list)); } catch (e) {}
    titleEl.value = ''; bodyEl.value = '';
    v30RenderWaTemplates_();
  };
  window.v30UseWaTemplate = function (id) {
    var t = v30GetWaTpls_().filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var cls = window.currentUser ? ((typeof classToMr === 'function' ? classToMr(window.currentUser.iyatta || '') : window.currentUser.iyatta) + ' ' + (window.currentUser.tukdi || '')).trim() : '';
    var msg = t.body
      .replace(/\{वर्ग\}/g, cls)
      .replace(/\{तारीख\}/g, new Date().toISOString().slice(0, 10))
      .replace(/\{नाव\}/g, 'विद्यार्थी');
    var hwTxt = document.getElementById('tch_hwText');
    if (hwTxt) { hwTxt.value = msg; hwTxt.focus(); }
    else if (navigator.clipboard) navigator.clipboard.writeText(msg);
  };
  window.v30DeleteWaTemplate = function (id) {
    var list = v30GetWaTpls_().filter(function (x) { return x.id !== id; });
    try { localStorage.setItem(V30_WA_TPL_KEY, JSON.stringify(list)); } catch (e) {}
    v30RenderWaTemplates_();
  };
  function v30RenderWaTemplates_() {
    var box = document.getElementById('v30_waTplList');
    if (!box) return;
    box.innerHTML = v30GetWaTpls_().map(function (t) {
      return '<div style="padding:7px 9px;margin-bottom:6px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:160px"><b>' + esc_(t.title) + '</b><div style="font-size:11.5px;opacity:.8">' + esc_(t.body) + '</div></div>' +
        '<button type="button" class="btn btn-green btn-sm" onclick="v30UseWaTemplate(\'' + esc_(t.id) + '\')">📲 वापरा</button>' +
        '<button type="button" class="btn btn-sm" style="background:rgba(220,38,38,.3);color:#fecaca" onclick="v30DeleteWaTemplate(\'' + esc_(t.id) + '\')">🗑</button>' +
      '</div>';
    }).join('');
  }
  function v30MountWaTplCard_() {
    if (document.getElementById('v30_waTplCard')) return;
    var hw = document.getElementById('tch_hwCard');
    if (!hw || !hw.parentNode) return;
    var c = document.createElement('div');
    c.id = 'v30_waTplCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>💬 माझे सानुकूल WhatsApp मेसेज टेम्पलेट्स (V30)</span></div>' +
      '<div id="v30_waTplList"></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
        '<input id="v30_tplTitle" placeholder="शीर्षक (उदा. पालक सभा)" style="flex:0 0 180px;padding:6px 8px;border-radius:8px">' +
        '<input id="v30_tplBody" placeholder="मेसेज ({नाव}, {वर्ग}, {तारीख} वापरता येते)" style="flex:1;min-width:200px;padding:6px 8px;border-radius:8px">' +
        '<button type="button" class="btn btn-gold btn-sm" onclick="v30SaveWaTemplate()">💾 जतन</button>' +
      '</div>';
    hw.parentNode.insertBefore(c, hw.nextSibling);
    v30RenderWaTemplates_();
  }

  // ===== #2 Missing Mobile Call Reminder Card =====
  function v30RenderCallReminderCard_() {
    var roster = window.tchRoster || [];
    if (!roster.length) return;
    var missing = roster.filter(function (s) {
      var mob = String(s.whatsappMobile || s.contact || '').replace(/\D/g, '');
      return mob.length < 10;
    });
    var panel = document.getElementById('tchp-roster');
    if (!panel) return;
    var el = document.getElementById('v30_callRemBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v30_callRemBanner';
      el.style.marginBottom = '8px';
      panel.insertBefore(el, panel.firstChild);
    }
    if (!missing.length) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = '<div style="padding:8px 12px;border-radius:10px;background:rgba(153,27,27,.26);border:1px solid rgba(248,113,113,.55);color:#fecaca;font-size:12.5px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
      '<b>📞 कॉल रिमाइंडर: ' + missing.length + ' विद्यार्थ्यांचा वैध मोबाईल नंबर नाही!</b> ' +
      missing.slice(0, 6).map(function (s) {
        return '<span class="v30-call-warn" onclick="if(typeof openPersonalContactModalForReg===\'function\')openPersonalContactModalForReg(\'' + esc_(s.regNo) + '\')">✏️ ' + esc_(s.rollNo ? (s.rollNo + '. ') : '') + esc_(s.fullName) + '</span>';
      }).join(' ') +
    '</div>';
  }

  // ===== #3 Yesterday's Absent Reminder Badges in Attendance Table =====
  function v30LoadAndTagYesterdayAbsent_() {
    var dateEl = document.getElementById('tch_attDate');
    if (!dateEl || !dateEl.value || !window.currentUser || !window.currentUser.iyatta) return;
    var d = new Date(dateEl.value + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    var yIso = d.toISOString().slice(0, 10);
    var yMap = (window.tchAttDateCache && window.tchAttDateCache[yIso]) ? window.tchAttDateCache[yIso] : null;
    if (yMap) { v30PaintYestBadges_(yMap); return; }
    if (typeof fetchRequest !== 'function') return;
    fetchRequest({
      action: 'getAttendance',
      iyatta: window.currentUser.iyatta,
      tukdi: window.currentUser.tukdi || '',
      date: yIso
    }, function (r) {
      if (!r || r.status !== 'ok') return;
      var m = {};
      var arr = r.absent || r.data || [];
      if (Array.isArray(arr)) {
        arr.forEach(function (x) {
          var rk = String(x.regNo || x || '');
          if (rk) m[rk] = String(x.reason || '');
        });
      }
      if (window.tchAttDateCache) window.tchAttDateCache[yIso] = m;
      v30PaintYestBadges_(m);
    });
  }
  function v30PaintYestBadges_(yMap) {
    var tbody = document.getElementById('tch_attTbody');
    if (!tbody || !yMap) return;
    tbody.querySelectorAll('.v30-yest-badge').forEach(function (b) { b.remove(); });
    var keys = Object.keys(yMap);
    if (!keys.length) return;
    var rows = tbody.querySelectorAll('tr');
    (window.tchRoster || []).forEach(function (s) {
      if (!yMap.hasOwnProperty(String(s.regNo))) return;
      for (var i = 0; i < rows.length; i++) {
        var txt = rows[i].textContent || '';
        if (s.fullName && txt.indexOf(s.fullName) !== -1) {
          var td = rows[i].cells && rows[i].cells[1];
          if (td && !td.querySelector('.v30-yest-badge')) {
            var sp = document.createElement('span');
            sp.className = 'v30-yest-badge';
            sp.textContent = '⚠️ कालही गैरहजर';
            td.appendChild(sp);
          }
          break;
        }
      }
    });
  }

  // ===== #4 Attendance Safety Confirm Dialog =====
  function v30WrapAttendanceSafety_() {
    if (window._v30AttWrapped) return;
    window._v30AttWrapped = true;
    var origAll = window.tchMarkAllPresentAndSave;
    if (typeof origAll === 'function') {
      window.tchMarkAllPresentAndSave = function () {
        var tot = (window.tchRoster || []).length;
        if (!confirm('⚠️ सुरक्षा पुष्टी:\nआजचे सर्व ' + tot + ' विद्यार्थी "हजर (Present)" म्हणून जतन करायचे का?\n(आधीची नोंद असल्यास ती बदलली जाईल.)')) return;
        origAll.apply(this, arguments);
      };
    }
    var origCopy = window.tchCopyPrevAbsent;
    if (typeof origCopy === 'function') {
      window.tchCopyPrevAbsent = function () {
        if (!confirm('📋 मागील दिवसाचे गैरहजर विद्यार्थी आजच्या हजेरीत कॉपी करायचे का?')) return;
        origCopy.apply(this, arguments);
      };
    }
  }

  // ===== #5 Birthday Greeting Card PNG Generator =====
  window.v30OpenBirthdayCard = function (name, clsLabel) {
    var m = document.getElementById('v30_bdayModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'v30_bdayModal';
      m.onclick = function (e) { if (e.target === m) m.classList.remove('open'); };
      m.innerHTML =
        '<div class="v30-modal-box">' +
          '<div class="v30-card-title"><span>🎂 वाढदिवस शुभेच्छा कार्ड</span>' +
          '<button type="button" class="btn btn-sm" onclick="document.getElementById(\'v30_bdayModal\').classList.remove(\'open\')">✕ बंद</button></div>' +
          '<canvas id="v30_bdayCanvas" width="720" height="420" style="width:100%;border-radius:12px;border:1px solid #fbbf24"></canvas>' +
          '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
            '<button type="button" class="btn btn-gold" onclick="v30DownloadBdayPng()">⬇️ कार्ड डाऊनलोड (PNG)</button>' +
            '<button type="button" class="btn btn-green" id="v30_bdayWaBtn">📲 WhatsApp शुभेच्छा</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(m);
    }
    m.classList.add('open');
    var cv = document.getElementById('v30_bdayCanvas');
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 720, 420);
    g.addColorStop(0, '#0f2544');
    g.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 420);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 8; ctx.strokeRect(18, 18, 684, 384);
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 26px "Noto Serif Devanagari",serif'; ctx.textAlign = 'center';
    ctx.fillText('श्री गोविंदराम सेक्सरिया हायस्कूल, पाचोरा', 360, 82);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px "Noto Serif Devanagari",serif';
    ctx.fillText('🎂 वाढदिवसाच्या हार्दिक शुभेच्छा! 🎉', 360, 152);
    ctx.fillStyle = '#86efac'; ctx.font = 'bold 36px "Noto Serif Devanagari",serif';
    ctx.fillText(String(name || 'विद्यार्थी'), 360, 228);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '24px "Noto Serif Devanagari",serif';
    ctx.fillText('वर्ग: ' + String(clsLabel || '') + '  |  दिनांक: ' + new Date().toLocaleDateString('en-IN'), 360, 282);
    ctx.fillStyle = '#fde68a'; ctx.font = 'italic 22px "Noto Serif Devanagari",serif';
    ctx.fillText('तुमचे पुढील आयुष्य सुख, आरोग्य व यशाने भरभरून जावो!', 360, 344);
    var waBtn = document.getElementById('v30_bdayWaBtn');
    if (waBtn) {
      waBtn.onclick = function () {
        var msg = '🎂 *वाढदिवसाच्या हार्दिक शुभेच्छा!* 🎉\n\nप्रिय *' + name + '* (' + clsLabel + '),\nतुमच्या आयुष्यात सुख, समृद्धी व यश लाभो हीच ईश्वरचरणी प्रार्थना!\n\n— श्री गोविंदराम सेक्सरिया हायस्कूल, पाचोरा';
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      };
    }
    window._v30LastBdayName = String(name || 'student');
  };
  window.v30DownloadBdayPng = function () {
    var cv = document.getElementById('v30_bdayCanvas');
    if (!cv) return;
    var a = document.createElement('a');
    a.download = 'birthday_' + (window._v30LastBdayName || 'card').replace(/\s+/g, '_') + '.png';
    a.href = cv.toDataURL('image/png');
    a.click();
  };
  function v30MountBdayBtn_() {
    var bd = document.getElementById('tch_birthdaysCard') || document.getElementById('tch_hwCard');
    if (!bd || document.getElementById('v30_bdayOpenBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'v30_bdayOpenBtn';
    btn.type = 'button';
    btn.className = 'btn btn-gold btn-sm';
    btn.style.margin = '0 0 10px 0';
    btn.textContent = '🎂 वाढदिवस ग्रीटिंग कार्ड तयार करा';
    btn.onclick = function () {
      var nm = prompt('वाढदिवस असलेल्या विद्यार्थ्याचे नाव लिहा:');
      if (!nm || !nm.trim()) return;
      var cls = window.currentUser ? ((typeof classToMr === 'function' ? classToMr(window.currentUser.iyatta || '') : window.currentUser.iyatta) + ' ' + (window.currentUser.tukdi || '')).trim() : '';
      window.v30OpenBirthdayCard(nm.trim(), cls);
    };
    bd.parentNode.insertBefore(btn, bd);
  }

  // ===== #6 DEO Smart Duplicate Alert in New Student Entry =====
  var _v30DupTimer = null;
  function v30CheckDupLive_() {
    if (_v30DupTimer) clearTimeout(_v30DupTimer);
    _v30DupTimer = setTimeout(function () {
      var nm = (document.getElementById('s_fullName') || {}).value || '';
      var dob = (document.getElementById('s_dob') || {}).value || '';
      var aad = (document.getElementById('s_aadhar') || {}).value || '';
      var pen = (document.getElementById('s_pen') || {}).value || '';
      var box = document.getElementById('v30_dupAlertBox');
      if (!box) return;
      if (nm.trim().length < 4 && aad.replace(/\D/g, '').length < 10 && pen.trim().length < 6) {
        box.style.display = 'none';
        return;
      }
      if (typeof fetchRequest !== 'function') return;
      fetchRequest({ action: 'checkStudentDuplicate', fullName: nm, dob: dob, aadhar: aad, pen: pen }, function (r) {
        var list = (r && r.status === 'ok' && Array.isArray(r.matches)) ? r.matches : [];
        if (!list.length) { box.style.display = 'none'; return; }
        box.style.display = 'block';
        box.innerHTML = '<b>⚠️ संभाव्य डुप्लिकेट विद्यार्थी आढळले (' + list.length + '):</b><div style="margin-top:4px">' +
          list.map(function (x) {
            return '• <b>' + esc_(x.fullName) + '</b> (Reg: ' + esc_(x.regNo) + ', ' + esc_(x.iyatta) + ' ' + esc_(x.tukdi) + ') — <span style="color:#fde68a">' + esc_(x.reason) + '</span>';
          }).join('<br>') + '</div>';
      });
    }, 650);
  }
  function v30MountDupCheck_() {
    var pg = document.getElementById('pg-student');
    if (!pg || document.getElementById('v30_dupAlertBox')) return;
    var box = document.createElement('div');
    box.id = 'v30_dupAlertBox';
    pg.insertBefore(box, pg.children[1] || pg.firstChild);
    ['s_fullName', 's_dob', 's_aadhar', 's_pen'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', v30CheckDupLive_);
    });
  }

  // ===== #7 DEO & Master Change Log Filter =====
  window.v30LoadChangeLog = function (cat) {
    var box = document.getElementById('v30_changeLogBody');
    if (!box || typeof fetchRequest !== 'function') return;
    document.querySelectorAll('#v30_changeLogCard .v30-chip').forEach(function (c) {
      c.classList.toggle('active', c.getAttribute('data-cat') === (cat || 'all'));
    });
    box.innerHTML = '⏳ बदल इतिहास लोड होत आहे...';
    fetchRequest({ action: 'getClassActivityLog', fieldCat: cat || 'all', limit: 60 }, function (r) {
      var items = (r && r.status === 'ok' && Array.isArray(r.items)) ? r.items : [];
      if (!items.length) {
        box.innerHTML = '<div style="opacity:.75">या प्रकारातील कोणतेही अलीकडील बदल नाहीत.</div>';
        return;
      }
      box.innerHTML = items.slice(0, 30).map(function (it) {
        return '<div style="padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.1);font-size:12px">' +
          '<b>' + esc_(it.studentName || it.regNo) + '</b> — <span style="color:#93c5fd">' + esc_(it.field) + '</span>: ' +
          '<span style="color:#fca5a5">' + esc_(it.oldVal || '—') + '</span> → <span style="color:#86efac">' + esc_(it.newVal || '—') + '</span>' +
          '<div style="opacity:.7;font-size:11px">' + esc_(it.time) + ' • ' + esc_(it.user) + ' (' + esc_(it.role) + ')</div>' +
        '</div>';
      }).join('');
    });
  };
  function v30MountChangeLogCard_() {
    var rl = currentRole_();
    if (rl !== 'deo' && rl !== 'master' && rl !== 'super') return;
    // Moved to Maintenance for Master/Super; kept in Student page for DEO (V30.01)
    var pg = (rl === 'deo') ? document.getElementById('pg-student') : document.getElementById('pg-maintenance');
    if (!pg) return;
    var existing = document.getElementById('v30_changeLogCard');
    if (existing) {
      if (existing.parentNode !== pg) pg.appendChild(existing);
      return;
    }
    var c = document.createElement('div');
    c.id = 'v30_changeLogCard';
    c.className = 'v30-card';
    c.style.marginTop = '16px';
    c.innerHTML =
      '<div class="v30-card-title"><span>📝 दुरुस्ती / बदल इतिहास फिल्टर (V30.11)</span>' +
      '<button type="button" class="btn btn-blue btn-sm" onclick="v30LoadChangeLog(\'all\')">🔄 लोड करा</button></div>' +
      '<div class="v30-chip-row">' +
        '<button type="button" class="v30-chip active" data-cat="all" onclick="v30LoadChangeLog(\'all\')">सर्व</button>' +
        '<button type="button" class="v30-chip" data-cat="name" onclick="v30LoadChangeLog(\'name\')">नाव बदल</button>' +
        '<button type="button" class="v30-chip" data-cat="class" onclick="v30LoadChangeLog(\'class\')">वर्ग/रोल बदल</button>' +
        '<button type="button" class="v30-chip" data-cat="id" onclick="v30LoadChangeLog(\'id\')">आधार/PEN बदल</button>' +
        '<button type="button" class="v30-chip" data-cat="contact" onclick="v30LoadChangeLog(\'contact\')">संपर्क/पत्ता</button>' +
      '</div>' +
      '<div id="v30_changeLogBody" style="max-height:260px;overflow-y:auto;font-size:12px">वर "लोड करा" दाबा.</div>';
    pg.appendChild(c);
  }

  // ===== #8 Peon Large-Button Gate Mode =====
  function v30MountPeonGateMode_() {
    var pg = document.getElementById('pg-earlyleave');
    if (!pg || document.getElementById('v30_peonCounterBar')) return;
    var bar = document.createElement('div');
    bar.id = 'v30_peonCounterBar';
    var autoOn = (currentRole_() === 'peon') || (localStorage.getItem(V30_GATE_KEY) === '1');
    if (autoOn) document.body.classList.add('v30-peon-gate');
    bar.innerHTML =
      '<span id="v30_peonPendingTxt">🚪 गेट मोड — बाहेर जायचे बाकी: मोजत आहे...</span>' +
      '<button type="button" class="btn btn-gold btn-sm" onclick="v30TogglePeonGate()">' +
        (autoOn ? '🔽 सामान्य बटणे' : '🔼 मोठी बटणे (गेट मोड)') +
      '</button>';
    pg.insertBefore(bar, pg.firstChild);
    v30RefreshPeonCounter_();
  }
  window.v30TogglePeonGate = function () {
    var on = document.body.classList.toggle('v30-peon-gate');
    try { localStorage.setItem(V30_GATE_KEY, on ? '1' : '0'); } catch (e) {}
    var b = document.querySelector('#v30_peonCounterBar button');
    if (b) b.textContent = on ? '🔽 सामान्य बटणे' : '🔼 मोठी बटणे (गेट मोड)';
  };
  function v30RefreshPeonCounter_() {
    var txt = document.getElementById('v30_peonPendingTxt');
    var list = document.getElementById('el_list');
    if (!txt || !list) return;
    var btns = list.querySelectorAll('button').length;
    txt.textContent = btns > 0
      ? ('🚪 आज बाहेर जायचे बाकी विद्यार्थी (नोंदी): ' + btns)
      : '✅ आज घरी जाण्याची कोणतीही प्रलंबित नोंद नाही.';
  }

  // ===== #9 Staff Leave & Salary Quick Dashboard =====
  window.v30LoadStaffQuickDash = function () {
    var body = document.getElementById('v30_staffDashBody');
    if (!body || typeof fetchRequest !== 'function' || !window.currentUser) return;
    fetchRequest({ action: 'getStaffQuickDash' }, function (r) {
      if (!r || r.status !== 'ok') return;
      body.innerHTML =
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="showPage(\'salarycert\')">💼 पगार दाखला (' + esc_(r.lastSalaryLabel || 'तयार') + ')</button>' +
        '</div>';
    });
  };
  function v30MountStaffDashCard_() {
    var rl = currentRole_();
    if (!rl) return;
    var pg = document.getElementById('pg-salarycert');
    if (!pg || document.getElementById('v30_staffDashCard')) return;
    var c = document.createElement('div');
    c.id = 'v30_staffDashCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>⚡ माझा पगार दाखला सारांश</span>' +
      '<button type="button" class="btn btn-blue btn-sm" onclick="v30LoadStaffQuickDash()">🔄 ताजे</button></div>' +
      '<div id="v30_staffDashBody" style="font-size:13px">⏳ लोड होत आहे...</div>';
    pg.insertBefore(c, pg.firstChild);
    window.v30LoadStaffQuickDash();
  }

  // ===== #10 Super/Master Live Attendance Completion Ticker =====
  window.v30LoadLiveAttTicker = function () {
    var box = document.getElementById('v30_liveTickerBody');
    if (!box || typeof fetchRequest !== 'function') return;
    box.innerHTML = '⏳ वर्गांची हजेरी स्थिती तपासत आहे...';
    fetchRequest({ action: 'getLiveAttTicker', date: new Date().toISOString().slice(0, 10) }, function (r) {
      if (!r || r.status !== 'ok' || !Array.isArray(r.items)) {
        box.innerHTML = '<div>⚠️ हजेरी स्थिती उपलब्ध नाही.</div>';
        return;
      }
      var hdr = '<div style="margin-bottom:8px;font-weight:700">✅ पूर्ण: <span style="color:#86efac">' + r.doneCount + '</span> | ⏳ बाकी: <span style="color:#fca5a5">' + r.pendingCount + '</span> (' + esc_(r.date) + ')</div>';
      var grid = '<div class="v30-ticker-grid">' + r.items.map(function (x) {
        var clsName = (typeof classToMr === 'function' ? classToMr(x.iyatta) : x.iyatta) + ' ' + (x.tukdi || '');
        var waMsg = 'नमस्कार ' + (x.teacherName || 'सर/मॅडम') + ', आज (' + r.date + ') इयत्ता ' + clsName + ' ची ऑनलाईन हजेरी अद्याप नोंदवली नाही. कृपया त्वरित हजेरी नोंदवावी. — मुख्याध्यापक कार्यालय';
        var waBtn = (!x.marked && x.teacherMobile && x.teacherMobile.length >= 10)
          ? '<button type="button" class="btn btn-green btn-sm" style="margin-top:5px" onclick="window.open(\'https://wa.me/91' + esc_(x.teacherMobile.slice(-10)) + '?text=' + encodeURIComponent(waMsg) + '\',\'_blank\')">📲 आठवण पाठवा</button>'
          : '';
        return '<div class="v30-tick-item ' + (x.marked ? 'v30-tick-done' : 'v30-tick-pend') + '">' +
          '<b>' + (x.marked ? '✅ ' : '⏳ ') + esc_(clsName) + '</b>' +
          '<div style="font-size:11.5px;opacity:.9">' +
            (x.marked ? ('हजर: ' + x.present + '/' + x.total + ' • गैर: ' + x.absent + (x.savedAt ? (' • ' + x.savedAt) : '')) : ('एकूण: ' + x.total + ' • बाकी')) +
          '</div>' +
          (x.teacherName ? '<div style="font-size:11px;opacity:.8">👤 ' + esc_(x.teacherName) + '</div>' : '') +
          waBtn +
        '</div>';
      }).join('') + '</div>';
      box.innerHTML = hdr + grid;
    });
  };
  function v30MountLiveTicker_() {
    var rl = currentRole_();
    if (rl !== 'super' && rl !== 'master' && rl !== 'cert') return;
    var pg = document.getElementById('pg-dashboard');
    if (!pg) return;
    var existing = document.getElementById('v30_liveTickerCard');
    if (existing) {
      // Keep Live Att Ticker at bottom of Dashboard (V30.01)
      if (pg.lastElementChild !== existing) pg.appendChild(existing);
      return;
    }
    var c = document.createElement('div');
    c.id = 'v30_liveTickerCard';
    c.className = 'v30-card';
    c.style.marginTop = '16px';
    c.innerHTML =
      '<div class="v30-card-title"><span>📡 आजची वर्गनिहाय हजेरी पूर्णता स्थिती (Live Ticker)</span>' +
      '<button type="button" class="btn btn-blue btn-sm" onclick="v30LoadLiveAttTicker()">🔄 ताजे करा</button></div>' +
      '<div id="v30_liveTickerBody" style="font-size:12.5px">⏳ लोड होत आहे...</div>';
    pg.appendChild(c);
    window.v30LoadLiveAttTicker();
  }

  // ===== #14 Roster ↔ Report ↔ Profile Data Sync Hook =====
  window.v30SyncStudentEverywhere = function (regNo, patch) {
    if (!regNo || !patch) return;
    var rk = String(regNo);
    if (Array.isArray(window.tchRoster)) {
      window.tchRoster.forEach(function (s) { if (String(s.regNo) === rk) Object.assign(s, patch); });
    }
    if (Array.isArray(window.allStudents)) {
      window.allStudents.forEach(function (s) { if (String(s.regNo) === rk) Object.assign(s, patch); });
    }
    try { localStorage.removeItem('sgs_rp_cache_v1'); } catch (e) {}
  };

  // ===== V30.11: Maintenance — Reg No Change Request (Certificate User) & Approval (Master / Super) + Impact & Rollback =====
  var _v30RncStudent = null;
  var _v30RncCheckSeq = 0;
  function v30RncNorm_(v) {
    return String(v === null || v === undefined ? '' : v).trim().replace(/\.0+$/, '').toLowerCase();
  }
  function v30RncHasFullInfo_(st) {
    if (!st) return false;
    return !!(String(st.motherName || '').trim() || String(st.dob || '').trim() || String(st.aadhar || '').trim() || String(st.pen || '').trim() || String(st.address || '').trim());
  }
  function v30RncFindStudent_(reg, cb) {
    var q = String(reg || '').trim();
    if (!q) { cb(null); return; }
    var ql = v30RncNorm_(q);
    var cachedMatch = null;
    var arr = (typeof studentCache !== 'undefined' && studentCache && Array.isArray(studentCache.data))
      ? studentCache.data
      : ((window.studentCache && Array.isArray(window.studentCache.data)) ? window.studentCache.data : []);
    for (var i = 0; i < arr.length; i++) {
      var s = arr[i];
      if (v30RncNorm_(s.regNo || s.stxt1 || '') === ql) { cachedMatch = s; break; }
    }
    if (cachedMatch && v30RncHasFullInfo_(cachedMatch)) { cb(cachedMatch); return; }
    if (typeof fetchRequest === 'function') {
      fetchRequest({ action: 'search', q: q }, function (r) {
        var list = (r && r.status === 'ok' && Array.isArray(r.data)) ? r.data : [];
        for (var j = 0; j < list.length; j++) {
          if (v30RncNorm_(list[j].regNo || list[j].stxt1 || '') === ql) { cb(list[j]); return; }
        }
        cb(cachedMatch || null);
      });
      return;
    }
    cb(cachedMatch || null);
  }
  function v30RncRenderStudentCard_(st, titleText, borderColor, bgColor, titleColor) {
    var nm = st.fullName || st.firstName || '—';
    var eng = st.fullNameEng || '—';
    var cls = ((st.iyatta || '') + ' ' + (st.tukdi || '')).trim() || '—';
    var roll = st.rollNo || '—';
    var statusTxt = st.studentStatus || st.status || 'ACTIVE';
    if (st.lcSerial) statusTxt += ' (LC: ' + st.lcSerial + ')';
    if (st.leftDate) statusTxt += ' • सोडले: ' + st.leftDate;
    var castParts = [st.religion, st.caste, st.subcaste].filter(function (x) { return !!String(x || '').trim(); }).join(' / ') || '—';
    var catParts = [st.category, st.minority].filter(function (x) { return !!String(x || '').trim(); }).join(' / ') || '—';
    var phoneParts = [st.contact, st.whatsappMobile, st.alternateMobile].filter(function (x, i, a) {
      var s = String(x || '').trim(); return s && a.indexOf(x) === i;
    }).join(' / ') || '—';
    return '<div style="background:' + bgColor + ';border:1.5px solid ' + borderColor + ';border-radius:10px;padding:10px;font-size:12.2px;line-height:1.62">' +
      '<div style="color:' + titleColor + ';font-weight:700;margin-bottom:4px">' + titleText + '</div>' +
      '<div>रजिस्टर क्र.: <b>' + esc_(st.regNo || st.stxt1 || '—') + '</b> &nbsp;|&nbsp; विद्यार्थी ID: <b>' + esc_(st.studentId || '—') + '</b> &nbsp;|&nbsp; बुक क्र.: <b>' + esc_(st.bookNo || '—') + '</b></div>' +
      '<div>नाव (मराठी): <b>' + esc_(nm) + '</b></div>' +
      '<div>नाव (इंग्रजी): <b>' + esc_(eng) + '</b></div>' +
      '<div>वर्ग/तुकडी: <b>' + esc_(cls) + '</b> &nbsp;|&nbsp; हजेरी क्र.: <b>' + esc_(roll) + '</b> &nbsp;|&nbsp; लिंग: <b>' + esc_(st.gender || '—') + '</b> &nbsp;|&nbsp; वर्ष: <b>' + esc_(st.acYear || '—') + '</b></div>' +
      '<div>आईचे नाव: <b>' + esc_(st.motherName || '—') + '</b> &nbsp;|&nbsp; जन्मदिनांक: <b>' + esc_((typeof fmtDate === 'function' ? fmtDate(st.dob) : st.dob) || '—') + '</b></div>' +
      '<div>धर्म / जात / पोटजात: <b>' + esc_(castParts) + '</b> &nbsp;|&nbsp; प्रवर्ग / अल्पसंख्याक: <b>' + esc_(catParts) + '</b></div>' +
      '<div>आधार क्र.: <b>' + esc_(st.aadhar || '—') + '</b> &nbsp;|&nbsp; PEN: <b>' + esc_(st.pen || '—') + '</b></div>' +
      '<div>जन्मस्थळ: <b>' + esc_(st.birthVillage || '—') + '</b> &nbsp;|&nbsp; मागील शाळा: <b>' + esc_(st.prevSchool || '—') + '</b></div>' +
      '<div>प्रवेश दि.: <b>' + esc_((typeof fmtDate === 'function' ? fmtDate(st.admissionDate) : st.admissionDate) || '—') + '</b> &nbsp;|&nbsp; प्रवेश वर्ग: <b>' + esc_(st.admissionClass || '—') + '</b></div>' +
      '<div>संपर्क / WhatsApp: <b>' + esc_(phoneParts) + '</b></div>' +
      '<div>पत्ता: <b>' + esc_(st.address || '—') + '</b></div>' +
      '<div>स्थिती: <b>' + esc_(statusTxt) + '</b></div>' +
    '</div>';
  }
  function v30RncRenderPendingCard_(pend) {
    return '<div style="background:rgba(120,53,15,.42);border:1.5px solid rgba(251,191,36,.75);border-radius:10px;padding:10px;font-size:12.2px;line-height:1.6">' +
      '<div style="color:#fde68a;font-weight:700;margin-bottom:4px">⚠️ हा नवीन रजिस्टर क्रमांक आधीच एका प्रलंबित (PENDING) विनंतीमध्ये आहे!</div>' +
      '<div>विनंती क्र.: <b>' + esc_(pend.requestId || '—') + '</b> &nbsp;|&nbsp; बदल: <b>' + esc_(pend.oldRegNo || '—') + '</b> → <b>' + esc_(pend.newRegNo || '—') + '</b></div>' +
      '<div>नाव: <b>' + esc_(pend.fullName || '—') + '</b> (' + esc_(((pend.iyatta || '') + ' ' + (pend.tukdi || '')).trim() || '—') + ')</div>' +
      '<div>आईचे नाव: <b>' + esc_(pend.motherName || '—') + '</b> &nbsp;|&nbsp; जन्मदि.: <b>' + esc_((typeof fmtDate === 'function' ? fmtDate(pend.dob) : pend.dob) || '—') + '</b> &nbsp;|&nbsp; ID: <b>' + esc_(pend.studentId || '—') + '</b></div>' +
      '<div>विनंतीकर्ता: <b>' + esc_(pend.requestedByName || pend.requestedBy || '—') + '</b> (' + esc_(pend.requestedAt || '—') + ')</div>' +
    '</div>';
  }
  function v30RncCheckDuplicateOnServer_(newReg, oldReg, cb) {
    var nr = String(newReg || '').trim();
    if (!nr) { cb({ status: 'empty' }); return; }
    var oldN = v30RncNorm_(oldReg);
    var fallbackSearch = function () {
      v30RncFindStudent_(nr, function (st) {
        if (st && v30RncNorm_(st.regNo || st.stxt1 || '') !== oldN) {
          cb({ status: 'ok', regNo: nr, exists: true, duplicateStudent: st, pendingRequest: null });
        } else {
          cb({ status: 'ok', regNo: nr, exists: false, duplicateStudent: null, pendingRequest: null });
        }
      });
    };
    if (typeof fetchRequest === 'function') {
      fetchRequest({ action: 'checkRegNoDuplicate', regNo: nr, excludeOldRegNo: oldReg || '' }, function (r) {
        if (r && r.status === 'ok') {
          if (r.exists && !r.duplicateStudent) {
            v30RncFindStudent_(nr, function (st) {
              r.duplicateStudent = st || null;
              cb(r);
            });
            return;
          }
          cb(r);
          return;
        }
        if (r && (r.code === 'forbidden' || r.code === 'auth' || r.code === 'relogin')) {
          cb({ status: 'error', message: r.message || 'तपासणीसाठी अधिकार नाहीत किंवा पुन्हा लॉगिन करा.' });
          return;
        }
        // Fallback for older Apps Script before V30.06 redeploy
        fallbackSearch();
      });
      return;
    }
    fallbackSearch();
  }
  function v30RncShowDupResult_(box, res, newReg) {
    if (!box) return false;
    if (res && res.status === 'error') {
      box.innerHTML = '<div style="color:#fca5a5;background:rgba(127,29,29,.35);border:1px solid rgba(248,113,113,.65);border-radius:8px;padding:7px 10px;font-size:12.2px">⚠️ ' + esc_(res.message || 'तपासणी करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.') + '</div>';
      return true;
    }
    if (res && res.exists) {
      if (res.duplicateStudent) {
        box.innerHTML = v30RncRenderStudentCard_(
          res.duplicateStudent,
          '⛔ डुप्लिकेट! रजिस्टर क्र. "' + esc_(newReg) + '" आधीच खालील विद्यार्थ्याला दिलेला आहे:',
          'rgba(248,113,113,.85)',
          'rgba(127,29,29,.42)',
          '#fecaca'
        );
      } else {
        box.innerHTML = '<div style="color:#fecaca;background:rgba(127,29,29,.42);border:1.5px solid rgba(248,113,113,.85);border-radius:10px;padding:10px;font-size:12.2px">⛔ डुप्लिकेट! रजिस्टर क्र. <b>' + esc_(newReg) + '</b> सिस्टीममध्ये आधीच अस्तित्वात आहे.</div>';
      }
      return true;
    }
    if (res && res.pendingRequest) {
      box.innerHTML = v30RncRenderPendingCard_(res.pendingRequest);
      return true;
    }
    box.innerHTML = '<div style="color:#86efac;background:rgba(20,83,45,.35);border:1px solid rgba(134,239,172,.5);border-radius:8px;padding:7px 10px;font-size:12.2px">✅ नवीन रजिस्टर क्रमांक <b>' + esc_(newReg) + '</b> सध्या सिस्टीममध्ये उपलब्ध आहे (डुप्लिकेट नाही).</div>';
    return false;
  }
  window.v30RncResetNewRegCheck = function () {
    _v30RncCheckSeq++;
    var box = document.getElementById('v30_rncNewRegBox');
    if (box) box.innerHTML = '';
  };
  window.v30RncCheckNewReg = function (cb) {
    var newInp = document.getElementById('v30_rncNewReg');
    var box = document.getElementById('v30_rncNewRegBox');
    var btn = document.getElementById('v30_rncCheckBtn');
    var newReg = String((newInp || {}).value || '').trim();
    var oldReg = _v30RncStudent ? String(_v30RncStudent.regNo || _v30RncStudent.stxt1 || '').trim() : '';
    if (!newReg) {
      if (box) box.innerHTML = '<div style="color:#fde68a;font-size:12.2px">⚠️ कृपया आधी नवीन रजिस्टर क्रमांक टाका, नंतर "🔍 तपासा" दाबा.</div>';
      if (typeof cb === 'function') cb({ blocked: true, reason: 'empty' });
      return;
    }
    if (oldReg && v30RncNorm_(newReg) === v30RncNorm_(oldReg)) {
      if (box) box.innerHTML = '<div style="color:#fca5a5;font-size:12.2px">⚠️ नवीन रजिस्टर क्रमांक हा सध्याच्या क्रमांकापेक्षा वेगळा असावा.</div>';
      if (typeof cb === 'function') cb({ blocked: true, reason: 'same' });
      return;
    }
    var seq = ++_v30RncCheckSeq;
    if (btn) { btn.disabled = true; btn.textContent = '⏳...'; }
    if (box) box.innerHTML = '<div style="opacity:.88;font-size:12.2px">⏳ नवीन रजिस्टर क्रमांक <b>' + esc_(newReg) + '</b> सिस्टीममध्ये तपासत आहे...</div>';
    v30RncCheckDuplicateOnServer_(newReg, oldReg, function (res) {
      if (seq !== _v30RncCheckSeq) return;
      if (btn) { btn.disabled = false; btn.textContent = '🔍 तपासा'; }
      var blocked = v30RncShowDupResult_(box, res, newReg);
      if (typeof cb === 'function') cb({ blocked: blocked, res: res });
    });
  };
  window.v30RncLookupStudent = function () {
    var inp = document.getElementById('v30_rncOldReg');
    var box = document.getElementById('v30_rncStudentBox');
    var newBox = document.getElementById('v30_rncNewRegBox');
    var form = document.getElementById('v30_rncConfirmWrap');
    var msg = document.getElementById('v30_rncMsg');
    if (!inp || !box) return;
    if (msg) msg.innerHTML = '';
    if (newBox) newBox.innerHTML = '';
    var reg = String(inp.value || '').trim();
    if (!reg) {
      box.innerHTML = '<div style="color:#fcd34d;font-size:12px">⚠️ कृपया आधी सध्याचा रजिस्टर क्रमांक टाका.</div>';
      if (form) form.style.display = 'none';
      _v30RncStudent = null;
      return;
    }
    box.innerHTML = '<div style="opacity:.8;font-size:12px">⏳ विद्यार्थी माहिती शोधत आहे...</div>';
    v30RncFindStudent_(reg, function (st) {
      _v30RncStudent = st;
      if (!st) {
        box.innerHTML = '<div style="color:#fca5a5;font-size:12.5px">❌ रजिस्टर क्र. <b>' + esc_(reg) + '</b> चा विद्यार्थी सापडला नाही.</div>';
        if (form) form.style.display = 'none';
        return;
      }
      box.innerHTML = v30RncRenderStudentCard_(
        st,
        '👤 विद्यार्थ्याची संपूर्ण माहिती (तपासा)',
        'rgba(251,191,36,.45)',
        'rgba(15,23,42,.55)',
        '#fde68a'
      );
      if (form) {
        form.style.display = 'block';
        try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (eS) {}
      }
    });
  };
  window.v30RncSubmitRequest = function () {
    var msg = document.getElementById('v30_rncMsg');
    var newBox = document.getElementById('v30_rncNewRegBox');
    if (!_v30RncStudent) {
      if (msg) msg.innerHTML = '<span style="color:#fca5a5">⚠️ आधी "माहिती पहा" दाबून विद्यार्थी तपासा.</span>';
      return;
    }
    var oldReg = String(_v30RncStudent.regNo || _v30RncStudent.stxt1 || '').trim();
    var confirmReg = String((document.getElementById('v30_rncConfirmReg') || {}).value || '').trim();
    var newReg = String((document.getElementById('v30_rncNewReg') || {}).value || '').trim();
    var reason = String((document.getElementById('v30_rncReason') || {}).value || '').trim();
    if (!confirmReg || v30RncNorm_(confirmReg) !== v30RncNorm_(oldReg)) {
      if (msg) msg.innerHTML = '<span style="color:#fca5a5">⚠️ पुष्टीसाठी सध्याचा रजिस्टर क्रमांक (<b>' + esc_(oldReg) + '</b>) जसाच्या तसा पुन्हा टाका.</span>';
      return;
    }
    if (!newReg) {
      if (msg) msg.innerHTML = '<span style="color:#fca5a5">⚠️ नवीन रजिस्टर क्रमांक टाका.</span>';
      return;
    }
    if (v30RncNorm_(newReg) === v30RncNorm_(oldReg)) {
      if (msg) msg.innerHTML = '<span style="color:#fca5a5">⚠️ नवीन क्रमांक सध्याच्या क्रमांकापेक्षा वेगळा असावा.</span>';
      return;
    }
    if (msg) msg.innerHTML = '<span style="color:#93c5fd">⏳ नवीन रजिस्टर क्रमांक डुप्लिकेट नाही ना याची खात्री करत आहे...</span>';
    window.v30RncCheckNewReg(function (chk) {
      if (chk && chk.blocked) {
        if (msg) msg.innerHTML = '<span style="color:#fca5a5">⛔ विनंती थांबवली: नवीन रजिस्टर क्रमांक <b>' + esc_(newReg) + '</b> उपलब्ध नाही किंवा तपासता आला नाही. वरील माहिती पहा.</span>';
        return;
      }
      if (msg) msg.innerHTML = '<span style="color:#93c5fd">⏳ विनंती पाठवत आहे...</span>';
      fetchRequest({
        action: 'requestRegNoChange',
        oldRegNo: oldReg,
        confirmRegNo: confirmReg,
        newRegNo: newReg,
        reason: reason
      }, function (r) {
        if (r && r.status === 'ok') {
          if (msg) msg.innerHTML = '<span style="color:#86efac">✅ ' + esc_(r.message || 'विनंती Master / Super Master कडे पाठवली आहे.') + '</span>';
          ['v30_rncOldReg', 'v30_rncConfirmReg', 'v30_rncNewReg', 'v30_rncReason'].forEach(function (id) {
            var el = document.getElementById(id); if (el) el.value = '';
          });
          _v30RncStudent = null;
          var form = document.getElementById('v30_rncConfirmWrap'); if (form) form.style.display = 'none';
          var box = document.getElementById('v30_rncStudentBox'); if (box) box.innerHTML = '';
          if (newBox) newBox.innerHTML = '';
          window.v30LoadRegNoChangeRequests();
        } else {
          if (r && r.duplicateStudent && newBox) {
            newBox.innerHTML = v30RncRenderStudentCard_(
              r.duplicateStudent,
              '⛔ डुप्लिकेट! रजिस्टर क्र. "' + esc_(newReg) + '" आधीच खालील विद्यार्थ्याला दिलेला आहे:',
              'rgba(248,113,113,.85)',
              'rgba(127,29,29,.42)',
              '#fecaca'
            );
          } else if (r && r.pendingRequest && newBox) {
            newBox.innerHTML = v30RncRenderPendingCard_(r.pendingRequest);
          }
          if (msg) msg.innerHTML = '<span style="color:#fca5a5">❌ ' + esc_((r && r.message) || 'विनंती अयशस्वी.') + '</span>';
        }
      });
    });
  };
  window.v30RncReview = function (reqId, decision) {
    var rmkEl = document.getElementById('v30_rnc_rmk_' + reqId);
    var remark = rmkEl ? String(rmkEl.value || '').trim() : '';
    var label = decision === 'APPROVED' ? 'मंजूर (Approve)' : 'नाकारायची (Reject)';
    if (!confirm('तुम्हाला ही रजिस्टर क्रमांक बदल विनंती ' + label + ' करायची आहे का?')) return;
    fetchRequest({
      action: 'reviewRegNoChange',
      requestId: reqId,
      decision: decision,
      remark: remark
    }, function (r) {
      if (r && r.status === 'ok') {
        alert('✅ ' + (r.message || 'प्रक्रिया पूर्ण!'));
        if (decision === 'APPROVED' && typeof invalidateLocalStudentCache === 'function') {
          try { invalidateLocalStudentCache(); } catch (eC) {}
        }
        window.v30LoadRegNoChangeRequests();
      } else {
        var extra = '';
        if (r && r.duplicateStudent) {
          var ds = r.duplicateStudent;
          extra = '\n\nसध्याचा विद्यार्थी:\nनाव: ' + (ds.fullName || '—') +
            '\nवर्ग: ' + ((ds.iyatta || '') + ' ' + (ds.tukdi || '')).trim() +
            '\nID: ' + (ds.studentId || '—') +
            '\nआईचे नाव: ' + (ds.motherName || '—') +
            '\nजन्मदिनांक: ' + ((typeof fmtDate === 'function' ? fmtDate(ds.dob) : ds.dob) || '—') +
            '\nस्थिती: ' + (ds.studentStatus || ds.status || 'ACTIVE');
        }
        alert('❌ ' + ((r && r.message) || 'प्रक्रिया अयशस्वी.') + extra);
      }
    });
  };
  window.v30RncImpact = function (reqId, oldReg) {
    var box = document.getElementById('v30_rnc_imp_' + reqId);
    if (!box || typeof fetchRequest !== 'function') return;
    box.innerHTML = '⏳ संबंधित नोंदी मोजत आहे...';
    fetchRequest({ action: 'getRegNoChangeImpact', regNo: oldReg }, function (r) {
      if (!r || r.status !== 'ok') { box.innerHTML = '❌ ' + esc_((r && r.message) || 'त्रुटी'); return; }
      var bd = Object.keys(r.breakdown || {}).map(function (k) { return esc_(k) + ': <b>' + esc_(r.breakdown[k]) + '</b>'; }).join(' • ');
      box.innerHTML = '📊 एकूण अद्ययावत होणाऱ्या नोंदी: <b>' + esc_(r.totalRows || 0) + '</b>' + (bd ? ' — ' + bd : '');
    });
  };
  window.v30RncRollback = function (reqId, oldReg, newReg) {
    if (!confirm('रजिस्टर क्रमांक बदल पूर्ववत (Rollback: ' + newReg + ' → ' + oldReg + ') करायचा का?')) return;
    fetchRequest({ action: 'rollbackRegNoChange', requestId: reqId }, function (r) {
      if (r && r.status === 'ok') {
        alert('✅ ' + (r.message || 'Rollback पूर्ण!'));
        if (typeof invalidateLocalStudentCache === 'function') { try { invalidateLocalStudentCache(); } catch (eC) {} }
        window.v30LoadRegNoChangeRequests();
      } else {
        alert('❌ ' + ((r && r.message) || 'Rollback अयशस्वी.'));
      }
    });
  };
  window.v30LoadRegNoChangeRequests = function () {
    var listEl = document.getElementById('v30_rncListBody');
    if (!listEl || typeof fetchRequest !== 'function') return;
    var rl = currentRole_();
    if (rl !== 'cert' && rl !== 'master' && rl !== 'super') return;
    listEl.innerHTML = '<div style="opacity:.8;font-size:12px">⏳ विनंत्या लोड होत आहेत...</div>';
    fetchRequest({ action: 'getRegNoChangeRequests' }, function (r) {
      if (!r || r.status !== 'ok') {
        listEl.innerHTML = '<div style="color:#fca5a5;font-size:12px">❌ ' + esc_((r && r.message) || 'लोड करताना त्रुटी.') + '</div>';
        return;
      }
      var items = Array.isArray(r.items) ? r.items : [];
      if (!items.length) {
        listEl.innerHTML = '<div style="opacity:.75;font-size:12px">सध्या कोणतीही रजिस्टर क्रमांक बदल विनंती नाही.</div>';
        return;
      }
      listEl.innerHTML = items.map(function (it) {
        var stColor = it.status === 'APPROVED' ? '#86efac' : (it.status === 'REJECTED' ? '#fca5a5' : (it.status === 'ROLLED_BACK' ? '#c4b5fd' : '#fde68a'));
        var stLbl = it.status === 'APPROVED' ? '✅ मंजूर' : (it.status === 'REJECTED' ? '❌ नाकारले' : (it.status === 'ROLLED_BACK' ? '↩️ पूर्ववत' : '⏳ प्रलंबित'));
        var actionHtml = '';
        if ((rl === 'master' || rl === 'super') && it.status === 'PENDING') {
          actionHtml =
            '<div id="v30_rnc_imp_' + esc_(it.requestId) + '" style="font-size:11.5px;color:#93c5fd;margin-top:4px"></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">' +
              '<button type="button" class="btn btn-blue btn-sm" onclick="v30RncImpact(\'' + esc_(it.requestId) + '\',\'' + esc_(it.oldRegNo) + '\')">📊 प्रभाव पहा</button>' +
              '<input id="v30_rnc_rmk_' + esc_(it.requestId) + '" placeholder="शेरा (पर्यायी)" style="flex:1;min-width:120px;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.25);background:rgba(15,23,42,.7);color:#fff;font-size:12px">' +
              '<button type="button" class="btn btn-green btn-sm" onclick="v30RncReview(\'' + esc_(it.requestId) + '\',\'APPROVED\')">✅ मंजूर करा</button>' +
              '<button type="button" class="btn btn-red btn-sm" onclick="v30RncReview(\'' + esc_(it.requestId) + '\',\'REJECTED\')">❌ नाकारा</button>' +
            '</div>';
        } else if ((rl === 'master' || rl === 'super') && it.status === 'APPROVED') {
          actionHtml =
            '<div style="margin-top:6px"><button type="button" class="btn btn-gold btn-sm" onclick="v30RncRollback(\'' + esc_(it.requestId) + '\',\'' + esc_(it.oldRegNo) + '\',\'' + esc_(it.newRegNo) + '\')">↩️ बदल पूर्ववत (Rollback)</button></div>';
        }
        return '<div style="padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:rgba(15,23,42,.45);margin-bottom:8px;font-size:12.5px">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
            '<span><b>' + esc_(it.oldRegNo) + '</b> → <b style="color:#86efac">' + esc_(it.newRegNo) + '</b> &nbsp;|&nbsp; ' + esc_(it.fullName) + ' (' + esc_(it.iyatta + ' ' + it.tukdi) + ')</span>' +
            '<span style="color:' + stColor + ';font-weight:700">' + stLbl + '</span>' +
          '</div>' +
          '<div style="opacity:.85;font-size:11.5px;margin-top:4px">' +
            'आई: <b>' + esc_(it.motherName || '—') + '</b> • जन्मदि.: <b>' + esc_((typeof fmtDate === 'function' ? fmtDate(it.dob) : it.dob) || '—') + '</b> • ID: <b>' + esc_(it.studentId || '—') + '</b> • आधार: <b>' + esc_(it.aadhar || '—') + '</b> • PEN: <b>' + esc_(it.pen || '—') + '</b>' +
          '</div>' +
          (it.reason ? ('<div style="font-size:11.5px;margin-top:3px">कारण: ' + esc_(it.reason) + '</div>') : '') +
          '<div style="opacity:.7;font-size:11px;margin-top:3px">विनंती: ' + esc_(it.requestedByName || it.requestedBy) + ' (' + esc_(it.requestedAt) + ')' +
            (it.reviewedBy ? (' | निर्णय: ' + esc_(it.reviewedBy) + ' (' + esc_(it.reviewedAt) + ')' + (it.reviewRemark ? (' — ' + esc_(it.reviewRemark)) : '')) : '') +
            (it.cascadeSummary ? (' | अपडेट: ' + esc_(it.cascadeSummary)) : '') +
          '</div>' +
          actionHtml +
        '</div>';
      }).join('');
    });
  };
  function v30MountRegNoChangeCard_() {
    var rl = currentRole_();
    var existing = document.getElementById('v30_regNoChangeCard');
    if (rl !== 'cert' && rl !== 'master' && rl !== 'super') {
      if (existing) existing.remove();
      return;
    }
    var pg = document.getElementById('pg-maintenance');
    if (!pg) return;
    if (existing) {
      if (existing.dataset.role === rl) return;
      existing.remove();
      _v30RncStudent = null;
    }
    var c = document.createElement('div');
    c.id = 'v30_regNoChangeCard';
    c.dataset.role = rl;
    c.className = 'v30-card';
    c.style.marginTop = '14px';
    var formHtml = '';
    if (rl === 'cert') {
      formHtml =
        '<div style="margin-bottom:12px;padding:10px;border-radius:10px;background:rgba(30,58,138,.28);border:1px solid rgba(147,197,253,.35)">' +
          '<div style="font-weight:700;font-size:13px;margin-bottom:6px">१) सध्याचा रजिस्टर क्रमांक टाकून विद्यार्थ्याची माहिती पहा (फक्त Certificate User)</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<input id="v30_rncOldReg" onkeydown="if(event.key===\'Enter\'){event.preventDefault();v30RncLookupStudent();}" placeholder="सध्याचा रजिस्टर क्र. (उदा. 1025)" style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(15,23,42,.75);color:#fff">' +
            '<button type="button" class="btn btn-blue btn-sm" style="flex:0 0 auto;white-space:nowrap;min-height:40px" onclick="v30RncLookupStudent()">🔍 माहिती पहा</button>' +
          '</div>' +
          '<div style="font-size:11.5px;color:#bfdbfe;margin-top:5px">टीप: "🔍 माहिती पहा" दाबल्यावर लगेच खाली पुष्टी व नवीन रजिस्टर क्रमांक तपासणीसाठी <b>"🔍 तपासा"</b> बटण उघडेल.</div>' +
          '<div id="v30_rncStudentBox" style="margin-top:8px"></div>' +
          '<div id="v30_rncConfirmWrap" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed rgba(255,255,255,.25)">' +
            '<div style="font-weight:700;font-size:12.5px;color:#fde68a;margin-bottom:6px">२) पुष्टीसाठी सध्याचा रजिस्टर क्रमांक पुन्हा नोंदवा व नवीन क्रमांक टाकून "🔍 तपासा" दाबा</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;align-items:center">' +
              '<input id="v30_rncConfirmReg" placeholder="सध्याचा रजि. क्र. पुन्हा टाका" style="flex:1 1 180px;min-width:150px;padding:8px 10px;border-radius:8px;border:1px solid rgba(251,191,36,.5);background:rgba(15,23,42,.75);color:#fff">' +
              '<div style="display:flex;gap:6px;align-items:center;flex:1 1 240px;min-width:210px">' +
                '<input id="v30_rncNewReg" oninput="v30RncResetNewRegCheck()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();v30RncCheckNewReg();}" placeholder="नवीन रजिस्टर क्रमांक" style="flex:1 1 auto;min-width:0;padding:8px 10px;border-radius:8px;border:1px solid rgba(134,239,172,.5);background:rgba(15,23,42,.75);color:#fff">' +
                '<button type="button" id="v30_rncCheckBtn" data-testid="v30_rnc_check_btn" class="btn btn-blue btn-sm" style="flex:0 0 auto;white-space:nowrap;min-height:40px;font-weight:700;background:#1d4ed8;color:#fff;border:1px solid #93c5fd;padding:6px 12px" onclick="v30RncCheckNewReg()" title="नवीन क्रमांक यापूर्वी कोणाला दिला आहे का ते तपासा">🔍 तपासा</button>' +
              '</div>' +
            '</div>' +
            '<div id="v30_rncNewRegBox" style="margin-bottom:8px"></div>' +
            '<input id="v30_rncReason" placeholder="बदलाचे कारण (पर्यायी)" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(15,23,42,.75);color:#fff;margin-bottom:8px">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
              '<button type="button" id="v30_rncCheckBtnFull" class="btn btn-blue btn-sm" style="flex:0 0 auto;white-space:nowrap;min-height:40px;font-weight:700" onclick="v30RncCheckNewReg()">🔍 नवीन रजि. क्र. तपासा</button>' +
              '<button type="button" class="btn btn-gold btn-sm" style="flex:0 0 auto;min-height:40px" onclick="v30RncSubmitRequest()">📤 Master / Super Master ला मंजुरीसाठी विनंती पाठवा</button>' +
            '</div>' +
          '</div>' +
          '<div id="v30_rncMsg" style="margin-top:8px;font-size:12.5px"></div>' +
        '</div>';
    } else {
      formHtml = '<div style="font-size:12.5px;color:#fde68a;margin-bottom:10px">ℹ️ रजिस्टर क्रमांक बदलाची विनंती फक्त <b>Certificate User (लिपिक)</b> टाकू शकतो. येथे <b>Master</b> किंवा <b>Super Master</b> तिला मंजूर (Approve) किंवा नाकारू (Reject) शकतात.</div>';
    }
    c.innerHTML =
      '<div class="v30-card-title"><span>🔢 रजिस्टर क्रमांक बदल विनंती व मंजुरी (Certificate → Master / Super)</span>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="v30LoadRegNoChangeRequests()">🔄 ताजे करा</button>' +
      '</div>' +
      formHtml +
      '<div style="font-weight:700;font-size:12.5px;margin-bottom:6px">📋 विनंती यादी</div>' +
      '<div id="v30_rncListBody" style="max-height:360px;overflow-y:auto">लोड करण्यासाठी "ताजे करा" दाबा.</div>';
    pg.appendChild(c);
    window.v30LoadRegNoChangeRequests();
  }

  // ===== Boot & Observe Page Transitions =====
  function v30ApplyHooks_() {
    if (!window.currentUser) return;
    v30MountQuickBar_();
    v30MountMaintFontCard_();
    window.v30SyncPageVisibility_();
    v30MountWaTplCard_();
    v30MountBdayBtn_();
    v30RenderCallReminderCard_();
    v30WrapAttendanceSafety_();
    v30LoadAndTagYesterdayAbsent_();
    v30MountDupCheck_();
    v30MountChangeLogCard_();
    v30MountRegNoChangeCard_();
    v30MountPeonGateMode_();
    v30MountStaffDashCard_();
    v30MountLiveTicker_();
    // #11 Boost silent token refresh every 15 min
    if (typeof window.performSilentTokenRefresh_ === 'function' && !window._v30BoostRefresh) {
      window._v30BoostRefresh = setInterval(function () {
        try { window.performSilentTokenRefresh_(); } catch (e) {}
      }, 15 * 60 * 1000);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    v30PruneStaleCaches();
    v30InitFontMode_();
    v30MountSlowNetBar_();
    setTimeout(v30ApplyHooks_, 1500);
    setInterval(function () {
      if (window.currentUser) {
        v30ApplyHooks_();
      }
    }, 5000);
  });
})();
