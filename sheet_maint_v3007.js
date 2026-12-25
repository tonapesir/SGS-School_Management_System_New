/* =====================================================================
 * SGS School Management System — V30.09 Sheet Maintenance Suite (Web)
 * 11 Tools (excluding Sensitive Field Approval):
 * Orphan Audit/Clean, Reg No Impact/Rollback (in v30_features.js),
 * Duplicate Student Merge, LC-Active Mismatch, Date/Text/DOB-Words
 * Cleaners, Strict ID/Age Audit, Snapshots & Rollback, Request Archive,
 * Unused Formatting Cleanup, Monthly Data Health Summary + A4 PDF.
 * ===================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function role_() {
    return String((window.currentUser && window.currentUser.role) || '').toLowerCase();
  }
  function isAdmin_() {
    var r = role_();
    return r === 'master' || r === 'super';
  }
  function outEl() { return document.getElementById('sm3007_out'); }
  function setOut(html) { var el = outEl(); if (el) el.innerHTML = html; }

  function mapToChips(obj) {
    var keys = Object.keys(obj || {});
    if (!keys.length) return '<span style="opacity:.75">कोणतीही नोंद नाही.</span>';
    return keys.map(function (k) {
      return '<span style="display:inline-block;padding:2px 8px;margin:2px;border-radius:12px;background:rgba(59,130,246,.22);border:1px solid rgba(147,197,253,.4);font-size:11.5px">' +
        esc(k) + ': <b>' + esc(obj[k]) + '</b></span>';
    }).join('');
  }

  function postMaint(params, msgLoading, onDone) {
    if (typeof fetchRequest !== 'function') return;
    setOut('<div style="color:#93c5fd;font-size:12.5px">⏳ ' + esc(msgLoading || 'प्रक्रिया सुरू आहे...') + '</div>');
    fetchRequest(params, function (r) {
      if (!r || r.status !== 'ok') {
        setOut('<div style="color:#fca5a5;font-size:12.5px">❌ ' + esc((r && r.message) || 'प्रक्रिया अयशस्वी.') + '</div>');
        return;
      }
      onDone(r);
    });
  }

  // 1) Orphan Records Audit & Archive
  window.sm3007ScanOrphans = function () {
    postMaint({ action: 'scanOrphanRecords' }, 'सर्व शीट्समधील अनाथ नोंदी तपासत आहे...', function (r) {
      var list = (r.samples || []).slice(0, 40).map(function (x) {
        return '<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08)">' +
          '<b>' + esc(x.sheetName) + '</b> #' + esc(x.row) + ' — Reg: <b style="color:#fde68a">' + esc(x.regNo) + '</b>' +
          ' <span style="opacity:.75">(' + esc(x.snippet) + ')</span></div>';
      }).join('');
      setOut(
        '<div style="font-size:12.5px"><b style="color:' + (r.totalOrphans ? '#fde68a' : '#86efac') + '">🔎 एकूण अनाथ नोंदी: ' + esc(r.totalOrphans || 0) + '</b>' +
        '<div style="margin:6px 0">' + mapToChips(r.breakdown) + '</div>' +
        (r.totalOrphans > 0 ? '<button type="button" class="btn btn-red btn-sm" style="margin-bottom:8px" onclick="sm3007ArchiveOrphans()">📦 सर्व अनाथ नोंदी Orphan_Archive मध्ये हलवा</button>' : '') +
        (list ? '<div style="max-height:220px;overflow-y:auto;font-size:11.5px">' + list + '</div>' : '') + '</div>'
      );
    });
  };
  window.sm3007ArchiveOrphans = function () {
    if (!confirm('सर्व अनाथ नोंदी सुरक्षितपणे Orphan_Archive शीटमध्ये हलवून मूळ शीटमधून काढायच्या का?')) return;
    postMaint({ action: 'cleanOrphanRecords', dryRun: '0' }, 'अनाथ नोंदी Archive करत आहे...', function (r) {
      setOut('<div style="color:#86efac;font-size:12.5px">✅ ' + esc(r.message) + '</div>');
    });
  };

  // 2) Duplicate Student Scan & Merge
  window.sm3007ScanDupStudents = function () {
    postMaint({ action: 'scanPotentialDuplicateStudents' }, 'समान विद्यार्थी शोधत आहे...', function (r) {
      var groups = Array.isArray(r.groups) ? r.groups : [];
      if (!groups.length) {
        setOut('<div style="color:#86efac;font-size:12.5px">✅ समान नाव + जन्मतारीख + आईचे नाव असलेले कोणतेही डुप्लिकेट विद्यार्थी नाहीत.</div>');
        return;
      }
      var html = groups.map(function (g, idx) {
        var rows = g.students.map(function (s) {
          return '<div style="padding:3px 0">Reg: <b style="color:#fde68a">' + esc(s.regNo) + '</b> | ID: ' + esc(s.studentId || '—') +
            ' | ' + esc(s.fullName) + ' (' + esc(s.iyatta + ' ' + s.tukdi) + ') | Linked: <b>' + esc(s.linkedCount || 0) + '</b></div>';
        }).join('');
        var a = g.students[0], b = g.students[1];
        return '<div style="padding:8px;margin-bottom:6px;border-radius:8px;background:rgba(15,23,42,.5);border:1px solid rgba(251,191,36,.35);font-size:12px">' +
          '<div style="color:#fde68a;font-weight:700">गट #' + (idx + 1) + ' — ' + esc(a.fullName) + ' (जन्मदि.: ' + esc(a.dob) + ')</div>' + rows +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
            '<button type="button" class="btn btn-green btn-sm" onclick="sm3007Merge(\'' + esc(a.regNo) + '\',\'' + esc(b.regNo) + '\')">🔗 ' + esc(a.regNo) + ' ठेवा ← ' + esc(b.regNo) + ' विलीन</button>' +
            '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007Merge(\'' + esc(b.regNo) + '\',\'' + esc(a.regNo) + '\')">🔗 ' + esc(b.regNo) + ' ठेवा ← ' + esc(a.regNo) + ' विलीन</button>' +
          '</div></div>';
      }).join('');
      setOut('<div style="font-size:12.5px;margin-bottom:6px"><b style="color:#fde68a">👥 संभाव्य डुप्लिकेट गट: ' + groups.length + '</b></div>' + html);
    });
  };
  window.sm3007Merge = function (primaryReg, secondaryReg) {
    if (!confirm('Reg ' + secondaryReg + ' ची सर्व माहिती Reg ' + primaryReg + ' मध्ये विलीन करायची का?\n(दुय्यम नोंद Orphan_Archive मध्ये बॅकअप राहते.)')) return;
    postMaint({ action: 'mergeDuplicateStudents', primaryRegNo: primaryReg, secondaryRegNo: secondaryReg }, 'विद्यार्थी विलीन करत आहे...', function (r) {
      setOut('<div style="color:#86efac;font-size:12.5px">✅ ' + esc(r.message) + '</div>');
    });
  };

  // 3) LC vs Active Mismatch
  window.sm3007ScanLcMismatch = function () {
    postMaint({ action: 'scanLcStatusMismatch' }, 'LC आणि स्थिती जुळणी तपासत आहे...', function (r) {
      var items = Array.isArray(r.items) ? r.items : [];
      var canFix = items.filter(function (x) { return x.type === 'LC_STILL_ACTIVE'; }).length;
      if (!items.length) {
        setOut('<div style="color:#86efac;font-size:12.5px">✅ कोणतीही LC-Active विसंगती नाही.</div>');
        return;
      }
      var list = items.slice(0, 60).map(function (it) {
        var lbl = it.type === 'LC_STILL_ACTIVE' ? 'LC आहे पण ACTIVE' : 'LEFT पण LC नाही';
        var col = it.type === 'LC_STILL_ACTIVE' ? '#fca5a5' : '#fde68a';
        return '<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,.08);font-size:11.5px">' +
          '<b style="color:' + col + '">' + lbl + '</b> — Reg: <b>' + esc(it.regNo) + '</b> ' + esc(it.fullName) +
          ' (LC: ' + esc(it.lcSerial || '—') + ', सोडले: ' + esc(it.leaveDate || '—') + ')</div>';
      }).join('');
      setOut(
        '<div style="font-size:12.5px"><b style="color:#fde68a">⚠️ एकूण विसंगती: ' + items.length + '</b> ' +
        (canFix ? '<button type="button" class="btn btn-gold btn-sm" style="margin-left:8px" onclick="sm3007FixLcMismatch()">🔧 ' + canFix + ' LC नोंदी LEFT करा</button>' : '') +
        '<div style="max-height:220px;overflow-y:auto;margin-top:6px">' + list + '</div></div>'
      );
    });
  };
  window.sm3007FixLcMismatch = function () {
    if (!confirm('LC निघालेल्या पण ACTIVE असलेल्या विद्यार्थ्यांची स्थिती LEFT करायची का?')) return;
    postMaint({ action: 'fixLcStatusMismatch', dryRun: '0' }, 'स्थिती अद्ययावत करत आहे...', function (r) {
      setOut('<div style="color:#86efac;font-size:12.5px">✅ ' + esc(r.message) + '</div>');
    });
  };

  // 4) Date Format Standardizer
  window.sm3007Dates = function (apply) {
    if (apply && !confirm('Students शीटमधील सर्व तारखा DD/MM/YYYY फॉरमॅटमध्ये बदलायच्या का? (Rollback Snapshot जतन होईल.)')) return;
    postMaint({ action: 'standardizeStudentDates', dryRun: apply ? '0' : '1' }, apply ? 'तारखा दुरुस्त करत आहे...' : 'तारीख फॉरमॅट तपासत आहे...', function (r) {
      var smp = ((r.extra && r.extra.samples) || []).slice(0, 25).map(function (s) {
        return '<div style="font-size:11.5px;padding:2px 0">Reg <b>' + esc(s.regNo) + '</b> (' + esc(s.field) + '): ' + esc(s.oldVal) + ' → <b style="color:#86efac">' + esc(s.newVal) + '</b></div>';
      }).join('');
      setOut('<div style="font-size:12.5px"><b style="color:#86efac">' + esc(r.message) + '</b>' +
        (!apply && r.count > 0 ? '<div style="margin:6px 0"><button type="button" class="btn btn-green btn-sm" onclick="sm3007Dates(true)">✅ ' + r.count + ' तारखा DD/MM/YYYY करा</button></div>' : '') +
        (smp ? '<div style="max-height:200px;overflow-y:auto;margin-top:4px">' + smp + '</div>' : '') + '</div>');
    });
  };

  // 5) Text / Space / Case / Marathi Digit Cleaner
  window.sm3007TextClean = function (apply, engCase) {
    if (apply && !confirm('नावातील अतिरिक्त स्पेस, इंग्रजी केस (' + engCase.toUpperCase() + ') आणि मराठी अंक (०–९ → 0–9) स्वच्छ करायचे का? (Rollback Snapshot जतन होईल.)')) return;
    postMaint({ action: 'cleanStudentTextFields', dryRun: apply ? '0' : '1', engCase: engCase || 'upper' }, apply ? 'मजकूर स्वच्छ करत आहे...' : 'मजकूर व अंक तपासत आहे...', function (r) {
      var smp = ((r.extra && r.extra.samples) || []).slice(0, 25).map(function (s) {
        return '<div style="font-size:11.5px;padding:2px 0">Reg <b>' + esc(s.regNo) + '</b> (Col ' + esc(s.col) + '): "' + esc(s.oldVal) + '" → <b style="color:#86efac">"' + esc(s.newVal) + '"</b></div>';
      }).join('');
      setOut('<div style="font-size:12.5px"><b style="color:#86efac">' + esc(r.message) + '</b>' +
        (!apply && r.count > 0 ? '<div style="margin:6px 0"><button type="button" class="btn btn-green btn-sm" onclick="sm3007TextClean(true,\'' + esc(engCase || 'upper') + '\')">✅ ' + r.count + ' नोंदी स्वच्छ करा</button></div>' : '') +
        (smp ? '<div style="max-height:200px;overflow-y:auto;margin-top:4px">' + smp + '</div>' : '') + '</div>');
    });
  };

  // 6) DOB Words Auto-Fill
  window.sm3007DobWords = function (apply) {
    if (apply && !confirm('रिकाम्या DOB Words जागा मराठी शब्दांत भरायच्या का? (Rollback Snapshot जतन होईल.)')) return;
    postMaint({ action: 'autofillDobWords', dryRun: apply ? '0' : '1' }, apply ? 'DOB Words भरत आहे...' : 'रिकामे DOB Words तपासत आहे...', function (r) {
      var smp = ((r.extra && r.extra.samples) || []).slice(0, 20).map(function (s) {
        return '<div style="font-size:11.5px;padding:2px 0">Reg <b>' + esc(s.regNo) + '</b> (' + esc(s.dob) + ') → <b style="color:#86efac">' + esc(s.newVal) + '</b></div>';
      }).join('');
      setOut('<div style="font-size:12.5px"><b style="color:#86efac">' + esc(r.message) + '</b>' +
        (!apply && r.count > 0 ? '<div style="margin:6px 0"><button type="button" class="btn btn-green btn-sm" onclick="sm3007DobWords(true)">✅ ' + r.count + ' DOB Words भरा</button></div>' : '') +
        (smp ? '<div style="max-height:200px;overflow-y:auto;margin-top:4px">' + smp + '</div>' : '') + '</div>');
    });
  };

  // 7) Strict ID & Age Audit
  window.sm3007StrictAudit = function () {
    postMaint({ action: 'scanStrictIdAndAgeAudit' }, 'आधार, PEN, Student ID व वय तपासत आहे...', function (r) {
      var items = Array.isArray(r.items) ? r.items : [];
      var list = items.slice(0, 80).map(function (it) {
        return '<div style="font-size:11.5px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.08)">' +
          '<b>' + esc(it.field) + '</b> — Reg <b>' + esc(it.regNo) + '</b> ' + esc(it.fullName) + ' (' + esc(it.classLabel) + '): ' +
          '<span style="color:#fca5a5">' + esc(it.value) + ' (' + esc(it.issue) + ')</span></div>';
      }).join('');
      setOut('<div style="font-size:12.5px"><b style="color:' + (r.total ? '#fde68a' : '#86efac') + '">🪪 अवैध/अधुरे आयडी व वय त्रुटी: ' + esc(r.total || 0) + '</b>' +
        '<div style="margin:6px 0">' + mapToChips(r.counts) + '</div>' +
        (list ? '<div style="max-height:220px;overflow-y:auto">' + list + '</div>' : '') + '</div>');
    });
  };

  // 8) Snapshots & Rollback
  window.sm3007ListSnapshots = function () {
    postMaint({ action: 'listRepairSnapshots' }, 'बॅकअप Snapshots लोड करत आहे...', function (r) {
      var items = Array.isArray(r.items) ? r.items : [];
      if (!items.length) {
        setOut('<div style="opacity:.8;font-size:12.5px">सध्या कोणताही Repair Snapshot नाही.</div>');
        return;
      }
      var html = items.map(function (it) {
        var btn = it.status === 'ACTIVE'
          ? '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007RollbackSnap(\'' + esc(it.snapshotId) + '\')">↩️ Rollback</button>'
          : '<span style="opacity:.7;font-size:11px">पूर्ववत (' + esc(it.rolledBackAt) + ')</span>';
        return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px;margin-bottom:4px;border-radius:6px;background:rgba(15,23,42,.45);font-size:11.5px">' +
          '<div><b>' + esc(it.snapshotId) + '</b> — ' + esc(it.operation) + ' (' + esc(it.changeCount) + ' सेल्स) • ' + esc(it.timestamp) + '</div>' + btn + '</div>';
      }).join('');
      setOut('<div style="font-size:12.5px;margin-bottom:6px"><b>↩️ Repair Snapshots (' + items.length + ')</b></div>' + html);
    });
  };
  window.sm3007RollbackSnap = function (snapId) {
    if (!confirm('Snapshot ' + snapId + ' पूर्ववत (Rollback) करून जुने मूल्ये परत आणायची का?')) return;
    postMaint({ action: 'rollbackRepairSnapshot', snapshotId: snapId }, 'Snapshot पूर्ववत करत आहे...', function (r) {
      setOut('<div style="color:#86efac;font-size:12.5px">✅ ' + esc(r.message) + '</div>');
    });
  };

  // 9) Archive Old Requests & Clean Unused Formatting
  window.sm3007ArchiveOldReq = function (apply) {
    if (apply && !confirm('३६५ दिवसांपेक्षा जुन्या पूर्ण झालेल्या विनंत्या Requests_Archive मध्ये हलवायच्या का?')) return;
    postMaint({ action: 'archiveOldRequests', dryRun: apply ? '0' : '1', daysOld: '365' }, 'जुन्या विनंत्या तपासत आहे...', function (r) {
      setOut('<div style="font-size:12.5px"><b style="color:#86efac">' + esc(r.message) + '</b>' +
        '<div style="margin:6px 0">' + mapToChips((r.extra && r.extra.perSheet) || {}) + '</div>' +
        (!apply && r.count > 0 ? '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007ArchiveOldReq(true)">📦 ' + r.count + ' विनंत्या Archive करा</button>' : '') + '</div>');
    });
  };
  window.sm3007CleanFormatting = function () {
    if (!confirm('सर्व शीट्सवरील डेटा नसलेल्या रिकाम्या ओळी/कॉलमचे अनावश्यक Formatting (Borders/Color) स्वच्छ करायचे का?')) return;
    postMaint({ action: 'cleanUnusedSheetFormatting' }, 'रिकामे फॉरमॅटिंग स्वच्छ करत आहे...', function (r) {
      setOut('<div style="color:#86efac;font-size:12.5px">✅ ' + esc(r.message) + '</div>');
    });
  };

  // 10) Monthly Data Health Summary + A4 / 0.75cm / Noto Serif Devanagari PDF Print
  window._sm3007LastHealth = null;
  function renderHealthHtml(r) {
    var inc = r.incomplete || {};
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;font-size:12px">' +
      '<div class="sm3007-kpi">एकूण विद्यार्थी<br><b>' + esc(r.totalStudents || 0) + '</b></div>' +
      '<div class="sm3007-kpi">अनाथ नोंदी<br><b style="color:#fde68a">' + esc(r.orphanCount || 0) + '</b></div>' +
      '<div class="sm3007-kpi">डुप्लिकेट गट<br><b style="color:#fca5a5">' + esc(r.dupStudentGroups || 0) + '</b></div>' +
      '<div class="sm3007-kpi">LC-Active विसंगती<br><b style="color:#fca5a5">' + esc(r.lcMismatchCount || 0) + '</b></div>' +
      '<div class="sm3007-kpi">आयडी/वय त्रुटी<br><b style="color:#fde68a">' + esc(r.strictIssueTotal || 0) + '</b></div>' +
      '<div class="sm3007-kpi">आधार बाकी<br><b>' + esc(inc.aadhar || 0) + '</b></div>' +
      '<div class="sm3007-kpi">PEN बाकी<br><b>' + esc(inc.pen || 0) + '</b></div>' +
      '<div class="sm3007-kpi">फोटो बाकी<br><b>' + esc(inc.photo || 0) + '</b></div>' +
      '<div class="sm3007-kpi">संपर्क बाकी<br><b>' + esc(inc.contact || 0) + '</b></div>' +
      '<div class="sm3007-kpi">DOB Words बाकी<br><b>' + esc(inc.dobWords || 0) + '</b></div>' +
      '<div class="sm3007-kpi">इंग्रजी नाव बाकी<br><b>' + esc(inc.fullNameEng || 0) + '</b></div>' +
    '</div><div style="opacity:.75;font-size:11px;margin-top:6px">माह: ' + esc(r.monthLabel || '') + ' • तयार: ' + esc(r.generatedAt || '') + '</div>';
  }
  window.sm3007LoadMonthlyHealth = function (targetId) {
    if (typeof fetchRequest !== 'function') return;
    var el = document.getElementById(targetId || 'sm3007_healthDashBody');
    if (el) el.innerHTML = '<div style="opacity:.8;font-size:12px">⏳ मासिक डेटा आरोग्य अहवाल तयार करत आहे...</div>';
    fetchRequest({ action: 'getMonthlySheetHealthSummary' }, function (r) {
      if (!r || r.status !== 'ok') {
        if (el) el.innerHTML = '<div style="color:#fca5a5;font-size:12px">❌ ' + esc((r && r.message) || 'अहवाल लोड झाला नाही.') + '</div>';
        return;
      }
      window._sm3007LastHealth = r;
      var html = renderHealthHtml(r);
      if (el) el.innerHTML = html;
      var mOut = outEl();
      if (targetId === 'sm3007_out' && mOut) {
        mOut.innerHTML = '<div style="margin-bottom:6px"><b>📊 मासिक डेटा आरोग्य सारांश (' + esc(r.monthLabel) + ')</b> ' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007PrintHealthPdf()">🖨️ A4 PDF</button></div>' + html;
      }
    });
  };
  window.sm3007PrintHealthPdf = function () {
    var r = window._sm3007LastHealth;
    if (!r) { alert('कृपया आधी "मासिक सारांश" लोड करा.'); return; }
    var inc = r.incomplete || {};
    var w = window.open('', '_blank');
    if (!w) return;
    w.document.write('<!doctype html><html lang="mr"><head><meta charset="utf-8"><title>मासिक डेटा आरोग्य अहवाल</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:wght@400;600;700;900&display=swap" rel="stylesheet">' +
      '<style>@page{size:A4;margin:0.75cm}body{font-family:"Noto Serif Devanagari",serif;margin:0;padding:0;color:#111;font-size:10.5pt}' +
      'h2,h3{margin:0 0 6px}table{width:100%;border-collapse:collapse;margin-top:10px}' +
      'th,td{border:1px solid #333;padding:6px 8px;text-align:left}td.v{font-weight:700;text-align:right}</style></head><body>' +
      '<h2>श्री गोविंदराम सेक्सरिया हायस्कूल, पाचोरा</h2>' +
      '<h3>मासिक Google Sheet डेटा आरोग्य अहवाल — <b>' + esc(r.monthLabel || '') + '</b></h3>' +
      '<div style="font-size:9.5pt">तयार वेळ: <b>' + esc(r.generatedAt || '') + '</b></div>' +
      '<table><tr><th>घटक</th><th style="text-align:right">संख्या</th></tr>' +
      '<tr><td>एकूण विद्यार्थी</td><td class="v">' + esc(r.totalStudents || 0) + '</td></tr>' +
      '<tr><td>अनाथ नोंदी (Orphan Records)</td><td class="v">' + esc(r.orphanCount || 0) + '</td></tr>' +
      '<tr><td>संभाव्य डुप्लिकेट विद्यार्थी गट</td><td class="v">' + esc(r.dupStudentGroups || 0) + '</td></tr>' +
      '<tr><td>LC विरुद्ध Active विसंगती</td><td class="v">' + esc(r.lcMismatchCount || 0) + '</td></tr>' +
      '<tr><td>अवैध आधार / PEN / Student ID / वय</td><td class="v">' + esc(r.strictIssueTotal || 0) + '</td></tr>' +
      '<tr><td>आधार क्र. रिकामा</td><td class="v">' + esc(inc.aadhar || 0) + '</td></tr>' +
      '<tr><td>PEN क्र. रिकामा</td><td class="v">' + esc(inc.pen || 0) + '</td></tr>' +
      '<tr><td>फोटो रिकामा</td><td class="v">' + esc(inc.photo || 0) + '</td></tr>' +
      '<tr><td>संपर्क / WhatsApp रिकामा</td><td class="v">' + esc(inc.contact || 0) + '</td></tr>' +
      '<tr><td>DOB Words रिकामा</td><td class="v">' + esc(inc.dobWords || 0) + '</td></tr>' +
      '<tr><td>इंग्रजी नाव (Col AF) रिकामा</td><td class="v">' + esc(inc.fullNameEng || 0) + '</td></tr>' +
      '</table></body></html>');
    w.document.close();
    setTimeout(function () { try { w.print(); } catch (e) {} }, 350);
  };

  function mountMaintCard_() {
    if (!isAdmin_()) {
      var old = document.getElementById('sm3007_maintCard');
      if (old) old.remove();
      return;
    }
    var pg = document.getElementById('pg-maintenance');
    if (!pg || document.getElementById('sm3007_maintCard')) return;
    if (!document.getElementById('sm3007_css')) {
      var st = document.createElement('style');
      st.id = 'sm3007_css';
      st.textContent = '.sm3007-kpi{padding:7px;border-radius:8px;background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.15);text-align:center}.sm3007-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:7px;margin-bottom:10px}';
      document.head.appendChild(st);
    }
    var c = document.createElement('div');
    c.id = 'sm3007_maintCard';
    c.className = 'v30-card';
    c.style.marginTop = '14px';
    c.innerHTML =
      '<div class="v30-card-title"><span>🛠️ Google Sheet संपूर्ण डेटा मेंटेनन्स व स्वच्छता (V30.09)</span>' +
      '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007PrintHealthPdf()">🖨️ आरोग्य PDF</button></div>' +
      '<div class="sm3007-grid">' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007ScanOrphans()">🔎 अनाथ नोंदी तपासा</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007ScanDupStudents()">👥 डुप्लिकेट विद्यार्थी Merge</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007ScanLcMismatch()">⚠️ LC-Active विसंगती</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007Dates(false)">📅 तारीख फॉरमॅट तपासा</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007TextClean(false,\'upper\')">🧹 स्पेस/अंक/UPPER तपासा</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007DobWords(false)">🗣️ DOB Words ऑटो-फिल</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007StrictAudit()">🪪 आधार/PEN/वय तपासणी</button>' +
        '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007ListSnapshots()">↩️ Snapshots / Rollback</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007ArchiveOldReq(false)">📦 जुन्या विनंत्या Archive</button>' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007CleanFormatting()">⚡ रिकामे Format स्वच्छ</button>' +
        '<button type="button" class="btn btn-green btn-sm" onclick="sm3007LoadMonthlyHealth(\'sm3007_out\')">📊 मासिक आरोग्य सारांश</button>' +
      '</div>' +
      '<div id="sm3007_out" style="padding:10px;border-radius:8px;background:rgba(15,23,42,.42);border:1px solid rgba(255,255,255,.14);min-height:42px;font-size:12px">वरील कोणतेही तपासणी बटण निवडा (सर्व दुरुस्ती साधनांमध्ये आधी Dry-Run आणि Rollback Snapshot संरक्षण आहे).</div>';
    pg.appendChild(c);
  }

  function mountDashHealthCard_() {
    if (!isAdmin_()) {
      var old = document.getElementById('sm3007_dashHealthCard');
      if (old) old.remove();
      return;
    }
    var pg = document.getElementById('pg-dashboard');
    if (!pg || document.getElementById('sm3007_dashHealthCard')) return;
    var c = document.createElement('div');
    c.id = 'sm3007_dashHealthCard';
    c.className = 'v30-card';
    c.style.marginTop = '12px';
    c.innerHTML =
      '<div class="v30-card-title"><span>🩺 मासिक Sheet डेटा आरोग्य सारांश (V30.09)</span>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" class="btn btn-blue btn-sm" onclick="sm3007LoadMonthlyHealth(\'sm3007_healthDashBody\')">🔄 तपासा</button>' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="sm3007PrintHealthPdf()">🖨️ A4 PDF</button>' +
        '</div>' +
      '</div>' +
      '<div id="sm3007_healthDashBody" style="font-size:12px;opacity:.85">सारांश पाहण्यासाठी "तपासा" दाबा.</div>';
    pg.appendChild(c);
  }

  function tick() {
    if (!window.currentUser) return;
    mountMaintCard_();
    mountDashHealthCard_();
  }
  setInterval(tick, 1800);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tick);
  } else {
    tick();
  }
})();
