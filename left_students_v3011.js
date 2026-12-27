/* SGS School Management System — V30.11
 * Left Students Register (नाव कमी विद्यार्थी) + LC Same-Serial Revision & Reprint
 * Roles: Super, Master, Certificate (all classes + CSV/PDF), Teacher (own class only + Acknowledge/Remark + PDF, no CSV)
 * All PDF exports strictly use A4 portrait, 0.75cm margin, and Noto Serif Devanagari.
 */
(function () {
  'use strict';

  var LS_STATE = {
    items: [],
    counts: { total: 0, pending: 0, removed: 0, rejected: 0, reactivated: 0, teacherUnacked: 0 },
    years: [],
    activeAcYear: '',
    teacherClass: '',
    filterYear: '',
    filterStatus: 'ALL',
    filterIyatta: '',
    filterTukdi: '',
    query: '',
    loading: false,
    loadedOnce: false
  };

  function lsEsc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function lsRole() {
    return (window.currentUser && window.currentUser.role) ? String(window.currentUser.role).toLowerCase() : '';
  }

  function lsIsAdmin() {
    var r = lsRole();
    return r === 'super' || r === 'master';
  }

  function lsIsTeacher() {
    return lsRole() === 'teacher';
  }

  function lsCanView() {
    var r = lsRole();
    return r === 'super' || r === 'master' || r === 'cert' || r === 'teacher';
  }

  function lsGetToken() {
    var u = window.currentUser || null;
    if (u && u.token) return String(u.token);
    if (window.currentToken) return String(window.currentToken);
    return '';
  }

  function lsApiGet(params, cb) {
    var u = window.currentUser || {};
    var q = Object.assign({
      requesterUser: u.username || '',
      requesterRole: u.role || '',
      assignedClass: u.assignedClass || ''
    }, params || {});
    if (typeof window.jsonpRequest === 'function') {
      window.jsonpRequest(q, function (r) {
        cb(r || { status: 'error', message: 'अवैध सर्व्हर प्रतिसाद.' });
      });
      return;
    }
    var url = (typeof window.getUrl === 'function') ? window.getUrl() : '';
    if (!url) { cb({ status: 'error', message: 'Google Sheets URL सेट नाही.' }); return; }
    var tok = lsGetToken();
    if (tok) q.token = tok;
    var qs = Object.keys(q).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(q[k] === null || q[k] === undefined ? '' : String(q[k]));
    }).join('&');
    fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + qs, { method: 'GET', redirect: 'follow' })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        var clean = String(txt || '').trim();
        var m = clean.match(/^[^(]+\((.+)\);?\s*$/s);
        if (m) clean = m[1];
        try { cb(JSON.parse(clean)); } catch (e) { cb({ status: 'error', message: 'अवैध सर्व्हर प्रतिसाद.' }); }
      })
      .catch(function (err) { cb({ status: 'error', message: String(err && err.message ? err.message : err) }); });
  }

  function lsApiPost(payload, cb) {
    var u = window.currentUser || {};
    var p = Object.assign({
      requesterUser: u.username || '',
      requesterRole: u.role || '',
      assignedClass: u.assignedClass || ''
    }, payload || {});
    var tok = lsGetToken();
    if (tok) p.token = tok;
    if (typeof window.smartSaveRaw === 'function') {
      window.smartSaveRaw(p, cb);
      return;
    }
    var url = (typeof window.getUrl === 'function') ? window.getUrl() : '';
    if (!url) { cb({ status: 'error', message: 'Google Sheets URL सेट नाही.' }); return; }
    var body = new URLSearchParams();
    Object.keys(p).forEach(function (k) {
      body.append(k, p[k] === null || p[k] === undefined ? '' : String(p[k]));
    });
    fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      redirect: 'follow'
    }).then(function (r) { return r.text(); })
      .then(function (txt) {
        var clean = String(txt || '').trim();
        var m = clean.match(/^[^(]+\((.+)\);?\s*$/s);
        if (m) clean = m[1];
        try { cb(JSON.parse(clean)); } catch (e) { cb({ status: 'error', message: 'अवैध सर्व्हर प्रतिसाद.' }); }
      })
      .catch(function (err) { cb({ status: 'error', message: String(err && err.message ? err.message : err) }); });
  }

  function lsFormatClass(iy, tuk) {
    var iTxt = iy || '';
    if (iTxt && typeof window.classToMr === 'function') {
      try { iTxt = window.classToMr(iTxt) || iTxt; } catch (e) {}
    }
    return (String(iTxt || '') + ' ' + String(tuk || '')).trim() || '—';
  }

  function lsShowDialog(icon, title, serial, serialLabel, htmlMsg, autoCloseMs) {
    if (typeof window.showSaveNotif === 'function') {
      window.showSaveNotif(icon, title, serial || '', serialLabel || 'LC क्र.', htmlMsg || '', autoCloseMs || 12000);
    } else {
      var plain = String(htmlMsg || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
      alert((icon ? icon + ' ' : '') + title + (serial ? ('\n' + (serialLabel || 'LC क्र.') + ': ' + serial) : '') + (plain ? ('\n\n' + plain) : ''));
    }
  }

  function lsStatusMeta(status) {
    var s = String(status || '').toUpperCase();
    if (s === 'REMOVED') return { label: '✅ नाव कमी कायम', bg: '#dcfce7', fg: '#166534', bd: '#86efac' };
    if (s === 'PENDING_APPROVAL') return { label: '⏳ मंजुरी प्रलंबित', bg: '#fef3c7', fg: '#92400e', bd: '#fcd34d' };
    if (s === 'REJECTED') return { label: '❌ नाकारले', bg: '#fee2e2', fg: '#991b1b', bd: '#fca5a5' };
    if (s === 'REACTIVATED') return { label: '↩️ पुन्हा प्रवेशित', bg: '#e0f2fe', fg: '#075985', bd: '#7dd3fc' };
    return { label: s || '—', bg: '#f3f4f6', fg: '#374151', bd: '#d1d5db' };
  }

  function lsToast(msg, ok) {
    if (typeof window.showCacheToast === 'function') {
      window.showCacheToast(msg, ok === false ? '#5a2020' : '#144d2a', '#fff');
    } else {
      alert(msg);
    }
  }

  function lsEnsurePageShell() {
    var host = document.getElementById('pg-leftstudents');
    if (!host) return null;
    if (!host.dataset.lsMounted) {
      host.dataset.lsMounted = '1';
      host.innerHTML = ''
        + '<div class="card">'
        + '  <div class="card-header">'
        + '    <div>'
        + '      <h2>🚪 नाव कमी विद्यार्थी रजिस्टर (Left Students)</h2>'
        + '      <p>LC फायनल प्रिंट → Certificate विनंती → Master/Super मान्यता व Students डिलीट → वर्गशिक्षक अवगत (Acknowledge)</p>'
        + '    </div>'
        + '    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
        + '      <button type="button" class="btn btn-blue btn-sm" id="ls_refreshBtn" onclick="window.lsLoadList(true)">🔄 ताजे करा</button>'
        + '      <button type="button" class="btn btn-red btn-sm" id="ls_pdfBtn" onclick="window.lsExportPdf()">📥 A4 PDF (Noto Serif)</button>'
        + '      <button type="button" class="btn btn-green btn-sm" id="ls_csvBtn" onclick="window.lsExportCsv()">📊 CSV</button>'
        + '    </div>'
        + '  </div>'
        + '  <div class="card-body">'
        + '    <div id="ls_roleNote" style="padding:10px 12px;border-radius:10px;background:rgba(24,52,96,.12);border:1px solid rgba(212,144,42,.38);font-size:12.5px;margin-bottom:12px"></div>'
        + '    <div id="ls_summaryRow" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin-bottom:12px"></div>'
        + '    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:12px">'
        + '      <div class="fg" style="min-width:130px"><label>शैक्षणिक वर्ष</label><select id="ls_yearSel" onchange="window.lsApplyFilters()"></select></div>'
        + '      <div class="fg" style="min-width:150px"><label>स्थिती</label>'
        + '        <select id="ls_statusSel" onchange="window.lsApplyFilters()">'
        + '          <option value="ALL">सर्व नोंदी</option>'
        + '          <option value="PENDING_APPROVAL">⏳ मंजुरी प्रलंबित</option>'
        + '          <option value="REMOVED">✅ नाव कमी कायम</option>'
        + '          <option value="REJECTED">❌ नाकारले</option>'
        + '          <option value="REACTIVATED">↩️ पुन्हा प्रवेशित</option>'
        + '        </select>'
        + '      </div>'
        + '      <div class="fg" id="ls_clsWrap" style="min-width:110px"><label>इयत्ता</label>'
        + '        <select id="ls_iyattaSel" onchange="window.lsApplyFilters()">'
        + '          <option value="">सर्व</option><option>5th</option><option>6th</option><option>7th</option><option>8th</option><option>9th</option><option>10th</option>'
        + '        </select>'
        + '      </div>'
        + '      <div class="fg" id="ls_divWrap" style="min-width:85px"><label>तुकडी</label><input id="ls_tukdiInp" placeholder="अ/ब" oninput="window.lsApplyFilters()" style="width:75px"></div>'
        + '      <div class="fg wf" style="min-width:180px"><label>शोधा (नाव / रजि. क्र. / LC क्र.)</label><input id="ls_searchInp" placeholder="उदा. 1234 किंवा पाटील" oninput="window.lsApplyFilters()"></div>'
        + '    </div>'
        + '    <div id="ls_statusBar" class="status" style="margin-bottom:10px"></div>'
        + '    <div id="ls_listBody" style="font-size:13px"></div>'
        + '  </div>'
        + '</div>';
    }
    return host;
  }

  function lsUpdateBadges() {
    var c = LS_STATE.counts || {};
    var badgeCount = lsIsTeacher() ? (c.teacherUnacked || 0) : (c.pending || 0);
    var label = lsIsTeacher()
      ? (badgeCount > 0 ? ('अवगत बाकी: ' + badgeCount) : '')
      : (badgeCount > 0 ? ('मंजुरी बाकी: ' + badgeCount) : '');
    var navBtn = document.querySelector('.navbtn[data-page="leftstudents"]');
    if (navBtn) {
      var oldB = navBtn.querySelector('.ls-nav-badge');
      if (oldB) oldB.remove();
      if (badgeCount > 0) {
        var sp = document.createElement('span');
        sp.className = 'ls-nav-badge';
        sp.style.cssText = 'margin-left:5px;padding:1px 6px;border-radius:999px;background:#dc2626;color:#fff;font-size:10px;font-weight:700';
        sp.textContent = String(badgeCount);
        navBtn.appendChild(sp);
      }
    }
    var cardBadge = document.getElementById('ls_dcardBadge');
    if (cardBadge) {
      cardBadge.textContent = label;
      cardBadge.style.display = label ? 'inline-block' : 'none';
    }
  }

  function lsRenderSummary() {
    var c = LS_STATE.counts || {};
    var box = document.getElementById('ls_summaryRow');
    if (!box) return;
    var cards = [
      { k: 'एकूण नोंदी', v: c.total || 0, col: '#1d4ed8', st: 'ALL' },
      { k: 'मंजुरी प्रलंबित', v: c.pending || 0, col: '#b45309', st: 'PENDING_APPROVAL' },
      { k: 'नाव कमी कायम', v: c.removed || 0, col: '#15803d', st: 'REMOVED' },
      { k: 'शिक्षक अवगत बाकी', v: c.teacherUnacked || 0, col: '#be123c', st: 'REMOVED' }
    ];
    box.innerHTML = cards.map(function (it) {
      return '<div onclick="window.lsQuickStatus(\'' + it.st + '\')" style="cursor:pointer;padding:10px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.06)">'
        + '<div style="font-size:11.5px;opacity:.85">' + lsEsc(it.k) + '</div>'
        + '<div style="font-size:22px;font-weight:800;color:' + it.col + ';line-height:1.25">' + lsEsc(it.v) + '</div>'
        + '</div>';
    }).join('');
  }

  function lsRenderRoleUI() {
    var isTch = lsIsTeacher();
    var csvBtn = document.getElementById('ls_csvBtn');
    if (csvBtn) csvBtn.style.display = isTch ? 'none' : 'inline-flex';
    var clsWrap = document.getElementById('ls_clsWrap');
    var divWrap = document.getElementById('ls_divWrap');
    if (clsWrap) clsWrap.style.display = isTch ? 'none' : '';
    if (divWrap) divWrap.style.display = isTch ? 'none' : '';
    var note = document.getElementById('ls_roleNote');
    if (note) {
      if (isTch) {
        note.innerHTML = '🏫 <b>वर्गशिक्षक दृश्य:</b> येथे फक्त तुमच्या नेमलेल्या वर्गातील (<b>' + lsEsc((LS_STATE.teacherClass || (window.currentUser && window.currentUser.assignedClass) || '—').replace('|', ' ')) + '</b>) नाव कमी नोंदी दिसतात. तुम्ही <b>✅ पाहिले / अवगत</b> नोंदवू शकता व आपल्या वर्गाचा A4 PDF डाउनलोड करू शकता (CSV बंद).';
      } else if (lsIsAdmin()) {
        note.innerHTML = '🛡️ <b>Master / Super अधिकार:</b> तुम्ही प्रलंबित विनंतीला <b>✅ मान्यता द्या व नाव कमी करा</b> (Students शीटमधून सुरक्षित डिलीट + कायम नोंद), <b>❌ नाकारा</b>, किंवा चुकीच्या डिलीटसाठी <b>↩️ पुन्हा प्रवेश (Reactivate)</b> करू शकता.';
      } else {
        note.innerHTML = '📋 <b>Certificate User दृश्य:</b> LC फायनल प्रिंट केल्यानंतर <b>LC Issue</b> पानावरून <b>📤 नाव कमी विनंती पाठवा</b>. Master/Super मान्यता दिल्यावर नोंद येथे कायम दिसेल. (स्वतः मान्यता देता येत नाही.)';
      }
    }
  }

  function lsRenderList() {
    lsRenderRoleUI();
    lsRenderSummary();
    lsUpdateBadges();
    var body = document.getElementById('ls_listBody');
    if (!body) return;
    if (LS_STATE.loading) {
      body.innerHTML = '<div style="padding:18px;text-align:center;opacity:.8">⏳ नाव कमी विद्यार्थी यादी लोड होत आहे...</div>';
      return;
    }
    var items = LS_STATE.items || [];
    if (!items.length) {
      body.innerHTML = '<div style="padding:20px;text-align:center;border:1px dashed rgba(148,163,184,.45);border-radius:10px;opacity:.85">या फिल्टरसाठी कोणतीही नाव कमी नोंद आढळली नाही.</div>';
      return;
    }
    var isAdm = lsIsAdmin();
    var isTch = lsIsTeacher();
    var html = '<div style="display:flex;flex-direction:column;gap:10px">';
    items.forEach(function (rec) {
      var sm = lsStatusMeta(rec.status);
      var stUp = String(rec.status || '').toUpperCase();
      html += '<div style="border:1px solid ' + sm.bd + ';border-left:5px solid ' + sm.fg + ';border-radius:10px;padding:12px;background:rgba(255,255,255,.04)">';
      html += '  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">';
      html += '    <div style="font-weight:800;font-size:15px">' + lsEsc(rec.fullName) + ' <span style="font-weight:500;font-size:12.5px;opacity:.85">(रजि. क्र.: ' + lsEsc(rec.regNo) + ' • ' + lsEsc(rec.iyatta + ' ' + rec.tukdi) + ')</span></div>';
      html += '    <span style="padding:3px 9px;border-radius:999px;background:' + sm.bg + ';color:' + sm.fg + ';border:1px solid ' + sm.bd + ';font-size:11.5px;font-weight:700">' + lsEsc(sm.label) + '</span>';
      html += '  </div>';
      html += '  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;margin-top:8px;font-size:12.5px;opacity:.95">';
      html += '    <div><b>LC क्र.:</b> ' + lsEsc(rec.lcSerial || '—') + '</div>';
      html += '    <div><b>शै. वर्ष:</b> ' + lsEsc(rec.acYear || '—') + '</div>';
      html += '    <div><b>सोडल्याचा दि.:</b> ' + lsEsc(rec.leaveDate || '—') + '</div>';
      html += '    <div><b>पुढील शाळा:</b> ' + lsEsc(rec.nextSchool || '—') + '</div>';
      html += '    <div><b>फी स्थिती:</b> ' + lsEsc(rec.feeStatus || '—') + '</div>';
      html += '    <div><b>कारण:</b> ' + lsEsc(rec.reason || '—') + '</div>';
      html += '  </div>';
      html += '  <div style="margin-top:7px;font-size:11.5px;opacity:.82">';
      html += '    विनंती: ' + lsEsc(rec.requestedBy || '—') + ' (' + lsEsc(rec.requestedAt || '—') + ')';
      if (rec.approvedBy) html += ' &nbsp;|&nbsp; निर्णय: ' + lsEsc(rec.approvedBy) + ' (' + lsEsc(rec.approvedAt || '—') + ')' + (rec.reviewRemark ? ' — ' + lsEsc(rec.reviewRemark) : '');
      if (rec.deletedAt) html += ' &nbsp;|&nbsp; Students डिलीट: ' + lsEsc(rec.deletedAt);
      html += '  </div>';
      if (rec.teacherAckAt) {
        html += '  <div style="margin-top:6px;padding:6px 9px;border-radius:8px;background:rgba(22,163,74,.14);border:1px solid rgba(22,163,74,.38);font-size:12px">✅ <b>वर्गशिक्षक अवगत:</b> ' + lsEsc(rec.teacherAckBy || '') + ' (' + lsEsc(rec.teacherAckAt) + ')' + (rec.teacherRemark ? (' • शेरा: ' + lsEsc(rec.teacherRemark)) : '') + '</div>';
      } else if (stUp === 'REMOVED') {
        html += '  <div style="margin-top:6px;padding:5px 9px;border-radius:8px;background:rgba(225,29,72,.12);border:1px solid rgba(225,29,72,.3);font-size:12px">🔔 वर्गशिक्षकांनी अद्याप पाहिले / अवगत केलेले नाही.</div>';
      }
      html += '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px">';
      if (isAdm && stUp === 'PENDING_APPROVAL') {
        html += '    <button type="button" class="btn btn-green btn-sm" onclick="window.lsReview(\'' + lsEsc(rec.regNo) + '\',\'' + lsEsc(rec.lcSerial) + '\',\'APPROVED\')">✅ मान्यता द्या व नाव कमी करा</button>';
        html += '    <button type="button" class="btn btn-red btn-sm" onclick="window.lsReview(\'' + lsEsc(rec.regNo) + '\',\'' + lsEsc(rec.lcSerial) + '\',\'REJECTED\')">❌ नाकारा</button>';
      }
      if (isAdm && stUp === 'REMOVED') {
        html += '    <button type="button" class="btn btn-orange btn-sm" onclick="window.lsReactivate(\'' + lsEsc(rec.regNo) + '\',\'' + lsEsc(rec.lcSerial) + '\')">↩️ पुन्हा प्रवेश (Restore)</button>';
      }
      if ((isTch || isAdm) && stUp === 'REMOVED') {
        html += '    <button type="button" class="btn btn-blue btn-sm" onclick="window.lsAcknowledge(\'' + lsEsc(rec.regNo) + '\',\'' + lsEsc(rec.lcSerial) + '\')">' + (rec.teacherAckAt ? '✏️ अवगत शेरा बदला' : '✅ पाहिले / अवगत') + '</button>';
      }
      if (!isTch && rec.lcSerial) {
        html += '    <button type="button" class="btn btn-gray btn-sm" onclick="window.lsViewLcRevisions(\'' + lsEsc(rec.lcSerial) + '\')">📜 LC आवृत्ती इतिहास</button>';
      }
      html += '  </div>';
      html += '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  window.lsQuickStatus = function (st) {
    var sel = document.getElementById('ls_statusSel');
    if (sel) sel.value = st || 'ALL';
    window.lsApplyFilters();
  };

  window.lsApplyFilters = function () {
    LS_STATE.filterYear = (document.getElementById('ls_yearSel') || {}).value || LS_STATE.activeAcYear || 'ALL';
    LS_STATE.filterStatus = (document.getElementById('ls_statusSel') || {}).value || 'ALL';
    LS_STATE.filterIyatta = (document.getElementById('ls_iyattaSel') || {}).value || '';
    LS_STATE.filterTukdi = (document.getElementById('ls_tukdiInp') || {}).value || '';
    LS_STATE.query = (document.getElementById('ls_searchInp') || {}).value || '';
    window.lsLoadList(false);
  };

  window.lsLoadList = function (forceRefresh) {
    if (!lsCanView()) return;
    lsEnsurePageShell();
    LS_STATE.loading = true;
    lsRenderList();
    var params = {
      action: 'getLeftStudents',
      acYear: LS_STATE.filterYear || '',
      status: LS_STATE.filterStatus || 'ALL',
      iyatta: lsIsTeacher() ? '' : (LS_STATE.filterIyatta || ''),
      tukdi: lsIsTeacher() ? '' : (LS_STATE.filterTukdi || ''),
      q: LS_STATE.query || ''
    };
    if (forceRefresh) { params._t = Date.now(); params.nocache = '1'; }
    lsApiGet(params, function (r) {
      LS_STATE.loading = false;
      LS_STATE.loadedOnce = true;
      var sb = document.getElementById('ls_statusBar');
      if (r && r.status === 'ok') {
        LS_STATE.items = r.items || [];
        LS_STATE.counts = r.counts || LS_STATE.counts;
        LS_STATE.years = r.years || [];
        LS_STATE.activeAcYear = r.activeAcYear || '';
        LS_STATE.teacherClass = r.teacherClass || '';
        var ySel = document.getElementById('ls_yearSel');
        if (ySel) {
          var prevVal = LS_STATE.filterYear || 'ALL';
          var opts = '<option value="ALL">सर्व शैक्षणिक वर्षे</option>';
          (LS_STATE.years || []).forEach(function (y) {
            opts += '<option value="' + lsEsc(y) + '">' + lsEsc(y) + '</option>';
          });
          ySel.innerHTML = opts;
          ySel.value = prevVal;
          if (!ySel.value) ySel.value = 'ALL';
        }
        if (sb) { sb.textContent = ''; sb.className = 'status'; }
      } else {
        if (sb) {
          sb.textContent = '❌ ' + ((r && r.message) || 'नोंदी लोड झाल्या नाहीत.');
          sb.className = 'status err';
        }
      }
      lsRenderList();
    });
  };

  window.lsReview = function (regNo, lcSerial, decision) {
    if (!lsIsAdmin()) { lsToast('फक्त Master / Super Master मंजुरी देऊ शकतात.', false); return; }
    var remark = '';
    if (decision === 'APPROVED') {
      if (!confirm('रजि. क्र. ' + regNo + ' (LC #' + lcSerial + ') ला मान्यता द्यायची का?\n\nमान्यता दिल्यावर:\n1) पूर्ण स्नॅपशॉट LeftStudents व SGS_Deleted_Backup मध्ये सुरक्षित राहील.\n2) मूळ ओळ Students शीटमधून डिलीट होईल.\n3) वर्गशिक्षकांना अवगत होण्यासाठी नोंद दिसेल.')) return;
      remark = prompt('मंजुरी शेरा (ऐच्छिक):', 'LC सही व तपासणी पूर्ण') || '';
    } else {
      remark = prompt('विनंती नाकारण्याचे कारण / शेरा (आवश्यक):', '');
      if (remark === null) return;
      remark = remark.trim();
      if (!remark) { lsToast('नाकारण्याचे कारण देणे आवश्यक आहे.', false); return; }
    }
    lsApiPost({
      action: 'reviewLeftStudent',
      regNo: regNo,
      lcSerial: lcSerial,
      decision: decision,
      reviewRemark: remark
    }, function (r) {
      if (r && r.status === 'ok') {
        var rRec = (r.extra && r.extra.record) || {};
        lsToast(r.message || 'निर्णय जतन झाला!', true);
        if (decision === 'APPROVED') {
          lsShowDialog(
            '✅',
            'नाव कमी मान्यता पूर्ण!',
            lcSerial,
            'LC क्र.',
            '<b>विद्यार्थ्याचे नाव :</b> ' + lsEsc(rRec.fullName || '—') + '<br>'
              + '<b>वर्ग / तुकडी :</b> ' + lsEsc(lsFormatClass(rRec.iyatta, rRec.tukdi)) + '<br>'
              + '<b>रजिस्टर क्रमांक :</b> ' + lsEsc(regNo) + '<br><br>'
              + 'नोंद Students शीटमधून सुरक्षितपणे डिलीट करून <b>नाव कमी विद्यार्थी</b> रजिस्टरमध्ये कायम केली आहे. वर्गशिक्षकांनाही अवगत होण्यासाठी उपलब्ध आहे.',
            10000
          );
        } else {
          lsShowDialog(
            '❌',
            'नाव कमी विनंती नाकारली',
            lcSerial,
            'LC क्र.',
            '<b>विद्यार्थ्याचे नाव :</b> ' + lsEsc(rRec.fullName || '—') + '<br>'
              + '<b>रजिस्टर क्रमांक :</b> ' + lsEsc(regNo) + '<br>'
              + '<b>कारण :</b> ' + lsEsc(remark) + '<br><br>'
              + 'विद्यार्थी Students शीटमध्ये सुरक्षित राहील.',
            9000
          );
        }
        if (decision === 'APPROVED' && typeof window.patchCacheEntry === 'function') {
          try { window.patchCacheEntry(regNo, { studentStatus: 'LEFT', lcSerial: lcSerial }); } catch (e) {}
        }
        window.lsLoadList(true);
      } else {
        lsToast('❌ ' + ((r && r.message) || 'निर्णय जतन झाला नाही.'), false);
        lsShowDialog('❌', 'निर्णय जतन झाला नाही', lcSerial, 'LC क्र.', lsEsc((r && r.message) || 'कृपया पुन्हा प्रयत्न करा.'), 9000);
      }
    });
  };

  function lsEnsureReactivateModal() {
    var existing = document.getElementById('ls_reactModalBg');
    if (existing) return existing;
    var bg = document.createElement('div');
    bg.id = 'ls_reactModalBg';
    bg.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(2,6,23,.72);z-index:9999;align-items:center;justify-content:center;padding:16px';
    bg.innerHTML = ''
      + '<div role="dialog" aria-modal="true" style="width:100%;max-width:480px;background:#0f1f3d;color:#f8fafc;border:1.5px solid #d4902a;border-radius:14px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.55);font-family:inherit">'
      + '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">'
      + '    <h3 style="margin:0;font-size:16.5px;color:#fcd34d">↩️ विद्यार्थी पुन्हा प्रवेश (Restore)</h3>'
      + '    <button type="button" id="ls_rmCloseBtn" style="background:transparent;border:none;color:#cbd5e1;font-size:20px;cursor:pointer;padding:4px 8px">✕</button>'
      + '  </div>'
      + '  <div id="ls_rmStudentInfo" style="padding:10px 12px;border-radius:9px;background:rgba(255,255,255,.07);border:1px solid rgba(148,163,184,.28);font-size:13px;margin-bottom:12px"></div>'
      + '  <div style="font-size:12.5px;font-weight:700;margin-bottom:7px;color:#e2e8f0">रजिस्टर क्रमांक कोणता ठेवायचा?</div>'
      + '  <label style="display:flex;gap:8px;align-items:center;padding:9px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.35);margin-bottom:7px;cursor:pointer;background:rgba(255,255,255,.04)">'
      + '    <input type="radio" name="ls_rmMode" value="same" checked id="ls_rmSameRadio">'
      + '    <span id="ls_rmSameLbl" style="font-size:13px">तोच रजिस्टर क्रमांक ठेवा</span>'
      + '  </label>'
      + '  <label style="display:flex;gap:8px;align-items:center;padding:9px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.35);margin-bottom:8px;cursor:pointer;background:rgba(255,255,255,.04)">'
      + '    <input type="radio" name="ls_rmMode" value="new" id="ls_rmNewRadio">'
      + '    <span style="font-size:13px">नवीन रजिस्टर क्रमांक द्या (New Reg No)</span>'
      + '  </label>'
      + '  <div id="ls_rmNewWrap" style="display:none;margin-bottom:10px;padding:10px;border-radius:9px;background:rgba(30,58,95,.45);border:1px solid rgba(56,189,248,.35)">'
      + '    <label style="display:block;font-size:12px;margin-bottom:4px;color:#bae6fd">नवीन रजिस्टर क्रमांक</label>'
      + '    <div style="display:flex;gap:8px">'
      + '      <input id="ls_rmNewInp" placeholder="उदा. 6105" style="flex:1;padding:8px 10px;border-radius:7px;border:1px solid #64748b;background:#fff;color:#111;font-size:14px">'
      + '      <button type="button" class="btn btn-blue btn-sm" id="ls_rmCheckBtn">🔍 तपासा</button>'
      + '    </div>'
      + '    <div id="ls_rmCheckMsg" style="font-size:12px;margin-top:6px"></div>'
      + '  </div>'
      + '  <div style="margin-bottom:10px">'
      + '    <label style="display:block;font-size:12px;margin-bottom:4px;color:#cbd5e1">कारण / शेरा</label>'
      + '    <input id="ls_rmRemarkInp" value="पुन्हा प्रवेश / दुरुस्ती" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:7px;border:1px solid #64748b;background:#fff;color:#111;font-size:13.5px">'
      + '  </div>'
      + '  <div id="ls_rmStatusMsg" style="font-size:12.5px;margin-bottom:10px"></div>'
      + '  <div style="display:flex;justify-content:flex-end;gap:8px">'
      + '    <button type="button" class="btn btn-gray btn-sm" id="ls_rmCancelBtn">रद्द</button>'
      + '    <button type="button" class="btn btn-green btn-sm" id="ls_rmSubmitBtn">↩️ Restore / पुन्हा प्रवेश करा</button>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(bg);
    var syncMode = function () {
      var isNew = (document.getElementById('ls_rmNewRadio') || {}).checked;
      var wrap = document.getElementById('ls_rmNewWrap');
      if (wrap) wrap.style.display = isNew ? 'block' : 'none';
    };
    document.getElementById('ls_rmSameRadio').addEventListener('change', syncMode);
    document.getElementById('ls_rmNewRadio').addEventListener('change', syncMode);
    var closeFn = function () { bg.style.display = 'none'; };
    document.getElementById('ls_rmCloseBtn').addEventListener('click', closeFn);
    document.getElementById('ls_rmCancelBtn').addEventListener('click', closeFn);
    document.getElementById('ls_rmCheckBtn').addEventListener('click', function () {
      var nReg = ((document.getElementById('ls_rmNewInp') || {}).value || '').trim();
      var cm = document.getElementById('ls_rmCheckMsg');
      if (!nReg) {
        if (cm) { cm.style.color = '#fca5a5'; cm.textContent = 'कृपया प्रथम नवीन रजिस्टर क्रमांक टाका.'; }
        return;
      }
      if (cm) { cm.style.color = '#fde68a'; cm.textContent = '⏳ तपासत आहे...'; }
      lsApiGet({ action: 'checkRegNoDuplicate', regNo: nReg }, function (r) {
        if (!cm) return;
        if (r && r.status === 'ok') {
          if (r.duplicate && r.student) {
            var s = r.student;
            cm.style.color = '#fca5a5';
            cm.innerHTML = '⚠️ <b>' + lsEsc(nReg) + '</b> हा क्रमांक आधीच वापरलेला आहे: <b>' + lsEsc(s.fullName || '—') + '</b> (' + lsEsc(lsFormatClass(s.iyatta, s.tukdi)) + ') [' + lsEsc(r.source || '') + ']';
          } else {
            cm.style.color = '#86efac';
            cm.textContent = '✅ रजिस्टर क्रमांक ' + nReg + ' उपलब्ध आहे!';
          }
        } else {
          cm.style.color = '#fca5a5';
          cm.textContent = '❌ ' + ((r && r.message) || 'तपासणी अयशस्वी.');
        }
      });
    });
    return bg;
  }

  window.lsReactivate = function (regNo, lcSerial) {
    if (!lsIsAdmin()) { lsToast('फक्त Master / Super Master Restore करू शकतात.', false); return; }
    var rec = null;
    for (var i = 0; i < (LS_STATE.items || []).length; i++) {
      var it = LS_STATE.items[i];
      if (String(it.regNo || '') === String(regNo || '') && (!lcSerial || String(it.lcSerial || '') === String(lcSerial || ''))) {
        rec = it;
        break;
      }
    }
    var bg = lsEnsureReactivateModal();
    var infoEl = document.getElementById('ls_rmStudentInfo');
    if (infoEl) {
      infoEl.innerHTML = '<b>विद्यार्थ्याचे नाव:</b> ' + lsEsc((rec && rec.fullName) || '—')
        + '<br><b>वर्ग / तुकडी:</b> ' + lsEsc(lsFormatClass(rec && rec.iyatta, rec && rec.tukdi))
        + ' &nbsp;|&nbsp; <b>मूळ रजि. क्र.:</b> ' + lsEsc(regNo)
        + ' &nbsp;|&nbsp; <b>LC क्र.:</b> ' + lsEsc(lcSerial || '—');
    }
    var sameRadio = document.getElementById('ls_rmSameRadio');
    var newRadio = document.getElementById('ls_rmNewRadio');
    var sameLbl = document.getElementById('ls_rmSameLbl');
    var newWrap = document.getElementById('ls_rmNewWrap');
    var newInp = document.getElementById('ls_rmNewInp');
    var checkMsg = document.getElementById('ls_rmCheckMsg');
    var remInp = document.getElementById('ls_rmRemarkInp');
    var stMsg = document.getElementById('ls_rmStatusMsg');
    var submitBtn = document.getElementById('ls_rmSubmitBtn');
    if (sameLbl) sameLbl.textContent = 'तोच रजिस्टर क्रमांक ठेवा (' + regNo + ')';
    if (sameRadio) sameRadio.checked = true;
    if (newRadio) newRadio.checked = false;
    if (newWrap) newWrap.style.display = 'none';
    if (newInp) newInp.value = '';
    if (checkMsg) checkMsg.textContent = '';
    if (remInp) remInp.value = 'पुन्हा प्रवेश / दुरुस्ती';
    if (stMsg) stMsg.textContent = '';
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.onclick = function () {
        var isNew = !!(newRadio && newRadio.checked);
        var chosenNew = ((newInp && newInp.value) || '').trim();
        var remark = ((remInp && remInp.value) || '').trim() || 'पुन्हा प्रवेश';
        if (isNew && !chosenNew) {
          if (stMsg) { stMsg.style.color = '#fca5a5'; stMsg.textContent = 'कृपया नवीन रजिस्टर क्रमांक टाका किंवा "तोच रजिस्टर क्रमांक" निवडा.'; }
          return;
        }
        submitBtn.disabled = true;
        if (stMsg) { stMsg.style.color = '#fde68a'; stMsg.textContent = '⏳ Students शीटमध्ये पुन्हा प्रवेश करत आहे...'; }
        lsApiPost({
          action: 'reactivateLeftStudent',
          regNo: regNo,
          lcSerial: lcSerial,
          regMode: isNew ? 'new' : 'same',
          newRegNo: isNew ? chosenNew : '',
          reviewRemark: remark
        }, function (r) {
          submitBtn.disabled = false;
          if (r && r.status === 'ok') {
            bg.style.display = 'none';
            var ex = r.extra || {};
            var finalReg = ex.newRegNo || (isNew ? chosenNew : regNo);
            var sName = ex.studentName || (rec && rec.fullName) || '—';
            var sCls = lsFormatClass(ex.iyatta || (rec && rec.iyatta), ex.tukdi || (rec && rec.tukdi));
            var msgHtml = '<b>विद्यार्थ्याचे नाव :</b> ' + lsEsc(sName) + '<br>'
              + '<b>वर्ग / तुकडी :</b> ' + lsEsc(sCls) + '<br>'
              + '<b>मूळ रजिस्टर क्रमांक :</b> ' + lsEsc(regNo) + '<br>'
              + '<b>Restore केलेला रजि. क्र. :</b> ' + lsEsc(finalReg) + (isNew ? ' (नवीन क्रमांक)' : ' (तोच क्रमांक)') + '<br><br>'
              + 'विद्यार्थ्याची नोंद <b>Students</b> शीटमध्ये सुरक्षितपणे परत आली आहे.';
            lsToast(r.message || 'विद्यार्थी पुन्हा प्रवेशित झाला!', true);
            lsShowDialog('↩️', 'पुन्हा प्रवेश (Restore) पूर्ण!', finalReg, 'रजि. क्र.', msgHtml, 11000);
            window.lsLoadList(true);
          } else {
            var errTxt = (r && r.message) || 'Restore अयशस्वी.';
            if (stMsg) { stMsg.style.color = '#fca5a5'; stMsg.innerHTML = '❌ ' + lsEsc(errTxt); }
            lsToast('❌ ' + errTxt, false);
            if (r && r.code === 'reg_exists' && newRadio && !newRadio.checked) {
              if (stMsg) {
                stMsg.innerHTML += '<br><span style="color:#fde68a">💡 टिप: वर <b>"नवीन रजिस्टर क्रमांक द्या"</b> निवडा आणि नवीन क्रमांक टाकून पुन्हा प्रयत्न करा.</span>';
              }
            }
          }
        });
      };
    }
    bg.style.display = 'flex';
  };

  window.lsAcknowledge = function (regNo, lcSerial) {
    var remark = prompt('पाहिले / अवगत शेरा (ऐच्छिक — उदा. हजेरीपटावरून नाव कमी केले):', 'हजेरीपटावरून नाव कमी केले');
    if (remark === null) return;
    lsApiPost({
      action: 'acknowledgeLeftStudent',
      regNo: regNo,
      lcSerial: lcSerial,
      teacherRemark: remark.trim()
    }, function (r) {
      if (r && r.status === 'ok') {
        lsToast(r.message || '✅ अवगत नोंद जतन झाली!', true);
        lsShowDialog('✅', 'पाहिले / अवगत नोंद पूर्ण!', lcSerial, 'LC क्र.', '<b>रजिस्टर क्रमांक :</b> ' + lsEsc(regNo) + (remark.trim() ? ('<br><b>शेरा :</b> ' + lsEsc(remark.trim())) : ''), 8000);
        window.lsLoadList(true);
      } else {
        lsToast('❌ ' + ((r && r.message) || 'अवगत नोंद अयशस्वी.'), false);
      }
    });
  };

  window.lsExportCsv = function () {
    if (lsIsTeacher()) { lsToast('वर्गशिक्षकांसाठी CSV Export उपलब्ध नाही.', false); return; }
    var items = LS_STATE.items || [];
    if (!items.length) { lsToast('निर्यात करण्यासाठी नोंदी नाहीत.', false); return; }
    var headers = ['AcYear', 'RegNo', 'StudentId', 'FullName', 'Iyatta', 'Tukdi', 'LcSerial', 'LeaveDate', 'Reason', 'NextSchool', 'FeeStatus', 'Status', 'RequestedBy', 'RequestedAt', 'ApprovedBy', 'ApprovedAt', 'ReviewRemark', 'TeacherAckBy', 'TeacherAckAt', 'TeacherRemark', 'DeletedAt'];
    var esc = function (v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; };
    var csv = '\uFEFF' + headers.join(',') + '\n' + items.map(function (r) {
      return headers.map(function (h) {
        var key = h.charAt(0).toLowerCase() + h.slice(1);
        return esc(r[key]);
      }).join(',');
    }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'SGS_Left_Students_' + (LS_STATE.filterYear || 'ALL') + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2500);
  };

  window.lsExportPdf = function () {
    var items = LS_STATE.items || [];
    if (!items.length) { lsToast('PDF साठी नोंदी नाहीत.', false); return; }
    var titleYr = (LS_STATE.filterYear && LS_STATE.filterYear !== 'ALL') ? LS_STATE.filterYear : 'सर्व शैक्षणिक वर्षे';
    var clsSub = lsIsTeacher() ? ('वर्ग: ' + (LS_STATE.teacherClass || '').replace('|', ' ')) : (LS_STATE.filterIyatta ? ('इयत्ता: ' + LS_STATE.filterIyatta + ' ' + LS_STATE.filterTukdi) : 'सर्व वर्ग');
    var rowsHtml = items.map(function (r, idx) {
      return '<tr>'
        + '<td style="text-align:center">' + (idx + 1) + '</td>'
        + '<td style="font-weight:700">' + lsEsc(r.regNo) + '</td>'
        + '<td style="font-weight:700">' + lsEsc(r.fullName) + '</td>'
        + '<td style="text-align:center">' + lsEsc(r.iyatta + ' ' + r.tukdi) + '</td>'
        + '<td style="text-align:center;font-weight:700">' + lsEsc(r.lcSerial) + '</td>'
        + '<td style="text-align:center">' + lsEsc(r.leaveDate) + '</td>'
        + '<td>' + lsEsc(r.nextSchool || r.reason || '') + '</td>'
        + '<td style="text-align:center">' + lsEsc(r.status === 'REMOVED' ? 'कायम' : (r.status === 'PENDING_APPROVAL' ? 'प्रलंबित' : r.status)) + '</td>'
        + '<td>' + lsEsc(r.teacherAckAt ? ('✅ ' + r.teacherAckBy) : 'बाकी') + '</td>'
        + '</tr>';
    }).join('');
    var page = document.createElement('div');
    page.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;background:#fff;color:#111;padding:28px;font-family:"Noto Serif Devanagari",serif;box-sizing:border-box';
    page.innerHTML = ''
      + '<div style="text-align:center;border-bottom:2px solid #1e3a5f;padding-bottom:8px;margin-bottom:10px">'
      + '  <div style="font-size:17px;font-weight:700;color:#1e3a5f">श्री गोविंदराम सेक्सरिया हायस्कूल, पाचोरा</div>'
      + '  <div style="font-size:14px;font-weight:700;margin-top:3px">नाव कमी विद्यार्थी रजिस्टर (Left Students Register)</div>'
      + '  <div style="font-size:11.5px;margin-top:2px">शैक्षणिक वर्ष: <b>' + lsEsc(titleYr) + '</b> &nbsp;|&nbsp; ' + lsEsc(clsSub) + ' &nbsp;|&nbsp; एकूण नोंदी: <b>' + items.length + '</b></div>'
      + '</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:10.5px;line-height:1.35;font-family:\'Noto Serif Devanagari\',serif">'
      + '  <thead><tr style="background:#eef2f7">'
      + '    <th style="border:1px solid #444;padding:4px">अ.क्र.</th>'
      + '    <th style="border:1px solid #444;padding:4px">रजि.क्र.</th>'
      + '    <th style="border:1px solid #444;padding:4px">विद्यार्थ्याचे नाव</th>'
      + '    <th style="border:1px solid #444;padding:4px">इ./तु.</th>'
      + '    <th style="border:1px solid #444;padding:4px">LC क्र.</th>'
      + '    <th style="border:1px solid #444;padding:4px">दिनांक</th>'
      + '    <th style="border:1px solid #444;padding:4px">पुढील शाळा / कारण</th>'
      + '    <th style="border:1px solid #444;padding:4px">स्थिती</th>'
      + '    <th style="border:1px solid #444;padding:4px">शिक्षक अवगत</th>'
      + '  </tr></thead><tbody>' + rowsHtml + '</tbody></table>'
      + '<div style="display:flex;justify-content:space-between;margin-top:32px;font-size:11.5px;font-weight:700">'
      + '  <span>वर्गशिक्षक स्वाक्षरी</span><span>लिपिक स्वाक्षरी</span><span>मुख्याध्यापक स्वाक्षरी</span>'
      + '</div>';
    document.body.appendChild(page);
    var run = function () {
      if (typeof window.html2canvas !== 'function' || !(window.jspdf && window.jspdf.jsPDF)) {
        var win = window.open('', '_blank');
        if (win) {
          win.document.write('<html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:wght@400;600;700&display=swap" rel="stylesheet"><style>@page{size:A4 portrait;margin:0.75cm}body{font-family:"Noto Serif Devanagari",serif;margin:0}</style></head><body>' + page.innerHTML + '</body></html>');
          win.document.close();
          setTimeout(function () { win.print(); }, 500);
        }
        document.body.removeChild(page);
        return;
      }
      window.html2canvas(page, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: function (cd) {
          if (typeof window.sgsForcePdfSerifOnClone_ === 'function') window.sgsForcePdfSerifOnClone_(cd, null);
        }
      }).then(function (canvas) {
        var pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        var marginMm = 7.5; // 0.75 cm
        var usableW = 210 - marginMm * 2;
        var usableH = 297 - marginMm * 2;
        var imgData = canvas.toDataURL('image/jpeg', 0.94);
        var imgH = (canvas.height * usableW) / canvas.width;
        var heightLeft = imgH;
        var posY = marginMm;
        pdf.addImage(imgData, 'JPEG', marginMm, posY, usableW, imgH);
        heightLeft -= usableH;
        while (heightLeft > 1) {
          posY = marginMm - (imgH - heightLeft);
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', marginMm, posY, usableW, imgH);
          heightLeft -= usableH;
        }
        pdf.save('SGS_Left_Students_' + (LS_STATE.filterYear || 'ALL') + '.pdf');
        document.body.removeChild(page);
      }).catch(function () {
        document.body.removeChild(page);
        lsToast('PDF तयार करताना त्रुटी आली.', false);
      });
    };
    if (typeof window.sgsLoadPdfFonts_ === 'function') window.sgsLoadPdfFonts_(run);
    else run();
  };

  // ==================== LC SAME-SERIAL REVISION & REQUEST REMOVAL HOOKS ====================
  function lsMountLcActionBar() {
    var lcPage = document.getElementById('pg-lc');
    if (!lcPage || document.getElementById('ls_lcActionBar')) return;
    var statusEl = document.getElementById('lc_status');
    var bar = document.createElement('div');
    bar.id = 'ls_lcActionBar';
    bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border-radius:10px;background:rgba(212,144,42,.12);border:1px solid rgba(212,144,42,.4);align-items:center';
    bar.innerHTML = ''
      + '<span style="font-size:12px;font-weight:700;margin-right:4px">🛡️ LC नंतरची सुरक्षित प्रक्रिया:</span>'
      + '<button type="button" class="btn btn-orange btn-sm" id="ls_reviseLcBtn" onclick="window.lsReviseActiveLc()">✏️ दुरुस्तीसह पुनर्प्रिंट (तोच LC क्र.)</button>'
      + '<button type="button" class="btn btn-gray btn-sm" id="ls_lcRevHistBtn" onclick="window.lsViewCurrentLcRevisions()">📜 आवृत्ती इतिहास</button>'
      + '<button type="button" class="btn btn-red btn-sm" id="ls_reqLeftBtn" onclick="window.lsRequestLeftFromLc()">📤 नाव कमी विनंती पाठवा</button>'
      + '<button type="button" class="btn btn-blue btn-sm" onclick="window.showPage && window.showPage(\'leftstudents\', document.querySelector(\'.navbtn[data-page=leftstudents]\'))">🚪 नाव कमी रजिस्टर</button>';
    if (statusEl && statusEl.parentNode) {
      statusEl.parentNode.insertBefore(bar, statusEl);
    }
  }

  window.lsReviseActiveLc = function () {
    if (!window.currentUser || ['super', 'master', 'cert'].indexOf(lsRole()) === -1) {
      lsToast('फक्त Super / Master / Certificate LC दुरुस्ती करू शकतात.', false);
      return;
    }
    var serial = ((document.getElementById('lc_stxt72') || {}).value || '').trim();
    if (!serial) {
      serial = (prompt('ज्या LC मध्ये दुरुस्ती करायची आहे त्याचा अनुक्रमांक (LC No) टाका:', '') || '').trim();
    }
    if (!serial) return;
    var reason = prompt('LC क्र. ' + serial + ' दुरुस्तीचे कारण स्पष्ट लिहा (तोच LC क्र. कायम राहील):', 'शब्दलेखन दुरुस्ती');
    if (reason === null) return;
    reason = reason.trim();
    if (reason.length < 3) { lsToast('किमान 3 अक्षरांचे कारण आवश्यक आहे.', false); return; }
    var data = (typeof window.collectLC === 'function') ? window.collectLC() : {};
    data.action = 'reviseLcSameSerial';
    data.lcSerial = serial;
    data.reason = reason;
    lsApiPost(data, function (r) {
      if (r && r.status === 'ok') {
        var lcNoEl = document.getElementById('lc_stxt72');
        if (lcNoEl) lcNoEl.value = r.serial || serial;
        if (r.verifySig) window._lcVerifySig = r.verifySig;
        if (typeof window.showStatus === 'function') window.showStatus('lc', r.message || 'LC अद्ययावत झाला!', 'ok');
        lsToast(r.message || '✅ LC दुरुस्ती पूर्ण (तोच LC क्र.)', true);
      } else {
        if (typeof window.showStatus === 'function') window.showStatus('lc', '❌ ' + ((r && r.message) || 'LC दुरुस्ती अयशस्वी.'), 'err');
        lsToast('❌ ' + ((r && r.message) || 'LC दुरुस्ती अयशस्वी.'), false);
      }
    });
  };

  window.lsViewCurrentLcRevisions = function () {
    var serial = ((document.getElementById('lc_stxt72') || {}).value || '').trim();
    if (!serial) {
      serial = (prompt('आवृत्ती इतिहास पाहण्यासाठी LC क्रमांक टाका:', '') || '').trim();
    }
    if (serial) window.lsViewLcRevisions(serial);
  };

  window.lsViewLcRevisions = function (lcSerial) {
    lsApiGet({ action: 'getLcRevisions', lcSerial: lcSerial }, function (r) {
      if (!r || r.status !== 'ok') {
        lsToast('❌ ' + ((r && r.message) || 'इतिहास मिळाला नाही.'), false);
        return;
      }
      var list = r.items || [];
      if (!list.length) {
        alert('LC क्र. ' + lcSerial + ' साठी अद्याप कोणतीही दुरुस्ती नोंदलेली नाही.');
        return;
      }
      var lines = list.map(function (it) {
        return 'आवृत्ती #' + it.revisionNo + ' | ' + it.timestamp + ' | ' + it.revisedBy + ' (' + it.revisedRole + ')\nकारण: ' + it.reason;
      }).join('\n\n');
      alert('📜 LC क्र. ' + lcSerial + ' आवृत्ती इतिहास:\n\n' + lines);
    });
  };

  window.lsRequestLeftFromLc = function () {
    if (!window.currentUser || ['super', 'master', 'cert'].indexOf(lsRole()) === -1) {
      lsToast('नाव कमी विनंती फक्त Certificate / Master / Super पाठवू शकतात.', false);
      return;
    }
    var regNo = ((document.getElementById('lc_stxt1') || {}).value || (document.getElementById('lc_regNo') || {}).value || '').trim();
    var lcSerial = ((document.getElementById('lc_stxt72') || {}).value || '').trim();
    var stuName = ((document.getElementById('lc_stxt11') || {}).value || '').trim();
    var stuIy = ((document.getElementById('lc_stxt7') || {}).value || '').trim();
    var stuTuk = ((document.getElementById('lc_stxt8') || {}).value || '').trim();
    if (!regNo) { lsToast('प्रथम विद्यार्थ्याचा रजिस्टर क्रमांक (Reg No) आणा.', false); return; }
    if (!lcSerial) { lsToast('प्रथम विद्यार्थ्याचा LC तयार व Issue करा (LC क्र. आवश्यक).', false); return; }
    var clsHint = lsFormatClass(stuIy, stuTuk);
    var reason = prompt(
      'विद्यार्थी: ' + (stuName || '—') + ' (' + clsHint + ', रजि. क्र.: ' + regNo + ')\n'
      + 'LC क्र. ' + lcSerial + ' फायनल प्रिंट झाल्याची खात्री करा.\n\n'
      + 'नाव कमी करण्याचे कारण / शेरा लिहा:',
      'LC फायनल प्रिंट पूर्ण — सहीसाठी Master कडे सादर'
    );
    if (reason === null) return;
    var leaveDate = ((document.getElementById('lc_stxt65') || {}).value || (document.getElementById('lc_stxt71') || {}).value || '').trim();
    var nextSchool = ((document.getElementById('lc_stxt77') || {}).value || '').trim();
    var feeStatus = ((document.getElementById('lc_stxt79') || {}).value || '').trim();
    var cleanReason = reason.trim() || 'LC फायनल प्रिंट पूर्ण';
    lsApiPost({
      action: 'requestLeftStudent',
      regNo: regNo,
      lcSerial: lcSerial,
      leaveDate: leaveDate,
      nextSchool: nextSchool,
      feeStatus: feeStatus,
      reason: cleanReason
    }, function (r) {
      if (r && r.status === 'ok') {
        var rec = (r.extra && r.extra.record) || {};
        var dName = rec.fullName || stuName || '—';
        var dCls = lsFormatClass(rec.iyatta || stuIy, rec.tukdi || stuTuk);
        var dReg = rec.regNo || regNo || '—';
        var dLc = rec.lcSerial || lcSerial || '—';
        var dReason = rec.reason || cleanReason;
        var okHtml = '<b>विद्यार्थ्याचे नाव :</b> ' + lsEsc(dName) + '<br>'
          + '<b>वर्ग / तुकडी :</b> ' + lsEsc(dCls) + '<br>'
          + '<b>रजिस्टर क्रमांक :</b> ' + lsEsc(dReg) + '<br>'
          + '<b>कारण :</b> ' + lsEsc(dReason) + '<br><br>'
          + 'या विद्यार्थ्याचे <b>नाव कमी करण्याची विनंती</b> Master / Super Master यांच्या मान्यतेसाठी पाठवण्यात आली आहे.<br>'
          + '<span style="font-size:12px;opacity:.85">मान्यता मिळाल्यानंतरच विद्यार्थ्याची नोंद Students शीटमधून सुरक्षितपणे डिलीट होऊन "नाव कमी विद्यार्थी" रजिस्टरमध्ये कायम होईल.</span>';
        lsShowDialog('📤', 'नाव कमी विनंती पाठवली!', dLc, 'LC क्र.', okHtml, 12000);
        if (typeof window.showStatus === 'function') {
          window.showStatus('lc', '✅ नाव कमी विनंती पाठवली — ' + dName + ' (रजि. क्र. ' + dReg + ', LC #' + dLc + '). Master / Super मान्यता प्रलंबित.', 'ok');
        }
        window.lsRefreshBadgeOnly();
        if (LS_STATE.loadedOnce) window.lsLoadList(true);
      } else if (r && r.code === 'duplicate_left') {
        var dup = (r.extra && r.extra.record) || {};
        var dupSt = String(dup.status || '').toUpperCase();
        var dupTitle = dupSt === 'REMOVED' ? 'नाव कमी आधीच कायम आहे!' : 'नाव कमी विनंती आधीच प्रलंबित आहे!';
        var dupIcon = dupSt === 'REMOVED' ? 'ℹ️' : '⏳';
        var dupHtml = '<b>विद्यार्थ्याचे नाव :</b> ' + lsEsc(dup.fullName || stuName || '—') + '<br>'
          + '<b>वर्ग / तुकडी :</b> ' + lsEsc(lsFormatClass(dup.iyatta || stuIy, dup.tukdi || stuTuk)) + '<br>'
          + '<b>रजिस्टर क्रमांक :</b> ' + lsEsc(dup.regNo || regNo || '—') + '<br><br>'
          + lsEsc(r.message || 'या विद्यार्थ्याची नोंद आधीच नाव कमी रजिस्टरमध्ये आहे.');
        lsShowDialog(dupIcon, dupTitle, dup.lcSerial || lcSerial, 'LC क्र.', dupHtml, 11000);
        if (typeof window.showStatus === 'function') window.showStatus('lc', dupIcon + ' ' + (r.message || dupTitle), 'err');
        window.lsRefreshBadgeOnly();
      } else {
        var errMsg = (r && r.message) || 'विनंती पाठवता आली नाही.';
        lsShowDialog('❌', 'नाव कमी विनंती पाठवता आली नाही', lcSerial, 'LC क्र.', lsEsc(errMsg), 10000);
        if (typeof window.showStatus === 'function') window.showStatus('lc', '❌ ' + errMsg, 'err');
        lsToast('❌ ' + errMsg, false);
      }
    });
  };

  window.lsRefreshBadgeOnly = function () {
    if (!lsCanView()) return;
    lsApiGet({ action: 'getLeftStudents', acYear: 'ALL', status: 'ALL', nocache: '1' }, function (r) {
      if (r && r.status === 'ok' && r.counts) {
        LS_STATE.counts = r.counts;
        lsUpdateBadges();
      }
    });
  };

  function lsBoot() {
    lsEnsurePageShell();
    lsMountLcActionBar();
    setTimeout(function () {
      if (lsCanView()) window.lsRefreshBadgeOnly();
    }, 2400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', lsBoot);
  } else {
    lsBoot();
  }
})();
