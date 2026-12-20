/* =====================================================================
 * SGS School Management System — V30.00 Modular Feature Suite (All 18)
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
    staffleave: { ic: '🏖️', lbl: 'रजा नोंदवही' },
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

  // ===== #16 Senior Teacher Comfort Mode (लहान / मध्यम / मोठे) =====
  window.v30SetFontMode = function (mode) {
    var m = (mode === 'sm' || mode === 'lg') ? mode : 'md';
    document.body.classList.remove('v30-font-sm', 'v30-font-md', 'v30-font-lg');
    document.body.classList.add('v30-font-' + m);
    try { localStorage.setItem(V30_FONT_KEY, m); } catch (e) {}
    document.querySelectorAll('#v30_quickBar .v30-pill[data-fm]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-fm') === m);
    });
  };

  function v30InitFontMode_() {
    var saved = 'md';
    try { saved = localStorage.getItem(V30_FONT_KEY) || 'md'; } catch (e) {}
    window.v30SetFontMode(saved);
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
    var activePg = (typeof cerrPage === 'function') ? cerrPage() : '';
    var html = favs.map(function (pg) {
      var m = V30_PAGE_META[pg] || { ic: '📌', lbl: pg };
      return '<button type="button" class="v30-fav-chip" onclick="if(typeof showPage===\'function\')showPage(\'' + pg + '\')">' + m.ic + ' ' + esc_(m.lbl) + '</button>';
    }).join('');
    if (activePg && V30_PAGE_META[activePg]) {
      var pinned = favs.indexOf(activePg) !== -1;
      html += '<button type="button" class="v30-fav-pin" onclick="v30ToggleFavPage(\'' + activePg + '\')">'
        + (pinned ? '★ पिन केले (काढा)' : '☆ हे पान पिन करा') + '</button>';
    }
    bar.innerHTML = html;
  }

  // ===== Top Quick Bar (#15 Ctrl+K + #16 Font Scale + #18 Favorites) =====
  function v30MountQuickBar_() {
    if (document.getElementById('v30_quickBar') || !window.currentUser) return;
    var host = document.querySelector('.main') || document.querySelector('.content') || document.body;
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'v30_quickBarWrap';
    wrap.innerHTML =
      '<div id="v30_quickBar">' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="if(typeof openQuickCommandModal_===\'function\')openQuickCommandModal_()">🔍 जलद शोधा (Ctrl+K)</button>' +
        '<div class="v30-font-pills">' +
          '<span style="font-size:11.5px;opacity:.85">अक्षर:</span>' +
          '<button type="button" class="v30-pill" data-fm="sm" onclick="v30SetFontMode(\'sm\')">लहान</button>' +
          '<button type="button" class="v30-pill" data-fm="md" onclick="v30SetFontMode(\'md\')">मध्यम</button>' +
          '<button type="button" class="v30-pill" data-fm="lg" onclick="v30SetFontMode(\'lg\')">मोठे</button>' +
        '</div>' +
      '</div>' +
      '<div id="v30_favBar"></div>';
    host.insertBefore(wrap, host.firstChild);
    v30InitFontMode_();
    v30RenderFavBar_();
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
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('श्री गोविंदराम सेक्सरिया हायस्कूल, पाचोरा', 360, 82);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px sans-serif';
    ctx.fillText('🎂 वाढदिवसाच्या हार्दिक शुभेच्छा! 🎉', 360, 152);
    ctx.fillStyle = '#86efac'; ctx.font = 'bold 36px sans-serif';
    ctx.fillText(String(name || 'विद्यार्थी'), 360, 228);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '24px sans-serif';
    ctx.fillText('वर्ग: ' + String(clsLabel || '') + '  |  दिनांक: ' + new Date().toLocaleDateString('en-IN'), 360, 282);
    ctx.fillStyle = '#fde68a'; ctx.font = 'italic 22px sans-serif';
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
    var pg = (rl === 'deo') ? document.getElementById('pg-student') : document.getElementById('pg-dashboard');
    if (!pg || document.getElementById('v30_changeLogCard')) return;
    var c = document.createElement('div');
    c.id = 'v30_changeLogCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>📝 दुरुस्ती / बदल इतिहास फिल्टर (V30)</span>' +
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
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:8px">' +
          '<div style="padding:8px;border-radius:8px;background:rgba(22,101,52,.28)">✅ मंजूर रजा: <b>' + esc_(r.approvedCount) + '</b> (' + esc_(r.totalLeaveDays) + ' दि.)</div>' +
          '<div style="padding:8px;border-radius:8px;background:rgba(180,83,9,.28)">⏳ प्रलंबित: <b>' + esc_(r.pendingCount) + '</b></div>' +
          '<div style="padding:8px;border-radius:8px;background:rgba(30,64,175,.28)">📄 शेवटचा निर्णय: <b>' + esc_(r.lastDecision) + '</b></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="showPage(\'salarycert\')">💼 पगार दाखला (' + esc_(r.lastSalaryLabel) + ')</button>' +
          '<button type="button" class="btn btn-blue btn-sm" onclick="showPage(\'staffleave\')">🏖️ रजा नोंदवही उघडा</button>' +
        '</div>';
    });
  };
  function v30MountStaffDashCard_() {
    var rl = currentRole_();
    if (!rl) return;
    var pg = (rl === 'staff') ? document.getElementById('pg-salarycert') : document.getElementById('pg-staffleave');
    if (!pg || document.getElementById('v30_staffDashCard')) return;
    var c = document.createElement('div');
    c.id = 'v30_staffDashCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>⚡ माझा रजा व पगार दाखला सारांश (V30)</span>' +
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
    if (!pg || document.getElementById('v30_liveTickerCard')) return;
    var c = document.createElement('div');
    c.id = 'v30_liveTickerCard';
    c.className = 'v30-card';
    c.innerHTML =
      '<div class="v30-card-title"><span>📡 आजची वर्गनिहाय हजेरी पूर्णता स्थिती (Live Ticker)</span>' +
      '<button type="button" class="btn btn-blue btn-sm" onclick="v30LoadLiveAttTicker()">🔄 ताजे करा</button></div>' +
      '<div id="v30_liveTickerBody" style="font-size:12.5px">⏳ लोड होत आहे...</div>';
    pg.insertBefore(c, pg.children[1] || pg.firstChild);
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

  // ===== Boot & Observe Page Transitions =====
  function v30ApplyHooks_() {
    if (!window.currentUser) return;
    v30MountQuickBar_();
    v30RenderFavBar_();
    v30MountWaTplCard_();
    v30MountBdayBtn_();
    v30RenderCallReminderCard_();
    v30WrapAttendanceSafety_();
    v30LoadAndTagYesterdayAbsent_();
    v30MountDupCheck_();
    v30MountChangeLogCard_();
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
