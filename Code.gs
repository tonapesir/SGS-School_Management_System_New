var MAIN_HEADERS = [
  "Timestamp","Acad Year","Reg No","Student ID","Book No","Aadhar",
  "Class","Division","PEN","Roll No","Full Name",
  "Mother Name","Gender","Religion","Caste","Sub-caste","DOB","DOB Words",
  "Nationality","Mother Tongue","Birth Place",
  "Previous School","Admission Date","Admission Class",
  "Contact","Address","Photo URL","WhatsApp Mobile No","Alternate Mobile No",
  "Category","Minority","Full Name Eng"
];
var LC_HEADERS = [
  "Timestamp","Serial No","Student ID","Full Name","Gender",
  "DOB","DOB Words","Class","Religion","Caste","Nationality","Mother Tongue",
  "Admission Date","Admission Class","Leave Date","Leave Class","Class Start Date",
  "LC No","LC Date","Conduct","Progress","Stxt75","Stxt76","Remarks",
  "Medium","Next School","LC Count","Fee Status","Stxt60","Stxt61",
  "Stxt62","Stxt63","Stxt67","Stxt68","Stxt69","Stxt70","Nationality Type",
  "Approved By","Approved Role","Approved At","Issued By"
];
var LC_REQUEST_HEADERS = [
  "RequestId","Timestamp","CreatedBy","CreatedRole","RegNo","StudentId",
  "FullName","Iyatta","Tukdi","Status","ApprovedBy","ApprovedRole","ApprovedAt",
  "ApprovalRemark","IssuedSerial","IssuedAt","IssuedBy","PayloadJson"
];
var LEFT_STUDENTS_HEADERS = [
  "AcYear","RegNo","StudentId","FullName","Iyatta","Tukdi",
  "LcSerial","LeaveDate","Reason","NextSchool","FeeStatus","Status",
  "RequestedBy","RequestedAt","ApprovedBy","ApprovedAt","ReviewRemark",
  "TeacherAckBy","TeacherAckAt","TeacherRemark","DeletedAt","StudentSnapshotJson"
];
var LC_REVISIONS_HEADERS = [
  "Timestamp","LcSerial","RevisionNo","RegNo","FullName",
  "Reason","RevisedBy","RevisedRole","PreviousSnapshotJson","NewSnapshotJson"
];
function isMasterOrClerk_(r) {
  var k = normRole_(r);
  return k === "super" || k === "master" || k === "cert";
}
function canApproveLcRole_(r) {
  var k = normRole_(r);
  return k === "super" || k === "master" || k === "teacher";
}
var BF_HEADERS = [
  "Timestamp","Serial No","Student ID","Full Name",
  "DOB","DOB Words","Class","Tukdi","Religion","Caste","Nationality",
  "Acad Year","BF Date","Purpose","Admission Date","Admission Class",
  "Remarks","Address","Contact"
];
var AT_HEADERS = [
  "Timestamp","Serial No","Student ID","Full Name","Gender",
  "DOB","Class","Tukdi","Acad Year","AT Date","Purpose",
  "Total Days","Present Days","Percentage","From Date","To Date","Remarks"
];
// Bound Student_Data Spreadsheet ID (sgs.app.pachora@gmail.com): 1pHvpFt8A0CaxzHsTOM5o_0s-jlUPW-_g98GrmFeQTas
var PHOTO_FOLDER_ID = "1giJ2RmavWLVJsLHMi2Wugt5WUS2RYHNT";
var PHOTO_COL = 27;   // V19.45: Students मधील "Photo URL" स्तंभ (MAIN_HEADERS नुसार 27/AA) — लिहिणे व वाचणे दोन्ही येथेच

// ===== CLASS TEACHER MODULE (V19.32) — sheet headers =====
var DAILY_ATT_HEADERS = ["Timestamp","Date","Class","Division","RegNo","StudentId","FullName","Reason","MarkedBy"];
var NOTICE_HEADERS   = ["Timestamp","Date","Title","Message","PostedBy","TargetClass"];
var DIARY_HEADERS    = ["Timestamp","Date","RegNo","StudentId","FullName","Class","Division","Type","Remark","EnteredBy"];
var TRANSPORT_HEADERS= ["Timestamp","RegNo","StudentId","FullName","Class","Division","NativeVillage","TravelMode","TransportContact","UpdatedBy"];
// ===== FEES (V19.70) — प्रत्येक जमा/दुरुस्ती नोंद + ReceiptNo + Note =====
var FEES_HEADERS     = ["Timestamp","RegNo","StudentId","FullName","Class","Division","AcYear","TotalFee","FeePaid","PendingFee","UpdatedBy","ReceiptNo","Note"];
var TOTAL_FEE_PER_STUDENT_DEFAULT = 1000; // सुरुवातीचे Default — Super/Master ने Maintenance मधून बदल न केल्यास हेच वापरले जाईल
var CLASS_FEES_CLASSES_ = ["5th","6th","7th","8th","9th","10th"];
var STUDENT_STATUS_HEADERS = ["Timestamp","RegNo","StudentId","FullName","Class","Division","Status","LcSerial","LeaveDate","UpdatedBy"];
var FEE_CONCESSION_HEADERS = ["Timestamp","RegNo","StudentId","FullName","Class","Division","ConcessionAmount","Reason","ApprovedBy","Active"];
var HOLIDAYS_HEADERS = ["Date","Title","Type","AcYear","UpdatedBy"];
var CERT_VOID_HEADERS = ["Timestamp","Type","Serial","RegNo","StudentName","Status","Reason","VoidedBy","VoidedRole"];
var ABSENCE_FOLLOWUP_HEADERS = ["Timestamp","RegNo","StudentId","FullName","Class","Division","StreakDays","FromDate","ToDate","ContactMode","Reason","FollowupStatus","Note","FollowedBy","Month"];
var ATT_BACKDATE_DAYS_DEFAULT = 1;
// चालू शाळेची एकूण फी — Super Master/Master ने "मेंटेनन्स → शाळेची एकूण फी ठरवा" मधून ठरवलेली, PropertiesService मध्ये जतन
var _feeDefMemo = null;
var _classFeesMapMemo = null;
function invalidateFeeConfigMemo_() {
  _feeDefMemo = null;
  _classFeesMapMemo = null;
}
function getTotalFeePerStudent() {
  if (_feeDefMemo !== null) return _feeDefMemo;
  try {
    var v = PropertiesService.getScriptProperties().getProperty('TOTAL_FEE_PER_STUDENT');
    var n = parseFloat(v);
    _feeDefMemo = (v !== null && !isNaN(n) && n > 0) ? n : TOTAL_FEE_PER_STUDENT_DEFAULT;
  } catch (e) {
    _feeDefMemo = TOTAL_FEE_PER_STUDENT_DEFAULT;
  }
  return _feeDefMemo;
}
function getClassFeesMap_() {
  if (_classFeesMapMemo !== null) return _classFeesMapMemo;
  var def = getTotalFeePerStudent();
  var out = {};
  CLASS_FEES_CLASSES_.forEach(function(c) { out[c] = def; });
  try {
    var raw = PropertiesService.getScriptProperties().getProperty("CLASS_FEES_MAP_JSON");
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        Object.keys(parsed).forEach(function(k) {
          var v = parseFloat(parsed[k]);
          if (!isNaN(v) && v >= 0) out[String(k).trim()] = v;
        });
      }
    }
  } catch (e) {}
  _classFeesMapMemo = out;
  return out;
}
function getTotalFeeForClass_(iyatta) {
  var c = String(iyatta || "").trim();
  var m = getClassFeesMap_();
  if (c && m.hasOwnProperty(c)) return parseFloat(m[c]) || 0;
  return getTotalFeePerStudent();
}

var CONTACTS_HEADERS = ["Timestamp","RegNo","StudentId","FullName","Class","Division","WhatsAppMobile","OtherMobile","UpdatedBy"];
var CATEGORY_LIST_SRV = ["SC","ST","VJA","NT B","NT C","NT D","SEBC","SBC","OBC","Gen"];

function getOrCreateSheet(name, headers) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    trimNewSheet_(sh, headers.length);
    sh.appendRow(headers);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  } else {
    var existing = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), headers.length)).getValues()[0];
    for (var i = 0; i < headers.length; i++) {
      if (!existing[i]) sh.getRange(1, i + 1).setValue(headers[i]);
    }
  }
  return sh;
}

function findRowByKey(sh, col, key) {
  key = (key || "").toString().trim().toLowerCase();
  if (!key || !sh || sh.getLastRow() < 2) return 0;
  var vals = sh.getRange(2, col, sh.getLastRow()-1, 1).getValues();
  for (var i=0; i<vals.length; i++) {
    if ((vals[i][0] || "").toString().trim().toLowerCase() === key) return i + 2;
  }
  return 0;
}

function writeRow(sh, rowNum, row) {
  if (rowNum) {
    sh.getRange(rowNum, 1, 1, row.length).setValues([row]);
    return {rowIndex: rowNum, mode: "updated"};
  }
  sh.appendRow(row);
  return {rowIndex: sh.getLastRow(), mode: "created"};
}

function doPostCore_(e) {
  var p = e.parameter || {};
  var authErrP = applyAuth_(p);
  if (authErrP) {
    return ContentService.createTextOutput(JSON.stringify(authErrP)).setMimeType(ContentService.MimeType.JSON);
  }
  if (p.action === "login") {
    return doLogin(p, "");
  }
  if (p.action === "ping") {
    return doPingAction_(p, "");
  }
  if (p.action === "uploadPhoto") {
    var photoResult = handlePhotoUpload(p);
    return ContentService.createTextOutput(JSON.stringify(photoResult))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return handleAction(p, ""); // "" = JSON response — serial परत frontend ला येतो
}

var SERVER_VERSION = "V31";   // V31: In-App Update Alert, Registered Device Control, School-Wide Daily Gender Attendance (Girls/Boys/Total)
var SCHEMA_VERSION = 6;
var SERVER_CAPABILITIES = ["bulkImportStudents", "deltaSync", "lcApproval", "qrHmac", "rateLimit", "prePromoCheck", "schoolFeeReport", "classFees", "feeConcession", "feeReceiptNo", "lcFeeCheck", "studentLeftStatus", "holidaysSync", "shortage75", "certVoid", "backdateAttLock", "absenceFollowup", "monthlyArchiveViewer", "sheetOptimizer", "healthScorecard", "autoWarmTrigger", "logBufferInstantFlush", "instantSync", "shardedEditVers", "teacherBootBundle", "lockSafeWrites", "postLogin", "versionRegistry", "schemaGuard", "lockJitterRetry", "phoneticSearch", "autoTrimRows", "weeklyHealthTrigger", "duplicateRepair", "propQuotaClean", "bilingualNameSearch", "schemaAutoFix", "autofillEng", "pagedSync", "clientErrorAnalyzer", "healthAlerts", "autoUpdate", "recycleBin", "autoRollGen", "dashBootBundle", "silentRefresh", "orphanPhotoClean", "oldLogTrim90", "contactDupAudit", "formulaAudit", "trend7d", "changeLogFilter", "dupCheck", "liveAttTicker", "staffQuickDash", "regNoChangeApproval", "sheetMaintSuite", "leftStudentsRegister", "lcSameSerialRevise", "fcmPush", "inAppUpdate", "deviceControl", "schoolDailyAttendance"];
var _sgsSsMemo_ = {};
var _sgsActiveSsMemo_ = null;
function sgsOpenById_(id) {
  var k = String(id || "");
  if (!k) throw new Error("Missing Spreadsheet ID");
  if (_sgsSsMemo_[k]) return _sgsSsMemo_[k];
  var ss = SpreadsheetApp.openById(k);
  _sgsSsMemo_[k] = ss;
  return ss;
}
function sgsActiveSs_() {
  if (!_sgsActiveSsMemo_) _sgsActiveSsMemo_ = SpreadsheetApp.getActiveSpreadsheet();
  return _sgsActiveSsMemo_;
}
var VERSION_REGISTRY_HEADERS = ["Component", "Version", "Server Version", "Schema Version", "Match Status", "Updated At"];
var HEALTH_AUDIT_HEADERS = ["Timestamp", "Source", "Score", "Grade", "CellPct", "PropsTotalBytes", "BlankCellsSaved", "PhotosMigrated", "DuplicateRegCount", "BlankRowsCount", "SchemaIssues", "Summary"];

function verNormTuple_(v) {
  var m = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(v || ""));
  return m ? [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3] || "0", 10)] : null;
}
function verIsMatch_(vA, vB) {
  var a = verNormTuple_(vA), b = verNormTuple_(vB);
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1];
}
function recordVersionRegistry_(clientType, appVersion) {
  try {
    var ct = String(clientType || "").trim().toLowerCase();
    var av = String(appVersion || "").trim().slice(0, 24);
    var cache = CacheService.getScriptCache();
    var cacheKey = "vreg_" + SERVER_VERSION + "_" + (ct || "srv") + "_" + (av || "none");
    if (cache.get(cacheKey)) return;

    var props = PropertiesService.getScriptProperties();
    var state = {};
    try { state = JSON.parse(props.getProperty("VERSION_REGISTRY_JSON") || "{}"); } catch (e0) { state = {}; }
    var nowStr = istTimestamp_();
    var dirty = (state.serverVersion !== SERVER_VERSION || state.schemaVersion !== SCHEMA_VERSION);
    state.serverVersion = SERVER_VERSION;
    state.schemaVersion = SCHEMA_VERSION;
    if (ct === "android" && av) {
      var mAnd = verIsMatch_(av, SERVER_VERSION) ? "MATCH" : "UPDATE_NEEDED";
      if (!state.android || state.android.version !== av || state.android.serverVersion !== SERVER_VERSION) dirty = true;
      state.android = { version: av, serverVersion: SERVER_VERSION, matchStatus: mAnd, updatedAt: nowStr };
    } else if (ct === "web" && av) {
      var mWeb = verIsMatch_(av, SERVER_VERSION) ? "MATCH" : "UPDATE_NEEDED";
      if (!state.web || state.web.version !== av || state.web.serverVersion !== SERVER_VERSION) dirty = true;
      state.web = { version: av, serverVersion: SERVER_VERSION, matchStatus: mWeb, updatedAt: nowStr };
    } else if (dirty) {
      state.serverUpdatedAt = nowStr;
    }

    if (dirty) {
      var lock = LockService.getScriptLock();
      if (lock.tryLock(1500)) {
        try {
          var sh = getOrCreateSheet("Version_Registry", VERSION_REGISTRY_HEADERS);
          var rowsToSync = [
            ["Server_AppsScript", SERVER_VERSION, SERVER_VERSION, SCHEMA_VERSION, "ACTIVE", nowStr]
          ];
          if (state.android && state.android.version) {
            rowsToSync.push(["Android_App", state.android.version, SERVER_VERSION, SCHEMA_VERSION, verIsMatch_(state.android.version, SERVER_VERSION) ? "MATCH" : "UPDATE_NEEDED", state.android.updatedAt || nowStr]);
          }
          if (state.web && state.web.version) {
            rowsToSync.push(["Web_PWA", state.web.version, SERVER_VERSION, SCHEMA_VERSION, verIsMatch_(state.web.version, SERVER_VERSION) ? "MATCH" : "UPDATE_NEEDED", state.web.updatedAt || nowStr]);
          }
          rowsToSync.forEach(function(r) {
            var idx = findRowByKey(sh, 1, r[0]);
            writeRow(sh, idx, r);
          });
          props.setProperty("VERSION_REGISTRY_JSON", JSON.stringify(state));
        } finally {
          lock.releaseLock();
        }
      }
    }
    cache.put(cacheKey, "1", 21600);
  } catch (eVr) {}
}
function getVersionRegistrySummary_() {
  var state = {};
  try { state = JSON.parse(PropertiesService.getScriptProperties().getProperty("VERSION_REGISTRY_JSON") || "{}"); } catch (e) { state = {}; }
  return {
    serverVersion: SERVER_VERSION,
    schemaVersion: SCHEMA_VERSION,
    androidVersion: (state.android && state.android.version) ? state.android.version : "",
    androidMatch: (state.android && state.android.version) ? verIsMatch_(state.android.version, SERVER_VERSION) : null,
    androidUpdatedAt: (state.android && state.android.updatedAt) ? state.android.updatedAt : "",
    webVersion: (state.web && state.web.version) ? state.web.version : "",
    webMatch: (state.web && state.web.version) ? verIsMatch_(state.web.version, SERVER_VERSION) : null,
    webUpdatedAt: (state.web && state.web.updatedAt) ? state.web.updatedAt : ""
  };
}
function validateSheetSchema_(forceFresh) {
  try {
    var cache = CacheService.getScriptCache();
    var cKey = "schema_guard_" + SERVER_VERSION + "_" + SCHEMA_VERSION;
    if (!forceFresh) {
      var hit = cache.get(cKey);
      if (hit) {
        try { return JSON.parse(hit); } catch (eP) {}
      }
    }
    var ss = sgsActiveSs_();
    var specs = [
      { name: "Students", headers: MAIN_HEADERS },
      { name: "Users", headers: USER_HEADERS },
      { name: "LC", headers: LC_HEADERS },
      { name: "Bonafide", headers: BF_HEADERS },
      { name: "Attendance", headers: AT_HEADERS },
      { name: "LeftStudents", headers: LEFT_STUDENTS_HEADERS },
      { name: "LC_Revisions", headers: LC_REVISIONS_HEADERS }
    ];
    var issues = [];
    specs.forEach(function(sp) {
      var sh = ss.getSheetByName(sp.name);
      if (!sh || sh.getLastRow() < 1) return;
      var maxC = Math.max(sh.getLastColumn(), sp.headers.length);
      var row1 = sh.getRange(1, 1, 1, maxC).getValues()[0];
      var missing = [];
      for (var i = 0; i < sp.headers.length; i++) {
        var exp = String(sp.headers[i] || "").trim().toLowerCase();
        var got = String(row1[i] || "").trim().toLowerCase();
        if (exp && got !== exp) {
          missing.push("Col " + (i + 1) + " ('" + sp.headers[i] + "' != '" + (row1[i] || "") + "')");
        }
      }
      if (missing.length) {
        issues.push(sp.name + ": " + missing.slice(0, 3).join(", ") + (missing.length > 3 ? " (+" + (missing.length - 3) + ")" : ""));
      }
    });
    var res = { healthy: issues.length === 0, issues: issues, checkedAt: istTimestamp_() };
    try { cache.put(cKey, JSON.stringify(res), 300); } catch (eC) {}
    return res;
  } catch (err) {
    return { healthy: true, issues: [], error: err.toString() };
  }
}

function getHealthAlertsSummary_(forceFresh) {
  try {
    var cache = CacheService.getScriptCache();
    var cKey = "health_alerts_" + SERVER_VERSION;
    if (!forceFresh) {
      var hit = cache.get(cKey);
      if (hit) {
        try { return JSON.parse(hit); } catch (eP) {}
      }
    }
    var schemaGuard = validateSheetSchema_(!!forceFresh);
    var autoWarm = false, weeklyHealth = false;
    try { autoWarm = hasAutoWarmTrigger_(); } catch (e1) {}
    try { weeklyHealth = hasWeeklyHealthTrigger_(); } catch (e2) {}
    var lockFailCount = 0;
    try { lockFailCount = parseInt(cache.get("lock_fail_cnt") || "0", 10) || 0; } catch (e3) {}
    var maxPropBytes = 0, propsTotalBytes = 0;
    try {
      var allProps = PropertiesService.getScriptProperties().getProperties();
      Object.keys(allProps).forEach(function(k) {
        var b = String(allProps[k] || "").length;
        propsTotalBytes += (b + k.length);
        if (b > maxPropBytes) maxPropBytes = b;
      });
    } catch (e4) {}
    var propsQuotaPct = Math.round((propsTotalBytes / 512000) * 1000) / 10;
    var alertCount = (schemaGuard.healthy ? 0 : 1) + (autoWarm ? 0 : 1) + (weeklyHealth ? 0 : 1) + (lockFailCount > 3 ? 1 : 0) + (maxPropBytes > 7800 || propsQuotaPct > 75 ? 1 : 0);
    var out = {
      schemaHealthy: !!schemaGuard.healthy,
      schemaIssuesCount: (schemaGuard.issues && schemaGuard.issues.length) ? schemaGuard.issues.length : 0,
      schemaIssues: schemaGuard.issues || [],
      autoWarmTrigger: autoWarm,
      weeklyHealthTrigger: weeklyHealth,
      lockFailCount: lockFailCount,
      maxPropBytes: maxPropBytes,
      propsQuotaPct: propsQuotaPct,
      alertCount: alertCount,
      checkedAt: istTimestamp_()
    };
    try { cache.put(cKey, JSON.stringify(out), 60); } catch (eC) {}
    return out;
  } catch (err) {
    return { schemaHealthy: true, schemaIssuesCount: 0, schemaIssues: [], autoWarmTrigger: true, weeklyHealthTrigger: true, lockFailCount: 0, maxPropBytes: 0, propsQuotaPct: 0, alertCount: 0 };
  }
}

function doFixSheetSchema(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return { status: "error", message: "सर्व्हर व्यस्त आहे — कृपया पुन्हा प्रयत्न करा." };
  }
  try {
    var ss = sgsActiveSs_();
    var specs = [
      { name: "Students", headers: MAIN_HEADERS },
      { name: "Users", headers: USER_HEADERS },
      { name: "LC", headers: LC_HEADERS },
      { name: "Bonafide", headers: BF_HEADERS },
      { name: "Attendance", headers: AT_HEADERS },
      { name: "LeftStudents", headers: LEFT_STUDENTS_HEADERS },
      { name: "LC_Revisions", headers: LC_REVISIONS_HEADERS }
    ];
    var fixedSheets = [], totalFixedCols = 0;
    specs.forEach(function(sp) {
      var sh = ss.getSheetByName(sp.name);
      if (!sh) return;
      if (sh.getMaxColumns() < sp.headers.length) {
        sh.insertColumnsAfter(sh.getMaxColumns(), sp.headers.length - sh.getMaxColumns());
      }
      if (sh.getLastRow() < 1) {
        sh.getRange(1, 1, 1, sp.headers.length).setValues([sp.headers]);
        try { sh.setFrozenRows(1); } catch (eFr) {}
        fixedSheets.push({ name: sp.name, cols: sp.headers.slice(0) });
        totalFixedCols += sp.headers.length;
        return;
      }
      var row1 = sh.getRange(1, 1, 1, sp.headers.length).getValues()[0];
      var repairedCols = [];
      for (var i = 0; i < sp.headers.length; i++) {
        var exp = String(sp.headers[i] || "").trim().toLowerCase();
        var got = String(row1[i] || "").trim().toLowerCase();
        if (exp && got !== exp) {
          row1[i] = sp.headers[i];
          repairedCols.push("Col " + (i + 1) + ": " + sp.headers[i]);
        }
      }
      if (repairedCols.length > 0) {
        sh.getRange(1, 1, 1, sp.headers.length).setValues([row1]);
        fixedSheets.push({ name: sp.name, cols: repairedCols });
        totalFixedCols += repairedCols.length;
      }
    });
    var cache = CacheService.getScriptCache();
    try {
      cache.remove("schema_guard_" + SERVER_VERSION + "_" + SCHEMA_VERSION);
      cache.remove("health_alerts_" + SERVER_VERSION);
    } catch (eRm) {}
    var afterGuard = validateSheetSchema_(true);
    var alerts = getHealthAlertsSummary_(true);
    if (totalFixedCols > 0) {
      try {
        var card = computeHealthScorecard_();
        recordHealthAuditLog_("Schema_AutoFix", card, {
          summary: "Schema दुरुस्ती: " + fixedSheets.map(function(s) { return s.name + "(" + s.cols.length + ")"; }).join(", ")
        });
      } catch (eHa) {}
    }
    return {
      rowIndex: 0,
      mode: totalFixedCols > 0 ? "repaired" : "ok",
      ref: "fixSheetSchema",
      count: totalFixedCols,
      extra: {
        fixedSheets: fixedSheets,
        fixedCols: totalFixedCols,
        schemaHealthy: afterGuard.healthy,
        schemaIssues: afterGuard.issues,
        healthAlerts: alerts
      },
      message: totalFixedCols > 0
        ? ("✅ Schema दुरुस्ती पूर्ण! " + fixedSheets.length + " शीटमधील " + totalFixedCols + " हेडर कॉलम दुरुस्त केले." + (afterGuard.healthy ? " सर्व Schema १००% अचूक!" : ""))
        : (afterGuard.healthy ? "✅ सर्व शीटचे Schema आधीच १००% बरोबर आहे!" : ("⚠️ काही समस्या बाकी आहेत: " + afterGuard.issues.join("; ")))
    };
  } finally {
    lock.releaseLock();
  }
}

function transliterateMarathiWord_(w) {
  if (!w) return "";
  if (!/[\u0900-\u097F]/.test(w)) {
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }
  var V = { "अ":"a","आ":"aa","इ":"i","ई":"ee","उ":"u","ऊ":"oo","ऋ":"ri","ए":"e","ऐ":"ai","ओ":"o","औ":"au","ऑ":"o","ॲ":"ae" };
  var C = {
    "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"ng",
    "च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"ny",
    "ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n",
    "त":"t","थ":"th","द":"d","ध":"dh","न":"n",
    "प":"p","फ":"ph","ब":"b","भ":"bh","म":"m",
    "य":"y","र":"r","ल":"l","व":"v","श":"sh","ष":"sh","स":"s","ह":"h","ळ":"l","ऱ":"r",
    "क़":"q","ख़":"kh","ग़":"gh","ज़":"z","फ़":"f"
  };
  var M = { "ा":"a","ि":"i","ी":"i","ु":"u","ू":"u","ृ":"ri","े":"e","ै":"ai","ो":"o","ौ":"au","ॉ":"o","ॅ":"ae" };
  var DIG = { "०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9" };
  var LABIALS = { "प":1,"फ":1,"ब":1,"भ":1,"म":1 };
  var res = "", i = 0, len = w.length, consCount = 0;
  while (i < len) {
    var ch = w.charAt(i);
    var ch2 = (i + 1 < len) ? w.substr(i, 2) : "";
    var ch3 = (i + 2 < len) ? w.substr(i, 3) : "";
    if (DIG[ch]) { res += DIG[ch]; i++; continue; }
    if (ch3 === "क्ष" || ch3 === "ज्ञ" || ch3 === "त्र" || ch3 === "श्र") {
      var conj = (ch3 === "क्ष") ? "ksh" : (ch3 === "ज्ञ" ? "dny" : (ch3 === "त्र" ? "tr" : "shr"));
      consCount++;
      var nx3 = (i + 3 < len) ? w.charAt(i + 3) : "";
      if (nx3 === "्") { res += conj; i += 4; continue; }
      if (M[nx3]) { res += conj + M[nx3]; i += 4; continue; }
      res += conj + ((i + 3 >= len && consCount > 1 && ch3 !== "त्र") ? "" : "a");
      i += 3; continue;
    }
    if (V[ch]) {
      res += (i === 0 && ch === "आ") ? "A" : V[ch];
      i++; continue;
    }
    if (C[ch2] || C[ch]) {
      var base = C[ch2] || C[ch];
      var step = C[ch2] ? 2 : 1;
      consCount++;
      var nx = (i + step < len) ? w.charAt(i + step) : "";
      if (nx === "्") {
        res += base;
        i += step + 1;
        continue;
      }
      if (M[nx]) {
        var mv = M[nx];
        if (nx === "ी" && i + step + 1 < len) mv = "ee";
        if (nx === "ू" && i + step + 1 < len) mv = "oo";
        res += base + mv;
        i += step + 1;
        continue;
      }
      var isEnd = (i + step >= len) || (i + step + 1 === len && (w.charAt(i + step) === "ं" || w.charAt(i + step) === "ँ"));
      if (isEnd && consCount > 1) {
        res += base;
      } else {
        res += base + "a";
      }
      i += step;
      continue;
    }
    if (ch === "ं" || ch === "ँ") {
      var afterN = (i + 1 < len) ? w.charAt(i + 1) : "";
      res += LABIALS[afterN] ? "m" : "n";
      i++; continue;
    }
    if (ch === "ः") { res += "h"; i++; continue; }
    if (/[A-Za-z0-9.\-]/.test(ch)) { res += ch; }
    i++;
  }
  res = res.replace(/^Aa/, "A");
  return res ? (res.charAt(0).toUpperCase() + res.slice(1)) : "";
}

function transliterateMarathiToEng_(text) {
  var s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  return s.split(" ").map(function(part) {
    return transliterateMarathiWord_(part);
  }).filter(function(x) { return !!x; }).join(" ");
}

function doAutofillFullNameEng(d) {
  var rl = normRole_(d.requesterRole);
  if (rl !== "super" && rl !== "master") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master ला आहे." };
  }
  var dryRun = (String(d.dryRun || "0") === "1" || String(d.dryRun || "") === "true");
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) {
    return { rowIndex: 0, mode: dryRun ? "preview" : "ok", count: 0, extra: { dryRun: dryRun, totalBlank: 0, updatedCount: 0, samples: [] }, message: "Students शीटमध्ये नोंदी नाहीत." };
  }
  var lr = sh.getLastRow();
  if (!dryRun && sh.getMaxColumns() < MAIN_HEADERS.length) {
    sh.insertColumnsAfter(sh.getMaxColumns(), MAIN_HEADERS.length - sh.getMaxColumns());
  }
  var maxC = Math.min(Math.max(sh.getLastColumn(), 11), MAIN_HEADERS.length);
  var rows = sh.getRange(2, 1, lr - 1, maxC).getValues();
  var blankCount = 0, updatedCount = 0, samples = [], col32Vals = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var mrName = String(r[10] || "").trim();
    var engName = (maxC >= 32) ? String(r[31] || "").trim() : "";
    if (mrName && !engName) {
      blankCount++;
      var suggested = transliterateMarathiToEng_(mrName);
      if (samples.length < 25) {
        samples.push({ rowIndex: i + 2, regNo: String(r[2] || ""), fullName: mrName, suggestedEng: suggested });
      }
      col32Vals.push([suggested || ""]);
      if (suggested) updatedCount++;
    } else {
      col32Vals.push([engName]);
    }
  }
  if (dryRun) {
    return {
      rowIndex: 0,
      mode: "preview",
      ref: "autofillFullNameEng",
      count: blankCount,
      extra: { dryRun: true, totalBlank: blankCount, samples: samples },
      message: blankCount > 0
        ? ("🔍 " + blankCount + " विद्यार्थ्यांचा Col AF (Full Name Eng) रिकामा सापडला. प्रीव्ह्यू तपासा व भरायला दाबा.")
        : "✅ सर्व विद्यार्थ्यांचा Col AF (Full Name Eng) आधीच भरलेला आहे!"
    };
  }
  if (updatedCount > 0) {
    var lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 15000);
    try {
      var hCell = sh.getRange(1, 32);
      if (!String(hCell.getValue() || "").trim()) hCell.setValue(MAIN_HEADERS[31]);
      sh.getRange(2, 32, col32Vals.length, 1).setValues(col32Vals);
      markStudentsBulkChange_();
    } finally {
      lock.releaseLock();
    }
  }
  return {
    rowIndex: 0,
    mode: "updated",
    ref: "autofillFullNameEng",
    count: updatedCount,
    extra: { dryRun: false, totalBlank: blankCount, updatedCount: updatedCount, samples: samples },
    message: updatedCount > 0
      ? ("✅ " + updatedCount + " विद्यार्थ्यांचे Col AF (English नाव) यशस्वीरित्या भरले!")
      : "✅ भरण्यासारखी कोणतीही रिकामी Col AF नोंद नाही."
  };
}
var SEV_SHARDS = 32;
var AEV_SHARDS = 16;
function getJsonPropMap_(propName) {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(propName);
    if (!raw) return {};
    var parsed = JSON.parse(raw);
    return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
  } catch (e) { return {}; }
}
function saveJsonPropMap_(propName, mapObj, maxKeys) {
  try {
    var obj = mapObj || {};
    var keys = Object.keys(obj);
    if (maxKeys && keys.length > maxKeys) {
      var trimmed = {};
      keys.slice(keys.length - maxKeys).forEach(function(k) { trimmed[k] = obj[k]; });
      obj = trimmed;
    }
    var jsonStr = JSON.stringify(obj);
    // Apps Script 9KB (9216B) मर्यादेत सुरक्षित राहण्यासाठी जुन्या keys छाटा
    while (jsonStr.length > 8200) {
      var curKeys = Object.keys(obj);
      if (curKeys.length <= 1) break;
      var dropCount = Math.max(1, Math.floor(curKeys.length * 0.2));
      var nextObj = {};
      curKeys.slice(dropCount).forEach(function(k) { nextObj[k] = obj[k]; });
      obj = nextObj;
      jsonStr = JSON.stringify(obj);
    }
    PropertiesService.getScriptProperties().setProperty(propName, jsonStr);
  } catch (e) {}
}
function fnvShard_(key, mod) {
  var s = String(key || "");
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
  }
  return (h % (mod || 32));
}
function studentVerKey_(regNo, studentId) {
  var k = String(regNo || studentId || "").trim().toLowerCase();
  return k;
}
function studentVerBucketName_(k) {
  return "SEV_B_" + fnvShard_(k, SEV_SHARDS);
}
function getStudentEditVerMap_() {
  var out = {};
  try {
    var allProps = PropertiesService.getScriptProperties().getProperties();
    if (allProps["STUDENT_EDIT_VERS_JSON"]) {
      try {
        var leg = JSON.parse(allProps["STUDENT_EDIT_VERS_JSON"]);
        if (leg && typeof leg === "object") Object.keys(leg).forEach(function(k) { out[k] = leg[k]; });
      } catch (eL) {}
    }
    for (var b = 0; b < SEV_SHARDS; b++) {
      var raw = allProps["SEV_B_" + b];
      if (!raw) continue;
      try {
        var bm = JSON.parse(raw);
        if (bm && typeof bm === "object") Object.keys(bm).forEach(function(k) { out[k] = bm[k]; });
      } catch (eB) {}
    }
  } catch (e) {}
  return out;
}
function getStudentEditVer_(regNo, studentId) {
  var k = studentVerKey_(regNo, studentId);
  if (!k) return 0;
  var bMap = getJsonPropMap_(studentVerBucketName_(k));
  if (bMap[k] !== undefined) return parseInt(bMap[k], 10) || 0;
  return parseInt(getJsonPropMap_("STUDENT_EDIT_VERS_JSON")[k] || "0", 10) || 0;
}
function bumpStudentEditVer_(regNo, studentId) {
  var k = studentVerKey_(regNo, studentId);
  if (!k) return 1;
  var bName = studentVerBucketName_(k);
  var map = getJsonPropMap_(bName);
  var cur = map[k];
  if (cur === undefined) cur = getJsonPropMap_("STUDENT_EDIT_VERS_JSON")[k] || 0;
  var nxt = (parseInt(cur || "0", 10) || 0) + 1;
  map[k] = nxt;
  saveJsonPropMap_(bName, map, 250);
  return nxt;
}
function attVerKey_(iyatta, tukdi, date) {
  return String(iyatta || "").trim().toLowerCase() + "|" + String(tukdi || "").trim().toLowerCase() + "|" + String(date || "").trim();
}
function attVerBucketName_(iyatta, tukdi) {
  var ck = String(iyatta || "").trim().toLowerCase() + "|" + String(tukdi || "").trim().toLowerCase();
  return "AEV_B_" + fnvShard_(ck, AEV_SHARDS);
}
function getAttEditVer_(iyatta, tukdi, date) {
  var k = attVerKey_(iyatta, tukdi, date);
  var bMap = getJsonPropMap_(attVerBucketName_(iyatta, tukdi));
  if (bMap[k] !== undefined) return parseInt(bMap[k], 10) || 0;
  return parseInt(getJsonPropMap_("ATT_EDIT_VERS_JSON")[k] || "0", 10) || 0;
}
function bumpAttEditVer_(iyatta, tukdi, date) {
  var k = attVerKey_(iyatta, tukdi, date);
  var bName = attVerBucketName_(iyatta, tukdi);
  var map = getJsonPropMap_(bName);
  var cur = map[k];
  if (cur === undefined) cur = getJsonPropMap_("ATT_EDIT_VERS_JSON")[k] || 0;
  var nxt = (parseInt(cur || "0", 10) || 0) + 1;
  map[k] = nxt;
  saveJsonPropMap_(bName, map, 120);
  return nxt;
}
function getLiveWebAppUrl_() {
  try {
    var propUrl = PropertiesService.getScriptProperties().getProperty("LIVE_WEB_APP_URL");
    if (propUrl && /^https:\/\/script\.google\.com\/macros\/s\/[^\/]+\/exec/i.test(String(propUrl).trim())) {
      return String(propUrl).trim();
    }
  } catch (e1) {}
  try {
    var svcUrl = ScriptApp.getService().getUrl();
    if (svcUrl && /^https:\/\/script\.google\.com\/macros\/s\/[^\/]+\/exec$/i.test(String(svcUrl).trim())) {
      return String(svcUrl).trim();
    }
  } catch (e2) {}
  return "";
}
function doPingAction_(p, cb) {
  try {
    var ssName = sgsActiveSs_().getName();
    try { recordVersionRegistry_(p && p.clientType, p && p.appVersion); } catch (eVr) {}
    var rVerPing = deltaVer_();
    var warmCache = false;
    try { warmCache = !!CacheService.getScriptCache().get("students_all_" + rVerPing + "#n"); } catch (eWc) {}
    var schemaGuard = validateSheetSchema_(false);
    return wrap(cb, {
      status:"ok",
      message:"Connected! Sheet: " + ssName,
      version: SERVER_VERSION,
      schemaVersion: SCHEMA_VERSION,
      capabilities: SERVER_CAPABILITIES,
      acYear: currentAcYear_(),
      webAppUrl: getLiveWebAppUrl_(),
      serverTimeMs: Date.now(),
      rosterVer: rVerPing,
      studentsCacheWarm: warmCache,
      attBackdateDays: getAttBackdateDays_(),
      serverToday: todayStr(),
      schemaHealthy: schemaGuard.healthy,
      schemaIssues: schemaGuard.issues,
      healthAlerts: getHealthAlertsSummary_(false),
      versionRegistry: getVersionRegistrySummary_()
    });
  } catch(ex) {
    return wrap(cb, {status:"error", message:"Script is deployed but NOT BOUND to a Sheet! Re-deploy from inside the Sheet."});
  }
}
function doGetCore_(e) {
  var p = e.parameter || {};
  var cb = p.callback || "";
  if (!p.action && (p.regNo || p.studentId || p.firstName)) p.action = "upsert";
  var authErr = applyAuth_(p);
  if (authErr) return wrap(cb, authErr);
  if (p.action === "login") {
    return doLogin(p, cb);
  }
  if (p.action === "verify") {
    return doVerifyPage(p, cb);
  }
  if (p.action === "ping") {
    return doPingAction_(p, cb);
  }
  if (p.action === "getAll") {
    return doGetAllAction(p, cb);
  }
  if (p.action === "checkReqStatus") {
    return doCheckReqStatus(p, cb);
  }
  if (p.action === "getSystemDiagnostics") {
    return doGetSystemDiagnostics(p, cb);
  }
  if (p.action === "getHealthScorecard") {
    return doGetHealthScorecard(p, cb);
  }
  if (p.action === "getHealthAuditLogs") {
    return doGetHealthAuditLogs(p, cb);
  }
  if (p.action === "instantSyncNow") {
    return wrap(cb, doInstantSyncNow(p));
  }
  if (p.action === "getStudentsDelta") {
    return doGetStudentsDelta(p, cb);
  }
  if (p.action === "checkDuplicate") {
    return doCheckDuplicate(p, cb);
  }
  if (p.action === "testPhotoFolder") {
    return wrap(cb, testPhotoFolderAccess());
  }
  if (p.action === "photoChunkStart") {
    return wrap(cb, startPhotoChunkUpload(p));
  }
  if (p.action === "photoChunk") {
    return wrap(cb, savePhotoChunk(p));
  }
  if (p.action === "photoChunkFinish") {
    return wrap(cb, finishPhotoChunkUpload(p));
  }
  if (p.action === "getClassTeachers") {
    return doGetClassTeachers(p, cb);
  }
  if (p.action === "getPhotoData") {
    return doGetPhotoData(p, cb);
  }
  if (p.action === "getPhotoUrl" && p.regNo) {
    return wrap(cb, getPhotoUrlByRegNo(p.regNo));
  }
  if (p.action === "search" && p.q) {
    return doSearchAction(p, cb);
  }
  if (p.action === "getDashboardStats") {
    return doGetDashboardStats(p, cb);
  }
  if (p.action === "getStudentHistory") {
    return doGetStudentHistory(p, cb);
  }
  if (p.action === "getAllCertificates") {
    return doGetAllCertificates(p, cb);
  }
  if (p.action === "getUsers") {
    return doGetUsers(p, cb);
  }
  if (p.action === "saveUser") {
    return doSaveUser(p, cb);
  }
  if (p.action === "deleteUser") {
    return doDeleteUser(p, cb);
  }
  if (p.action === "changePassword") {
    return doChangePassword(p, cb);
  }
  if (p.action === "getAnalyticsData") {
    return doGetAnalyticsData(p, cb);
  }
  if (p.action === "verify") {
    return doVerifyPage(p, cb);
  }
  if (p.action === "getQrVerifySig") {
    return doGetQrVerifySig(p, cb);
  }
  // ===== CLASS TEACHER MODULE (V19.32) =====
  if (p.action === "getClassStudents") {
    return doGetClassStudents(p, cb);
  }
  if (p.action === "getClassList") {
    return doGetClassList(p, cb);
  }
  if (p.action === "getTodayBirthdays") {
    return doGetTodayBirthdays(p, cb);
  }
  if (p.action === "getAttendance") {
    return doGetAttendance(p, cb);
  }
  if (p.action === "getNotices") {
    return doGetNotices(p, cb);
  }
  if (p.action === "getDiary") {
    return doGetDiary(p, cb);
  }
  if (p.action === "getDataQuality") { return doGetDataQuality(p, cb); }          // V19.60 (super)
  if (p.action === "getYearEndCheck") { return doGetYearEndCheck(p, cb); }        // V19.60 (super)
  if (p.action === "getStudentAudit") { return doGetStudentAudit(p, cb); }        // V19.60 (super/master)
  if (p.action === "getSheetCapacity") { return doGetSheetCapacity(p, cb); }      // V19.60 (super/master)
  if (p.action === "logClientErrors") { return doLogClientErrors(p, cb); }        // V19.61 (Token आवश्यक; सर्व भूमिका)
  if (p.action === "getClientErrors") { return doGetClientErrors(p, cb); }        // V19.61 (फक्त super)
  if (p.action === "getUserAudit") { return doGetUserAudit(p, cb); }              // V19.61 (फक्त super)
  if (p.action === "getUsageStats") { return doGetUsageStats(p, cb); }            // V19.62 (फक्त super)
  if (p.action === "getRestoreDrill") { return doGetRestoreDrill(p, cb); }        // V19.62 (फक्त super)
  if (p.action === "getYearEndWizard") { return doGetYearEndWizard(p, cb); }      // V19.63 (फक्त super)
  if (p.action === "setYearEndStep") { return doSetYearEndStep(p, cb); }          // V19.63 (फक्त super; फक्त स्थिती-नोंद — विध्वंसक तर्क नाही)
  if (p.action === "getDailySummary") { return doGetDailySummary(p, cb); }        // V19.63 (super / master)
  if (p.action === "getAcYearInfo") { return doGetAcYearInfo(p, cb); }            // V19.65 (super / master)
  if (p.action === "syncStudentsAcYear") { return doSyncStudentsAcYear(p, cb); }  // V19.65 (फक्त super; Backup सह)
  if (p.action === "runRestoreDrill") { return doRunRestoreDrill(p, cb); }        // V19.62 (फक्त super; फक्त वाचन)
  if (p.action === "getLCByReg") {            // V19.59 — LC Sheet मधून त्या Reg No ची शेवटची LC नोंद (फक्त वाचन)
    return doGetLCByReg(p, cb);
  }
  if (p.action === "getLcRequests") {
    return doGetLcRequests(p, cb);
  }
  if (p.action === "getArchiveHealth") {      // V19.57 — Archive आरोग्य तपासणी (super/master, फक्त वाचन)
    return doGetArchiveHealth(p, cb);
  }
  if (p.action === "getStudentYearHistory") {   // V19.56 — एका विद्यार्थ्याचा वर्षागणिक इतिहास (फक्त वाचन)
    return doGetStudentYearHistory(p, cb);
  }
  if (p.action === "getArchiveYears") {     // V19.55 — Archive स्क्रीन (फक्त super/master, Token सह)
    return doGetArchiveYears(p, cb);
  }
  if (p.action === "getArchiveReport") {    // V19.55
    return doGetArchiveReport(p, cb);
  }
  if (p.action === "getScholarship") {      // V19.47
    return doGetScholarship(p, cb);
  }
  if (p.action === "deleteScholarship") {   // V19.47 — फक्त super/master; आधी Deleted_Scholarship मध्ये Backup
    return doDeleteScholarship(p, cb);
  }
  if (p.action === "getTransport") {
    return doGetTransport(p, cb);
  }
  if (p.action === "getFees") {
    return doGetFees(p, cb);
  }
  if (p.action === "getClassFees") {
    return doGetClassFees(p, cb);
  }
  if (p.action === "getHolidays") {
    return doGetHolidays(p, cb);
  }
  if (p.action === "getAttendanceLockConfig") {
    return doGetAttendanceLockConfig(p, cb);
  }
  if (p.action === "getAbsenceFollowups") {
    return doGetAbsenceFollowups(p, cb);
  }
  if (p.action === "getMonthlyArchiveConfig") {
    return doGetMonthlyArchiveConfig(p, cb);
  }
  if (p.action === "getMonthlyBackupData") {
    return doGetMonthlyBackupData(p, cb);
  }
  if (p.action === "getTeacherDashboard") {
    return doGetTeacherDashboard(p, cb);
  }
  if (p.action === "getTeacherBootBundle") {
    return doGetTeacherBootBundle(p, cb);
  }
  if (p.action === "getMyLog") {
    return doGetMyLog(p, cb);
  }
  if (p.action === "getStudentContacts") {
    return doGetStudentContacts(p, cb);
  }
  if (p.action === "getStatsReport") {
    return doGetStatsReport(p, cb);
  }
  if (p.action === "deleteStudent") {
    return doDeleteStudent(p, cb);
  }
  // ===== V19.35 — नवीन Admin सुविधा =====
  if (p.action === "getPendingFeesAll") {
    return doGetPendingFeesAll(p, cb);
  }
  if (p.action === "previewPromotion") {
    return doPreviewPromotion(p, cb);
  }
  if (p.action === "getPrePromotionCheck") {
    return doGetPrePromotionCheck(p, cb);
  }
  if (p.action === "getSchoolFeeComparison") {
    return doGetSchoolFeeComparison(p, cb);
  }
  if (p.action === "getAttendancePending") {
    return doGetAttendancePending(p, cb);
  }
  if (p.action === "getBackupStatus") {
    return doGetBackupStatus(p, cb);
  }
  if (p.action === "getAttendanceAnalytics") {
    return doGetAttendanceAnalytics(p, cb);
  }
  if (p.action === "getYearStatus") {
    return doGetYearStatus(p, cb);
  }
  if (p.action === "getAttendanceOverview") {
    return doGetAttendanceOverview(p, cb);
  }
  if (p.action === "getSheetSizes") {
    return doGetSheetSizes(p, cb);
  }
  if (p.action === "getEarlyLeave") {
    return doGetEarlyLeave(p, cb);
  }
  if (p.action === "getEarlyLeavePeon") {
    return doGetEarlyLeavePeon(p, cb);
  }
  if (p.action === "getSecurityStatus") {
    return doGetSecurityStatus(p, cb);
  }
  if (p.action === "auditStaffUsers") {
    return doAuditStaffUsers(p, cb);
  }
  if (p.action === "getSalaryMeta") {
    return doGetSalaryMeta(p, cb);
  }
  if (p.action === "getSalaryRecord") {
    return doGetSalaryRecord(p, cb);
  }
  if (p.action === "getAnnualSalary") {
    return doGetAnnualSalary(p, cb);
  }
  if (p.action === "getForm16ArchiveList") {
    return doGetForm16ArchiveList(p, cb);
  }
  if (p.action === "getForm16ArchivePdf") {
    return doGetForm16ArchivePdf(p, cb);
  }
  if (p.action === "migrateLogs") {   // V19.48 — जुनी Log/Log_Archive → Log_YYYY_MM (फक्त Super, एकदाच)
    return doMigrateLogs(p, cb);
  }
  if (p.action === "photoRecall") {   // V19.46 — Photo link recall (फक्त Super)
    return doPhotoRecall(p, cb);
  }
  if (p.action === "getDashboardBootBundle") {
    return doGetDashboardBootBundle(p, cb);
  }
  if (p.action === "refreshSessionToken") {
    return doRefreshSessionToken(p, cb);
  }
  if (p.action === "getDeletedBackupList") {
    return doGetDeletedBackupList(p, cb);
  }
  if (p.action === "scanOrphanDrivePhotos") {
    return doScanOrphanDrivePhotos(p, cb);
  }
  if (p.action === "scanContactAndIdDuplicates") {
    return doScanContactAndIdDuplicates(p, cb);
  }
  if (p.action === "auditSheetFormulas") {
    return doAuditSheetFormulas(p, cb);
  }
  if (p.action === "getServerTrend7d") {
    return doGetServerTrend7d(p, cb);
  }
  if (p.action === "getClassActivityLog") {
    return doGetClassActivityLog(p, cb);
  }
  if (p.action === "getClassReportMovements") {
    return doGetClassReportMovements(p, cb);
  }
  if (p.action === "checkClassFreshness") {
    return doCheckClassFreshness(p, cb);
  }
  if (p.action === "checkStudentDuplicate") {
    return doCheckStudentDuplicate(p, cb);
  }
  if (p.action === "getLiveAttTicker") {
    return doGetLiveAttTicker(p, cb);
  }
  if (p.action === "getStaffQuickDash") {
    return doGetStaffQuickDash(p, cb);
  }
  if (p.action === "getRegNoChangeRequests") {
    return doGetRegNoChangeRequests(p, cb);
  }
  if (p.action === "checkRegNoDuplicate") {
    return doCheckRegNoDuplicate(p, cb);
  }
  if (p.action === "getRegNoChangeImpact") {
    return doGetRegNoChangeImpact(p, cb);
  }
  if (p.action === "scanOrphanRecords") {
    return doScanOrphanRecords(p, cb);
  }
  if (p.action === "scanPotentialDuplicateStudents") {
    return doScanPotentialDuplicateStudents(p, cb);
  }
  if (p.action === "scanLcStatusMismatch") {
    return doScanLcStatusMismatch(p, cb);
  }
  if (p.action === "scanStrictIdAndAgeAudit") {
    return doScanStrictIdAndAgeAudit(p, cb);
  }
  if (p.action === "listRepairSnapshots") {
    return doListRepairSnapshots(p, cb);
  }
  if (p.action === "getMonthlySheetHealthSummary") {
    return doGetMonthlySheetHealthSummary(p, cb);
  }
  if (p.action === "getLeftStudents") {
    return doGetLeftStudents(p, cb);
  }
  if (p.action === "getLcRevisions") {
    return doGetLcRevisions(p, cb);
  }
  if (p.action === "getActiveLcForStudent") {
    return doGetActiveLcForStudent(p, cb);
  }
  if (p.action === "getPushPublicConfig") {
    return doGetPushPublicConfig(p, cb);
  }
  if (p.action === "getPushStatus") {
    return doGetPushStatus(p, cb);
  }
  if (p.action === "getCertPushConfig") {
    return doGetCertPushConfig(p, cb);
  }
  if (p.action === "getAppUpdateConfig") {
    return doGetAppUpdateConfig(p, cb);
  }
  if (p.action === "getRegisteredDevices") {
    return doGetRegisteredDevices(p, cb);
  }
  if (p.action === "getSchoolDailyAttendance") {
    return doGetSchoolDailyAttendance(p, cb);
  }
  if (p.action === "promoteStudents" || p.action === "undoPromotion" ||
      p.action === "runBackup" || p.action === "setBackupSchedule" ||
      p.action === "archivePassedOut" || p.action === "restorePassedOut" ||
      p.action === "renumberRolls" || p.action === "archiveLogNow" ||
      p.action === "saveEarlyLeave" || p.action === "markEarlyLeaveOut" || p.action === "shrinkSheets" || p.action === "rebuildFeesSummary" ||
      p.action === "startNewYear" || p.action === "archiveYear" || p.action === "backupArchiveFile" ||
      p.action === "saveLcRequest" || p.action === "reviewLcRequest" || p.action === "issueLcFromRequest" ||
      p.action === "reviseLcSameSerial" || p.action === "requestLeftStudent" || p.action === "reviewLeftStudent" ||
      p.action === "reactivateLeftStudent" || p.action === "acknowledgeLeftStudent" ||
      p.action === "saveClassFees" || p.action === "saveFeeConcession" || p.action === "adjustFeeEntry" ||
      p.action === "setStudentStatus" || p.action === "saveHoliday" || p.action === "deleteHoliday" ||
      p.action === "voidCertificate" || p.action === "saveAttendanceLockConfig" || p.action === "saveAbsenceFollowup" ||
      p.action === "saveMonthlyArchiveConfig" || p.action === "runMonthlyArchiveNow" ||
      p.action === "provisionStaffUsers" || p.action === "enableAuthEnforcement" || p.action === "disableAuthEnforcement" ||
      p.action === "hashAllPasswords" || p.action === "revokeAllSessions" || p.action === "clearServerCaches" ||
      p.action === "instantSyncNow" || p.action === "runHealthAutoFix" || p.action === "setAutoWarmTrigger" || p.action === "setLogBufferMode" ||
      p.action === "scanRepairSheetHealth" || p.action === "setWeeklyHealthTrigger" ||
      p.action === "fixSheetSchema" || p.action === "autofillFullNameEng" ||
      p.action === "restoreDeletedRecord" || p.action === "archiveOrphanDrivePhotos" ||
      p.action === "trimOldLogs90d" || p.action === "cleanStudentPhones" ||
      p.action === "updateStudentEngName" ||
      p.action === "requestRegNoChange" || p.action === "reviewRegNoChange" ||
      p.action === "rollbackRegNoChange" || p.action === "cleanOrphanRecords" ||
      p.action === "mergeDuplicateStudents" || p.action === "fixLcStatusMismatch" ||
      p.action === "standardizeStudentDates" || p.action === "cleanStudentTextFields" ||
      p.action === "autofillDobWords" || p.action === "rollbackRepairSnapshot" ||
      p.action === "archiveOldRequests" || p.action === "cleanUnusedSheetFormatting" ||
      p.action === "registerDeviceToken" || p.action === "unregisterDeviceToken" ||
      p.action === "sendTestPush" || p.action === "bulkChangeDivision" ||
      p.action === "sendPendingAttendancePush" || p.action === "saveCertPushConfig" ||
      p.action === "saveAppUpdateConfig" || p.action === "revokeRegisteredDevice") {
    return handleAction(p, cb);
  }
  var a = p.action || "";
  if (a.indexOf("save") === 0 || a.indexOf("upsert") === 0 ||
      a.indexOf("update") === 0) {
    return handleAction(p, cb);
  }
  return wrap(cb, {status:"ok", message:"Running!"});
}

function getNextSerial(sh) {
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return 1;
  var vals = sh.getRange(2, 2, lastRow - 1, 1).getValues();
  var max = 0;
  for (var i = 0; i < vals.length; i++) {
    var n = parseInt(vals[i][0], 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return max + 1;
}

function handleAction(d, cb) {
  try {
    var ss = sgsActiveSs_();
    if (!ss) return wrap(cb, {status:"error", message:"Script NOT bound to a Sheet. Open Sheet → Extensions → Apps Script."});
    var action = d.action || "upsert";
    var result = {rowIndex:0, mode:"created"};

    // ===== V19.68 Rate Limiting (Bulk / Password / Write Bursts) =====
    var rlUser = (d.requesterUser || "anon").toString().toLowerCase();
    var rlErr = null;
    if (action === "bulkImportStudents") {
      rlErr = checkRateLimit_("bulk_" + rlUser, 10, 120, "⏳ बल्क इम्पोर्ट खूप वेळा झाले — २ मिनिटांनी पुन्हा प्रयत्न करा.");
    } else if (action === "save" || action === "update" || action === "upsert") {
      rlErr = checkRateLimit_("st_" + rlUser, 80, 60, "⏳ खूप जलद Save विनंत्या — १ मिनिटांनी प्रयत्न करा.");
    }
    if (rlErr) return wrap(cb, rlErr);

    // ===== Offline "Pending Saves" queue साठी — तोच reqId पुन्हा आल्यास (retry) दुबार नोंद होऊ नये (V19.35) =====
    var reqKey = d.reqId ? ("req_" + d.reqId) : "";
    if (reqKey) {
      try {
        var prevResp = CacheService.getScriptCache().get(reqKey);
        if (prevResp) { var pr = JSON.parse(prevResp); pr.duplicate = true; return wrap(cb, pr); }
      } catch (eReq) {}
    }

    if (action === "save" || action === "update" || action === "upsert") {
      var stRole = normRole_(d.requesterRole);
      if (stRole && stRole !== "super" && stRole !== "master" && stRole !== "cert" && stRole !== "deo") {
        return wrap(cb, {status:"error", code:"forbidden", message:"संपूर्ण विद्यार्थी नोंद बदलण्याचा अधिकार नाही. वर्गशिक्षक फक्त फोटो, पत्ता व मोबाईल क्रमांक अद्ययावत करू शकतात."});
      }
      d.acYear = currentAcYear_();   // V19.65: Students चा column B (शैक्षणिक वर्ष) नेहमी चालू शैक्षणिक वर्ष — बदल असल्यास बदलांच्या इतिहासात (AcYear) नोंदतो
      var stLock = LockService.getScriptLock();
      var stLocked = false;
      try {
        lockWaitTimed_(stLock, 15000); stLocked = true;
        var sh = getOrCreateSheet("Students", MAIN_HEADERS);
        var rowToWrite = 0;
        if (action === "update" && d.rowIndex) rowToWrite = parseInt(d.rowIndex,10);
        if (action === "upsert") rowToWrite = findRowByKey(sh, 3, d.regNo) || findRowByKey(sh, 4, d.studentId);
        var dupErr = findDuplicateStudent_(sh, d.aadhar, d.studentId, d.regNo, rowToWrite, action === "save");
        if (dupErr) return wrap(cb, {status:"error", code:"duplicate", message: dupErr.message, duplicate: dupErr});
        // "संपर्क / Mobile" फील्ड फॉर्म मधून काढले आहे — जुनी नोंद असल्यास ती जागच्या जागी सुरक्षित ठेवा
        var contactVal = d.contact;
        if (!contactVal && rowToWrite) {
          contactVal = sh.getRange(rowToWrite, 25).getValue() || "";
        }
        // Category/Minority फॉर्म मधून रिकामे आल्यास (जुनी नोंद edit करताना चुकून रिकामे राहिल्यास) आधीचीच माहिती सुरक्षित ठेवा
        var categoryVal = d.category;
        var minorityVal = d.minority;
        var fullNameEngVal = (d.fullNameEng !== undefined && d.fullNameEng !== null) ? String(d.fullNameEng).trim() : "";
        if (!categoryVal && rowToWrite) categoryVal = sh.getRange(rowToWrite, 30).getValue() || "";
        if (!minorityVal && rowToWrite) minorityVal = sh.getRange(rowToWrite, 31).getValue() || "";
        if (d.fullNameEng === undefined && rowToWrite) {
          try { fullNameEngVal = sh.getRange(rowToWrite, 32).getValue() || ""; } catch (eEng) {}
        }
        var row = [istTimestamp_(),
          d.acYear,d.regNo,d.studentId,d.bookNo,d.aadhar,d.iyatta,d.tukdi,
          d.pen,d.rollNo,d.firstName,d.motherName,d.gender,
          d.religion,d.caste,d.subcaste,d.dob,d.dobWords,d.nationality,d.motherTongue,
          d.birthVillage,d.prevSchool,
          d.admissionDate,d.admissionClass,contactVal,d.address,d.photoUrl,
          d.whatsappMobile||"", d.alternateMobile||"",
          categoryVal||"", minorityVal||"", fullNameEngVal||""];
        var auditOld = null;                                                          // V19.60: बदलापूर्वीची ओळ (Audit साठी)
        if (rowToWrite) { try { auditOld = sh.getRange(rowToWrite, 1, 1, MAIN_HEADERS.length).getValues()[0]; } catch (eAo) {} }
        var stVerKey = studentVerKey_(d.regNo || (auditOld && auditOld[2]), d.studentId || (auditOld && auditOld[3]));
        var expStVer = parseInt(d.expectedEditVer || "0", 10) || 0;
        if (rowToWrite && expStVer > 0 && String(d.forceOverwrite || "") !== "1") {
          var curStVer = getStudentEditVer_(stVerKey, "");
          if (curStVer > expStVer) {
            return wrap(cb, {
              status: "error",
              code: "conflict",
              currentEditVer: curStVer,
              serverRecord: auditOld ? mapStudentRowObj_(auditOld, rowToWrite) : null,
              message: "⚠️ या विद्यार्थ्याची माहिती दुसऱ्या वापरकर्त्याने नुकतीच बदलली आहे (v" + curStVer + " > तुमची v" + expStVer + "). कृपया ताजी नोंद आणा किंवा Force Save वापरा."
            });
          }
        }
        result = writeRow(sh, rowToWrite, row);
        var newStVer = bumpStudentEditVer_(stVerKey, "");
        result.extra = Object.assign({}, result.extra || {}, { editVer: newStVer, regNo: d.regNo || "" });
        result.verifySig = qrVerifySig_("ID", d.regNo || d.studentId || "");
        var deltaRegs = [d.regNo];
        if (auditOld && auditOld[2]) deltaRegs.push(auditOld[2]);
        recordStudentDelta_(deltaRegs);
        try { auditStudentChange_(auditOld, row, d, action); } catch (eAu) {}         // Audit अपयशाने मूळ Save कधीही अडत नाही
      } finally {
        if (stLocked) stLock.releaseLock();
      }
    } else if (action === "save_lc" || action === "update_lc" || action === "upsert_lc") {
      var lcRole = normRole_(d.requesterRole);
      if (lcRole === "cert") {
        return wrap(cb, {
          status: "error",
          code: "approval_required",
          message: "लिपिक (Certificate User) यांना थेट LC क्रमांक काढता येत नाही. कृपया प्रथम माहिती Save करून Super Master / Master / वर्गशिक्षकांची परवानगी घ्या आणि त्यानंतर 'Issue LC' दाबा."
        });
      }
      if (d._authed && lcRole !== "super" && lcRole !== "master") {
        return wrap(cb, {status:"error", code:"forbidden", message:"थेट LC काढण्याचा अधिकार फक्त Super / Master ला आहे."});
      }
      var sh = getOrCreateSheet("LC", LC_HEADERS);
      // V30.11: एकाच शैक्षणिक वर्षात एकाच विद्यार्थ्याला दुसरा सक्रिय LC क्रमांक देऊ नये (दुरुस्तीसाठी reviseLcSameSerial वापरा)
      var dupRegLc = String(d.stxt1 || "").trim();
      if (dupRegLc && String(d.forceNewLcAfterVoid || "") !== "1") {
        var existingActLc = findActiveLcByRegNo_(ss, dupRegLc, currentAcYear_());
        if (existingActLc) {
          return wrap(cb, {
            status: "error",
            code: "duplicate_lc",
            existingSerial: existingActLc.serial,
            existingLc: existingActLc,
            message: "⚠️ या विद्यार्थ्यासाठी (रजि. क्र. " + dupRegLc + ") आधीच सक्रिय LC क्रमांक " + existingActLc.serial + " दिलेला आहे! नवीन डुप्लिकेट क्रमांक तयार होणार नाही. दुरुस्तीसाठी 'दुरुस्तीसह पुनर्प्रिंट (तोच LC क्र.)' वापरा."
          });
        }
      }
      // ✅ सदैव नवीन row — प्रत्येक LC ला स्वतंत्र serial नंबर
      var rowToWrite = 0;
      var lcSerial = getNextSerial(sh);
      var appBy = d.approvedBy || d.requesterUser || lcRole || "";
      var appRole = d.approvedRole || lcRole || "";
      var appAt = d.approvedAt || istTimestamp_();
      var issBy = d.requesterUser || lcRole || "";
      var row = [istTimestamp_(),
        lcSerial,d.stxt1,d.firstName,d.gender,d.dob,d.dobWords,
        d.iyatta,d.religion,d.caste,d.nationality,d.motherTongue,
        d.admissionDate,d.admissionClass,d.lcLeaveDate,d.lcLeaveClass,d.classStartDate,
        d.lcNo,d.lcDate,d.conduct,d.progress,d.stxt75,d.stxt76,d.remarks,
        d.medium,d.nextSchool,d.lcCount,d.feeStatus,
        d.stxt60,d.stxt61,d.stxt62,d.stxt63,d.stxt67,d.stxt68,d.stxt69,d.stxt70,d.nationalityType,
        appBy,appRole,appAt,issBy];
      result = writeRow(sh, rowToWrite, row);
      result.serial = lcSerial;
      result.verifySig = qrVerifySig_("LC", String(lcSerial));
      if (String(d.keepActive || "") !== "1" && d.stxt1) {
        try {
          markStudentStatus_(d.stxt1, d.studentId || "", d.firstName || "", d.iyatta || "", d.tukdi || "", "LEFT", String(lcSerial), d.lcLeaveDate || todayStr(), issBy);
        } catch (eStLc) {}
      }
    } else if (action === "saveLcRequest") {
      result = doSaveLcRequest(d);
    } else if (action === "reviewLcRequest") {
      result = doReviewLcRequest(d);
    } else if (action === "issueLcFromRequest") {
      result = doIssueLcFromRequest(d);
    } else if (action === "reviseLcSameSerial") {
      result = doReviseLcSameSerial(d);
    } else if (action === "requestLeftStudent") {
      result = doRequestLeftStudent(d);
    } else if (action === "reviewLeftStudent") {
      result = doReviewLeftStudent(d);
    } else if (action === "reactivateLeftStudent") {
      result = doReactivateLeftStudent(d);
    } else if (action === "acknowledgeLeftStudent") {
      result = doAcknowledgeLeftStudent(d);
    } else if (action === "registerDeviceToken") {
      result = doRegisterDeviceToken(d);
    } else if (action === "unregisterDeviceToken") {
      result = doUnregisterDeviceToken(d);
    } else if (action === "sendTestPush") {
      result = doSendTestPush(d);
    } else if (action === "save_bf" || action === "upsert_bf") {
      var sh = getOrCreateSheet("Bonafide", BF_HEADERS);
      // ✅ सदैव नवीन row — प्रत्येक Bonafide ला स्वतंत्र serial नंबर
      var rowToWrite = 0;
      var bfSerial = getNextSerial(sh);
      var row = [istTimestamp_(),
        bfSerial,d.stxt1,d.firstName,d.dob,d.dobWords,
        d.iyatta,d.tukdi,d.religion,d.caste,d.nationality,
        d.acYear,d.bfDate,d.purpose,d.admissionDate,d.admissionClass,
        d.remarks,d.address,d.contact];
      result = writeRow(sh, rowToWrite, row);
      result.serial = bfSerial;
      result.verifySig = qrVerifySig_("BF", String(bfSerial));
      try {
        var bfPush = notifyCertIssued_("BF", d, bfSerial);
        if (bfPush) result.extra = { certPush: bfPush };
      } catch (eBfPush) {}
    } else if (action === "save_at" || action === "upsert_at") {
      var sh = getOrCreateSheet("Attendance", AT_HEADERS);
      // ✅ सदैव नवीन row — प्रत्येक Attendance certificate ला स्वतंत्र serial नंबर
      var rowToWrite = 0;
      var atSerial = getNextSerial(sh);
      var row = [istTimestamp_(),
        atSerial,d.stxt1,d.firstName,d.gender,d.dob,
        d.iyatta,d.tukdi,d.acYear,d.atDate,d.purpose,
        d.totalDays,d.presentDays,d.pct,d.fromDate,d.toDate,d.remarks];
      result = writeRow(sh, rowToWrite, row);
      result.serial = atSerial;
      result.verifySig = qrVerifySig_("AT", String(atSerial));
      try {
        var atPush = notifyCertIssued_("AT", d, atSerial);
        if (atPush) result.extra = { certPush: atPush };
      } catch (eAtPush) {}
    } else if (action === "saveAttendance") {
      result = doSaveAttendance(d);
    } else if (action === "saveNotice") {
      result = doSaveNotice(d);
    } else if (action === "saveDiary") {
      result = doSaveDiary(d);
    } else if (action === "saveScholarship") {
      result = doSaveScholarship(d);
    } else if (action === "saveTransport") {
      result = doSaveTransport(d);
    } else if (action === "saveFees") {
      result = doSaveFees(d);
    } else if (action === "saveStudentContact") {
      result = doSaveStudentContact(d);
    } else if (action === "updateClassDivision") {
      result = doUpdateClassDivision(d);
    } else if (action === "bulkChangeDivision") {
      result = doBulkChangeDivision(d);
    } else if (action === "sendPendingAttendancePush") {
      result = doSendPendingAttendancePush(d);
    } else if (action === "saveCertPushConfig") {
      result = doSaveCertPushConfig(d);
    } else if (action === "saveAppUpdateConfig") {
      result = doSaveAppUpdateConfig(d);
    } else if (action === "revokeRegisteredDevice") {
      result = doRevokeRegisteredDevice(d);
    } else if (action === "requestRegNoChange") {
      result = doRequestRegNoChange(d);
    } else if (action === "reviewRegNoChange") {
      result = doReviewRegNoChange(d);
    } else if (action === "rollbackRegNoChange") {
      result = doRollbackRegNoChange(d);
    } else if (action === "cleanOrphanRecords") {
      result = doCleanOrphanRecords(d);
    } else if (action === "mergeDuplicateStudents") {
      result = doMergeDuplicateStudents(d);
    } else if (action === "fixLcStatusMismatch") {
      result = doFixLcStatusMismatch(d);
    } else if (action === "standardizeStudentDates") {
      result = doStandardizeStudentDates(d);
    } else if (action === "cleanStudentTextFields") {
      result = doCleanStudentTextFields(d);
    } else if (action === "autofillDobWords") {
      result = doAutofillDobWords(d);
    } else if (action === "rollbackRepairSnapshot") {
      result = doRollbackRepairSnapshot(d);
    } else if (action === "archiveOldRequests") {
      result = doArchiveOldRequests(d);
    } else if (action === "cleanUnusedSheetFormatting") {
      result = doCleanUnusedSheetFormatting(d);
    } else if (action === "saveTotalFee") {
      result = doSaveTotalFee(d);
    } else if (action === "saveClassFees") {
      result = doSaveClassFees(d);
    } else if (action === "saveFeeConcession") {
      result = doSaveFeeConcession(d);
    } else if (action === "adjustFeeEntry") {
      result = doAdjustFeeEntry(d);
    } else if (action === "setStudentStatus") {
      result = doSetStudentStatus(d);
    } else if (action === "saveHoliday") {
      result = doSaveHoliday(d);
    } else if (action === "deleteHoliday") {
      result = doDeleteHoliday(d);
    } else if (action === "voidCertificate") {
      result = doVoidCertificate(d);
    } else if (action === "saveAttendanceLockConfig") {
      result = doSaveAttendanceLockConfig(d);
    } else if (action === "saveAbsenceFollowup") {
      result = doSaveAbsenceFollowup(d);
    } else if (action === "saveMonthlyArchiveConfig") {
      result = doSaveMonthlyArchiveConfig(d);
    } else if (action === "runMonthlyArchiveNow") {
      result = doRunMonthlyArchiveNow(d);
    } else if (action === "startNewYear") {
      result = doStartNewYear(d);
    } else if (action === "archiveYear") {
      result = doArchiveYear(d);
    } else if (action === "backupArchiveFile") {
      result = doBackupArchiveFile(d);
    } else if (action === "rebuildFeesSummary") {
      result = doRebuildFeesSummary(d);
    } else if (action === "shrinkSheets") {
      result = doShrinkSheets(d);
    } else if (action === "saveEarlyLeave") {
      result = doSaveEarlyLeave(d);
    } else if (action === "markEarlyLeaveOut") {
      result = doMarkEarlyLeaveOut(d);
    } else if (action === "archivePassedOut") {
      result = doArchivePassedOut(d);
    } else if (action === "restorePassedOut") {
      result = doRestorePassedOut(d);
    } else if (action === "renumberRolls") {
      result = doRenumberRolls(d);
    } else if (action === "archiveLogNow") {
      result = doArchiveLogNow(d);
    } else if (action === "promoteStudents") {
      result = doPromoteStudents(d);
    } else if (action === "undoPromotion") {
      result = doUndoPromotion(d);
    } else if (action === "runBackup") {
      result = doRunBackup(d);
    } else if (action === "setBackupSchedule") {
      result = doSetBackupSchedule(d);
    } else if (action === "provisionStaffUsers") {
      result = doProvisionStaffUsersApi(d);
    } else if (action === "enableAuthEnforcement") {
      result = doEnableAuthEnforcementApi(d);
    } else if (action === "disableAuthEnforcement") {
      result = doDisableAuthEnforcementApi(d);
    } else if (action === "hashAllPasswords") {
      result = doHashAllPasswordsApi(d);
    } else if (action === "revokeAllSessions") {
      result = doRevokeAllSessionsApi(d);
    } else if (action === "clearServerCaches") {
      result = doClearServerCaches(d);
    } else if (action === "instantSyncNow") {
      result = doInstantSyncNow(d);
    } else if (action === "runHealthAutoFix") {
      result = doRunHealthAutoFix(d);
    } else if (action === "setAutoWarmTrigger") {
      result = doSetAutoWarmTrigger(d);
    } else if (action === "setLogBufferMode") {
      result = doSetLogBufferMode(d);
    } else if (action === "scanRepairSheetHealth") {
      result = doScanAndRepairSheetHealth(d);
    } else if (action === "setWeeklyHealthTrigger") {
      result = doSetWeeklyHealthTrigger(d);
    } else if (action === "fixSheetSchema") {
      result = doFixSheetSchema(d);
    } else if (action === "autofillFullNameEng") {
      result = doAutofillFullNameEng(d);
    } else if (action === "restoreDeletedRecord") {
      result = doRestoreDeletedRecord(d);
    } else if (action === "archiveOrphanDrivePhotos") {
      result = doArchiveOrphanDrivePhotos(d);
    } else if (action === "trimOldLogs90d") {
      result = doTrimOldLogs90d(d);
    } else if (action === "cleanStudentPhones") {
      result = doCleanStudentPhones(d);
    } else if (action === "updateStudentEngName") {
      result = doUpdateStudentEngName(d);
    } else if (action === "bulkImportStudents") {
      result = doBulkImportStudents(d);
    } else {
      return wrap(cb, {status:"error", message:"Unknown action: "+action});
    }
    if (result && result.status === "error") return wrap(cb, result);
    if (result && result.auditChanges) { auditApply_(d, action, result.auditChanges); }   // V19.61: Audit अपयशाने Save अडत नाही (auditApply_ अपवाद फेकत नाही)
    // Students sheet बदलणाऱ्या संरचनात्मक कृतींनंतर Roster Cache रद्द करा (फोटो/संपर्क यासाठी फक्त class patch होतो — Cache Storm नाही)
    if (action === "save" || action === "update" || action === "upsert" || action === "updateClassDivision" ||
        action === "bulkChangeDivision" ||
        action === "promoteStudents" || action === "undoPromotion" ||
        action === "archivePassedOut" || action === "restorePassedOut" ||
        (action === "renumberRolls" && String(d.dryRun || "0") !== "1" && String(d.dryRun || "") !== "true") ||
        action === "bulkImportStudents" || action === "setStudentStatus" ||
        action === "issueLcFromRequest" || action === "save_lc" || action === "upsert_lc" ||
        action === "reviseLcSameSerial" || action === "reviewLeftStudent" || action === "reactivateLeftStudent" ||
        action === "updateStudentEngName" ||
        (action === "autofillFullNameEng" && !(result && result.extra && result.extra.dryRun)) ||
        (action === "restoreDeletedRecord" && String(d.type || "Students") === "Students") ||
        (action === "cleanStudentPhones" && String(d.dryRun || "0") !== "1" && String(d.dryRun || "") !== "true") ||
        (action === "scanRepairSheetHealth" && (String(d.fix || "") === "1" || String(d.fix || "") === "true")) ||
        action === "reviewRegNoChange" || action === "rollbackRegNoChange" ||
        action === "mergeDuplicateStudents" || action === "fixLcStatusMismatch" ||
        action === "standardizeStudentDates" || action === "cleanStudentTextFields" ||
        action === "autofillDobWords" || action === "rollbackRepairSnapshot") {
      invalidateRosterCache_();
    }
    if (action === "fixSheetSchema" || action === "setAutoWarmTrigger" || action === "setWeeklyHealthTrigger" ||
        action === "runHealthAutoFix" || action === "scanRepairSheetHealth" || action === "trimOldLogs90d") {
      try { CacheService.getScriptCache().remove("health_alerts_" + SERVER_VERSION); } catch (eHaC) {}
    }
    if (action === "save_lc" || action === "update_lc" || action === "upsert_lc" ||
        action === "saveLcRequest" || action === "reviewLcRequest" || action === "issueLcFromRequest" ||
        action === "reviseLcSameSerial" || action === "requestLeftStudent" || action === "reviewLeftStudent" ||
        action === "reactivateLeftStudent" || action === "acknowledgeLeftStudent" ||
        action === "save_bf" || action === "upsert_bf" ||
        action === "save_at" || action === "upsert_at" ||
        action === "saveClassFees" || action === "saveFeeConcession" || action === "adjustFeeEntry" ||
        action === "setStudentStatus" || action === "saveHoliday" || action === "deleteHoliday" ||
        action === "voidCertificate" || action === "reviewRegNoChange" ||
        action === "rollbackRegNoChange" || action === "mergeDuplicateStudents" ||
        action === "fixLcStatusMismatch" || action === "rollbackRepairSnapshot" ||
        action === "bulkChangeDivision") {
      invalidateDashCache_();
    }
    logAudit(d.auditUser || d.requesterUser, d.auditRole || d.requesterRole, action, result.serial || d.regNo || d.stxt1 || result.ref || "");
    var okResp = {status:"ok", rowIndex:result.rowIndex||0, action:action, mode:result.mode||"ok", serial:result.serial||"", count:result.count||0,
      verifySig: result.verifySig || "",
      message: (result && result.message) ? result.message : "",
      editVer: (result && result.extra && result.extra.editVer) ? result.extra.editVer : 0,
      attVer: (result && result.extra && result.extra.attVer) ? result.extra.attVer : 0,
      oldIyatta:result.oldIyatta||"", oldTukdi:result.oldTukdi||"",
      oldTotalFee:result.oldTotalFee||0, newTotalFee:result.newTotalFee||0,
      request: (result && result.extra && result.extra.request) ? result.extra.request : (result && result.request ? result.request : null),
      extra: result.extra || null};
    if (reqKey) { try { CacheService.getScriptCache().put(reqKey, JSON.stringify(okResp), 21600); } catch (eRq2) {} }
    return wrap(cb, okResp);
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ===== AUDIT LOG (V19.8) — कोणत्या User ने कधी काय Save केले =====
// =====================================================================
// ===== V19.48 (टप्पा 6) — मासिक Log: Log_YYYY_MM (भारतीय वेळेनुसार महिना; लहान Sheet) =====
// जुनी एकच "Log" व "Log_Archive" एकदाच Log_YYYY_MM मध्ये स्थलांतरित (doMigrateLogs, फक्त Super). स्थलांतरापूर्वी वाचणारे भाग जुनी "Log" सुद्धा पाहतात.
// =====================================================================
var LOG_HEADERS = ["Timestamp","User","Role","Action","Reference"];
function logMonthKey_(d) { return Utilities.formatDate(d || new Date(), "Asia/Kolkata", "yyyy_MM"); }
function logPrevKey_(key) {
  var m = /^(\d{4})_(\d{2})$/.exec(key), y = parseInt(m[1], 10), mo = parseInt(m[2], 10) - 1;
  if (mo < 1) { y--; mo = 12; }
  return y + "_" + ("0" + mo).slice(-2);
}
function logMigrated_() { return PropertiesService.getScriptProperties().getProperty("LOG_MIGRATED") === "1"; }
var LOG_SKIP_ACTIONS = { ping:1, getAll:1, getStats:1, getDashboardStats:1, getAttendance:1, getAttendanceOverview:1, getAttendanceAnalytics:1, getStudentHistory:1, getStudentAudit:1, getMonthlyArchiveConfig:1, getMonthlyBackupData:1, getSheetCapacity:1, getSheetSizes:1, getSystemDiagnostics:1, getHealthScorecard:1, instantSyncNow:1, getTeacherBootBundle:1 };
var LOG_BUF_KEY = "LOG_BUF_V1";
var LOG_BUF_MAX_ROWS = 10;
var LOG_BUF_MAX_MS = 10 * 60 * 1000;
var LOG_IMMEDIATE_ACTIONS = { save_lc:1, update_lc:1, upsert_lc:1, issueLcFromRequest:1, reviseLcSameSerial:1, requestLeftStudent:1, reviewLeftStudent:1, reactivateLeftStudent:1, save_bf:1, upsert_bf:1, save_at:1, upsert_at:1, voidCertificate:1, promoteStudents:1, undoPromotion:1, startNewYear:1, archiveYear:1, runMonthlyArchiveNow:1, setStudentStatus:1, adjustFeeEntry:1, saveMonthlyArchiveConfig:1, bulkImportStudents:1, bulkChangeDivision:1, sendPendingAttendancePush:1, saveCertPushConfig:1, saveAppUpdateConfig:1, revokeRegisteredDevice:1 };
function isLogInstantMode_() {
  try { return PropertiesService.getScriptProperties().getProperty("LOG_INSTANT_MODE") === "1"; } catch (e) { return false; }
}
function getLogBufferObj_() {
  try {
    var raw = CacheService.getScriptCache().get(LOG_BUF_KEY);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.rows)) return parsed;
  } catch (e) {}
  return null;
}
function getBufferedLogStatus_() {
  var buf = getLogBufferObj_();
  var cnt = (buf && buf.rows) ? buf.rows.length : 0;
  var ageSec = (cnt > 0 && buf.ts) ? Math.max(0, Math.round((Date.now() - buf.ts) / 1000)) : 0;
  return {
    mode: isLogInstantMode_() ? "instant" : "buffered",
    instantMode: isLogInstantMode_(),
    bufferedCount: cnt,
    oldestAgeSec: ageSec
  };
}
function getBufferedLogRowsForKey_(key) {
  var buf = getLogBufferObj_();
  if (!buf || !buf.rows || !buf.rows.length) return [];
  var ymDash = String(key || "").replace("_", "-");
  return buf.rows.filter(function(r) {
    var mk = String((r && r[5]) || "");
    if (mk) return mk === key;
    var ts = String((r && r[0]) || "");
    return !ymDash || ts.indexOf(ymDash) === 0 || key === logMonthKey_(new Date());
  }).map(function(r) { return [r[0], r[1], r[2], r[3], r[4]]; });
}
function flushBufferedLogs_(waitLong) {
  var cache = CacheService.getScriptCache();
  var buf = getLogBufferObj_();
  if (!buf || !buf.rows || !buf.rows.length) return { flushed: 0, remaining: 0 };
  var lock = LockService.getScriptLock();
  var got = false;
  try { got = lock.tryLock(waitLong ? 8000 : 1200); } catch (eL) { got = false; }
  if (!got) return { flushed: 0, remaining: buf.rows.length, busy: true };
  try {
    buf = getLogBufferObj_();
    if (!buf || !buf.rows || !buf.rows.length) return { flushed: 0, remaining: 0 };
    var byMonth = {};
    var curKey = logMonthKey_(new Date());
    buf.rows.forEach(function(r) {
      var mk = (r[5] && /^\d{4}_\d{2}$/.test(r[5])) ? r[5] : curKey;
      (byMonth[mk] = byMonth[mk] || []).push([r[0], r[1], r[2], r[3], r[4]]);
    });
    var written = 0;
    Object.keys(byMonth).forEach(function(mk) {
      var sh = logSheet_(mk, true);
      var rows = byMonth[mk];
      var last = sh.getLastRow();
      ensureRows_(sh, last + rows.length);
      sh.getRange(last + 1, 1, rows.length, 5).setValues(rows);
      written += rows.length;
    });
    cache.remove(LOG_BUF_KEY);
    return { flushed: written, remaining: 0 };
  } catch (e) {
    return { flushed: 0, remaining: (buf && buf.rows) ? buf.rows.length : 0, error: e.toString() };
  } finally {
    if (got) try { lock.releaseLock(); } catch (eR) {}
  }
}
function logSheet_(key, create) {
  var ss = sgsActiveSs_(), name = "Log_" + key, sh = ss.getSheetByName(name);
  if (sh) return sh;
  if (!create) return monthlyArchSheet_(name);
  try {
    sh = ss.insertSheet(name);
    trimNewSheet_(sh, LOG_HEADERS.length);
    sh.appendRow(LOG_HEADERS);
    try { sh.setFrozenRows(1); } catch (eF) {}
  } catch (eIns) {
    sh = ss.getSheetByName(name);   // एकाच वेळी दुसऱ्या विनंतीने बनवली असू शकते
    if (!sh) throw eIns;
  }
  return sh;
}
function logAudit(user, role, action, refInfo) {
  try {
    var act = String(action || "").trim();
    if (LOG_SKIP_ACTIONS[act]) return;
    var now = new Date();
    var mKey = logMonthKey_(now);
    var entry = [istTimestamp_(), user || "unknown", role || "", act, refInfo || "", mKey];
    if (isLogInstantMode_() || LOG_IMMEDIATE_ACTIONS[act]) {
      // आधी बफरमध्ये काही शिल्लक असल्यास तेही एकत्र लिहा म्हणजे क्रम अबाधित राहील
      var cache0 = CacheService.getScriptCache();
      var prev = getLogBufferObj_();
      if (prev && prev.rows && prev.rows.length) {
        prev.rows.push(entry);
        cache0.put(LOG_BUF_KEY, JSON.stringify(prev), 3600);
        flushBufferedLogs_(false);
        return;
      }
      var sh = logSheet_(mKey, true);
      sh.appendRow([entry[0], entry[1], entry[2], entry[3], entry[4]]);
      return;
    }
    var cache = CacheService.getScriptCache();
    var buf = getLogBufferObj_() || { ts: now.getTime(), rows: [] };
    if (!buf.ts) buf.ts = now.getTime();
    buf.rows.push(entry);
    cache.put(LOG_BUF_KEY, JSON.stringify(buf), 3600);
    if (buf.rows.length >= LOG_BUF_MAX_ROWS || (now.getTime() - buf.ts) >= LOG_BUF_MAX_MS) {
      flushBufferedLogs_(false);
    }
  } catch(e) {
    // Logging failure should never block the main save operation
  }
}
// त्या महिन्याच्या Sheet ची शेवटची maxRows ओळी (५ स्तंभ) + Cache मधील प्रलंबित लॉग (रिअल-टाइम दिसण्यासाठी)
function logTailRows_(key, maxRows) {
  var sh = logSheet_(key, false);
  var out = [];
  if (sh && sh.getLastRow() >= 2) {
    var last = sh.getLastRow(), n = Math.min(last - 1, maxRows || 50000);
    out = sh.getRange(last - n + 1, 1, n, 5).getValues();
  }
  var pending = getBufferedLogRowsForKey_(key);
  if (pending.length) {
    out = out.concat(pending);
    if (maxRows && out.length > maxRows) out = out.slice(out.length - maxRows);
  }
  return out;
}
// स्थलांतरापूर्वी जुनी एकच "Log" (फक्त शेवटच्या maxRows ओळी); स्थलांतरानंतर रिकामी
function logLegacyTail_(maxRows) {
  if (logMigrated_()) return [];
  var sh = sgsActiveSs_().getSheetByName("Log");
  if (!sh || sh.getLastRow() < 2) return [];
  var last = sh.getLastRow(), n = Math.min(last - 1, maxRows || 5000);
  return sh.getRange(last - n + 1, 1, n, 5).getValues();
}
// एका महिन्यासाठी: (स्थलांतरापूर्वी जुनी Log) + त्या महिन्याची Sheet — जुने आधी, नवे मागून
function logRowsForMonth_(key, maxRows) { return logLegacyTail_(maxRows).concat(logTailRows_(key, maxRows)); }

// ===== DASHBOARD LIVE STATS (V19.8 + CacheService) =====
var _sheetTzCache = null;
function sheetTz_() {
  if (_sheetTzCache) return _sheetTzCache;
  try { _sheetTzCache = sgsActiveSs_().getSpreadsheetTimeZone() || "Asia/Kolkata"; }
  catch (e) { _sheetTzCache = "Asia/Kolkata"; }
  return _sheetTzCache;
}
function istTodayIso_() { return Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd"); }
function istTimestamp_() { return Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss"); }

function parseSheetIso_(v) {
  if (!v) return "";
  if (Object.prototype.toString.call(v) === "[object Date]") {
    return isNaN(v.getTime()) ? "" : Utilities.formatDate(v, sheetTz_(), "yyyy-MM-dd");
  }
  var s = String(v).trim().replace(/^'+/, "");
  if (typeof marathiDigitsToAscii_ === "function") s = marathiDigitsToAscii_(s);
  if (!s) return "";
  var makeValidIso_ = function(y, m, d) {
    if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return "";
    var dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== (m - 1) || dt.getDate() !== d) return "";
    return y + "-" + ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2);
  };
  var isoM = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:$|[\sT])/.exec(s);
  if (isoM) {
    return makeValidIso_(parseInt(isoM[1], 10), parseInt(isoM[2], 10), parseInt(isoM[3], 10));
  }
  var dmyM = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/.exec(s);
  if (dmyM) {
    var p1 = parseInt(dmyM[1], 10), p2 = parseInt(dmyM[2], 10), yr = parseInt(dmyM[3], 10);
    if (yr < 100) yr += (yr >= 50 ? 1900 : 2000);
    var day = p1, mon = p2;
    if (p2 > 12 && p1 <= 12) { day = p2; mon = p1; }
    return makeValidIso_(yr, mon, day);
  }
  var fallback = new Date(s);
  return isNaN(fallback.getTime()) ? "" : Utilities.formatDate(fallback, sheetTz_(), "yyyy-MM-dd");
}

function resolveCertDateIso_(tsVal, issueVal) {
  return parseSheetIso_(issueVal) || parseSheetIso_(tsVal);
}

function parseSheetDate_(v) {
  var iso = parseSheetIso_(v);
  if (!iso) return null;
  var p = iso.split("-");
  return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
}

function classifyGender_(g) {
  var s = (g || "").toString().trim().toLowerCase();
  if (!s) return "";
  if (s === "female" || s === "f" || s === "girl" || s === "girls" ||
      s.indexOf("मुलगी") !== -1 || s.indexOf("मुली") !== -1 ||
      s.indexOf("स्त्री") !== -1 || s.indexOf("कुमारी") !== -1 || s.indexOf("महिला") !== -1) {
    return "Female";
  }
  if (s === "male" || s === "m" || s === "boy" || s === "boys" ||
      s.indexOf("मुलगा") !== -1 || s.indexOf("मुले") !== -1 ||
      s.indexOf("पुरुष") !== -1 || s.indexOf("कुमार") !== -1) {
    return "Male";
  }
  return "";
}

function computeDashboardStatsInternal_(nocache) {
  var todayStr = istTodayIso_();
  var monthKey = todayStr.slice(0, 7);
  var statsKey = "dashstats_v4_" + rosterVer_() + "_" + dashVer_() + "_" + todayStr;
  if (!nocache) {
    var hit = cacheGetBig_(statsKey);
    if (hit) return hit;
  }
  var ss = sgsActiveSs_();

  var stSh = ss.getSheetByName("Students");
  var stStatusMap = getStudentStatusMap_();
  var totalStudents = 0;
  var leftStudentsCount = 0;
  var totalBoys = 0;
  var totalGirls = 0;
  var classCounts = {};
  if (stSh && stSh.getLastRow() > 1) {
    var stRows = stSh.getRange(2, 1, stSh.getLastRow()-1, 13).getValues();
    for (var i=0;i<stRows.length;i++) {
      if (!stRows[i][2] && !stRows[i][10]) continue;
      var stRegKey = (stRows[i][2] || "").toString().trim().toLowerCase();
      if (stRegKey && stStatusMap[stRegKey] && stStatusMap[stRegKey].status === "LEFT") {
        leftStudentsCount++;
        continue;
      }
      totalStudents++;
      var gKind = classifyGender_(stRows[i][12]);
      if (gKind === "Male") totalBoys++;
      else if (gKind === "Female") totalGirls++;
      var cls = (stRows[i][6]||"").toString().trim();
      if (cls) classCounts[cls] = (classCounts[cls]||0) + 1;
    }
  }

  function countTodayAndMonth(sheetName, issueDateCol1Based) {
    var sh = ss.getSheetByName(sheetName);
    var today = 0, month = 0;
    if (sh && sh.getLastRow() > 1) {
      var colsToRead = Math.min(sh.getLastColumn() || 1, issueDateCol1Based || 1);
      var rows = sh.getRange(2, 1, sh.getLastRow()-1, colsToRead).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (!r[0] && !r[1] && !r[2]) continue;
        var issueVal = (issueDateCol1Based && colsToRead >= issueDateCol1Based) ? r[issueDateCol1Based - 1] : null;
        var dKey = resolveCertDateIso_(r[0], issueVal);
        if (!dKey) continue;
        if (dKey === todayStr) today++;
        if (dKey.slice(0, 7) === monthKey) month++;
      }
    }
    return {today:today, month:month};
  }

  var lcCounts = countTodayAndMonth("LC", 19);
  var bfCounts = countTodayAndMonth("Bonafide", 13);
  var atCounts = countTodayAndMonth("Attendance", 10);
  var monthCerts = lcCounts.month + bfCounts.month + atCounts.month;
  var lcReqSummary = countLcRequestStats_("", "");

  var out = {
    status:"ok",
    totalStudents: totalStudents,
    leftStudentsCount: leftStudentsCount,
    totalBoys: totalBoys,
    totalGirls: totalGirls,
    todayLC: lcCounts.today,
    todayBF: bfCounts.today,
    monthLC: lcCounts.month,
    monthBF: bfCounts.month,
    monthAT: atCounts.month,
    monthCerts: monthCerts,
    pendingLcRequestsCount: lcReqSummary.pending,
    approvedLcRequestsCount: lcReqSummary.approved,
    classCounts: classCounts
  };
  cachePutBig_(statsKey, out, 300);
  return out;
}

function doGetDashboardStats(p, cb) {
  try {
    return wrap(cb, computeDashboardStatsInternal_(p.nocache === "1"));
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ===== LC/BF/AT HISTORY FOR ONE STUDENT (V19.8) =====
function doGetStudentHistory(p, cb) {
  try {
    var regNo = (p.regNo || "").toString().trim().toLowerCase();
    if (!regNo) return wrap(cb, {status:"error", message:"regNo required"});
    var ss = sgsActiveSs_();
    var out = [];

    var voidMapH = getCertVoidMap_(false);
    function scan(sheetName, type, issueDateIdx, detailFn) {
      var sh = ss.getSheetByName(sheetName);
      if (!sh || sh.getLastRow() < 2) return;
      var rows = sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if ((r[2]||"").toString().trim().toLowerCase() !== regNo) continue;
        var issueVal = (issueDateIdx >= 0 && r.length > issueDateIdx) ? r[issueDateIdx] : null;
        var vInfo = voidMapH[type + "|" + String(r[1] || "").trim()] || null;
        out.push({
          type: type,
          serial: r[1],
          date: resolveCertDateIso_(r[0], issueVal) || fmt(r[0]),
          verifySig: qrVerifySig_(type, r[1]),
          voided: !!(vInfo && vInfo.voided),
          voidReason: (vInfo && vInfo.voided) ? vInfo.reason : "",
          voidedBy: (vInfo && vInfo.voided) ? vInfo.by : "",
          voidedAt: (vInfo && vInfo.voided) ? vInfo.at : "",
          detail: detailFn(r)
        });
      }
    }
    scan("LC", "LC", 18, function(r){ return "LC No: " + (r[17]||"—") + (r[37] ? " • मंजुरी: " + r[37] : ""); });
    scan("Bonafide", "BF", 12, function(r){ return "Purpose: " + (r[13]||"—"); });
    scan("Attendance", "AT", 9, function(r){ return "Purpose: " + (r[10]||"—"); });

    out.sort(function(a,b){ return (a.date < b.date) ? 1 : -1; });
    return wrap(cb, {status:"ok", data: out});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ===== BULK EXPORT — ALL LC/BF/AT (V19.8) =====
function doGetAllCertificates(p, cb) {
  try {
    var ss = sgsActiveSs_();
    var out = [];
    var voidMapA = getCertVoidMap_(false);

    function scan(sheetName, type, issueDateIdx, iyattaIdx, tukdiIdx, detailFn) {
      var sh = ss.getSheetByName(sheetName);
      if (!sh || sh.getLastRow() < 2) return;
      var rows = sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (!r[2] && !r[3]) continue;
        var issueVal = (issueDateIdx >= 0 && r.length > issueDateIdx) ? r[issueDateIdx] : null;
        var vInfo = voidMapA[type + "|" + String(r[1] || "").trim()] || null;
        out.push({
          type: type,
          serial: r[1],
          date: resolveCertDateIso_(r[0], issueVal) || fmt(r[0]),
          regNo: r[2],
          firstName: r[3],
          iyatta: (iyattaIdx >= 0 && r[iyattaIdx]) ? r[iyattaIdx].toString().trim() : "",
          tukdi: (tukdiIdx >= 0 && r[tukdiIdx]) ? r[tukdiIdx].toString().trim() : "",
          verifySig: qrVerifySig_(type, r[1]),
          voided: !!(vInfo && vInfo.voided),
          voidReason: (vInfo && vInfo.voided) ? vInfo.reason : "",
          voidedBy: (vInfo && vInfo.voided) ? vInfo.by : "",
          voidedAt: (vInfo && vInfo.voided) ? vInfo.at : "",
          detail: detailFn(r)
        });
      }
    }
    scan("LC", "LC", 18, 7, -1, function(r){ return "LC No: " + (r[17]||"—") + (r[37] ? " • मंजुरी: " + r[37] : ""); });
    scan("Bonafide", "BF", 12, 6, 7, function(r){ return "Purpose: " + (r[13]||"—"); });
    scan("Attendance", "AT", 9, 6, 7, function(r){ return "Purpose: " + (r[10]||"—"); });

    return wrap(cb, {status:"ok", data: out});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================
// 👥 USER MANAGEMENT PRO (V19.9)
// =====================================================
var USER_HEADERS = ["Username","Password","Role","Label","AssignedClass","Mobile No."];
var DEFAULT_USERS_SEED = [
  ["user_1","Pass@1234","master","Master User",""],
  ["user_2","Pass@1234","deo","DEO User",""],
  ["user_3","Pass@1234","cert","Certificate User",""]
];

function getUsersSheet() {
  var sh = getOrCreateSheet("Users", USER_HEADERS);
  if (sh.getLastRow() < 2) {
    for (var i=0;i<DEFAULT_USERS_SEED.length;i++) sh.appendRow(DEFAULT_USERS_SEED[i]);
  }
  return sh;
}

// =====================================================================
// ===== V19.52 — Password सुरक्षा: hash (HMAC-SHA256 + salt + गुप्त की), Users मधून Password बाहेर न पडणे =====
// डीफॉल्ट (PW_HASHED ≠ 1 व Token सक्ती बंद) असताना वर्तन पूर्वीसारखेच. hashAllPasswords() (Editor मधून) नंतर फक्त hash साठवला जातो;
// जुने साधे Password hash होईपर्यंत चालतात (passwordMatches_ दोन्ही ओळखतो).
// =====================================================================
function pwHashed_() { return PropertiesService.getScriptProperties().getProperty("PW_HASHED") === "1"; }
function isHashedPw_(v) { return /^h1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_=-]+$/.test((v || "").toString()); }
function hashPassword_(plain) {
  var salt = Utilities.getUuid().replace(/[^A-Za-z0-9]/g, "").substring(0, 16);
  return "h1$" + salt + "$" + hmacB64_(salt + "|" + String(plain)).replace(/\./g, "_");
}
function passwordMatches_(stored, given) {
  stored = (stored === null || stored === undefined ? "" : stored).toString();
  given = (given === null || given === undefined ? "" : given).toString();
  if (!stored || !given) return false;
  if (isHashedPw_(stored)) {
    var m = /^h1\$([^$]+)\$(.+)$/.exec(stored);
    return safeEq_(hmacB64_(m[1] + "|" + given).replace(/\./g, "_"), m[2]);
  }
  return safeEq_(stored, given);   // जुना साधा Password (hash होईपर्यंत)
}
// Users मधून Password कधीही बाहेर पाठवायचे नसतील तेव्हा true (hash झाले असेल किंवा Token सक्ती चालू असेल)
function hidePasswordsInApi_() { return pwHashed_() || authEnforced_(); }
function pwPolicyError_(pw) {
  pw = String(pw || "");
  if (!(pwHashed_() || authEnforced_())) return "";   // पूर्वीसारखे — कोणतीही अट नाही
  if (pw.length < 8) return "नवा Password किमान ८ अक्षरी असावा.";
  if (pw === "Pass@1234" || pw === "Super@1234") return "हा डिफॉल्ट Password वापरता येत नाही — वेगळा निवडा.";
  return "";
}

function doGetUsers(p, cb) {
  try {
    if (p._authed && p.requesterRole !== "super") {
      return wrap(cb, {status:"error", message:"User यादी पाहण्याचा अधिकार फक्त Super Master ला आहे."});
    }
    var hide = hidePasswordsInApi_();
    var sh = getUsersSheet();
    ensureCols_(sh, 6);
    var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow()-1, 6).getValues() : [];
    var out = [];
    for (var i=0;i<rows.length;i++) {
      if (!rows[i][0]) continue;
      out.push({ rowIndex:i+2, username:rows[i][0], password: hide ? "" : rows[i][1], hasPassword: !!rows[i][1], role:normRole_(rows[i][2]), label:rows[i][3], assignedClass:rows[i][4]||"", mobile:phoneDigits_(rows[i][5]) })
    }
    return wrap(cb, {status:"ok", data: out, passwordsHidden: hide});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doSaveUser(p, cb) {
  try {
    // फक्त Super Master role असलेल्या logged-in user कडूनच call यायला हवा — frontend कडून व्हॅलिडेशन,
    // तसेच backend मध्येही requesterRole तपासतो
    if (p.requesterRole !== "super") {
      return wrap(cb, {status:"error", message:"User Management अधिकार फक्त Super Master User ला आहे."});
    }
    var sh = getUsersSheet();
    var username = (p.username||"").toString().trim();
    if (!username) return wrap(cb, {status:"error", message:"Username आवश्यक आहे."});
    var roleIn = normRole_(p.role || "cert");
    if (VALID_ROLES.indexOf(roleIn) === -1) {
      return wrap(cb, {status:"error", message:"Role चुकीचा आहे."});
    }
    ensureCols_(sh, 6);
    var rowToWrite = findRowByKey(sh, 1, username);
    // मोबाईल: पाठवला नसेल तर जुना तसाच राहतो; रिकामा पाठवला तर काढला जातो
    var mobile = rowToWrite ? sh.getRange(rowToWrite, 6).getValue() : "";
    if (p.mobile !== undefined) {
      mobile = phoneDigits_(p.mobile);
      if (mobile && (mobile.length < 10 || mobile.length > 12)) return wrap(cb, {status:"error", message:"मोबाईल क्रमांक १० अंकी असावा."});
    }
    var pwIn = (p.password === undefined || p.password === null) ? "" : String(p.password);
    var oldPw = rowToWrite ? sh.getRange(rowToWrite, 2).getValue() : "";
    var pwOut;
    if (hidePasswordsInApi_()) {
      // V19.52: Password रिकामा = जुना कायम (Edit मध्ये बदलायचा नसेल तर). नवा User साठी Password आवश्यक. hash आधीच असेल तर पुन्हा hash नाही.
      if (!pwIn) {
        if (!rowToWrite || !oldPw) return wrap(cb, {status:"error", message:"नवीन User साठी Password आवश्यक आहे."});
        pwOut = oldPw;
      } else if (isHashedPw_(pwIn)) {
        return wrap(cb, {status:"error", message:"Password चुकीच्या स्वरूपात आहे."});
      } else {
        var perr = pwPolicyError_(pwIn);
        if (perr) return wrap(cb, {status:"error", message:perr});
        pwOut = pwHashed_() ? hashPassword_(pwIn) : pwIn;
      }
    } else {
      pwOut = pwIn;   // पूर्वीसारखे (साधे)
    }
    var row = [username, pwOut, roleIn, p.label||username, p.assignedClass||"", mobile];
    var uOld = null;
    if (rowToWrite) { try { uOld = sh.getRange(rowToWrite, 1, 1, 6).getValues()[0]; } catch (eUo) {} }   // V19.61
    if (rowToWrite) {
      sh.getRange(rowToWrite, 1, 1, 6).setValues([row]);
    } else {
      sh.appendRow(row);
    }
    // V19.61: User_Audit — Password/hash कधीही नाही; फक्त "Password बदलला" ही घटना
    var uCh = userChangeList_(uOld, row);
    if (!uOld) uCh.unshift({field: "—", old: "", nw: "नवीन User (Role: " + roleIn + ")"});
    if ((hidePasswordsInApi_() ? !!pwIn : (uOld && String(pwOut) !== String(uOld[1])))) uCh.push({field: "Password", old: "", nw: "बदलला"});
    userAuditApply_(p, uOld ? "saveUser" : "addUser", username, uCh);
    logAudit(p.requesterUser, p.requesterRole, "saveUser", username);
    return wrap(cb, {status:"ok"});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doDeleteUser(p, cb) {
  try {
    if (p.requesterRole !== "super") {
      return wrap(cb, {status:"error", message:"User Management अधिकार फक्त Super Master User ला आहे."});
    }
    var sh = getUsersSheet();
    var username = (p.username||"").toString().trim();
    var rowToWrite = findRowByKey(sh, 1, username);
    if (!rowToWrite) return wrap(cb, {status:"error", message:"User सापडला नाही."});
    var dRow = null; try { dRow = sh.getRange(rowToWrite, 1, 1, 6).getValues()[0]; } catch (eDr) {}   // V19.61
    sh.deleteRow(rowToWrite);
    userAuditApply_(p, "deleteUser", username, [{field: "—", old: dRow ? ("Role: " + auditNorm_(dRow[2]) + ", वर्ग: " + auditNorm_(dRow[4])) : "", nw: "User हटवला"}]);
    logAudit(p.requesterUser, p.requesterRole, "deleteUser", username);
    return wrap(cb, {status:"ok"});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doChangePassword(p, cb) {
  try {
    var rlPw = checkRateLimit_("pw_" + ((p.requesterUser || p.username || "anon").toString().toLowerCase()), 12, 300, "⏳ Password बदलण्याचे खूप प्रयत्न झाले — ५ मिनिटांनी प्रयत्न करा.");
    if (rlPw) return wrap(cb, rlPw);
    var sh = getUsersSheet();
    var username = (p.username||"").toString().trim();
    if (p._authed && p.requesterRole !== "super") username = (p.requesterUser || "").toString().trim(); // स्वतःचाच Password बदलता येतो
    var rowToWrite = findRowByKey(sh, 1, username);
    if (!rowToWrite) return wrap(cb, {status:"error", message:"User सापडला नाही."});
    var current = sh.getRange(rowToWrite, 2).getValue();
    if (!passwordMatches_(current, p.oldPassword)) {   // V19.52: साधा किंवा hash — दोन्ही
      return wrap(cb, {status:"error", message:"जुना Password चुकीचा आहे."});
    }
    var perr = pwPolicyError_(p.newPassword);
    if (perr) return wrap(cb, {status:"error", message:perr});
    sh.getRange(rowToWrite, 2).setValue(pwHashed_() ? hashPassword_(p.newPassword || "") : (p.newPassword || ""));
    userAuditApply_(p, "changePassword", username, [{field: "Password", old: "", nw: "बदलला"}]);   // V19.61: फक्त घटना
    logAudit(username, p.requesterRole, "changePassword", username);
    return wrap(cb, {status:"ok"});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doGetQrVerifySig(p, cb) {
  try {
    var type = (p.type || "ID").toString().trim().toUpperCase();
    var date = (p.date || "").toString().trim();
    var keysRaw = (p.keys || p.serial || p.regNo || "").toString();
    var parts = keysRaw.split(",").map(function(s) { return s.trim(); }).filter(function(s) { return !!s; }).slice(0, 120);
    var map = {};
    parts.forEach(function(k) { map[k] = qrVerifySig_(type, k, date); });
    return wrap(cb, { status: "ok", type: type, sig: parts.length === 1 ? map[parts[0]] : "", sigs: map });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

// =====================================================
// ✅ CERTIFICATE VERIFY PAGE — QR कोड scan केल्यावर उघडणारे पान (V19.68 HMAC-SHA256 Verified)
// =====================================================
function doVerifyPage(p, cb) {
  var type = (p.type||"").toString().toUpperCase();
  var serial = (p.serial||"").toString().trim();
  var recParam = (p.rec || p.receiptNo || "").toString().trim();
  var regParam = (p.regNo||serial||"").toString().trim();
  var dateParam = (p.date||"").toString().trim();
  var sigParam = (p.sig||"").toString().trim();
  var isJson = (p.format || "").toString().toLowerCase() === "json" || !!cb;

  var rlGlobal = checkRateLimit_("verify_global", 120, 60, "⏳ खूप QR पडताळणी विनंत्या आल्या — १ मिनिटांनी प्रयत्न करा.");
  if (rlGlobal) {
    if (isJson) return wrap(cb, rlGlobal);
    return HtmlService.createHtmlOutput("<div style='font-family:sans-serif;max-width:420px;margin:40px auto;padding:24px;border:2px solid #b45309;border-radius:10px;text-align:center;background:#fffbeb'><h3>" + rlGlobal.message + "</h3></div>");
  }

  var signTargetKey = (type === "LC" || type === "BF" || type === "AT") ? serial : (type === "FEERCPT" ? (recParam || regParam) : regParam);
  var sigMatchesDirect = !!(sigParam && signTargetKey && qrVerifySigMatches_(type, signTargetKey, sigParam, dateParam));
  if (!sigMatchesDirect && sigParam && (type === "FEE" || type === "FEERCPT")) {
    if (regParam && qrVerifySigMatches_("FEE", regParam, sigParam, dateParam)) sigMatchesDirect = true;
    else if (recParam && qrVerifySigMatches_("FEERCPT", recParam, sigParam, dateParam)) sigMatchesDirect = true;
  }
  if (sigParam && signTargetKey && !sigMatchesDirect) {
    if (isJson) {
      return wrap(cb, {
        status: "tampered",
        verified: false,
        tampered: true,
        sigVerified: false,
        type: type,
        message: "❌ बनावट किंवा छेडछाड केलेला QR कोड! (HMAC Digital Signature जुळली नाही)"
      });
    }
    var badHtml = "<div style='font-family:sans-serif;max-width:420px;margin:40px auto;padding:24px;border:2px solid #991b1b;border-radius:10px;text-align:center;background:#fef2f2'>"
      + "<div style='font-size:40px'>🚨</div>"
      + "<h2 style='color:#991b1b'>Invalid / Tampered QR Code</h2>"
      + "<p style='color:#7f1d1d'><b>बनावट किंवा छेडछाड केलेला QR कोड!</b><br>या प्रमाणपत्राची HMAC-SHA256 डिजीटल स्वाक्षरी शाळेच्या रेकॉर्डशी जुळत नाही.</p>"
      + "</div>";
    return HtmlService.createHtmlOutput(badHtml);
  }

  var sigVerified = sigMatchesDirect;
  var legacyQr = !sigParam;

  var sheetMap = { LC:"LC", BF:"Bonafide", AT:"Attendance" };
  var sheetName = sheetMap[type];
  var found = null;
  try {
    var ss = sgsActiveSs_();
    if (sheetName && serial) {
      var sh = ss.getSheetByName(sheetName);
      if (sh && sh.getLastRow() > 1) {
        var rows = sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).getValues();
        var issueIdx = type === "LC" ? 18 : (type === "BF" ? 12 : (type === "AT" ? 9 : -1));
        for (var i=0;i<rows.length;i++) {
          if ((rows[i][1]||"").toString().trim() === serial) {
            var issueVal = (issueIdx >= 0 && rows[i].length > issueIdx) ? rows[i][issueIdx] : null;
            found = { serial:String(rows[i][1]||""), regNo:String(rows[i][2]||""), firstName:String(rows[i][3]||""),
              iyatta:String(rows[i][6]||""), date:resolveCertDateIso_(rows[i][0], issueVal) || fmt(rows[i][0]) };
            if (type === "LC" && rows[i].length > 37 && rows[i][37]) {
              found.approvedBy = String(rows[i][37] || "");
              found.approvedRole = String(rows[i][38] || "");
              found.approvedAt = String(rows[i][39] || "");
              found.issuedBy = String(rows[i][40] || "");
            }
            break;
          }
        }
      }
    } else if ((type === "ID" || type === "PROFILE") && regParam) {
      var stSh = ss.getSheetByName("Students");
      if (stSh && stSh.getLastRow() > 1) {
        var rIdx = findRowByKey(stSh, 3, regParam) || findRowByKey(stSh, 4, regParam);
        if (rIdx) {
          var sr = stSh.getRange(rIdx, 1, 1, MAIN_HEADERS.length).getValues()[0];
          found = {
            serial: String(sr[2] || regParam),
            regNo: String(sr[2] || ""),
            studentId: String(sr[3] || ""),
            firstName: String(sr[10] || ""),
            fullNameEng: String(sr[31] || ""),
            iyatta: String(sr[6] || ""),
            tukdi: String(sr[7] || ""),
            dob: fmt(sr[16]),
            acYear: String(sr[1] || ""),
            date: String(sr[1] || currentAcYear_())
          };
        }
      }
    } else if (type === "GATEPASS" && regParam) {
      elEnsureMigrated_();
      var gDate = elDateValid_(dateParam) ? dateParam : todayStr();
      var gSh = getELWeekSheet_(gDate, false);
      if (gSh && gSh.getLastRow() > 1) {
        var gRows = elReadAll_(gSh);
        for (var gi = 0; gi < gRows.length; gi++) {
          var gr = gRows[gi];
          if (fmt(gr[1]) === gDate && (gr[4] || "").toString().trim().toLowerCase() === regParam.toLowerCase()) {
            found = {
              serial: String(p.pass || regParam),
              regNo: String(gr[4] || regParam),
              studentId: String(gr[5] || ""),
              firstName: String(gr[6] || ""),
              iyatta: String(gr[2] || ""),
              tukdi: String(gr[3] || ""),
              date: gDate,
              period: gr[8] || "",
              outStatus: String(gr[11] || "")
            };
            break;
          }
        }
      }
    } else if ((type === "FEE" || type === "FEERCPT") && (regParam || recParam)) {
      feesEnsureMigrated_();
      var yr = normAcYear_(p.acYear);
      var fSh = findYearSheet_("Fees", yr);
      var concMap = getFeeConcessionsMap_(yr);
      var regKey = regParam.toLowerCase();
      var recKey = recParam.toLowerCase();
      if (fSh && fSh.getLastRow() > 1) {
        var colsF = Math.min(13, Math.max(11, fSh.getLastColumn()));
        var rowIdxs = regKey ? findRowsByValue_(fSh, 2, regKey) : [];
        if (!rowIdxs.length && recKey && colsF >= 12) {
          rowIdxs = findRowsByValue_(fSh, 12, recKey);
        }
        var hitRows = readRowsAt_(fSh, rowIdxs, colsF);
        var lastPaid = null, matchedRec = null, openDue = 0;
        for (var fi = 0; fi < hitRows.length; fi++) {
          var fr = hitRows[fi];
          if ((fr[10] || "").toString() === "OPENING") { openDue += parseFloat(fr[9]) || 0; continue; }
          lastPaid = fr;
          if (recKey && String(fr[11] || "").trim().toLowerCase() === recKey) matchedRec = fr;
        }
        var picked = matchedRec || lastPaid;
        if (picked) {
          var pRegKey = String(picked[1] || regParam || "").trim().toLowerCase();
          var clsTotal = getTotalFeeForClass_(picked[4]);
          var concObj = concMap[pRegKey] || null;
          var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
          var yTotal = Math.max(0, (parseFloat(picked[7]) || Math.max(0, clsTotal - concAmt)));
          var yPaid = parseFloat(picked[8]) || 0;
          var yPend = Math.max(0, openDue + yTotal - yPaid);
          var rcptNo = String((picked.length > 11 ? picked[11] : "") || recParam || "").trim();
          found = {
            serial: rcptNo || String(picked[1] || regParam),
            receiptNo: rcptNo,
            regNo: String(picked[1] || regParam),
            studentId: String(picked[2] || ""),
            firstName: String(picked[3] || ""),
            iyatta: String(picked[4] || ""),
            tukdi: String(picked[5] || ""),
            acYear: String(picked[6] || yr),
            classFee: clsTotal,
            concession: concAmt,
            totalFee: yTotal + openDue,
            feePaid: yPaid,
            pendingFee: yPend,
            note: String((picked.length > 12 ? picked[12] : "") || "").trim(),
            date: fmt(picked[0]) || String(picked[0] || "")
          };
        }
      }
    }
  } catch(e) {}

  var isVoided = false;
  if (found && (type === "LC" || type === "BF" || type === "AT")) {
    var vInfoV = getCertVoidMap_(false)[type + "|" + String(found.serial || "").trim()];
    if (vInfoV && vInfoV.voided) {
      isVoided = true;
      found.voided = true;
      found.voidReason = vInfoV.reason || "";
      found.voidedBy = vInfoV.by || "";
      found.voidedAt = vInfoV.at || "";
    } else {
      found.voided = false;
    }
  }

  if (isJson) {
    if (found && isVoided) {
      return wrap(cb, {
        status:"voided",
        verified:false,
        voided:true,
        sigVerified:sigVerified,
        legacyQr:legacyQr,
        tampered:false,
        type:type,
        data:found,
        message:"🚫 हे प्रमाणपत्र शाळेकडून रद्द (VOID / CANCELLED) केलेले आहे!" + (found.voidReason ? (" कारण: " + found.voidReason) : "")
      });
    }
    if (found) return wrap(cb, {status:"ok", verified:true, voided:false, sigVerified:sigVerified, legacyQr:legacyQr, tampered:false, type:type, data:found});
    return wrap(cb, {status:"notfound", verified:false, voided:false, sigVerified:sigVerified, legacyQr:legacyQr, tampered:false, type:type, message:"सदर नोंद आमच्या records मध्ये आढळली नाही."});
  }

  var html;
  if (found && isVoided) {
    html = "<div style='font-family:sans-serif;max-width:420px;margin:40px auto;padding:24px;border:2px solid #b91c1c;border-radius:10px;text-align:center;background:#fef2f2'>"
      + "<div style='font-size:42px'>🚫</div>"
      + "<h2 style='color:#991b1b'>Certificate Cancelled / Voided</h2>"
      + "<p style='color:#7f1d1d;font-weight:bold'>हे प्रमाणपत्र शाळेकडून अधिकृतरीत्या रद्द केलेले आहे (सध्या वैध नाही).</p>"
      + "<p><b>Type:</b> " + type + " &nbsp;|&nbsp; <b>Serial:</b> " + found.serial + "</p>"
      + "<p><b>Reg No:</b> " + found.regNo + " &nbsp;|&nbsp; <b>Name:</b> " + found.firstName + "</p>"
      + (found.voidReason ? "<p style='color:#991b1b'><b>रद्द कारण:</b> " + found.voidReason + "</p>" : "")
      + (found.voidedAt ? "<p style='font-size:12px;color:#7f1d1d'><b>रद्द दिनांक:</b> " + found.voidedAt + (found.voidedBy ? (" (" + found.voidedBy + ")") : "") + "</p>" : "")
      + "<p style='font-size:12px;color:#666;margin-top:16px'>Shri Govindram Seksaria High School, Pachora</p>"
      + "</div>";
  } else if (found) {
    var extraLines = "";
    if (type === "ID" || type === "PROFILE") {
      extraLines = "<p><b>Class:</b> " + (found.iyatta || "") + " " + (found.tukdi || "") + "</p>"
        + (found.studentId ? "<p><b>Student ID:</b> " + found.studentId + "</p>" : "")
        + (found.dob ? "<p><b>DOB:</b> " + found.dob + "</p>" : "");
    } else if (type === "FEE" || type === "FEERCPT") {
      extraLines = "<p><b>Class:</b> " + (found.iyatta || "") + " " + (found.tukdi || "") + " (" + (found.acYear || "") + ")</p>"
        + (found.receiptNo ? "<p><b>Receipt No:</b> " + found.receiptNo + "</p>" : "")
        + (found.concession > 0 ? "<p><b>Concession:</b> ₹" + found.concession + "</p>" : "")
        + "<p><b>Total Payable:</b> ₹" + (found.totalFee || 0) + " | <b>Paid:</b> ₹" + (found.feePaid || 0) + "</p>"
        + "<p><b>Pending:</b> ₹" + (found.pendingFee || 0) + "</p>";
    } else if (type === "GATEPASS") {
      extraLines = "<p><b>Class:</b> " + (found.iyatta || "") + " " + (found.tukdi || "") + " | <b>Period:</b> " + (found.period || "-") + "</p>";
    }
    var sigBadge = sigVerified
      ? "<div style='margin:10px auto;padding:6px 10px;border-radius:6px;background:#dcfce7;color:#166534;font-size:12px;font-weight:bold'>🔐 HMAC-SHA256 डिजीटल स्वाक्षरी प्रमाणित</div>"
      : "<div style='margin:10px auto;padding:6px 10px;border-radius:6px;background:#f1f5f9;color:#475569;font-size:11.5px'>ℹ️ जुना QR कोड (डिजीटल स्वाक्षरीशिवाय)</div>";
    var heading = (type === "ID" || type === "PROFILE") ? "Student ID Verified" : ((type === "FEE" || type === "FEERCPT") ? "Fee Receipt Verified" : (type === "GATEPASS" ? "Gate Pass Verified" : "Certificate Verified"));
    html = "<div style='font-family:sans-serif;max-width:420px;margin:40px auto;padding:24px;border:2px solid #1a7a3a;border-radius:10px;text-align:center;background:#f4fff4'>"
      + "<div style='font-size:40px'>✅</div>"
      + "<h2 style='color:#1a7a3a'>" + heading + "</h2>"
      + sigBadge
      + "<p><b>Type:</b> " + type + "</p>"
      + "<p><b>Serial / Reg No:</b> " + found.serial + "</p>"
      + "<p><b>Reg No:</b> " + found.regNo + "</p>"
      + "<p><b>Name:</b> " + found.firstName + "</p>"
      + extraLines
      + "<p><b>Date / Year:</b> " + found.date + "</p>"
      + "<p style='font-size:12px;color:#666;margin-top:16px'>Shri Govindram Seksaria High School, Pachora</p>"
      + "</div>";
  } else {
    html = "<div style='font-family:sans-serif;max-width:420px;margin:40px auto;padding:24px;border:2px solid #7a1a1a;border-radius:10px;text-align:center;background:#fff4f4'>"
      + "<div style='font-size:40px'>❌</div>"
      + "<h2 style='color:#7a1a1a'>Not Verified</h2>"
      + "<p>सदर Certificate / नोंद आमच्या records मध्ये आढळले नाही.</p>"
      + "</div>";
  }
  return HtmlService.createHtmlOutput(html);
}

// =====================================================
// 📊 ANALYTICS & REPORTING (V19.9)
// =====================================================
function classifyLcReason(remarks) {
  var t = (remarks||"").toString().toLowerCase();
  if (t.indexOf("बदली") !== -1 || t.indexOf("transfer") !== -1) return "Transfer";
  if (t.indexOf("प्रगती") !== -1 || t.indexOf("progress") !== -1) return "Progress";
  return "Other";
}

function doGetAnalyticsData(p, cb) {
  try {
    var anaKey = "analytics_v2_" + rosterVer_() + "_" + dashVer_();
    if (p.nocache !== "1") {
      var hit = cacheGetBig_(anaKey);
      if (hit) return wrap(cb, hit);
    }
    var ss = sgsActiveSs_();
    var admissionsByYear = {};
    var genderCounts = {};
    var religionCounts = {};
    var casteCounts = {};
    var lcReasonCounts = { Transfer:0, Progress:0, Other:0 };

    var stSh = ss.getSheetByName("Students");
    if (stSh && stSh.getLastRow() > 1) {
      var rows = stSh.getRange(2, 1, stSh.getLastRow()-1, 26).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (!r[2] && !r[10]) continue;
        var admDate = r[22];
        if (admDate) {
          var yr = (admDate instanceof Date) ? admDate.getFullYear() : new Date(admDate).getFullYear();
          if (!isNaN(yr)) admissionsByYear[yr] = (admissionsByYear[yr]||0) + 1;
        }
        var gender = (r[12]||"Unknown").toString().trim() || "Unknown";
        genderCounts[gender] = (genderCounts[gender]||0) + 1;
        var religion = (r[13]||"Unknown").toString().trim();
        if (religion) religionCounts[religion] = (religionCounts[religion]||0) + 1;
        var caste = (r[14]||"Unknown").toString().trim();
        if (caste) casteCounts[caste] = (casteCounts[caste]||0) + 1;
      }
    }

    var lcSh = ss.getSheetByName("LC");
    if (lcSh && lcSh.getLastRow() > 1) {
      var lcRows = lcSh.getRange(2, 1, lcSh.getLastRow()-1, 24).getValues();
      for (var j=0;j<lcRows.length;j++) {
        if (!lcRows[j][2]) continue;
        var reason = classifyLcReason(lcRows[j][23]);
        lcReasonCounts[reason] = (lcReasonCounts[reason]||0) + 1;
      }
    }

    var out = {
      status:"ok",
      admissionsByYear: admissionsByYear,
      genderCounts: genderCounts,
      religionCounts: religionCounts,
      casteCounts: casteCounts,
      lcReasonCounts: lcReasonCounts
    };
    cachePutBig_(anaKey, out, 900);
    return wrap(cb, out);
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================
// 👩‍🏫 CLASS TEACHER MODULE (V19.32)
// =====================================================
function ckey(iyatta, tukdi) {
  return (iyatta||"").toString().trim() + "|" + (tukdi||"").toString().trim();
}
function todayStr() { return istTodayIso_(); }
function safeParseJson(s) {
  try { return JSON.parse(s || "[]"); } catch(e) { return []; }
}

// ----- Attendance (Daily register — only absentees are stored) -----
// V19.35: महिन्यानुसार स्वतंत्र Sheet (Attendance_YYYY_MM) — प्रत्येक Save फक्त त्या महिन्याची छोटी Sheet वाचते/लिहिते
var ATT_SHEET_PREFIX = "Attendance_";
var ATT_LEGACY_SHEET = "DailyAttendance";
var ATT_SHEET_RE = /^Attendance_(\d{4})_(\d{2})$/;
var ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function attMonthSheetName_(dateStr) {
  var m = ISO_DATE_RE.exec((dateStr || "").toString().trim());
  return m ? (ATT_SHEET_PREFIX + m[1] + "_" + m[2]) : null;
}

function getAttMonthSheet_(name) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName(name);
  if (sh) return sh;
  var archivedSh = monthlyArchSheet_(name);
  if (archivedSh) return archivedSh;
  sh = ss.insertSheet(name);
  trimNewSheet_(sh, DAILY_ATT_HEADERS.length);
  sh.appendRow(DAILY_ATT_HEADERS);
  sh.getRange("B:B").setNumberFormat("@"); // Date कॉलम plain text — Sheets ने तारीख बदलू नये
  sh.setFrozenRows(1);
  return sh;
}

// दिलेल्या तारीख-मर्यादेतील महिन्यांच्या Sheets (+ अजून Migrate न झालेली जुनी DailyAttendance, असल्यास)
function attMonthSheets_(fromDate, toDate) {
  var ss = sgsActiveSs_();
  var fromKey = ISO_DATE_RE.test(fromDate || "") ? fromDate.slice(0, 7).replace("-", "_") : "";
  var toKey = ISO_DATE_RE.test(toDate || "") ? toDate.slice(0, 7).replace("-", "_") : "";
  var out = [];
  ss.getSheets().forEach(function(sh) {
    var m = ATT_SHEET_RE.exec(sh.getName());
    if (!m) return;
    var k = m[1] + "_" + m[2];
    if (fromKey && k < fromKey) return;
    if (toKey && k > toKey) return;
    out.push(sh);
  });
  var legacy = ss.getSheetByName(ATT_LEGACY_SHEET);
  if (legacy) out.push(legacy);
  return out;
}

function readAttendanceRows_(fromDate, toDate) {
  var rows = [];
  attSheetsForRead_(fromDate, toDate).forEach(function(sh) {   // V19.53: Archive झालेल्या महिन्यांसह (फक्त वाचन)
    var last = sh.getLastRow();
    if (last > 1) rows = rows.concat(sh.getRange(2, 1, last - 1, 9).getValues());
  });
  return rows;
}

// जुनी DailyAttendance → महिनावार Sheets (एकदाच). Lock धरूनच call करा.
function migrateLegacyAttendance_() {
  var props = PropertiesService.getScriptProperties();
  var ss = sgsActiveSs_();
  var old = ss.getSheetByName(ATT_LEGACY_SHEET);
  if (!old) { props.setProperty("ATT_MIGRATED", "1"); return {moved: 0, unparsed: 0}; }
  var last = old.getLastRow();
  var groups = {}, unparsed = [], moved = 0;
  if (last > 1) {
    var vals = old.getRange(2, 1, last - 1, 9).getValues();
    vals.forEach(function(r) {
      if (!r[1] && !r[4] && !r[6]) return;
      var ds = fmt(r[1]);
      var nm = attMonthSheetName_(ds);
      r[1] = ds;
      if (!nm) { unparsed.push(r); return; }
      (groups[nm] = groups[nm] || []).push(r);
    });
  }
  Object.keys(groups).forEach(function(nm) {
    var sh = getAttMonthSheet_(nm);
    var rows = groups[nm];
    ensureRows_(sh, sh.getLastRow() + rows.length);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 9).setValues(rows);
    moved += rows.length;
  });
  if (unparsed.length) {
    var up = ss.getSheetByName("DailyAttendance_Unparsed");
    if (!up) { up = ss.insertSheet("DailyAttendance_Unparsed"); trimNewSheet_(up, 9); }
    if (up.getLastRow() === 0) up.appendRow(DAILY_ATT_HEADERS);
    ensureRows_(up, up.getLastRow() + unparsed.length);
    up.getRange(up.getLastRow() + 1, 1, unparsed.length, 9).setValues(unparsed);
  }
  var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm");
  old.setName("DailyAttendance_OLD_" + stamp);
  props.setProperty("ATT_MIGRATED", "1");
  return {moved: moved, unparsed: unparsed.length};
}

// Apps Script Editor मधून एकदा manually Run करता येते (Save वेळी हे आपोआपही होते)
function migrateDailyAttendanceToMonthly() {
  var lock = LockService.getScriptLock();
  lockWaitTimed_(lock, 30000);
  try {
    var res = migrateLegacyAttendance_();
    Logger.log("Migrated: " + JSON.stringify(res));
    return res;
  } finally { lock.releaseLock(); }
}

function doSaveAttendance(d) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var iyatta = (d.iyatta||"").toString().trim();
    var tukdi = (d.tukdi||"").toString().trim();
    var date = (d.date||todayStr()).toString().trim();
    if (!iyatta) return {status:"error", message:"Class आवश्यक आहे."};
    var archErr = archivedWriteError_(date); if (archErr) return {status:"error", message: archErr};   // V19.53
    var shName = attMonthSheetName_(date);
    if (!shName) return {status:"error", message:"तारीख चुकीच्या स्वरूपात आहे (YYYY-MM-DD हवी)."};
    var srvToday = todayStr();
    if (!isMasterOrSuper_(d.requesterRole)) {
      if (date > srvToday) {
        return {
          status: "error",
          code: "future_date_locked",
          date: date,
          today: srvToday,
          message: "🔒 भविष्यातील तारखेची हजेरी नोंदवता येत नाही."
        };
      }
      var backLimit = getAttBackdateDays_();
      if (backLimit >= 0) {
        var dmA = ISO_DATE_RE.exec(date);
        var dmT = ISO_DATE_RE.exec(srvToday);
        if (dmA && dmT) {
          var tA = Date.UTC(parseInt(dmA[1], 10), parseInt(dmA[2], 10) - 1, parseInt(dmA[3], 10));
          var tT = Date.UTC(parseInt(dmT[1], 10), parseInt(dmT[2], 10) - 1, parseInt(dmT[3], 10));
          var diffDays = Math.round((tT - tA) / 86400000);
          if (diffDays > backLimit) {
            return {
              status: "error",
              code: "backdate_locked",
              backdateDays: backLimit,
              date: date,
              today: srvToday,
              message: "🔒 मागील तारखेची हजेरी लॉक आहे! वर्गशिक्षक फक्त आजच्या" + (backLimit === 0 ? "च" : (" व मागील " + backLimit + " दिवसांच्या")) + " हजेरीची नोंद करू शकतात. जुन्या तारखेसाठी Super / Master ला विनंती करा."
            };
          }
        }
      }
    }
    if (String(d.allowHolidaySave || "") !== "1") {
      var dmH = ISO_DATE_RE.exec(date);
      if (dmH) {
        var dtObj = new Date(parseInt(dmH[1], 10), parseInt(dmH[2], 10) - 1, parseInt(dmH[3], 10));
        var isSun = dtObj.getDay() === 0;
        var holObj = findHolidayOnDate_(date);
        if (isSun || holObj) {
          var holTitle = isSun ? "रविवार" : holObj.title;
          return {
            status: "error",
            code: "holiday_guard",
            isSunday: isSun,
            holidayTitle: holTitle,
            date: date,
            message: "⚠️ " + date + " ही " + (isSun ? "रविवार (साप्ताहिक सुट्टी)" : ("शासकीय/शाळा सुट्टी (" + holObj.title + ")")) + " आहे. खरोखर या दिवशी हजेरी Save करायची का?"
          };
        }
      }
    }
    lockWaitTimed_(lock, 25000); locked = true;
    var expAttVer = parseInt(d.expectedAttVer || "0", 10) || 0;
    if (expAttVer > 0 && String(d.forceOverwrite || "") !== "1") {
      var curAttVer = getAttEditVer_(iyatta, tukdi, date);
      if (curAttVer > expAttVer) {
        return {
          status: "error",
          code: "conflict",
          currentAttVer: curAttVer,
          message: "⚠️ या वर्गाची हजेरी दुसऱ्या डिव्हाइसवरून नुकतीच अद्ययावत झाली आहे (v" + curAttVer + " > तुमची v" + expAttVer + "). कृपया ताजी हजेरी आणा किंवा Force Save करा."
        };
      }
    }
    if (PropertiesService.getScriptProperties().getProperty("ATT_MIGRATED") !== "1") migrateLegacyAttendance_();

    var sh = getAttMonthSheet_(shName);
    var absentList = safeParseJson(d.absentJson);
    var ts = new Date().toLocaleString("en-IN");
    var newRows = absentList.map(function(a) {
      return [ts, date, iyatta, tukdi, a.regNo||"", a.studentId||"", a.fullName||"", a.reason||"", d.markedBy||""];
    });

    // त्या दिवसाच्या/वर्गाच्या जुन्या नोंदी वगळून (फक्त या महिन्याच्या छोट्या Sheet मध्ये) बाकीच्या ठेवा
    var last = sh.getLastRow();
    var keep = [], removed = 0, oldRows = [];
    if (last > 1) {
      var vals = sh.getRange(2, 1, last - 1, 9).getValues();
      for (var i = 0; i < vals.length; i++) {
        var r = vals[i];
        if (fmt(r[1]) === date && (r[2]||"").toString().trim() === iyatta && (r[3]||"").toString().trim() === tukdi) { removed++; r[1] = fmt(r[1]); oldRows.push(r); continue; }
        r[1] = fmt(r[1]);
        keep.push(r);
      }
    }
    if (removed === 0) {
      // पहिली Save — फक्त शेवटी जोडा (सर्वात जलद)
      if (newRows.length) { ensureRows_(sh, last + newRows.length); sh.getRange(last + 1, 1, newRows.length, 9).setValues(newRows); }
    } else {
      // V19.76: हजेरीत खरोखर बदल नसेल तर पूर्ण शीट पुसून पुन्हा लिहिणे टाळा (५० शिक्षकांचा Lock वेळ वाचतो)
      var attUnchanged = (oldRows.length === newRows.length);
      if (attUnchanged) {
        var sigOld = oldRows.map(function(orow) { return String(orow[4] || "").trim().toLowerCase() + "|" + String(orow[7] || "").trim(); }).sort().join("\n");
        var sigNew = newRows.map(function(nrow) { return String(nrow[4] || "").trim().toLowerCase() + "|" + String(nrow[7] || "").trim(); }).sort().join("\n");
        attUnchanged = (sigOld === sigNew);
      }
      if (!attUnchanged) {
        var all = keep.concat(newRows);
        ensureRows_(sh, 1 + all.length);
        sh.getRange(2, 1, last - 1, 9).clearContent();
        if (all.length) sh.getRange(2, 1, all.length, 9).setValues(all);
        // V19.40: पुन्हा Save मध्ये काढल्या/बदललेल्या (नवीन यादीत नसलेल्या) जुन्या नोंदींचा Backup
        var newKeys = {};
        newRows.forEach(function(nr) { newKeys[(nr[4] || "").toString().trim().toLowerCase() + "|" + (nr[7] || "").toString().trim()] = true; });
        var gone = oldRows.filter(function(orow) { return !newKeys[(orow[4] || "").toString().trim().toLowerCase() + "|" + (orow[7] || "").toString().trim()]; });
        if (gone.length) backupDeleted_("Attendance", DAILY_ATT_HEADERS, gone, d.markedBy || "", "हजेरी पुन्हा Save — जुनी आवृत्ती");
      }
    }
    var resAttVer;
    if (removed > 0 && attUnchanged) {
      resAttVer = getAttEditVer_(iyatta, tukdi, date);
    } else {
      try { attMarksUpsert_(date, iyatta, tukdi, absentList.length, d.markedBy || ""); } catch (eM) { attBump_(); }   // V19.43: कोणत्या वर्गाची हजेरी कधी भरली — Log वाचावी लागू नये म्हणून
      resAttVer = bumpAttEditVer_(iyatta, tukdi, date);
    }
    return {rowIndex: sh.getLastRow(), mode: removed ? (attUnchanged ? "unchanged" : "updated") : "created", count: absentList.length, ref: iyatta+"-"+tukdi+" "+date, extra: { attVer: resAttVer }};
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doGetAttendance(p, cb) {
  try {
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var date = (p.date||"").toString().trim();
    var dateFrom = (p.dateFrom||"").toString().trim();
    var dateTo = (p.dateTo||"").toString().trim();
    var rows = (date && !dateFrom && !dateTo) ? readAttendanceDateRows_(date) : readAttendanceRows_(date || dateFrom, date || dateTo);
    var out = [];
    for (var i=0;i<rows.length;i++) {
      var r = rows[i];
      var rDate = fmt(r[1]);
      if (iyatta && (r[2]||"").toString().trim() !== iyatta) continue;
      if (tukdi && (r[3]||"").toString().trim() !== tukdi) continue;
      if (date && rDate !== date) continue;
      if (dateFrom && rDate < dateFrom) continue;
      if (dateTo && rDate > dateTo) continue;
      out.push({date:rDate, iyatta:r[2], tukdi:r[3], regNo:r[4], studentId:r[5], fullName:r[6], reason:r[7], markedBy:r[8]});
    }
    out.sort(function(a,b){ return (a.date < b.date) ? 1 : (a.date > b.date ? -1 : 0); });
    var resAt = {status:"ok", data: out};
    if (iyatta && date) resAt.attVer = getAttEditVer_(iyatta, tukdi, date);
    if (archivedFlagDate_(date || dateFrom)) resAt.archived = true;   // V19.53
    return wrap(cb, resAt);
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Notices (posted by Super Master / Master, visible to Class Teachers) -----
function noticesVer_() {
  try {
    var c = CacheService.getScriptCache();
    var v = c.get("notices_ver");
    if (!v) { v = String(Date.now()); c.put("notices_ver", v, 21600); }
    return v;
  } catch (e) { return "0"; }
}
function invalidateNoticesCache_() {
  try { CacheService.getScriptCache().put("notices_ver", String(Date.now()), 21600); } catch (e) {}
}
function getNoticesCached_(noCache) {
  var ckey = "notices_all_" + noticesVer_();
  if (!noCache) {
    var hit = cacheGetBig_(ckey);
    if (hit && Array.isArray(hit)) return hit;
  }
  var sh = sgsActiveSs_().getSheetByName("Notices");
  var out = [];
  if (sh && sh.getLastRow() > 1) {
    var nLast = sh.getLastRow();
    var nStart = Math.max(2, nLast - 249);
    var rows = sh.getRange(nStart, 1, nLast - nStart + 1, 6).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var rawTs = r[0];
      var tsMs = 0;
      try { tsMs = rawTs ? new Date(rawTs).getTime() || 0 : 0; } catch (eT) {}
      out.push({
        timestamp: rawTs ? String(rawTs) : "",
        _tsMs: tsMs,
        date: fmt(r[1]) || (r[1] ? String(r[1]) : ""),
        title: (r[2] || "").toString(),
        message: (r[3] || "").toString(),
        postedBy: (r[4] || "").toString(),
        targetClass: (r[5] || "").toString().trim()
      });
    }
    out.sort(function(a, b) { return (b._tsMs || 0) - (a._tsMs || 0); });
  }
  cachePutBig_(ckey, out, 3600);
  return out;
}
function doSaveNotice(d) {
  if (!isMasterOrClerk_(d.requesterRole)) {
    return {status:"error", message:"सूचना पोस्ट करण्याचा अधिकार फक्त Super Master / Master / लिपिक (Certificate User) यांना आहे."};
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = getOrCreateSheet("Notices", NOTICE_HEADERS);
    var row = [new Date().toLocaleString("en-IN"), d.date||todayStr(), d.title||"", d.message||"", d.postedBy||d.requesterUser||"", d.targetClass||""];
    sh.appendRow(row);
    invalidateNoticesCache_();
    invalidateDashCache_();
    try {
      var nTitle = String(d.title || "नवीन सूचना").trim();
      var nMsg = String(d.message || "").trim();
      var nTarget = String(d.targetClass || "").trim();
      var nIyatta = "", nTukdi = "";
      if (nTarget) {
        var np = nTarget.split(/[\s\-|]+/);
        nIyatta = (np[0] || "").trim();
        nTukdi = (np[1] || "").trim();
      }
      fcmNotifyRoles_(
        nIyatta ? ["super", "master", "cert", "teacher"] : ["super", "master", "deo", "cert", "teacher", "peon", "staff"],
        nIyatta, nTukdi,
        "📢 नवीन सूचना: " + nTitle.slice(0, 60),
        (nMsg || nTitle).slice(0, 140),
        "sgs_notices",
        "notices",
        false,
        "notice_" + todayStr(),
        d.requesterUser || ""
      );
    } catch (eFcmN) {}
    return {rowIndex: sh.getLastRow(), mode:"created", ref: d.title||""};
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doGetNotices(p, cb) {
  try {
    var targetClass = (p.targetClass||"").toString().trim();
    var limit = parseInt(p.limit||"20",10);
    var all = getNoticesCached_(p.nocache === "1");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (n.targetClass && targetClass && n.targetClass !== targetClass) continue;
      out.push({timestamp:n.timestamp, date:n.date, title:n.title, message:n.message, postedBy:n.postedBy, targetClass:n.targetClass});
      if (out.length >= limit) break;
    }
    return wrap(cb, {status:"ok", data: out});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Student Diary (Positive / Warning / Scholarship / वैयक्तिक नोंदी) — V19.42: वार्षिक Sheet "Diary_2026-27" -----
function doSaveDiary(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    diaryEnsureMigrated_();
    var date = (d.date || todayStr()).toString();
    var archErrDi = archivedWriteError_(date); if (archErrDi) return {status:"error", message: archErrDi};   // V19.53
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = diarySheet_(acYearOfDate_(date), true);
    var row = [new Date().toLocaleString("en-IN"), date, d.regNo||"", d.studentId||"", d.fullName||"",
      d.iyatta||"", d.tukdi||"", d.type||"", d.remark||"", d.enteredBy||""];
    sh.appendRow(row);
    return {rowIndex: sh.getLastRow(), mode:"created", ref: d.fullName||d.regNo||""};
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

var DIARY_TAIL_ROWS = 3000;   // वर्ग-निहाय यादीत फक्त अलीकडच्या इतक्या ओळी वाचल्या जातात ("full=1" असल्यास सर्व)
function doGetDiary(p, cb) {
  try {
    diaryEnsureMigrated_();
    var regNo = (p.regNo||"").toString().trim().toLowerCase();
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var type = (p.type||"").toString().trim();
    var out = [], truncated = false;
    function add(r) {
      if (type && (r[7]||"").toString().trim() !== type) return;
      out.push({timestamp:r[0], date:fmt(r[1])||r[1], regNo:r[2], studentId:r[3], fullName:r[4], iyatta:r[5], tukdi:r[6], type:r[7], remark:r[8], enteredBy:r[9]});
    }
    if (regNo) {
      // एका विद्यार्थ्याचा इतिहास: सर्व वर्षांच्या Sheets मध्ये (TextFinder ने फक्त त्याच्याच ओळी)
      listYearSheets_("Diary").forEach(function(sh) {
        readRowsAt_(sh, findRowsByValue_(sh, 3, regNo), 10).forEach(add);
      });
      if (p.archive === "1") {     // Archive फाइल्समधील जुनी वर्षे (प्रत्येकी ~१ सेकंद जास्त)
        archivedYears_().forEach(function(y) {
          var ar = getArchiveSS_(y, false), ash = ar ? ar.getSheetByName("Diary_" + y) : null;
          if (ash) readRowsAt_(ash, findRowsByValue_(ash, 3, regNo), 10).forEach(add);
        });
      }
    } else {
      var year = p.year ? normAcYear_(p.year) : currentAcYear_();
      var sh2 = diarySheet_(year, false);
      if (sh2 && sh2.getLastRow() > 1) {
        var last = sh2.getLastRow();
        var startRow = (p.full === "1") ? 2 : Math.max(2, last - DIARY_TAIL_ROWS + 1);
        truncated = startRow > 2;
        sh2.getRange(startRow, 1, last - startRow + 1, 10).getValues().forEach(function(r) {
          if (iyatta && (r[5]||"").toString().trim() !== iyatta) return;
          if (tukdi && (r[6]||"").toString().trim() !== tukdi) return;
          add(r);
        });
      }
    }
    if (normRole_(p.requesterRole) === "teacher" && p._tClass) {
      var tsc = resolveTeacherScope_(p);
      if (!tsc.iyatta) out = [];
      else out = out.filter(function(x) {
        return String(x.iyatta || "").trim() === tsc.iyatta &&
               (!tsc.tukdi || String(x.tukdi || "").trim() === tsc.tukdi);
      });
    }
    out.sort(function(a,b){ return new Date(b.timestamp) - new Date(a.timestamp); });
    return wrap(cb, {status:"ok", data: out, truncated: truncated, archivedYears: archivedYears_()});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Transport / Updown info (प्रत्येक विद्यार्थ्याची एक नोंद, upsert) — V19.42: वार्षिक Sheet "Transport_2026-27"; नवीन वर्षात मागील वर्षाची प्रत -----
function transportSheetForRead_(year) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Transport_" + year);
  if (sh) return sh;
  var all = listYearSheets_("Transport");                       // चालू वर्षाची Sheet नसेल तर सर्वात अलीकडची आधीच्या वर्षाची (फक्त वाचण्यासाठी)
  for (var i = 0; i < all.length; i++) if (all[i].getName() < "Transport_" + year) return all[i];
  return null;
}
function transportSheetForWrite_(year) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Transport_" + year);
  if (sh) return sh;
  var prev = null, all = listYearSheets_("Transport");
  for (var i = 0; i < all.length; i++) if (all[i].getName() < "Transport_" + year) { prev = all[i]; break; }
  sh = getYearSheet_("Transport", year, TRANSPORT_HEADERS, true);
  if (prev && prev.getLastRow() > 1) {                            // वर्षारंभी मागील वर्षाची प्रत
    var rows = prev.getRange(2, 1, prev.getLastRow() - 1, 10).getValues();
    ensureRows_(sh, 1 + rows.length);
    sh.getRange(2, 1, rows.length, 10).setValues(rows);
  }
  return sh;
}
function doSaveTransport(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    transportEnsureMigrated_();
    var year = normAcYear_(d.acYear);
    var archErrTr = archivedWriteError_(year); if (archErrTr) return {status:"error", message: archErrTr};   // V19.53
    var sh = transportSheetForWrite_(year);
    var rowToWrite = findRowByKey(sh, 2, d.regNo);
    var row = [new Date().toLocaleString("en-IN"), d.regNo||"", d.studentId||"", d.fullName||"",
      d.iyatta||"", d.tukdi||"", d.nativeVillage||"", d.travelMode||"", d.transportContact||"", d.updatedBy||""];
    if (rowToWrite) {   // बदल होत असल्यास जुनी आवृत्ती Deleted_Transport मध्ये
      var old = sh.getRange(rowToWrite, 1, 1, 10).getValues()[0];
      if ([6, 7, 8].some(function(ix) { return (old[ix] || "").toString().trim() !== (row[ix] || "").toString().trim(); })) {
        backupDeleted_("Transport", TRANSPORT_HEADERS, [old], d.updatedBy || "", "प्रवास नोंद बदल — जुनी आवृत्ती");
      }
    }
    var res = writeRow(sh, rowToWrite, row);
    res.ref = d.fullName||d.regNo||"";
    return res;
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ===== V19.54: फी / प्रवास (पैशाची व वैयक्तिक माहिती) वाचन-अधिकार =====
// Token असल्यास: super/master = सर्व; teacher = फक्त स्वतःच्या वर्गाचे विद्यार्थी (वर्ग Token मधून); deo/cert/peon = नाही.
// Token नसल्यास (जुना Login, AUTH_ENFORCE बंद असताना) = पूर्वीसारखेच चालते — ही मर्यादा सुरक्षा-टप्प्यात (Token सक्ती) संपते.
function feeAccessErr_(p, regNo) {
  if (!p._authed) return "";
  var r = p.requesterRole;
  if (isMasterOrClerk_(r)) return "";
  if (r === "teacher") {
    var tc = scholarClassOf_(p._tClass);
    if (!tc.iyatta) return "तुमच्या User ला वर्ग नेमलेला नाही — Master कडून Users मध्ये वर्ग भरून घ्या.";
    if (!regNo) return "";   // वर्ग-यादी मोड: वर्ग applyAuth_ ने Token मधून आधीच सक्त केला आहे
    var st = scholarFindStudent_(regNo);
    if (!st) return "विद्यार्थी सापडला नाही.";
    if (String(st.iyatta || "").trim() !== tc.iyatta || (tc.tukdi && String(st.tukdi || "").trim() !== tc.tukdi)) return "हा विद्यार्थी आपल्या वर्गाचा नाही.";
    return "";
  }
  return "फी/प्रवास माहिती पाहण्याचा अधिकार Super / Master / लिपिक / वर्ग शिक्षकाला आहे.";
}
// Profile वर्ष-dropdown साठी: चालू + Archive + मुख्य फाइलमधील वर्षे (फक्त नावे — कोणतीही Sheet/Archive फाइल उघडत नाही)
function feeYearList_() {
  var cur = currentAcYear_(), seen = {}, list = [];
  function add(y) { if (/^\d{4}-\d{2}$/.test(y) && !seen[y]) { seen[y] = 1; list.push(y); } }
  add(cur);
  ["Fees", "Transport"].forEach(function(b) { listYearSheets_(b).forEach(function(sh) { add(sh.getName().slice(b.length + 1)); }); });
  archivedYears_().forEach(add);
  list.sort().reverse();
  return list.map(function(y) { return {year: y, archived: isArchivedYear_(y), current: y === cur}; });
}
function doGetTransport(p, cb) {
  try {
    transportEnsureMigrated_();
    var regNo = (p.regNo||"").toString().trim().toLowerCase();
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var accErr = feeAccessErr_(p, regNo); if (accErr) return wrap(cb, {status:"error", code:"forbidden", message: accErr});   // V19.54
    var tYear = p.year ? normAcYear_(p.year) : currentAcYear_();
    var tArch = isArchivedYear_(tYear);
    var sh = tArch ? getYearSheet_("Transport", tYear, null, false) : transportSheetForRead_(tYear);   // V19.54: Archive वर्षासाठी नेमकी त्याच वर्षाची Sheet (दुसऱ्या वर्षाची नव्हे)
    if (tArch && !sh && !archiveSS_(tYear)) return wrap(cb, {status:"error", code:"archive_missing", message:"📦 " + tYear + " ची Archive फाइल उघडता आली नाही — रिकामे दाखवत नाही. Archive फाइल/परवानगी तपासा."});
    var out = [];
    if (sh && sh.getLastRow() > 1) {
      var classSet = null;
      if (!regNo && (iyatta || tukdi)) {      // वर्ग-बढती/तुकडी बदलानंतरही अचूक: विद्यार्थ्यांची सध्याची वर्ग-यादी वापरा
        classSet = {};
        getRosterCached_(iyatta, tukdi, false).data.forEach(function(st) { classSet[(st.regNo || "").toString().trim().toLowerCase()] = st; });
      }
      var rows = sh.getRange(2,1,sh.getLastRow()-1,10).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i], key = (r[1]||"").toString().trim().toLowerCase();
        if (regNo && key !== regNo) continue;
        if (classSet && !classSet[key]) continue;
        var cur = classSet ? classSet[key] : null;
        out.push({regNo:r[1], studentId:r[2], fullName:r[3], iyatta: cur ? cur.iyatta : r[4], tukdi: cur ? cur.tukdi : r[5], nativeVillage:r[6], travelMode:r[7], transportContact:r[8], updatedBy:r[9]});
      }
    }
    var tRes = {status:"ok", data: out};
    if (tArch) tRes.archived = true;                                           // V19.54: फक्त Archive असल्यास
    if (sh) { try { var sy = sheetYearOf_(sh.getName()); if (sy && sy !== tYear) tRes.sourceYear = sy; } catch (eSy) {} }   // मागील वर्षाची नोंद दाखवली असल्यास
    return wrap(cb, tRes);
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}


// =====================================================================
// ===== V19.55 — "📦 Archive" स्क्रीन: जुन्या वर्षांचे अहवाल (फक्त वाचन; कोणतीही Sheet तयार/बदल/मिटवली जात नाही) =====
// • अधिकार: फक्त super/master, Token सह (p._authed) — शिक्षक/deo/cert/peon नाही.
// • फी: त्या वर्षाची "Fees_<वर्ष>" जमा-नोंदवही एकदा वाचून; वर्ग = त्या नोंदीत साठवलेला (आजचा नाही); एकूण फी = त्या वर्षाच्या नोंदीतील TotalFee.
// • हजेरी / शिष्यवृत्ती: विद्यमान getAttendanceOverview / getScholarship (Archive वर आधीच चालतात) — क्लायंट वापरतो.
// =====================================================================
function archAuth_(p) {
  if (!p._authed) return "📦 Archive स्क्रीनसाठी Token सह Login आवश्यक आहे — कृपया पुन्हा Login करा.";
  if (!isMasterOrClerk_(p.requesterRole)) return "📦 Archive स्क्रीनचा अधिकार फक्त Super / Master / लिपिक यांना आहे.";
  return "";
}
// फक्त वाचन: कधीही Sheet तयार करत नाही. परत: {sh, from, err}
function archReadSheet_(base, year) {
  var name = base + "_" + year;
  var sh = sgsActiveSs_().getSheetByName(name);
  if (sh) return {sh: sh, from: "main"};
  if (isArchivedYear_(year)) {
    var ar = archiveSS_(year);
    if (!ar) return {sh: null, err: "📦 " + year + " ची Archive फाइल उघडता आली नाही — रिकामे दाखवत नाही. Archive फाइल/परवानगी तपासा."};
    return {sh: ar.getSheetByName(name), from: "archive"};
  }
  return {sh: null, from: "none"};
}
function doGetArchiveYears(p, cb) {
  try {
    var e = archAuth_(p); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var cur = currentAcYear_(), seen = {}, list = [], props = PropertiesService.getScriptProperties();
    function add(y) { if (/^\d{4}-\d{2}$/.test(y) && !seen[y]) { seen[y] = 1; list.push(y); } }
    add(cur);
    ["Fees", "Transport", "Scholarship"].forEach(function(b) { listYearSheets_(b).forEach(function(sh) { add(sh.getName().slice(b.length + 1)); }); });
    archivedYears_().forEach(add);
    list.sort().reverse();
    // Archive फाइल उघडत नाही (प्रत्येकी ~१ से.) — फक्त फाइलची नोंद (Script Property) आहे का ते पाहतो
    var years = list.map(function(y) { return {year: y, current: y === cur, archived: isArchivedYear_(y), hasFile: !!props.getProperty("ARCHIVE_ID_" + y)}; });
    return wrap(cb, {status: "ok", years: years, current: cur});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}
function arClassCmp_(a, b) { return classSortKey_(a) - classSortKey_(b) || (String(a) < String(b) ? -1 : (String(a) > String(b) ? 1 : 0)); }
function doGetArchiveReport(p, cb) {
  try {
    var e = archAuth_(p); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var year = (p.year || "").toString().trim();
    if (!/^\d{4}-\d{2}$/.test(year)) return wrap(cb, {status: "error", message: "वर्ष YYYY-YY स्वरूपात हवे."});
    var section = (p.section || "").toString().trim();
    var archived = isArchivedYear_(year);
    var arCk = (archived && (section === "fees" || section === "transport")) ? "arr_" + archCacheVer_() + "_" + section + "_" + year : "";   // V19.57
    if (arCk) { var hit = cacheGetGz_(arCk); if (hit) { try { var ho = JSON.parse(hit); ho.cached = true; return wrap(cb, ho); } catch (eH) {} } }
    if (section === "fees") {
      feesEnsureMigrated_();
      var rd = archReadSheet_("Fees", year);
      if (rd.err) return wrap(cb, {status: "error", code: "archive_missing", message: rd.err});
      var ev = rd.sh, assumedTotal = getTotalFeePerStudent();
      var vals = (ev && ev.getLastRow() > 1) ? ev.getRange(2, 1, ev.getLastRow() - 1, 11).getValues() : [];
      var map = {}, order = [];
      vals.forEach(function(r) {
        var key = (r[1] || "").toString().trim().toLowerCase(); if (!key) return;
        var x = map[key];
        if (!x) { x = map[key] = {reg: r[1], name: r[3], cls: r[4], div: r[5], paid: 0, total: null, opening: 0, n: 0}; order.push(key); }
        if ((r[10] || "").toString() === "OPENING") { x.opening += parseFloat(r[9]) || 0; if (!x.n) { x.cls = r[4]; x.div = r[5]; x.name = r[3] || x.name; } return; }
        x.n++; x.paid = parseFloat(r[8]) || 0;
        var t = parseFloat(r[7]); if (t > 0) x.total = t;
        x.cls = r[4]; x.div = r[5]; x.name = r[3] || x.name;
      });
      var rows = [], byClass = {}, tot = {students: 0, payers: 0, paid: 0, opening: 0, balance: 0, assumed: 0};
      order.forEach(function(k) {
        var x = map[k], assumed = x.total === null, total = assumed ? assumedTotal : x.total;
        var bal = Math.max(0, x.opening + total - x.paid);
        rows.push([x.reg, x.name, x.cls, x.div, total, x.opening, x.paid, bal, x.n, assumed ? 1 : 0]);
        var c = byClass[x.cls] || (byClass[x.cls] = {cls: x.cls, students: 0, payers: 0, paid: 0, opening: 0, balance: 0});
        [c, tot].forEach(function(a) { a.students++; if (x.paid > 0) a.payers++; a.paid += x.paid; a.opening += x.opening; a.balance += bal; });
        if (assumed) tot.assumed++;
      });
      rows.sort(function(a, b) { return arClassCmp_(a[2], b[2]) || (String(a[3]) < String(b[3]) ? -1 : (String(a[3]) > String(b[3]) ? 1 : 0)) || (String(a[1]) < String(b[1]) ? -1 : 1); });
      var classes = Object.keys(byClass).map(function(k) { return byClass[k]; }).sort(function(a, b) { return arClassCmp_(a.cls, b.cls); });
      var res = {status: "ok", section: "fees", year: year, classes: classes, total: tot, rows: rows, hasSheet: !!ev};
      if (archived) res.archived = true;
      if (arCk) cachePutGz_(arCk, JSON.stringify(res));
      return wrap(cb, res);
    }
    if (section === "transport") {
      transportEnsureMigrated_();
      var rt = archReadSheet_("Transport", year);
      if (rt.err) return wrap(cb, {status: "error", code: "archive_missing", message: rt.err});
      var ts = rt.sh, tv = (ts && ts.getLastRow() > 1) ? ts.getRange(2, 1, ts.getLastRow() - 1, 10).getValues() : [];
      var trows = tv.filter(function(r) { return (r[1] || "").toString().trim(); }).map(function(r) { return [r[1], r[3], r[4], r[5], r[6], r[7], r[8]]; });
      trows.sort(function(a, b) { return arClassCmp_(a[2], b[2]) || (String(a[3]) < String(b[3]) ? -1 : (String(a[3]) > String(b[3]) ? 1 : 0)) || (String(a[1]) < String(b[1]) ? -1 : 1); });
      var tres = {status: "ok", section: "transport", year: year, rows: trows, hasSheet: !!ts};
      if (archived) tres.archived = true;
      if (arCk) cachePutGz_(arCk, JSON.stringify(tres));
      return wrap(cb, tres);
    }
    return wrap(cb, {status: "error", message: "अज्ञात विभाग (fees / transport). हजेरी व शिष्यवृत्तीसाठी विद्यमान action वापरा."});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// =====================================================================
// ===== V19.56 — एका विद्यार्थ्याचा सर्व वर्षांचा इतिहास (फक्त वाचन) =====
// • meta=1 → विद्यार्थी-ओळख + वर्ष-यादी (कोणतीही Archive फाइल उघडत नाही). नंतर क्लायंट वर्षागणिक विनंत्या करतो:
//   part=core (वर्ग, हजेरी, फी, शिष्यवृत्ती, Diary, प्रवास) आणि part=el (घरी गेलेले — आठवडानिहाय EL_ Sheets).
// • सर्व शोध findRowsByValue_ (TextFinder) ने — पूर्ण Sheet वाचत नाही (AttMarks फक्त त्या महिन्याची छोटी Sheet).
// • अधिकार: Token सह; super/master सर्व; teacher फक्त आज वर्ग-यादीत असलेल्या स्वतःच्या वर्गाचे; इतर नाही. पूर्वी-उत्तीर्ण (PassedOut_) विद्यार्थी = फक्त super/master.
// =====================================================================
function hsAuth_(p, regNo) {
  if (!p._authed) return "📚 इतिहासासाठी Token सह Login आवश्यक आहे — कृपया पुन्हा Login करा.";
  var r = p.requesterRole;
  if (isMasterOrClerk_(r)) return "";
  if (r === "teacher") {
    var tc = scholarClassOf_(p._tClass);
    if (!tc.iyatta) return "तुमच्या User ला वर्ग नेमलेला नाही — Master कडून Users मध्ये वर्ग भरून घ्या.";
    var st = scholarFindStudent_(regNo);
    if (!st || String(st.iyatta || "").trim() !== tc.iyatta || (tc.tukdi && String(st.tukdi || "").trim() !== tc.tukdi)) return "हा विद्यार्थी आपल्या वर्गाचा नाही.";
    return "";
  }
  return "सर्व वर्षांचा इतिहास पाहण्याचा अधिकार Super / Master / लिपिक / वर्ग शिक्षकाला आहे.";
}
function hsP2_(n) { return ("0" + n).slice(-2); }
function hsPassedOut_(regNo) {
  var ss = sgsActiveSs_(), found = null;
  ss.getSheets().forEach(function(sh) {
    if (found || sh.getName().indexOf(ARCHIVE_PREFIX) !== 0) return;
    var rows = findRowsByValue_(sh, 3, regNo);
    if (!rows.length) return;
    var r = readRowsAt_(sh, [rows[rows.length - 1]], 11)[0];
    found = {fullName: r[10], iyatta: (r[6] || "").toString(), tukdi: (r[7] || "").toString(), acYear: normAcYear_(r[1]), sheet: sh.getName()};
  });
  return found;
}
function hsYearList_() {
  var seen = {}, list = [];
  function add(y) { if (/^\d{4}-\d{2}$/.test(y) && !seen[y]) { seen[y] = 1; list.push(y); } }
  feeYearList_().forEach(function(o) { add(o.year); });
  ["Diary", "Scholarship"].forEach(function(b) { listYearSheets_(b).forEach(function(sh) { add(sh.getName().slice(b.length + 1)); }); });
  sgsActiveSs_().getSheets().forEach(function(sh) { var y = sheetYearOf_(sh.getName()); if (y) add(y); });
  list.sort().reverse();
  return list;
}
function hsClassOfYear_(regNo, year, passed) {
  var st = scholarFindStudent_(regNo);
  if (st && st.acYear && normAcYear_(st.acYear) === year) return {iyatta: String(st.iyatta || ""), tukdi: String(st.tukdi || ""), roll: st.rollNo || "", source: "Students"};
  var pl = sgsActiveSs_().getSheetByName("PromotionLog");
  if (pl && pl.getLastRow() > 1) {
    var hit = null;
    readRowsAt_(pl, findRowsByValue_(pl, 3, regNo), 11).forEach(function(r) {
      if ((r[10] || "").toString() === "Y") return;
      if (normAcYear_(r[6]) === year) hit = r;
    });
    if (hit) return {iyatta: String(hit[4] || ""), tukdi: String(hit[5] || ""), roll: "", source: "PromotionLog"};
  }
  if (passed && passed.acYear === year) return {iyatta: passed.iyatta, tukdi: passed.tukdi, roll: "", source: "PassedOut"};
  return {iyatta: "", tukdi: "", roll: "", source: ""};
}
function hsRows_(base, year, col, regNo, ncols) {
  var sh = getYearSheet_(base, year, null, false);   // चालू फाइल, नसेल तर Archive (फक्त वाचन; Sheet तयार करत नाही)
  if (!sh) return {has: false, rows: []};
  return {has: true, rows: readRowsAt_(sh, findRowsByValue_(sh, col, regNo), ncols)};
}
function hsYearCore_(regNo, year, passed) {
  var ss = sgsActiveSs_();
  feesEnsureMigrated_(); transportEnsureMigrated_(); diaryEnsureMigrated_();   // विद्यमान action प्रमाणेच (flag-नियंत्रित, एकदाच)
  var out = {year: year, archived: isArchivedYear_(year)};
  var cls = hsClassOfYear_(regNo, year, passed);

  // फी
  var f = hsRows_("Fees", year, 2, regNo, 11), inst = [], prev = 0, opening = 0, total = null, paid = 0;
  f.rows.forEach(function(r) {
    if ((r[10] || "").toString() === "OPENING") { opening += parseFloat(r[9]) || 0; if (!cls.iyatta) cls = {iyatta: String(r[4] || ""), tukdi: String(r[5] || ""), roll: "", source: "फी-नोंद"}; return; }
    var cum = parseFloat(r[8]) || 0;
    inst.push({date: fmt(r[0]) || r[0], amount: cum - prev, by: r[10]});
    prev = cum; paid = cum;
    var t = parseFloat(r[7]); if (t > 0) total = t;
    if (!cls.iyatta) cls = {iyatta: String(r[4] || ""), tukdi: String(r[5] || ""), roll: "", source: "फी-नोंद"};
  });
  var assumed = (f.rows.length > 0 && total === null) || (f.rows.length > 0 && !inst.length);
  var curTotal = getTotalFeePerStudent();
  var useTotal = total === null ? curTotal : total;
  out.fees = {has: f.rows.length > 0, total: useTotal, totalAssumed: f.rows.length > 0 && total === null, opening: opening, paid: paid,
    balance: Math.max(0, opening + useTotal - paid), installments: inst};

  // शिष्यवृत्ती
  var sc = hsRows_("Scholarship", year, 4, regNo, SCHOLAR_HEADERS.length);
  out.scholarship = sc.rows.map(function(r) { return scholarRowToObj_(r, null); });
  if (!cls.iyatta && out.scholarship.length) cls = {iyatta: String(out.scholarship[0].iyatta || ""), tukdi: String(out.scholarship[0].tukdi || ""), roll: "", source: "शिष्यवृत्ती-नोंद"};

  // Diary
  var dy = hsRows_("Diary", year, 3, regNo, 10);
  out.diary = dy.rows.map(function(r) { return {date: fmt(r[1]), type: (r[7] || "").toString(), remark: r[8], by: r[9]}; });
  if (!cls.iyatta && dy.rows.length) cls = {iyatta: String(dy.rows[0][5] || ""), tukdi: String(dy.rows[0][6] || ""), roll: "", source: "Diary-नोंद"};

  // प्रवास
  var tr = hsRows_("Transport", year, 2, regNo, 10);
  var tl = tr.rows.length ? tr.rows[tr.rows.length - 1] : null;
  out.transport = tl ? {nativeVillage: tl[6], travelMode: tl[7], transportContact: tl[8]} : null;
  if (!cls.iyatta && tl) cls = {iyatta: String(tl[4] || ""), tukdi: String(tl[5] || ""), roll: "", source: "प्रवास-नोंद"};

  // हजेरी — गैरहजर नोंदी (Attendance_YYYY_MM / MonthlyArchive / Archive) + AttMarks_YYYY_MM + Att_Summary
  var ys = acYearStart_(year), months = [], totAbs = 0, totMarked = 0, anyMarked = false, absDates = [];
  var attSumMap = readAttSummaryForStudentYear_(year, regNo);
  for (var i = 0; i < 12; i++) {
    var m = 6 + i, yy = ys; if (m > 12) { m -= 12; yy = ys + 1; }
    var key = yy + "_" + hsP2_(m), monthDash = yy + "-" + hsP2_(m), nm = "Attendance_" + key;
    var ash = ss.getSheetByName(nm) || monthlyArchSheet_(nm);
    var arows = ash ? readRowsAt_(ash, findRowsByValue_(ash, 5, regNo), 9) : [];
    var seenD = {}, list = [];
    arows.forEach(function(r) { var d = fmt(r[1]); if (seenD[d]) return; seenD[d] = 1; list.push({date: d, reason: (r[7] || "").toString()}); });
    var marked = null, mk = attMarksMonthRows_(key);
    if (mk && cls.iyatta) {
      var ds = {};
      mk.forEach(function(r) {
        if ((r[1] || "").toString().trim() !== cls.iyatta) return;
        if (cls.tukdi && (r[2] || "").toString().trim() !== cls.tukdi) return;
        ds[fmt(r[0])] = true;
      });
      marked = Object.keys(ds).length; anyMarked = true; totMarked += marked;
    }
    var absCountMonth = list.length;
    if (!ash && mk === null && attSumMap[monthDash]) {
      var sm = attSumMap[monthDash];
      absCountMonth = sm.absent;
      marked = sm.workingDays;
      anyMarked = true;
      totMarked += sm.workingDays;
    }
    totAbs += absCountMonth;
    list.forEach(function(x) { absDates.push(x); });
    if (absCountMonth || marked) months.push({month: monthDash, absent: absCountMonth, markedDays: marked});
  }
  out.attendance = {absentDays: totAbs, markedDays: anyMarked ? totMarked : null,
    pct: (anyMarked && totMarked > 0) ? Math.round(Math.max(0, totMarked - totAbs) * 1000 / totMarked) / 10 : null,
    months: months, absentDates: absDates};
  out.cls = cls;
  return out;
}
function hsYearEL_(regNo, year) {
  elEnsureMigrated_();
  var y = acYearStart_(year), lo = y + "-06-01", hi = (y + 1) + "-05-31", sheets = [];
  function collect(book) {
    book.getSheets().forEach(function(sh) {
      var m = /^EL_(\d{4}-\d{2}-\d{2})$/.exec(sh.getName());
      if (m && m[1] >= lo && m[1] <= hi) sheets.push(sh);
    });
  }
  collect(sgsActiveSs_());
  if (isArchivedYear_(year)) { var ar = archiveSS_(year); if (ar) collect(ar); }
  var recs = [];
  sheets.forEach(function(sh) {
    readRowsAt_(sh, findRowsByValue_(sh, 5, regNo), 14).forEach(function(r) {
      recs.push({date: fmt(r[1]), type: (r[7] || "").toString(), period: parseInt(r[8], 10) || 0, status: (r[11] || "").toString(), recordedBy: r[9], markedBy: r[12] || ""});
    });
  });
  recs.sort(function(a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : a.period - b.period); });
  var gone = recs.filter(function(x) { return x.status === "gone"; }).length;
  return {year: year, archived: isArchivedYear_(year), sheetsScanned: sheets.length, records: recs, gone: gone};
}
function doGetStudentYearHistory(p, cb) {
  try {
    var regNo = (p.regNo || "").toString().trim();
    if (!regNo) return wrap(cb, {status: "error", message: "Reg No आवश्यक आहे."});
    var e = hsAuth_(p, regNo); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    if (p.meta === "1") {
      var st = scholarFindStudent_(regNo), student;
      if (st) student = {status: "active", regNo: st.regNo, fullName: st.fullName, iyatta: st.iyatta, tukdi: st.tukdi, acYear: st.acYear, rollNo: st.rollNo || ""};
      else {
        var po = hsPassedOut_(regNo);
        student = po ? {status: "passedout", regNo: regNo, fullName: po.fullName, iyatta: po.iyatta, tukdi: po.tukdi, acYear: po.acYear} : {status: "unknown", regNo: regNo};
      }
      return wrap(cb, {status: "ok", student: student, years: hsYearList_(), current: currentAcYear_()});
    }
    var year = (p.year || "").toString().trim();
    if (!/^\d{4}-\d{2}$/.test(year)) return wrap(cb, {status: "error", message: "वर्ष YYYY-YY स्वरूपात हवे."});
    if (isArchivedYear_(year) && !archiveSS_(year)) return wrap(cb, {status: "error", code: "archive_missing", message: "📦 " + year + " ची Archive फाइल उघडता आली नाही — रिकामे दाखवत नाही. Archive फाइल/परवानगी तपासा."});
    var part0 = (p.part === "el") ? "el" : "core";
    var hsCk = isArchivedYear_(year) ? "hs_" + archCacheVer_() + "_" + rosterVer_() + "_" + part0 + "_" + year + "_" + regNo.toLowerCase().replace(/[^a-z0-9_-]/g, "_") : "";   // V19.57
    if (hsCk) { var hh = cacheGetGz_(hsCk); if (hh) { try { var ho2 = JSON.parse(hh); ho2.cached = true; return wrap(cb, ho2); } catch (eH2) {} } }
    var res;
    if ((p.part || "core") === "el") res = hsYearEL_(regNo, year);
    else {
      var passed = scholarFindStudent_(regNo) ? null : hsPassedOut_(regNo);
      res = hsYearCore_(regNo, year, passed);
    }
    res.status = "ok"; res.part = part0;
    if (hsCk) cachePutGz_(hsCk, JSON.stringify(res));
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// =====================================================================
// ===== V19.57 — मोठे Cache (gzip+base64, तुकड्यांत), Archive आरोग्य तपासणी, Backup-गेट, Archive फाइलची प्रत =====
// =====================================================================
// CacheService ची 100KB/key मर्यादा टाळण्यासाठी: gzip → base64 → ९०,००० अक्षरांचे तुकडे. फक्त Archive झालेल्या (न बदलणाऱ्या) वर्षांसाठी वापरतो.
function cacheGetGz_(key) {
  try {
    var c = CacheService.getScriptCache(), head = c.get(key + "#n");
    if (!head) return null;
    var n = parseInt(head, 10), keys = [];
    for (var i = 0; i < n; i++) keys.push(key + "#" + i);
    var got = c.getAll(keys), b64 = "";
    for (var j = 0; j < n; j++) { var part = got[key + "#" + j]; if (!part) return null; b64 += part; }
    return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(b64), "application/x-gzip")).getDataAsString();
  } catch (e) { return null; }
}
function cachePutGz_(key, str, ttl) {
  try {
    var b64 = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(str, "text/plain")).getBytes());
    var CH = 90000, n = Math.ceil(b64.length / CH);
    if (n > 20) return false;   // ~१.८ MB पेक्षा मोठे — cache करत नाही
    var o = {};
    for (var i = 0; i < n; i++) o[key + "#" + i] = b64.substr(i * CH, CH);
    o[key + "#n"] = String(n);
    CacheService.getScriptCache().putAll(o, ttl || 21600);
    return true;
  } catch (e) { return false; }
}
function archCacheVer_() { return PropertiesService.getScriptProperties().getProperty("ARCH_CACHE_VER") || "0"; }
function archCacheBump_() { PropertiesService.getScriptProperties().setProperty("ARCH_CACHE_VER", String(Date.now())); }

// Archive / नवे-वर्ष करण्यापूर्वी ताजा Backup हवा (शेवटचा यशस्वी Backup ४८ तासांच्या आत). Super ने जाणीवपूर्वक पुढे जायचे असेल तर ackNoBackup=1.
function backupStaleErr_(d) {
  if ((d.ackNoBackup || "") === "1") return "";
  var last = null;
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_BACKUP") || "null"); } catch (e) {}
  var t = (last && last.ok && last.time) ? new Date(last.time).getTime() : 0;
  if (t && (Date.now() - t) <= 48 * 3600 * 1000) return "";
  return "⚠️ ताजा Backup सापडला नाही" + (t ? " (शेवटचा यशस्वी Backup " + Math.round((Date.now() - t) / 3600000) + " तासांपूर्वी)" : " (एकही यशस्वी Backup नाही)") + ". आधी Backup घ्या, किंवा जाणीवपूर्वक पुढे जा.";
}
function doBackupArchiveFile(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  var year = (d.year || "").toString().trim();
  if (!/^\d{4}-\d{2}$/.test(year) || !isArchivedYear_(year)) return {status:"error", message:"हे Archive झालेले वर्ष नाही."};
  var id = PropertiesService.getScriptProperties().getProperty("ARCHIVE_ID_" + year);
  if (!id) return {status:"error", message:"📦 " + year + " च्या Archive फाइलची नोंद (ID) सापडली नाही."};
  try {
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd_HHmm");
    var file = DriveApp.getFileById(id);
    var copy = file.makeCopy("SGS_Archive_" + year + "_ARCHIVECOPY_" + stamp, getBackupFolder_());   // स्वयंचलित pruning नावातील "_BACKUP_" वर चालते; ही प्रत त्यात येत नाही
    return {rowIndex: 0, mode: "updated", count: 1, ref: "backupArchiveFile " + year, extra: {name: copy.getName(), url: copy.getUrl()}};
  } catch (err) {
    return {status:"error", message:"प्रत बनवता आली नाही: " + err.toString()};
  }
}
function doGetArchiveHealth(p, cb) {
  try {
    var e = archAuth_(p); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var props = PropertiesService.getScriptProperties(), bk = getBackupSpreadsheetIds_();
    var year = (p.year || "").toString().trim();
    if (!year) {   // यादी: कोणतीही फाइल उघडत नाही
      var yrs = archivedYears_(), all = props.getProperties(), orphans = [];
      Object.keys(all).forEach(function(k) { if (k.indexOf("ARCHIVE_ID_") === 0) { var y = k.slice(11); if (yrs.indexOf(y) === -1) orphans.push(y); } });
      return wrap(cb, {status: "ok", years: yrs.map(function(y) { var id = props.getProperty("ARCHIVE_ID_" + y); return {year: y, hasId: !!id, inBackupList: !!id && bk.indexOf(id) !== -1}; }), orphanIds: orphans});
    }
    if (!/^\d{4}-\d{2}$/.test(year)) return wrap(cb, {status: "error", message: "वर्ष YYYY-YY स्वरूपात हवे."});
    var id2 = props.getProperty("ARCHIVE_ID_" + year);
    var out = {status: "ok", year: year, hasId: !!id2, inBackupList: !!id2 && bk.indexOf(id2) !== -1, opened: false, problems: [], warnings: []};
    // मुख्य फाइलमध्ये त्या वर्षाच्या Sheets अजून राहिल्या आहेत का
    var left = [];
    sgsActiveSs_().getSheets().forEach(function(sh) { if (sheetYearOf_(sh.getName()) === year) left.push(sh.getName()); });
    out.leftoverInMain = left;
    if (left.length) out.warnings.push("मुख्य फाइलमध्ये या वर्षाच्या " + left.length + " Sheets अजून आहेत (Archive अर्धवट किंवा हेतुपुरस्सर).");
    if (!id2) { out.problems.push("Archive फाइलची नोंद (ARCHIVE_ID_" + year + ") नाही."); out.ok = false; return wrap(cb, out); }
    var ar;
    try { ar = sgsOpenById_(id2); out.opened = true; }
    catch (eo) { out.problems.push("Archive फाइल उघडता आली नाही: " + eo.toString()); out.ok = false; return wrap(cb, out); }
    var names = ar.getSheets().map(function(sh) { return sh.getName(); });
    var groups = {};
    names.forEach(function(n) { var m = /^([A-Za-z]+)_/.exec(n); var g = m ? m[1] : n; groups[g] = (groups[g] || 0) + 1; });
    out.sheetCount = names.length; out.groups = groups;
    var ys = acYearStart_(year), missing = [];
    for (var i = 0; i < 12; i++) { var m2 = 6 + i, yy = ys; if (m2 > 12) { m2 -= 12; yy = ys + 1; } var key = yy + "_" + ("0" + m2).slice(-2); if (names.indexOf("Attendance_" + key) === -1) missing.push(yy + "-" + ("0" + m2).slice(-2)); }
    out.attendanceMissingMonths = missing;
    if (missing.length === 12) out.warnings.push("हजेरीच्या एकही महिन्याची Sheet नाही.");
    else if (missing.length) out.warnings.push("हजेरी Sheet नसलेले महिने: " + missing.join(", ") + " (त्या महिन्यात हजेरी नसेल तर ठीक).");
    var rows = {};
    ["Fees", "FeesSummary", "Transport", "Diary", "Scholarship"].forEach(function(b) {
      var sh = ar.getSheetByName(b + "_" + year);
      rows[b] = sh ? Math.max(0, sh.getLastRow() - 1) : null;
    });
    out.rows = rows;
    if (rows.Fees === null) out.warnings.push("Fees_" + year + " नाही.");
    if (!names.length) out.problems.push("Archive फाइलमध्ये एकही Sheet नाही.");
    try { out.lastUpdated = DriveApp.getFileById(id2).getLastUpdated().toISOString(); } catch (eL) {}
    try { out.url = ar.getUrl(); } catch (eU) {}
    if (!out.inBackupList) out.warnings.push("ही Archive फाइल स्वयंचलित Backup यादीत नाही — एकदाची प्रत बनवा.");
    out.ok = out.problems.length === 0;
    return wrap(cb, out);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// =====================================================================
// ===== V19.59 — LC पानावर Reg No टाकल्यावर "LC" Sheet मधील पूर्वीची नोंद शोधून LC विशेष माहिती आपोआप भरणे =====
// • शोध Student ID/Reg No स्तंभ (३) वर TextFinder ने — पूर्ण Sheet वाचत नाही. एकाच Reg No ला अनेक नोंदी असू शकतात
//   (प्रत्येक Save नवी ओळ) → सर्वात शेवटची (खालची) ओळ वापरतो; एकूण नोंदी संख्या सांगतो. फक्त वाचन — काहीही लिहीत/तयार करत नाही.
// • अधिकार: Token असल्यास फक्त super/master (LC पान तेवढ्यांनाच आहे). Token नसलेला जुना Login = पूर्वीसारखाच (सुरक्षा-टप्प्यात संपेल).
// =====================================================================
function lcCellText_(v) { return (v === null || v === undefined) ? "" : (fmt(v) || "").toString().trim(); }
function findLatestLcRequestForReg_(regNo, studentId) {
  try {
    var reqSh = getLcRequestSheet_(false);
    if (!reqSh || reqSh.getLastRow() < 2) return null;
    var rKey = String(regNo || "").trim().toLowerCase();
    var sKey = String(studentId || "").trim().toLowerCase();
    if (!rKey && !sKey) return null;
    var rows = reqSh.getRange(2, 1, reqSh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues();
    var bestRow = null;
    var bestRowNum = 0;
    for (var i = rows.length - 1; i >= 0; i--) {
      var rw = rows[i];
      if (!rw[0]) continue;
      var rr = String(rw[4] || "").trim().toLowerCase();
      var rs = String(rw[5] || "").trim().toLowerCase();
      if ((rKey && rr === rKey) || (sKey && rs === sKey)) {
        bestRow = rw;
        bestRowNum = i + 2;
        break;
      }
    }
    if (!bestRow) return null;
    var obj = lcRequestRowToObj_(bestRow);
    obj._rowNum = bestRowNum;
    return obj;
  } catch (e) {
    return null;
  }
}

function doGetLCByReg(p, cb) {
  try {
    if (p._authed && !isMasterOrClerk_(p.requesterRole)) return wrap(cb, {status: "error", code: "forbidden", message: "LC माहिती पाहण्याचा अधिकार Super / Master / लिपिक यांना आहे."});
    var keys = [], seen = {};
    [p.regNo, p.studentId].forEach(function(k) { k = (k || "").toString().trim(); if (k && !seen[k.toLowerCase()]) { seen[k.toLowerCase()] = 1; keys.push(k); } });
    if (!keys.length) return wrap(cb, {status: "error", message: "Reg No आवश्यक आहे."});
    var primaryReg = String(p.regNo || p.studentId || "").trim();
    var resolvedMeta = resolveStudentClassForLc_(p.regNo, p.studentId, p.iyatta || "", "", "");
    var regForCheck = resolvedMeta.regNo || primaryReg;
    var feeCheck = regForCheck ? computeStudentFeeSummary_(regForCheck, resolvedMeta.iyatta || p.iyatta || "", currentAcYear_()) : null;
    var stMap = getStudentStatusMap_();
    var stStatusObj = regForCheck ? (stMap[regForCheck.toLowerCase()] || null) : null;
    var activeReq = findLatestLcRequestForReg_(regForCheck || p.regNo, resolvedMeta.studentId || p.studentId);
    if (activeReq) {
      activeReq.feeCheck = feeCheck;
      delete activeReq._rowNum;
    }
    var sh = sgsActiveSs_().getSheetByName("LC");
    if (!sh || sh.getLastRow() < 2) {
      return wrap(cb, {status: "ok", found: false, count: 0, feeCheck: feeCheck, activeRequest: activeReq, studentStatus: stStatusObj ? stStatusObj.status : "ACTIVE"});
    }
    var rowsSeen = {}, all = [];
    keys.forEach(function(k) { findRowsByValue_(sh, 3, k).forEach(function(r) { if (!rowsSeen[r]) { rowsSeen[r] = 1; all.push(r); } }); });
    if (!all.length) {
      return wrap(cb, {status: "ok", found: false, count: 0, feeCheck: feeCheck, activeRequest: activeReq, studentStatus: stStatusObj ? stStatusObj.status : "ACTIVE"});
    }
    var last = Math.max.apply(null, all);
    var r = readRowsAt_(sh, [last], LC_HEADERS.length)[0], t = lcCellText_;
    var data = {admissionDate: t(r[12]), admissionClass: t(r[13]), lcLeaveDate: t(r[14]), lcLeaveClass: t(r[15]), classStartDate: t(r[16]),
      lcNo: t(r[17]), lcDate: t(r[18]), conduct: t(r[19]), progress: t(r[20]), stxt75: t(r[21]), stxt76: t(r[22]), remarks: t(r[23]),
      medium: t(r[24]), nextSchool: t(r[25]), lcCount: t(r[26]), feeStatus: t(r[27]),
      stxt60: t(r[28]), stxt61: t(r[29]), stxt62: t(r[30]), stxt63: t(r[31]), stxt67: t(r[32]), stxt68: t(r[33]), stxt69: t(r[34]), stxt70: t(r[35]), nationalityType: t(r[36]),
      approvedBy: t(r[37]), approvedRole: t(r[38]), approvedAt: t(r[39]), issuedBy: t(r[40])};
    return wrap(cb, {
      status: "ok", found: true, count: all.length, serial: t(r[1]),
      verifySig: t(r[1]) ? qrVerifySig_("LC", t(r[1])) : "",
      timestamp: t(r[0]), data: data,
      activeRequest: activeReq,
      feeCheck: feeCheck,
      studentStatus: stStatusObj ? stStatusObj.status : "ACTIVE"
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// =====================================================================
// ===== LC APPROVAL WORKFLOW (लिपिक Save → Super / Master / वर्गशिक्षक Approval → Issue LC) =====
// =====================================================================
function getLcRequestSheet_(create) {
  if (create) return getOrCreateSheet("LC_Requests", LC_REQUEST_HEADERS);
  return sgsActiveSs_().getSheetByName("LC_Requests");
}

function countLcRequestStats_(iyatta, tukdi) {
  var pending = 0, approved = 0;
  try {
    var sh = getLcRequestSheet_(false);
    if (!sh || sh.getLastRow() < 2) return {pending: 0, approved: 0};
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r[0]) continue;
      if (iyatta && String(r[7] || "").trim() !== iyatta) continue;
      if (tukdi && String(r[8] || "").trim() !== tukdi) continue;
      var st = String(r[9] || "").trim().toLowerCase();
      if (st === "pending") pending++;
      else if (st === "approved") approved++;
    }
  } catch (e) {}
  return {pending: pending, approved: approved};
}

function lcRequestRowToObj_(r) {
  var formObj = {};
  try {
    var rawJson = (r[17] || "").toString().trim();
    if (rawJson) formObj = JSON.parse(rawJson);
  } catch (e) {}
  return {
    requestId: String(r[0] || ""),
    timestamp: String(r[1] || ""),
    createdBy: String(r[2] || ""),
    createdRole: String(r[3] || ""),
    regNo: String(r[4] || ""),
    studentId: String(r[5] || ""),
    fullName: String(r[6] || ""),
    iyatta: String(r[7] || ""),
    tukdi: String(r[8] || ""),
    status: String(r[9] || "Pending"),
    approvedBy: String(r[10] || ""),
    approvedRole: String(r[11] || ""),
    approvedAt: String(r[12] || ""),
    approvalRemark: String(r[13] || ""),
    issuedSerial: String(r[14] || ""),
    issuedAt: String(r[15] || ""),
    issuedBy: String(r[16] || ""),
    form: formObj
  };
}

function resolveStudentClassForLc_(regNo, studentId, fallbackIyatta, fallbackTukdi, fallbackName) {
  var out = {
    iyatta: String(fallbackIyatta || "").trim(),
    tukdi: String(fallbackTukdi || "").trim(),
    fullName: String(fallbackName || "").trim(),
    regNo: String(regNo || "").trim(),
    studentId: String(studentId || "").trim()
  };
  try {
    var list = getRosterCached_("", "", false, true).data || [];
    var rKey = out.regNo.toLowerCase();
    var sKey = out.studentId.toLowerCase();
    for (var i = 0; i < list.length; i++) {
      var st = list[i];
      var sr = String(st.regNo || "").trim().toLowerCase();
      var ss = String(st.studentId || "").trim().toLowerCase();
      if ((rKey && sr === rKey) || (sKey && ss === sKey)) {
        if (st.iyatta) out.iyatta = String(st.iyatta).trim();
        if (st.tukdi !== undefined && st.tukdi !== null && String(st.tukdi).trim() !== "") out.tukdi = String(st.tukdi).trim();
        if (st.fullName) out.fullName = String(st.fullName).trim();
        if (st.regNo) out.regNo = String(st.regNo).trim();
        if (st.studentId) out.studentId = String(st.studentId).trim();
        break;
      }
    }
  } catch (e) {}
  return out;
}

function resolveUserDisplayName_(username) {
  var u = String(username || "").trim();
  if (!u) return "";
  try {
    var uSh = getUsersSheet();
    if (uSh && uSh.getLastRow() > 1) {
      var rows = uSh.getRange(2, 1, uSh.getLastRow() - 1, 5).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0] || "").trim().toLowerCase() === u.toLowerCase()) {
          var lbl = String(rows[i][3] || "").trim();
          return lbl ? (lbl + " (" + u + ")") : u;
        }
      }
    }
  } catch (e) {}
  return u;
}

function doSaveLcRequest(d) {
  var role = normRole_(d.requesterRole);
  if (d._authed && !isMasterOrClerk_(role)) {
    return {status:"error", code:"forbidden", message:"LC विनंती जतन करण्याचा अधिकार Super / Master / लिपिक (Certificate User) यांना आहे."};
  }
  var payload = {};
  if (d.payloadJson) {
    try { payload = JSON.parse(d.payloadJson); } catch (e) { payload = {}; }
  }
  var regNo = String(d.stxt1 || d.regNo || payload.stxt1 || payload.regNo || "").trim();
  var studentId = String(d.studentId || payload.studentId || "").trim();
  var fullName = String(d.firstName || d.fullName || payload.firstName || payload.fullName || "").trim();
  if (!fullName) {
    return {status:"error", message:"विद्यार्थ्याचे संपूर्ण नाव आवश्यक आहे."};
  }
  var mergedForm = {
    stxt1: regNo,
    studentId: studentId,
    firstName: fullName,
    gender: String(d.gender || payload.gender || ""),
    dob: String(d.dob || payload.dob || ""),
    dobWords: String(d.dobWords || payload.dobWords || ""),
    iyatta: String(d.iyatta || payload.iyatta || ""),
    tukdi: String(d.tukdi || payload.tukdi || ""),
    religion: String(d.religion || payload.religion || ""),
    caste: String(d.caste || payload.caste || ""),
    subcaste: String(d.subcaste || payload.subcaste || ""),
    motherName: String(d.motherName || payload.motherName || ""),
    birthPlace: String(d.birthPlace || payload.birthPlace || ""),
    prevSchool: String(d.prevSchool || payload.prevSchool || ""),
    aadhar: String(d.aadhar || payload.aadhar || ""),
    pen: String(d.pen || payload.pen || ""),
    bookNo: String(d.bookNo || payload.bookNo || ""),
    nationality: String(d.nationality || payload.nationality || "भारतीय"),
    motherTongue: String(d.motherTongue || payload.motherTongue || "मराठी"),
    admissionDate: String(d.admissionDate || payload.admissionDate || ""),
    admissionClass: String(d.admissionClass || payload.admissionClass || ""),
    lcLeaveDate: String(d.lcLeaveDate || payload.lcLeaveDate || ""),
    lcLeaveClass: String(d.lcLeaveClass || payload.lcLeaveClass || ""),
    classStartDate: String(d.classStartDate || payload.classStartDate || ""),
    lcDate: String(d.lcDate || payload.lcDate || ""),
    conduct: String(d.conduct || payload.conduct || "चांगली"),
    progress: String(d.progress || payload.progress || "चांगली"),
    stxt75: String(d.stxt75 || payload.stxt75 || ""),
    stxt76: String(d.stxt76 || payload.stxt76 || ""),
    remarks: String(d.remarks || payload.remarks || ""),
    medium: String(d.medium || payload.medium || ""),
    nextSchool: String(d.nextSchool || payload.nextSchool || ""),
    lcCount: String(d.lcCount || payload.lcCount || "1"),
    feeStatus: String(d.feeStatus || payload.feeStatus || ""),
    stxt60: String(d.stxt60 || payload.stxt60 || ""),
    stxt61: String(d.stxt61 || payload.stxt61 || ""),
    stxt62: String(d.stxt62 || payload.stxt62 || ""),
    stxt63: String(d.stxt63 || payload.stxt63 || ""),
    stxt67: String(d.stxt67 || payload.stxt67 || ""),
    stxt68: String(d.stxt68 || payload.stxt68 || ""),
    stxt69: String(d.stxt69 || payload.stxt69 || ""),
    stxt70: String(d.stxt70 || payload.stxt70 || ""),
    nationalityType: String(d.nationalityType || payload.nationalityType || "जन्माने")
  };
  // Never store a pre-generated LC serial in draft request
  mergedForm.lcNo = "";

  var resolved = resolveStudentClassForLc_(regNo, studentId, mergedForm.iyatta || mergedForm.lcLeaveClass, mergedForm.tukdi, fullName);
  mergedForm.stxt1 = resolved.regNo || regNo;
  mergedForm.studentId = resolved.studentId || studentId;
  mergedForm.firstName = resolved.fullName || fullName;
  mergedForm.iyatta = resolved.iyatta || mergedForm.iyatta;
  mergedForm.tukdi = resolved.tukdi || mergedForm.tukdi;

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var sh = getLcRequestSheet_(true);
    var reqId = String(d.requestId || "").trim();
    var rowNum = reqId ? findRowByKey(sh, 1, reqId) : 0;
    if (!rowNum && (mergedForm.stxt1 || mergedForm.studentId) && sh.getLastRow() >= 2) {
      var prevReq = findLatestLcRequestForReg_(mergedForm.stxt1, mergedForm.studentId);
      if (prevReq && prevReq.status !== "Issued" && prevReq._rowNum) {
        rowNum = prevReq._rowNum;
      }
    }
    var ts = istTimestamp_();
    var creator = resolveUserDisplayName_(d.requesterUser) || role || "cert";
    var payloadStr = JSON.stringify(mergedForm);

    if (rowNum) {
      var existing = sh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).getValues()[0];
      var curStatus = String(existing[9] || "").trim();
      if (curStatus === "Issued") {
        return {status:"error", message:"हा LC आधीच Issue झाला आहे (लि.स.क्र. " + (existing[14] || "") + "). दुरुस्तीसाठी 'दुरुस्तीसह पुनर्प्रिंट (तोच LC क्र.)' वापरा."};
      }
      var keepApproved = (curStatus === "Approved") && String(d.resetApproval || "") !== "1";
      var updatedRow = [
        existing[0], ts, existing[2] || creator, existing[3] || role,
        mergedForm.stxt1, mergedForm.studentId, mergedForm.firstName,
        mergedForm.iyatta, mergedForm.tukdi,
        keepApproved ? "Approved" : "Pending",
        keepApproved ? String(existing[10] || "") : "",
        keepApproved ? String(existing[11] || "") : "",
        keepApproved ? String(existing[12] || "") : "",
        keepApproved ? String(existing[13] || "") : "",
        "", "", "", payloadStr
      ];
      sh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).setValues([updatedRow]);
      var objU = lcRequestRowToObj_(updatedRow);
      try { objU.feeCheck = computeStudentFeeSummary_(mergedForm.stxt1, mergedForm.iyatta, currentAcYear_()); } catch (eFc1) {}
      return {
        rowIndex: rowNum,
        mode: keepApproved ? "updated_approved" : "updated",
        serial: String(existing[0]),
        ref: mergedForm.stxt1 + " " + mergedForm.firstName,
        extra: {request: objU, feeCheck: objU.feeCheck || null},
        message: keepApproved
          ? ("✅ LC माहिती अद्ययावत झाली! (मंजुरी कायम: " + (objU.approvedBy || objU.approvedRole || "मंजूर") + ") — आता 'Issue LC (क्रमांक मिळवा)' दाबू शकता.")
          : ("✅ LC माहिती अपडेट होऊन परवानगीसाठी पाठवली (Request ID: " + existing[0] + "). परवानगी मिळाल्यानंतर 'Issue LC' सक्रिय होईल.")
      };
    }

    var newReqId = "LCR" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMddHHmmss") + Math.floor(100 + Math.random() * 900);
    var newRow = [
      newReqId, ts, creator, role,
      mergedForm.stxt1, mergedForm.studentId, mergedForm.firstName,
      mergedForm.iyatta, mergedForm.tukdi,
      "Pending", "", "", "", "", "", "", "", payloadStr
    ];
    ensureRows_(sh, sh.getLastRow() + 1);
    sh.appendRow(newRow);
    var objN = lcRequestRowToObj_(newRow);
    try { objN.feeCheck = computeStudentFeeSummary_(mergedForm.stxt1, mergedForm.iyatta, currentAcYear_()); } catch (eFc2) {}
    try {
      fcmNotifyRoles_(
        ["super", "master", "teacher"],
        mergedForm.iyatta, mergedForm.tukdi,
        "📄 नवीन LC परवानगी विनंती",
        (mergedForm.firstName || "विद्यार्थी") + " (" + (mergedForm.iyatta || "") + " " + (mergedForm.tukdi || "") + ", रजि. क्र. " + (mergedForm.stxt1 || "") + ")",
        "sgs_lc_approval",
        "lc",
        true,
        "lc_req_" + newReqId,
        d.requesterUser || ""
      );
    } catch (eFcmLc1) {}
    return {
      rowIndex: sh.getLastRow(),
      mode: "created",
      serial: newReqId,
      ref: mergedForm.stxt1 + " " + mergedForm.firstName,
      extra: {request: objN, feeCheck: objN.feeCheck || null},
      message: "✅ LC माहिती Save झाली! Super Master / Master / वर्गशिक्षक (" + (mergedForm.iyatta || "—") + " " + (mergedForm.tukdi || "") + ") यांच्या परवानगीसाठी पाठवली."
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function buildLcRequestsObj_(p) {
  var role = normRole_(p.requesterRole);
  if (p._authed && !isMasterOrClerk_(role) && role !== "teacher") {
    return {status:"error", code:"forbidden", message:"LC परवानगी यादी पाहण्याचा अधिकार Super / Master / लिपिक / वर्गशिक्षकांना आहे."};
  }
  var statusFilter = String(p.status || "").trim().toLowerCase();
  var tc = (role === "teacher") ? scholarClassOf_(p._tClass) : null;
  if (role === "teacher" && (!tc || !tc.iyatta)) {
    return {status:"ok", data:[], pendingCount:0, approvedCount:0, myClassLabel:""};
  }

  var sh = getLcRequestSheet_(false);
  var out = [];
  var curYrLc = currentAcYear_();
  var concMapLc = getFeeConcessionsMap_(curYrLc);
  var feeMapLc = {};
  try {
    feesEnsureMigrated_();
    feesSummaryRows_(curYrLc).forEach(function(fr) {
      var rg = String(fr[0] || "").trim().toLowerCase();
      if (rg) feeMapLc[rg] = { paid: parseFloat(fr[6]) || 0, opening: parseFloat(fr[11]) || 0 };
    });
  } catch (eFmLc) {}
  if (sh && sh.getLastRow() > 1) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r[0]) continue;
      if (role === "teacher") {
        var rIya = String(r[7] || "").trim().toLowerCase();
        var rTuk = String(r[8] || "").trim().toLowerCase();
        if (rIya !== String(tc.iyatta || "").trim().toLowerCase()) continue;
        if (tc.tukdi && rTuk && rTuk !== String(tc.tukdi || "").trim().toLowerCase()) continue;
      }
      var obj = lcRequestRowToObj_(r);
      if (statusFilter && statusFilter !== "all" && obj.status.toLowerCase() !== statusFilter) continue;
      var rgK = String(obj.regNo || "").trim().toLowerCase();
      var clsFeeLc = getTotalFeeForClass_(obj.iyatta);
      var concLc = (rgK && concMapLc[rgK]) ? (parseFloat(concMapLc[rgK].amount) || 0) : 0;
      var netTotalLc = Math.max(0, clsFeeLc - concLc);
      var fRowLc = (rgK && feeMapLc[rgK]) ? feeMapLc[rgK] : { paid: 0, opening: 0 };
      var pendLc = Math.max(0, fRowLc.opening + netTotalLc - fRowLc.paid);
      obj.feeCheck = {
        classFee: clsFeeLc,
        concession: concLc,
        totalFee: netTotalLc,
        openingDue: fRowLc.opening,
        feePaid: fRowLc.paid,
        pendingFee: pendLc,
        feeClear: pendLc <= 0
      };
      out.push(obj);
    }
  }
  var prio = {pending: 0, approved: 1, rejected: 2, issued: 3};
  out.sort(function(a, b) {
    var pa = prio[a.status.toLowerCase()]; if (pa === undefined) pa = 9;
    var pb = prio[b.status.toLowerCase()]; if (pb === undefined) pb = 9;
    if (pa !== pb) return pa - pb;
    return a.requestId > b.requestId ? -1 : 1;
  });
  var pendC = out.filter(function(x) { return x.status.toLowerCase() === "pending"; }).length;
  var appC = out.filter(function(x) { return x.status.toLowerCase() === "approved"; }).length;
  return {
    status: "ok",
    data: out,
    records: out,
    pendingCount: pendC,
    approvedCount: appC,
    myClassLabel: tc ? (tc.iyatta + (tc.tukdi ? (" " + tc.tukdi) : "")) : ""
  };
}

function doGetLcRequests(p, cb) {
  try {
    return wrap(cb, buildLcRequestsObj_(p));
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doReviewLcRequest(d) {
  var role = normRole_(d.requesterRole);
  if (!canApproveLcRole_(role)) {
    return {status:"error", code:"forbidden", message:"LC परवानगी देण्याचा अधिकार फक्त Super Master, Master किंवा संबंधित वर्गशिक्षकांना आहे. लिपिक (Certificate User) स्वतः परवानगी देऊ शकत नाहीत."};
  }
  var reqId = String(d.requestId || "").trim();
  var decision = String(d.decision || d.status || "").trim();
  if (decision.toLowerCase() === "approved" || decision.toLowerCase() === "approve") decision = "Approved";
  else if (decision.toLowerCase() === "rejected" || decision.toLowerCase() === "reject") decision = "Rejected";
  else return {status:"error", message:"RequestId व वैध निर्णय (Approved / Rejected) आवश्यक आहे."};
  if (!reqId) return {status:"error", message:"RequestId आवश्यक आहे."};

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var sh = getLcRequestSheet_(false);
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"LC परवानगी विनंती सापडली नाही."};
    var rowNum = findRowByKey(sh, 1, reqId);
    if (!rowNum) return {status:"error", message:"LC विनंती सापडली नाही (" + reqId + ")."};
    var row = sh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).getValues()[0];
    if (String(row[9] || "").trim() === "Issued") {
      return {status:"error", message:"हा LC आधीच Issue झाला आहे (लि.स.क्र. " + (row[14] || "") + ")."};
    }
    if (role === "teacher") {
      var tc = scholarClassOf_(d._tClass);
      if (!tc.iyatta) return {status:"error", code:"forbidden", message:"तुमच्या User ला वर्ग नेमलेला नाही."};
      var rIya = String(row[7] || "").trim().toLowerCase();
      var rTuk = String(row[8] || "").trim().toLowerCase();
      if (rIya !== String(tc.iyatta || "").trim().toLowerCase() || (tc.tukdi && rTuk && rTuk !== String(tc.tukdi || "").trim().toLowerCase())) {
        return {status:"error", code:"forbidden", message:"आपण फक्त स्वतःच्या वर्गाच्या (" + tc.iyatta + " " + tc.tukdi + ") विद्यार्थ्यांच्या LC ला परवानगी देऊ शकता."};
      }
    }
    var approverName = resolveUserDisplayName_(d.requesterUser) || (role === "teacher" ? "वर्ग शिक्षक" : role);
    var approvedAt = istTimestamp_();
    var remark = String(d.remark || d.remarks || "").trim();
    row[9] = decision;
    row[10] = approverName;
    row[11] = role;
    row[12] = approvedAt;
    row[13] = remark;
    sh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).setValues([row]);
    var obj = lcRequestRowToObj_(row);
    try {
      var lcDecTxt = decision === "Approved" ? "मंजूर ✅" : "नामंजूर ❌";
      fcmNotifyRoles_(
        ["cert"],
        row[7] || "", row[8] || "",
        "📜 LC विनंती " + lcDecTxt,
        (row[6] || "विद्यार्थी") + " (" + (row[7] || "") + " " + (row[8] || "") + ") — निर्णय: " + approverName,
        "sgs_lc_approval",
        "lc",
        true,
        "lc_rev_" + reqId,
        d.requesterUser || ""
      );
    } catch (eFcmLc2) {}
    var msg = decision === "Approved"
      ? ("✅ LC परवानगी मंजूर झाली! (" + approverName + ") — आता लिपिक 'Issue LC' करून क्रमांक काढू शकतात.")
      : ("❌ LC विनंती नामंजूर केली (" + approverName + ").");
    return {
      rowIndex: rowNum,
      mode: "updated",
      serial: reqId,
      ref: reqId + ":" + decision,
      extra: {request: obj},
      message: msg
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function doIssueLcFromRequest(d) {
  var role = normRole_(d.requesterRole);
  if (d._authed && !isMasterOrClerk_(role)) {
    return {status:"error", code:"forbidden", message:"LC Issue करण्याचा अधिकार Super / Master / लिपिक यांना आहे."};
  }
  var reqId = String(d.requestId || "").trim();
  if (!reqId) return {status:"error", message:"RequestId आवश्यक आहे. प्रथम LC माहिती Save करा आणि परवानगी घ्या."};

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var reqSh = getLcRequestSheet_(false);
    if (!reqSh || reqSh.getLastRow() < 2) return {status:"error", message:"LC विनंती सापडली नाही."};
    var rowNum = findRowByKey(reqSh, 1, reqId);
    if (!rowNum) return {status:"error", message:"LC विनंती सापडली नाही (" + reqId + ")."};
    var reqRow = reqSh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).getValues()[0];
    var statusNow = String(reqRow[9] || "").trim();
    if (statusNow === "Issued") {
      return {
        status:"error",
        code:"duplicate_lc",
        existingSerial: String(reqRow[14] || "").trim(),
        message:"हा LC आधीच Issue झाला आहे (लि.स.क्र. " + (reqRow[14] || "") + "). नवीन क्रमांक न देता दुरुस्तीसाठी 'दुरुस्तीसह पुनर्प्रिंट (तोच LC क्र.)' वापरा."
      };
    }
    if (statusNow === "Rejected") {
      return {status:"error", code:"rejected", message:"ही LC विनंती नामंजूर आहे (" + (reqRow[10] || "") + "). कृपया माहिती दुरुस्त करून पुन्हा Save करा."};
    }
    var appBy = String(reqRow[10] || "").trim();
    var appRole = String(reqRow[11] || "").trim();
    var appAt = String(reqRow[12] || "").trim();
    if (statusNow !== "Approved") {
      if (role === "super" || role === "master") {
        appBy = resolveUserDisplayName_(d.requesterUser) || role;
        appRole = role;
        appAt = istTimestamp_();
      } else {
        return {
          status: "error",
          code: "approval_required",
          message: "⏳ अद्याप Super Master / Master / वर्गशिक्षक यांची परवानगी मिळालेली नाही. परवानगी मिळाल्यानंतरच 'Issue LC' व क्रमांक तयार होईल."
        };
      }
    }

    var form = {};
    try { form = JSON.parse(String(reqRow[17] || "{}")); } catch (e) { form = {}; }
    if (d.payloadJson) {
      try {
        var latestP = JSON.parse(d.payloadJson);
        Object.keys(latestP).forEach(function(k) {
          if (k !== "lcNo" && latestP[k] !== undefined && latestP[k] !== null) form[k] = latestP[k];
        });
      } catch (e2) {}
    }

    var lcSh = getOrCreateSheet("LC", LC_HEADERS);
    var reqRegNoCheck = String(form.stxt1 || reqRow[4] || "").trim();
    if (reqRegNoCheck && String(d.forceNewLcAfterVoid || "") !== "1") {
      var existActLc2 = findActiveLcByRegNo_(sgsActiveSs_(), reqRegNoCheck, currentAcYear_());
      if (existActLc2) {
        return {
          status: "error",
          code: "duplicate_lc",
          existingSerial: existActLc2.serial,
          existingLc: existActLc2,
          message: "⚠️ या विद्यार्थ्यासाठी (रजि. क्र. " + reqRegNoCheck + ") आधीच सक्रिय LC क्रमांक " + existActLc2.serial + " दिलेला आहे! दुरुस्ती करायची असल्यास 'दुरुस्तीसह पुनर्प्रिंट (तोच LC क्र.)' वापरा."
        };
      }
    }
    var lcSerial = getNextSerial(lcSh);
    var issuedAt = istTimestamp_();
    var issuedBy = resolveUserDisplayName_(d.requesterUser) || role;
    var lcRow = [
      issuedAt,
      lcSerial,
      form.stxt1 || reqRow[4] || "",
      form.firstName || reqRow[6] || "",
      form.gender || "",
      form.dob || "",
      form.dobWords || "",
      form.iyatta || reqRow[7] || "",
      form.religion || "",
      form.caste || "",
      form.nationality || "भारतीय",
      form.motherTongue || "मराठी",
      form.admissionDate || "",
      form.admissionClass || "",
      form.lcLeaveDate || "",
      form.lcLeaveClass || "",
      form.classStartDate || "",
      String(lcSerial),
      form.lcDate || todayStr(),
      form.conduct || "चांगली",
      form.progress || "चांगली",
      form.stxt75 || "",
      form.stxt76 || "",
      form.remarks || "",
      form.medium || "",
      form.nextSchool || "",
      form.lcCount || "1",
      form.feeStatus || "",
      form.stxt60 || "",
      form.stxt61 || "",
      form.stxt62 || "",
      form.stxt63 || "",
      form.stxt67 || "",
      form.stxt68 || form.lcLeaveDate || "",
      form.stxt69 || "",
      form.stxt70 || "",
      form.nationalityType || "जन्माने",
      appBy,
      appRole,
      appAt,
      issuedBy
    ];
    var wRes = writeRow(lcSh, 0, lcRow);

    form.lcNo = String(lcSerial);
    reqRow[9] = "Issued";
    reqRow[10] = appBy;
    reqRow[11] = appRole;
    reqRow[12] = appAt;
    reqRow[14] = String(lcSerial);
    reqRow[15] = issuedAt;
    reqRow[16] = issuedBy;
    reqRow[17] = JSON.stringify(form);
    reqSh.getRange(rowNum, 1, 1, LC_REQUEST_HEADERS.length).setValues([reqRow]);
    var objOut = lcRequestRowToObj_(reqRow);
    var markedLeft = false;
    var regIssued = String(form.stxt1 || reqRow[4] || "").trim();
    if (String(d.keepActive || "") !== "1" && regIssued) {
      try {
        markStudentStatus_(
          regIssued,
          form.studentId || reqRow[5] || "",
          form.firstName || reqRow[6] || "",
          form.iyatta || reqRow[7] || "",
          form.tukdi || reqRow[8] || "",
          "LEFT",
          String(lcSerial),
          form.lcLeaveDate || todayStr(),
          issuedBy
        );
        markedLeft = true;
      } catch (eLeft) {}
    }

    return {
      rowIndex: wRes.rowIndex,
      mode: "issued",
      serial: String(lcSerial),
      verifySig: qrVerifySig_("LC", String(lcSerial)),
      ref: "LC#" + lcSerial + " (" + (reqRow[6] || "") + ")",
      extra: {request: objOut, studentStatus: markedLeft ? "LEFT" : "ACTIVE"},
      message: "✅ LC Issue झाला! (लि.स.क्र. " + lcSerial + ")" + (markedLeft ? " • विद्यार्थी यादीत 'Left / LC Issued' नोंदवले" : "") + " | मंजुरी: " + appBy
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

// =====================================================================
// ===== V19.60 — (१) बदलांचा इतिहास (Audit)  (२) डेटा तपासणी  (३) वर्ष-अखेर पूर्वतपासणी  (४) Sheet क्षमता  (५) वेळ-मोजणी =====
// सर्व नवे वाचन-action फक्त वाचतात. एकमेव नवे लिखाण: Student_Audit (Students update/upsert वर, try/catch मध्ये — Save कधीही अडवत नाही).
// =====================================================================
var AUDIT_HEADERS = ["Timestamp", "User", "Role", "RegNo", "Action", "Field", "Old", "New"];
function auditNorm_(v) {
  if (v === null || v === undefined) return "";
  if (Object.prototype.toString.call(v) === "[object Date]") return fmt(v) || "";
  return String(v).trim();
}
function auditShow_(field, v) {
  if (!v) return "";   // V19.61: फोन क्रमांक मास्क करत नाही (मालकाचा निर्णय); फक्त आधार मास्क
  if (field === "Aadhar") return v.length > 4 ? "XXXX-XXXX-" + v.slice(-4) : v;   // आधार पूर्ण साठवत नाही
  return v.length > 160 ? v.slice(0, 157) + "…" : v;
}
function auditStudentChange_(oldRow, newRow, d, action) {
  var regNo = auditNorm_(newRow[2]), rows = [], ts = new Date().toLocaleString("en-IN");
  var user = d.auditUser || d.requesterUser || "", role = d.auditRole || d.requesterRole || "";
  if (!regNo) return;
  if (!oldRow) {
    rows.push([ts, user, role, regNo, action, "—", "", "नवीन विद्यार्थी नोंद"]);
  } else {
    for (var i = 1; i < MAIN_HEADERS.length; i++) {
      var a = auditNorm_(oldRow[i]), b = auditNorm_(newRow[i]);
      if (a === b) continue;
      rows.push([ts, user, role, regNo, action, MAIN_HEADERS[i], auditShow_(MAIN_HEADERS[i], a), auditShow_(MAIN_HEADERS[i], b)]);
    }
  }
  if (!rows.length) return;
  var sh = getOrCreateSheet("Student_Audit", AUDIT_HEADERS);
  ensureRows_(sh, sh.getLastRow() + rows.length);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, AUDIT_HEADERS.length).setValues(rows);
}
function auditTimeText_(v) {
  if (Object.prototype.toString.call(v) === "[object Date]") { try { return Utilities.formatDate(v, "Asia/Kolkata", "dd/MM/yyyy HH:mm"); } catch (e) { return String(v); } }
  return (v === null || v === undefined) ? "" : String(v);
}
function authSuperMaster_(p, what) {
  if (!p._authed) return "Token सह Login आवश्यक आहे — कृपया पुन्हा Login करा.";
  if (!isMasterOrClerk_(p.requesterRole)) return what + " पाहण्याचा अधिकार Super / Master / लिपिक यांना आहे.";
  return "";
}
function authSuperOnly_(p, what) {
  if (!p._authed) return "Token सह Login आवश्यक आहे — कृपया पुन्हा Login करा.";
  if (p.requesterRole !== "super") return what + " पाहण्याचा अधिकार फक्त Super ला आहे.";
  return "";
}
function doGetStudentAudit(p, cb) {
  try {
    var e = authSuperMaster_(p, "बदलांचा इतिहास"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var regNo = (p.regNo || "").toString().trim();
    if (!regNo) return wrap(cb, {status: "error", message: "Reg No आवश्यक आहे."});
    var ss = sgsActiveSs_(), CAP = 300;
    // (१) फील्ड-स्तरीय बदल (मुख्य Student_Audit + मासिक Archive मधील StudentAudit_YYYY_MM)
    var changes = [], ash = ss.getSheetByName("Student_Audit");
    var auditBooks = [];
    var curYrA = currentAcYear_();
    var mArCur = monthlyArchSS_(curYrA, false);
    if (mArCur) auditBooks.push(mArCur);
    try {
      var prevStart = acYearStart_(curYrA) - 1;
      var prevYrA = prevStart + "-" + String(prevStart + 1).slice(-2);
      var mArPrev = monthlyArchSS_(prevYrA, false);
      if (mArPrev) auditBooks.push(mArPrev);
    } catch (ePrv) {}
    auditBooks.forEach(function(bk) {
      var aNames = [];
      bk.getSheets().forEach(function(s0) { if (/^StudentAudit_\d{4}_\d{2}$/.test(s0.getName())) aNames.push(s0.getName()); });
      aNames.sort();
      aNames.forEach(function(nm) {
        var s1 = bk.getSheetByName(nm);
        if (s1 && s1.getLastRow() > 1) {
          readRowsAt_(s1, findRowsByValue_(s1, 4, regNo), AUDIT_HEADERS.length).forEach(function(r) {
            changes.push({time: auditTimeText_(r[0]), user: r[1], role: r[2], action: r[4], field: r[5], oldVal: r[6], newVal: r[7]});
          });
        }
      });
    });
    if (ash && ash.getLastRow() > 1) {
      readRowsAt_(ash, findRowsByValue_(ash, 4, regNo), AUDIT_HEADERS.length).forEach(function(r) {
        changes.push({time: auditTimeText_(r[0]), user: r[1], role: r[2], action: r[4], field: r[5], oldVal: r[6], newVal: r[7]});
      });
    }
    changes.reverse();
    // (२) Activity Log (कोणी कोणती कृती केली — फील्ड नाही) — मुख्य + मासिक Archive (शेवटचे १२ महिने)
    var logs = [], logMap = {};
    ss.getSheets().forEach(function(sh) { var n = sh.getName(); if (/^Log_\d{4}_\d{2}$/.test(n)) logMap[n] = sh; });
    auditBooks.forEach(function(bk) {
      bk.getSheets().forEach(function(sh) { var n = sh.getName(); if (/^Log_\d{4}_\d{2}$/.test(n) && !logMap[n]) logMap[n] = sh; });
    });
    var names = Object.keys(logMap).sort().reverse();
    names.slice(0, 12).forEach(function(n) {
      if (logs.length >= CAP) return;
      var sh = logMap[n], rs = readRowsAt_(sh, findRowsByValue_(sh, 5, regNo), 5);
      rs.reverse().forEach(function(r) { if (logs.length < CAP) logs.push({time: auditTimeText_(r[0]), user: r[1], role: r[2], action: r[3]}); });
    });
    if (!logMigrated_()) {
      var lg = ss.getSheetByName("Log");
      if (lg && lg.getLastRow() > 1) readRowsAt_(lg, findRowsByValue_(lg, 5, regNo), 5).reverse().forEach(function(r) { if (logs.length < CAP) logs.push({time: auditTimeText_(r[0]), user: r[1], role: r[2], action: r[3]}); });
    }
    // (३) वर्ग-बढती
    var promos = [], pl = ss.getSheetByName("PromotionLog");
    if (pl && pl.getLastRow() > 1) {
      readRowsAt_(pl, findRowsByValue_(pl, 3, regNo), PROMO_LOG_HEADERS.length).forEach(function(r) {
        promos.push({time: auditTimeText_(r[0]), from: (r[4] || "") + (r[5] ? "-" + r[5] : "") + " (" + (r[6] || "") + ")", to: (r[7] || "") + " (" + (r[8] || "") + ")", by: r[9], undone: (r[10] || "") === "Y"});
      });
      promos.reverse();
    }
    return wrap(cb, {status: "ok", regNo: regNo, hasAuditSheet: !!ash, changes: changes.slice(0, CAP), logs: logs, promotions: promos});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// ---------- डेटा तपासणी (Super) ----------
var DQ_TYPES = ["dup_reg", "dob_missing", "dob_invalid", "wa_missing", "wa_bad", "age_mismatch", "photo_missing"];
function dqParseDob_(v) {
  var s = (v === null || v === undefined) ? "" : String(v).trim();
  if (!s) return null;
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), y, mo, d;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else { m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(s); if (!m) return null; d = +m[1]; mo = +m[2]; y = +m[3]; }
  var dt = new Date(y, mo - 1, d);
  return (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) ? dt : null;
}
function dqWaState_(v) {   // "ok" | "missing" | "bad"
  var raw = (v === null || v === undefined) ? "" : String(v).trim();
  if (!raw) return "missing";
  var dg = raw.replace(/\D/g, "");
  if (dg.length === 12 && dg.indexOf("91") === 0) dg = dg.slice(2);
  else if (dg.length === 11 && dg.charAt(0) === "0") dg = dg.slice(1);
  return (dg.length === 10 && /^[6-9]/.test(dg)) ? "ok" : "bad";
}
// परत: {byStudent: {key: [types]}, rows: [[type, regNo, name, cls, tukdi, roll, detail], ...]}
function dqCompute_(roster, ageTol) {
  var now = new Date(), maxYear = now.getFullYear() - 4, rows = [], by = {}, cnt = {};
  function add(st, type, detail) {
    rows.push([type, st.regNo, st.fullName, st.iyatta, st.tukdi, st.rollNo, detail]);
    var k = (st.regNo || "").toString().trim().toLowerCase() || ("#" + rows.length);
    (by[k] = by[k] || []).push(type);
  }
  var seen = {};
  roster.forEach(function(st) { var k = (st.regNo || "").toString().trim().toLowerCase(); if (k) (seen[k] = seen[k] || []).push(st); });
  roster.forEach(function(st) {
    var k = (st.regNo || "").toString().trim().toLowerCase();
    if (k && seen[k].length > 1) add(st, "dup_reg", "हा Reg No " + seen[k].length + " वेळा आहे (" + seen[k].map(function(x) { return (x.iyatta || "") + (x.tukdi ? "-" + x.tukdi : "") + " / " + (x.fullName || ""); }).join("; ") + ")");
    var dobRaw = (st.dob === null || st.dob === undefined) ? "" : String(st.dob).trim(), dob = dqParseDob_(dobRaw);
    if (!dobRaw) add(st, "dob_missing", "जन्मतारीख रिकामी");
    else if (!dob) add(st, "dob_invalid", "जन्मतारीख वाचता येत नाही: " + dobRaw);
    else if (dob.getFullYear() < 1995 || dob.getFullYear() > maxYear) add(st, "dob_invalid", "जन्मतारीख अशक्य वाटते: " + dobRaw);
    else {
      var cn = parseInt(String(st.iyatta || "").replace(/\D/g, ""), 10);
      if (cn >= 5 && cn <= 10) {
        var ys = acYearStart_(normAcYear_(st.acYear)), ref = new Date(ys, 5, 1);
        var age = ref.getFullYear() - dob.getFullYear() - ((ref.getMonth() < dob.getMonth() || (ref.getMonth() === dob.getMonth() && ref.getDate() < dob.getDate())) ? 1 : 0);
        var exp = cn + 5;
        if (Math.abs(age - exp) >= ageTol) add(st, "age_mismatch", "वय " + age + " (१ जून " + ys + " रोजी) — इयत्ता " + cn + " साठी अपेक्षित ≈ " + exp);
      }
    }
    var ws = dqWaState_(st.whatsappMobile);
    if (ws === "missing") add(st, "wa_missing", "WhatsApp क्रमांक रिकामा");
    else if (ws === "bad") add(st, "wa_bad", "WhatsApp क्रमांक १० अंकी वैध नाही: " + String(st.whatsappMobile));
    if (!String(st.photoUrl || "").trim()) add(st, "photo_missing", "फोटो नाही");
  });
  rows.forEach(function(r) { cnt[r[0]] = (cnt[r[0]] || 0) + 1; });
  return {byStudent: by, rows: rows, counts: cnt};
}
function doGetDataQuality(p, cb) {
  try {
    var e = authSuperOnly_(p, "डेटा तपासणी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var tol = Math.max(1, parseInt(p.ageTol, 10) || 3);
    var roster = getRosterCached_("", "", false).data;
    var q = dqCompute_(roster, tol), type = (p.type || "").toString().trim();
    if (type) {
      if (DQ_TYPES.indexOf(type) === -1) return wrap(cb, {status: "error", message: "अज्ञात प्रकार."});
      var list = q.rows.filter(function(r) { return r[0] === type; }), LIM = 3000;
      list.sort(function(a, b) { return arClassCmp_(a[3], b[3]) || (String(a[4]) < String(b[4]) ? -1 : (String(a[4]) > String(b[4]) ? 1 : 0)) || ((parseInt(a[5], 10) || 0) - (parseInt(b[5], 10) || 0)); });
      return wrap(cb, {status: "ok", type: type, total: list.length, truncated: list.length > LIM, rows: list.slice(0, LIM)});
    }
    var byClass = {};
    roster.forEach(function(st) {
      var c = (st.iyatta || "—").toString(), o = byClass[c] || (byClass[c] = {cls: c, students: 0, withIssues: 0, byType: {}});
      o.students++;
      var k = (st.regNo || "").toString().trim().toLowerCase(), t = q.byStudent[k] || [];
      if (t.length) o.withIssues++;
    });
    q.rows.forEach(function(r) { var o = byClass[(r[3] || "—").toString()]; if (o) o.byType[r[0]] = (o.byType[r[0]] || 0) + 1; });
    var studentsWithIssues = Object.keys(q.byStudent).length;
    return wrap(cb, {status: "ok", total: roster.length, studentsWithIssues: studentsWithIssues, counts: q.counts, ageTol: tol,
      classes: Object.keys(byClass).map(function(k) { return byClass[k]; }).sort(function(a, b) { return arClassCmp_(a.cls, b.cls); })});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// ---------- वर्ष-अखेर पूर्वतपासणी (Super) — फक्त वाचन ----------
function doGetYearEndCheck(p, cb) {
  try {
    var e = authSuperOnly_(p, "वर्ष-अखेर पूर्वतपासणी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var cur = currentAcYear_(), ss = sgsActiveSs_();
    var roster = getRosterCached_("", "", false).data;
    var dues = computeCarryDues_(cur), dueMap = {};
    dues.list.forEach(function(x) { dueMap[(x.regNo || "").toString().trim().toLowerCase()] = x.due; });
    // LC: सर्व नोंदी एकाच वाचनात (Student ID = स्तंभ ३, LC No = १८, LC Date = १९); प्रत्येक Reg No ची शेवटची नोंद
    var lcMap = {}, lcSh = ss.getSheetByName("LC");
    if (lcSh && lcSh.getLastRow() > 1) {
      lcSh.getRange(2, 1, lcSh.getLastRow() - 1, 19).getValues().forEach(function(r) {
        var k = (r[2] || "").toString().trim().toLowerCase(); if (!k) return;
        var o = lcMap[k] || (lcMap[k] = {n: 0}); o.n++; o.lcNo = lcCellText_(r[17]); o.lcDate = lcCellText_(r[18]);
      });
    }
    var q = dqCompute_(roster, 3), last = CLASS_ORDER_SRV[CLASS_ORDER_SRV.length - 1];
    var classes = {}, duesList = [], lcList = [], unknown = 0;
    roster.forEach(function(st) {
      var c = (st.iyatta || "").toString().trim(), k = (st.regNo || "").toString().trim().toLowerCase();
      var idx = CLASS_ORDER_SRV.indexOf(c);
      if (idx === -1) unknown++;
      var o = classes[c || "—"] || (classes[c || "—"] = {cls: c || "—", next: idx === -1 ? "?" : (idx === CLASS_ORDER_SRV.length - 1 ? "उत्तीर्ण / Pass-out" : CLASS_ORDER_SRV[idx + 1]), students: 0, withDues: 0, dueSum: 0, withLC: 0, lcPending: 0, withDqIssues: 0});
      o.students++;
      var d = dueMap[k] || 0; if (d > 0) { o.withDues++; o.dueSum += d; duesList.push([st.regNo, st.fullName, c, st.tukdi, st.rollNo, d]); }
      var lc = lcMap[k]; if (lc) { o.withLC++; lcList.push([st.regNo, st.fullName, c, st.tukdi, lc.lcNo, lc.lcDate, lc.n]); }
      else if (c === last) o.lcPending++;
      if (q.byStudent[k] && q.byStudent[k].length) o.withDqIssues++;
    });
    var list = Object.keys(classes).map(function(k) { return classes[k]; }).sort(function(a, b) { return arClassCmp_(a.cls, b.cls); });
    var tot = {students: roster.length, withDues: dues.list.length, dueSum: dues.total, withLC: lcList.length, lcPending: 0, withDqIssues: Object.keys(q.byStudent).length};
    list.forEach(function(c) { tot.lcPending += c.lcPending; });
    duesList.sort(function(a, b) { return arClassCmp_(a[2], b[2]) || (String(a[3]) < String(b[3]) ? -1 : (String(a[3]) > String(b[3]) ? 1 : 0)) || ((parseInt(a[4], 10) || 0) - (parseInt(b[4], 10) || 0)); });
    lcList.sort(function(a, b) { return arClassCmp_(a[2], b[2]) || (String(a[1]) < String(b[1]) ? -1 : 1); });
    var lastBk = null;
    try { lastBk = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_BACKUP") || "null"); } catch (eB) {}
    var bkT = (lastBk && lastBk.ok && lastBk.time) ? new Date(lastBk.time).getTime() : 0;
    var warnings = [];
    if (!bkT || (Date.now() - bkT) > 48 * 3600 * 1000) warnings.push("ताजा Backup (४८ तासांतील) नाही — नवे वर्ष/Archive करण्याआधी Backup घ्या.");
    if (tot.lcPending > 0) warnings.push(last + " मध्ये " + tot.lcPending + " विद्यार्थ्यांची LC नोंद नाही (उत्तीर्ण होण्यापूर्वी LC लागेल).");
    var nonLast = 0; list.forEach(function(c) { if (c.cls !== last) nonLast += c.withLC; });
    if (nonLast > 0) warnings.push(last + " खेरीज इतर वर्गांत " + nonLast + " विद्यार्थ्यांची LC नोंद आहे — ते शाळा सोडून गेले असतील तर यादीतून काढायचे का ते तपासा.");
    if (tot.withDues > 0) warnings.push(tot.withDues + " विद्यार्थ्यांची थकबाकी (एकूण ₹" + Math.round(tot.dueSum) + ") नव्या वर्षात OPENING म्हणून पुढे जाईल.");
    if (tot.withDqIssues > 0) warnings.push(tot.withDqIssues + " विद्यार्थ्यांच्या नोंदीत डेटा-त्रुटी आहेत (डेटा तपासणी पाहा).");
    if (unknown > 0) warnings.push(unknown + " विद्यार्थ्यांचा वर्ग ओळखीच्या वर्गांत (" + CLASS_ORDER_SRV.join(", ") + ") नाही — बढतीत सुटतील.");
    return wrap(cb, {status: "ok", current: cur, suggestedNew: nextAcYear_(cur), lastClass: last, classes: list, total: tot, dues: duesList, lc: lcList, warnings: warnings,
      backup: {ok: !!(bkT && (Date.now() - bkT) <= 48 * 3600 * 1000), hoursAgo: bkT ? Math.round((Date.now() - bkT) / 3600000) : null}});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// ---------- Sheet क्षमता (१ कोटी cells मर्यादा) ----------
var SHEET_CELL_LIMIT = 10000000;
function sheetCapacityCompute_() {
  var ss = sgsActiveSs_(), cur = currentAcYear_(), total = 0, per = [], byYear = {};
  ss.getSheets().forEach(function(sh) {
    var c = sh.getMaxRows() * sh.getMaxColumns(), n = sh.getName(), y = sheetYearOf_(n);
    total += c; per.push({name: n, cells: c});
    if (y && acYearStart_(y) < acYearStart_(cur) && !isArchivedYear_(y)) byYear[y] = (byYear[y] || 0) + c;
  });
  per.sort(function(a, b) { return b.cells - a.cells; });
  var pct = Math.round(total * 1000 / SHEET_CELL_LIMIT) / 10;
  return {total: total, limit: SHEET_CELL_LIMIT, pct: pct, level: total >= SHEET_CELL_LIMIT * 0.85 ? "high" : (total >= SHEET_CELL_LIMIT * 0.70 ? "warn" : "ok"), sheets: ss.getSheets().length,
    top: per.slice(0, 12), archivable: Object.keys(byYear).sort().map(function(y) { return {year: y, cells: byYear[y]}; })};
}
function doGetSheetCapacity(p, cb) {
  try {
    var e = authSuperMaster_(p, "Sheet क्षमता"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var key = "sheetcap_v1", c = CacheService.getScriptCache(), hit = (p.nocache === "1") ? null : c.get(key);
    if (hit) { try { var o = JSON.parse(hit); o.cached = true; o.status = "ok"; return wrap(cb, o); } catch (eH) {} }
    var res = sheetCapacityCompute_();
    try { c.put(key, JSON.stringify(res), 600); } catch (eP) {}
    res.status = "ok";
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}
// Editor मधून Run करा: क्षमता Log मध्ये. ≥ ८५% असेल तर (दिवसातून एकदाच) ईमेल.
function checkSheetCapacity() {
  var r = sheetCapacityCompute_();
  var msg = "Sheet क्षमता: " + r.pct + "% (" + r.total + " / " + r.limit + " cells), Sheets: " + r.sheets + " → " + (r.level === "ok" ? "✅ ठीक" : (r.level === "warn" ? "⚠️ ७०% ओलांडले" : "❌ ८५% ओलांडले — Archive करा"));
  Logger.log(msg);
  return msg;
}
function capacityDailyCheck() {
  var r = sheetCapacityCompute_();
  if (r.level !== "high") return r;
  var props = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
  if (props.getProperty("LAST_CAP_ALERT") === today) return r;
  try {
    var to = props.getProperty("BACKUP_ALERT_EMAIL") || ""; if (!to) { try { to = Session.getEffectiveUser().getEmail(); } catch (e0) {} }
    if (to) MailApp.sendEmail(to, "⚠️ SGS School System — Sheet क्षमता " + r.pct + "%", "मुख्य Spreadsheet मध्ये " + r.total + " / " + r.limit + " cells (" + r.pct + "%) वापरले आहेत.\n\nजुने वर्ष Archive करा (Super Admin → वर्ष-व्यवस्थापन).");
    props.setProperty("LAST_CAP_ALERT", today);
  } catch (e) {}
  return r;
}
function setupCapacityWatchTrigger() {   // एकदा Run करा — रोज सकाळी तपासणी
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === "capacityDailyCheck") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("capacityDailyCheck").timeBased().everyDays(1).atHour(7).create();
  return "रोज सकाळी ७ ला Sheet क्षमता तपासणी सुरू केली.";
}

// ---------- वेळ-मोजणी (Editor मधून Run करा) — २,५०० विद्यार्थी लक्ष्यासाठी ----------
function diagCall_(label, fn, p) {
  var t0 = Date.now(), o = {label: label, ms: 0, size: 0, status: "", note: ""};
  try {
    var r = fn(p, null);
    o.ms = Date.now() - t0;
    var txt = (r && r.getContent) ? r.getContent() : JSON.stringify(r);
    o.size = txt.length;
    var j = JSON.parse(txt); o.status = j.status || "";
    if (j.cached) o.note = "cached";
    if (j.status !== "ok") o.note = (o.note + " " + (j.message || "")).trim();
  } catch (e) { o.ms = Date.now() - t0; o.status = "EXC"; o.note = String(e); }
  return o;
}
function diagTimings() {
  var started = Date.now(), cur = currentAcYear_(), res = [];
  var now = new Date(), month = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM");
  var base = {_authed: true, requesterRole: "super", requesterUser: "diag"};
  function P(x) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in x) o[k] = x[k]; return o; }
  var t0 = Date.now(); var fresh = buildRoster_("", ""); res.push({label: "विद्यार्थी-यादी बांधणे (Cache शिवाय, " + fresh.length + " विद्यार्थी)", ms: Date.now() - t0, size: 0, status: "ok", note: ""});
  t0 = Date.now(); getRosterCached_("", "", false); res.push({label: "विद्यार्थी-यादी (Cache सह)", ms: Date.now() - t0, size: 0, status: "ok", note: ""});
  var sample = fresh[0] || {regNo: "", iyatta: "", tukdi: ""};
  res.push(diagCall_("getClassStudents (एक वर्ग)", doGetClassStudents, P({iyatta: sample.iyatta, tukdi: sample.tukdi})));
  res.push(diagCall_("getAttendanceOverview (" + month + ")", doGetAttendanceOverview, P({month: month})));
  res.push(diagCall_("getFees (संपूर्ण शाळा)", doGetFees, P({})));
  res.push(diagCall_("getScholarship (" + cur + ")", doGetScholarship, P({year: cur})));
  res.push(diagCall_("getLCByReg", doGetLCByReg, P({regNo: sample.regNo})));
  res.push(diagCall_("getDataQuality", doGetDataQuality, P({})));
  res.push(diagCall_("getYearEndCheck", doGetYearEndCheck, P({})));
  res.push(diagCall_("getSheetCapacity (Cache शिवाय)", doGetSheetCapacity, P({nocache: "1"})));
  res.push(diagCall_("getStudentAudit", doGetStudentAudit, P({regNo: sample.regNo})));
  [cur].concat(archivedYears_()).forEach(function(y) {
    res.push(diagCall_("इतिहास core " + y, doGetStudentYearHistory, P({regNo: sample.regNo, year: y, part: "core"})));
    res.push(diagCall_("इतिहास el " + y, doGetStudentYearHistory, P({regNo: sample.regNo, year: y, part: "el"})));
  });
  archivedYears_().forEach(function(y) {
    res.push(diagCall_("Archive अहवाल फी " + y, doGetArchiveReport, P({year: y, section: "fees"})));
    res.push(diagCall_("Archive अहवाल फी " + y + " (पुन्हा — Cache)", doGetArchiveReport, P({year: y, section: "fees"})));
  });
  var lines = res.map(function(r) {
    var flag = r.status !== "ok" ? "❌" : (r.ms > 30000 ? "❌ खूप धीमे" : (r.ms > 8000 ? "⚠️ धीमे" : "✅"));
    return flag + "  " + r.ms + " ms  |  " + Math.round(r.size / 1024) + " KB  |  " + r.label + (r.note ? "  [" + r.note + "]" : "");
  });
  var summary = "वेळ-मोजणी (" + cur + ", एकूण " + (Date.now() - started) + " ms)\n" + lines.join("\n") +
    "\n\nटीप: ८ से. पेक्षा जास्त = वापरकर्त्याला जाणवते; Apps Script ची कमाल मर्यादा ~६ मिनिटे. पहिली (cold) विनंती नेहमी जास्त वेळ घेते — दुसऱ्यांदा चालवून तुलना करा.";
  Logger.log(summary);
  return summary;
}

// ----- Fees (टप्प्याटप्प्याने जमा होणारी रक्कम — प्रत्येक एन्ट्री ही एक जमा नोंद, त्या क्षणापर्यंतच्या
//        cumulative TotalFee/FeePaid/PendingFee सह लॉग केली जाते — V19.33) -----
function isMasterOrSuper_(role) {
  var k = normRole_(role);
  return k === "super" || k === "master";
}
function nextFeeReceiptNo_(year) {
  var yr = normAcYear_(year);
  var propKey = "FEE_RCPT_SEQ_" + yr;
  var props = PropertiesService.getScriptProperties();
  var seq = parseInt(props.getProperty(propKey) || "0", 10) || 0;
  seq++;
  props.setProperty(propKey, String(seq));
  var pad = ("0000" + seq).slice(-4);
  return "RCPT/" + yr + "/" + pad;
}
function getFeeConcessionsSheet_(year, create) {
  return getYearSheet_("FeeConcessions", year, FEE_CONCESSION_HEADERS, create);
}
function getFeeConcessionsMap_(year) {
  var yr = normAcYear_(year);
  var out = {};
  try {
    var sh = findYearSheet_("FeeConcessions", yr);
    if (!sh || sh.getLastRow() < 2) return out;
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, FEE_CONCESSION_HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var rg = String(r[1] || "").trim().toLowerCase();
      if (!rg) continue;
      var active = String(r[9] === undefined ? "Y" : r[9]).trim().toUpperCase();
      if (active === "N" || active === "0" || active === "FALSE") {
        delete out[rg];
        continue;
      }
      var amt = Math.max(0, parseFloat(r[6]) || 0);
      if (amt <= 0) {
        delete out[rg];
        continue;
      }
      out[rg] = {
        amount: amt,
        reason: String(r[7] || "").trim(),
        approvedBy: String(r[8] || "").trim(),
        timestamp: String(r[0] || "").trim()
      };
    }
  } catch (e) {}
  return out;
}
function computeStudentFeeSummary_(regNo, iyatta, year) {
  var yr = normAcYear_(year);
  var rg = String(regNo || "").trim().toLowerCase();
  var clsFee = getTotalFeeForClass_(iyatta);
  var concMap = getFeeConcessionsMap_(yr);
  var concObj = (rg && concMap[rg]) ? concMap[rg] : null;
  var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
  var netTotal = Math.max(0, clsFee - concAmt);
  var paid = 0, opening = 0;
  try {
    feesEnsureMigrated_();
    var rows = feesSummaryRows_(yr);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || "").trim().toLowerCase() === rg) {
        paid = parseFloat(rows[i][6]) || 0;
        opening = parseFloat(rows[i][11]) || 0;
        break;
      }
    }
  } catch (e) {}
  var pend = Math.max(0, opening + netTotal - paid);
  return {
    classFee: clsFee,
    concession: concAmt,
    concessionReason: concObj ? concObj.reason : "",
    totalFee: netTotal,
    openingDue: opening,
    feePaid: paid,
    pendingFee: pend,
    feeClear: pend <= 0
  };
}
function doGetClassFees(p, cb) {
  try {
    return wrap(cb, {
      status: "ok",
      defaultFee: getTotalFeePerStudent(),
      classFees: getClassFeesMap_()
    });
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}
function doSaveClassFees(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"वर्गनिहाय फी रचना बदलण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var map = {};
    if (d.classFeesJson) {
      try { map = JSON.parse(d.classFeesJson); } catch (e) { map = {}; }
    } else {
      CLASS_FEES_CLASSES_.forEach(function(cls) {
        if (d[cls] !== undefined) map[cls] = d[cls];
      });
    }
    var cur = getClassFeesMap_();
    var updated = {};
    CLASS_FEES_CLASSES_.forEach(function(cls) {
      var rawVal = map[cls] !== undefined ? parseFloat(map[cls]) : parseFloat(cur[cls]);
      updated[cls] = (!isNaN(rawVal) && rawVal >= 0) ? rawVal : getTotalFeePerStudent();
    });
    PropertiesService.getScriptProperties().setProperty("CLASS_FEES_MAP_JSON", JSON.stringify(updated));
    invalidateFeeConfigMemo_();
    invalidateDashCache_();
    return {rowIndex: 0, mode: "updated", ref: "ClassFees", extra: {classFees: updated}, message: "✅ वर्गनिहाय फी रचना जतन झाली."};
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}
function doSaveFeeConcession(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"फी सवलत / माफी मंजूर करण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var regNo = String(d.regNo || "").trim();
    if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
    var year = normAcYear_(d.acYear);
    var archErr = archivedWriteError_(year); if (archErr) return {status:"error", message: archErr};
    var amt = Math.max(0, parseFloat(d.concessionAmount || d.amount || "0") || 0);
    var reason = String(d.reason || "").trim();
    if (amt > 0 && !reason) return {status:"error", message:"सवलतीचे कारण (उदा. RTE / आर्थिक परिस्थिती / शिष्यवृत्ती) आवश्यक आहे."};
    var lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 20000);
    try {
      var sh = getFeeConcessionsSheet_(year, true);
      var rowNum = findRowByKey(sh, 2, regNo);
      var approvedBy = resolveUserDisplayName_(d.requesterUser) || normRole_(d.requesterRole) || "master";
      var row = [istTimestamp_(), regNo, d.studentId || "", d.fullName || "", d.iyatta || "", d.tukdi || "", amt, reason, approvedBy, amt > 0 ? "Y" : "N"];
      var res = writeRow(sh, rowNum, row);
      invalidateDashCache_();
      var summary = computeStudentFeeSummary_(regNo, d.iyatta || "", year);
      return {
        rowIndex: res.rowIndex,
        mode: res.mode,
        ref: regNo + " Conc:" + amt,
        extra: {concession: amt, reason: reason, feeSummary: summary},
        message: amt > 0 ? ("✅ ₹" + amt + " फी सवलत नोंदवली (" + reason + ").") : "✅ फी सवलत रद्द केली."
      };
    } finally { lock.releaseLock(); }
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}
function doAdjustFeeEntry(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"फी पावती दुरुस्ती / रद्द करण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var regNo = String(d.regNo || "").trim();
    if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
    var delta = parseFloat(d.adjustAmount);
    if (isNaN(delta) || delta === 0) return {status:"error", message:"दुरुस्ती रक्कम (० पेक्षा वेगळी) टाका."};
    var reason = String(d.reason || "").trim();
    if (!reason) return {status:"error", message:"दुरुस्ती / रद्द करण्याचे कारण आवश्यक आहे."};
    var year = normAcYear_(d.acYear);
    var archErr = archivedWriteError_(year); if (archErr) return {status:"error", message: archErr};
    feesEnsureMigrated_();
    var lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 20000);
    try {
      var ev = feesEventSheet_(year, true);
      ensureCols_(ev, FEES_HEADERS.length);
      var sum = feesSummaryEnsure_(year) || feesSummarySheet_(year, true);
      var sumRow = findRowByKey(sum, 1, regNo);
      ensureCols_(sum, 13);
      var prev = sumRow ? sum.getRange(sumRow, 1, 1, 13).getValues()[0] : null;
      var prevPaid = prev ? (parseFloat(prev[6]) || 0) : 0;
      var openingDue = prev ? (parseFloat(prev[11]) || 0) : 0;
      var iyatta = String(d.iyatta || (prev ? prev[3] : "") || "").trim();
      var tukdi = String(d.tukdi || (prev ? prev[4] : "") || "").trim();
      var fullName = String(d.fullName || (prev ? prev[2] : "") || "").trim();
      var studentId = String(d.studentId || (prev ? prev[1] : "") || "").trim();
      var clsFee = getTotalFeeForClass_(iyatta);
      var concObj = getFeeConcessionsMap_(year)[regNo.toLowerCase()] || null;
      var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
      var netTotal = Math.max(0, clsFee - concAmt);
      var newPaid = Math.max(0, prevPaid + delta);
      var actualDelta = newPaid - prevPaid;
      var pendingFee = Math.max(0, openingDue + netTotal - newPaid);
      var rcptNo = nextFeeReceiptNo_(year);
      var targetRcpt = String(d.targetReceiptNo || "").trim();
      var note = "ADJUST: " + reason + (targetRcpt ? (" [" + targetRcpt + "]") : "");
      var by = resolveUserDisplayName_(d.requesterUser) || normRole_(d.requesterRole) || "master";
      var nowStr = new Date().toLocaleString("en-IN");
      ev.appendRow([nowStr, regNo, studentId, fullName, iyatta, tukdi, year, netTotal, newPaid, pendingFee, by, rcptNo, note]);
      var sRow = [regNo, studentId, fullName, iyatta, tukdi, year, newPaid, nowStr, actualDelta,
        (prev ? (parseInt(prev[9], 10) || 0) : 0) + 1, by, openingDue, rcptNo];
      if (sumRow) sum.getRange(sumRow, 1, 1, 13).setValues([sRow]); else sum.appendRow(sRow);
      invalidateDashCache_();
      return {
        rowIndex: ev.getLastRow(),
        mode: "adjusted",
        serial: rcptNo,
        ref: rcptNo + " " + regNo,
        verifySig: qrVerifySig_("FEERCPT", rcptNo),
        extra: {receiptNo: rcptNo, feePaid: newPaid, pendingFee: pendingFee, totalFee: netTotal, delta: actualDelta, note: note},
        message: "✅ फी दुरुस्ती नोंद झाली (" + rcptNo + ") — एकूण जमा ₹" + newPaid + ", बाकी ₹" + pendingFee
      };
    } finally { lock.releaseLock(); }
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

function doSaveFees(d) {
  try {
    if (!isMasterOrClerk_(d.requesterRole) && d.requesterRole !== "teacher") {
      return {status:"error", message:"Fees माहिती Save करण्याचा अधिकार Super Master / Master / लिपिक / Class Teacher ला आहे."};
    }
    // Class Teacher फक्त स्वतःच्या वर्गाच्याच विद्यार्थ्यांची Fees नोंद करू शकतो
    if (d.requesterRole === "teacher") {
      var tIyatta = (d.teacherIyatta||"").toString().trim();
      var tTukdi = (d.teacherTukdi||"").toString().trim();
      if ((d.iyatta||"").toString().trim() !== tIyatta || (d.tukdi||"").toString().trim() !== tTukdi) {
        return {status:"error", message:"आपण फक्त स्वतःच्या वर्गाच्याच विद्यार्थ्यांची Fees नोंद करू शकता."};
      }
    }
    var amount = parseFloat(d.amountPaid)||0;
    if (amount <= 0) return {status:"error", message:"जमा रक्कम बरोबर टाका."};
    var archErrFee = archivedWriteError_(normAcYear_(d.acYear)); if (archErrFee) return {status:"error", message: archErrFee};   // V19.53
    feesEnsureMigrated_();
    var feeLock = LockService.getScriptLock();
    lockWaitTimed_(feeLock, 20000);
    try {
      // V19.70: वर्गनिहाय फी, सवलत, अनुक्रमिक पावती क्र. (RCPT/YYYY-YY/0001) व एकाच दिवशी दुबार रक्कम रक्षक
      var year = normAcYear_(d.acYear);
      var regNo = (d.regNo||"").toString().trim();
      var ev = feesEventSheet_(year, true);
      ensureCols_(ev, FEES_HEADERS.length);
      var todayIso = todayStr();
      if (String(d.allowDuplicate || "") !== "1" && regNo && ev.getLastRow() > 1) {
        var colsChk = Math.min(13, Math.max(11, ev.getLastColumn()));
        var hitIdxs = findRowsByValue_(ev, 2, regNo.toLowerCase());
        var hitRows = readRowsAt_(ev, hitIdxs, colsChk);
        var prevCum = 0;
        for (var hi = 0; hi < hitRows.length; hi++) {
          var hr = hitRows[hi];
          if (String(hr[10] || "") === "OPENING") continue;
          var cumNow = parseFloat(hr[8]) || 0;
          var instNow = cumNow - prevCum;
          prevCum = cumNow;
          var rowIso = dsParseDay_(hr[0]) || fmt(hr[0]);
          if (rowIso === todayIso && Math.abs(instNow - amount) < 0.01) {
            var oldRcpt = colsChk >= 12 ? String(hr[11] || "").trim() : "";
            return {
              status: "error",
              code: "duplicate_fee",
              receiptNo: oldRcpt,
              message: "⚠️ आजच (" + todayIso + ") " + (d.fullName || regNo) + " साठी ₹" + amount + " ची फी नोंद (" + (oldRcpt || "मागील पावती") + ") आधीच झाली आहे. दुबार नोंद खरोखर हवी असल्यास 'पुन्हा नोंद करा' दाबा."
            };
          }
        }
      }
      var sum = feesSummaryEnsure_(year) || feesSummarySheet_(year, true);
      var sumRow = findRowByKey(sum, 1, regNo);
      ensureCols_(sum, 13);
      var prev = sumRow ? sum.getRange(sumRow, 1, 1, 13).getValues()[0] : null;
      var prevPaid = prev ? (parseFloat(prev[6]) || 0) : 0;
      var openingDue = prev ? (parseFloat(prev[11]) || 0) : 0;
      var classFee = getTotalFeeForClass_(d.iyatta);
      var concObj = regNo ? (getFeeConcessionsMap_(year)[regNo.toLowerCase()] || null) : null;
      var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
      var totalFee = Math.max(0, classFee - concAmt);
      var feePaid = prevPaid + amount;
      var pendingFee = Math.max(0, openingDue + totalFee - feePaid);
      var rcptNo = nextFeeReceiptNo_(year);
      var note = String(d.note || "").trim();
      var nowStr = new Date().toLocaleString("en-IN");
      ev.appendRow([nowStr, regNo, d.studentId||"", d.fullName||"", d.iyatta||"", d.tukdi||"", year, totalFee, feePaid, pendingFee, d.enteredBy||"", rcptNo, note]);
      var sRow = [regNo, d.studentId||"", d.fullName||"", d.iyatta||"", d.tukdi||"", year, feePaid, nowStr, amount,
        (prev ? (parseInt(prev[9], 10) || 0) : 0) + 1, d.enteredBy||"", openingDue, rcptNo];
      if (sumRow) sum.getRange(sumRow, 1, 1, 13).setValues([sRow]); else sum.appendRow(sRow);
      invalidateDashCache_();
      var clsCollected = 0;
      try {
        var rIy = (d.iyatta || "").toString().trim();
        var rTk = (d.tukdi || "").toString().trim();
        feesSummaryRows_(year).forEach(function(fr) {
          if (rIy && String(fr[3] || "").trim() !== rIy) return;
          if (rTk && String(fr[4] || "").trim() !== rTk) return;
          clsCollected += (parseFloat(fr[6]) || 0);
        });
      } catch (eCf) {}
      return {
        rowIndex: ev.getLastRow(),
        mode: "created",
        serial: rcptNo,
        ref: rcptNo + " " + (d.fullName||regNo||""),
        verifySig: qrVerifySig_("FEE", regNo||""),
        extra: {
          receiptNo: rcptNo,
          receiptSig: qrVerifySig_("FEERCPT", rcptNo),
          classFee: classFee,
          concession: concAmt,
          totalFee: totalFee,
          openingDue: openingDue,
          feePaid: feePaid,
          pendingFee: pendingFee,
          classFeesTotal: clsCollected
        },
        message: "✅ फी जमा नोंद Save झाली! पावती क्र.: " + rcptNo
      };
    } finally { feeLock.releaseLock(); }
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

function doGetFees(p, cb) {
  try {
    feesEnsureMigrated_();
    var defaultTotal = getTotalFeePerStudent();
    var classFeesMap = getClassFeesMap_();
    if (p.totalOnly === "1") return wrap(cb, {status:"ok", data: [], totalFeePerStudent: defaultTotal, classFees: classFeesMap});   // फक्त "एकूण फी" हवी असल्यास काहीही वाचत नाही
    var regNo = (p.regNo||"").toString().trim().toLowerCase();
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var totalForReqClass = iyatta ? getTotalFeeForClass_(iyatta) : defaultTotal;
    var accErr = feeAccessErr_(p, regNo); if (accErr) return wrap(cb, {status:"error", code:"forbidden", message: accErr});   // V19.54
    if (p.yearsOnly === "1") return wrap(cb, {status:"ok", data: [], years: feeYearList_(), currentYear: currentAcYear_()});   // V19.54: Profile चे वर्ष-dropdown
    var year = normAcYear_(p.acYear);
    var concMap = getFeeConcessionsMap_(year);
    var out = [];
    if (regNo) {
      // एका विद्यार्थ्याचा जमा-इतिहास (प्रत्येक installment) — फक्त त्याच्या ओळी वाचल्या जातात
      var ev = findYearSheet_("Fees", year);          // चालू फाइल, नसेल तर त्या वर्षाची Archive फाइल
      var fArch = isArchivedYear_(year);
      if (fArch && !ev && !archiveSS_(year)) return wrap(cb, {status:"error", code:"archive_missing", message:"📦 " + year + " ची Archive फाइल उघडता आली नाही — रिकामे दाखवत नाही. Archive फाइल/परवानगी तपासा."});   // V19.54
      var openingH = 0;
      var stuCls = iyatta;
      if (!stuCls) {
        var rMeta = resolveStudentClassForLc_(regNo, "", "", "", "");
        if (rMeta && rMeta.iyatta) stuCls = rMeta.iyatta;
      }
      var clsFee = getTotalFeeForClass_(stuCls);
      var concObj = concMap[regNo] || null;
      var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
      var concReason = concObj ? concObj.reason : "";
      var netDefaultTotal = Math.max(0, clsFee - concAmt);
      if (ev) {
        var colsE = Math.min(13, Math.max(11, ev.getLastColumn()));
        readRowsAt_(ev, findRowsByValue_(ev, 2, regNo), colsE).forEach(function(r) {
          if ((r[10] || "").toString() === "OPENING") { openingH += parseFloat(r[9]) || 0; return; }
          if (!stuCls && r[4]) stuCls = String(r[4]).trim();
          var rcpt = colsE >= 12 ? String(r[11] || "").trim() : "";
          var note = colsE >= 13 ? String(r[12] || "").trim() : "";
          out.push({date:fmt(r[0])||r[0], regNo:r[1], studentId:r[2], fullName:r[3], iyatta:r[4], tukdi:r[5],
            acYear:r[6], classFee: getTotalFeeForClass_(r[4] || stuCls), concession: concAmt, concessionReason: concReason,
            totalFee:r[7], feePaid:r[8], pendingFee:r[9], updatedBy:r[10], receiptNo: rcpt, note: note,
            verifySig: qrVerifySig_("FEE", r[1])});
        });
      }
      var haveRow = out.length > 0;
      var yearTotal = haveRow ? (parseFloat(out[out.length - 1].totalFee) >= 0 ? parseFloat(out[out.length - 1].totalFee) : netDefaultTotal) : netDefaultTotal;
      var paidNow = haveRow ? (parseFloat(out[out.length - 1].feePaid) || 0) : 0;
      var fRes = {status:"ok", data: [], totalFeePerStudent: netDefaultTotal, classFee: clsFee, concession: concAmt, concessionReason: concReason,
        classFees: classFeesMap, openingDue: openingH,
        acYear: year, yearTotalFee: yearTotal, totalFeeAssumed: !haveRow && year !== currentAcYear_(),
        balance: Math.max(0, openingH + yearTotal - paidNow)};
      out.reverse();   // नवीन-ते-जुने
      fRes.data = out;
      if (fArch) fRes.archived = true;
      return wrap(cb, fRes);
    } else {
      // वर्ग / संपूर्ण शाळा: प्रत्येक विद्यार्थ्याची सर्वात अलीकडची (cumulative) नोंद — सारांश Sheet मधून
      var classSet = null;
      if (iyatta || tukdi) {
        classSet = {};
        getRosterCached_(iyatta, tukdi, false).data.forEach(function(st) { classSet[(st.regNo || "").toString().trim().toLowerCase()] = st; });
      }
      feesSummaryRows_(year).forEach(function(r) {
        var key = (r[0]||"").toString().trim().toLowerCase();
        if (classSet && !classSet[key]) return;
        var cur = classSet ? classSet[key] : null;
        var rIy = cur ? cur.iyatta : r[3];
        var clsFee = getTotalFeeForClass_(rIy);
        var concObj = concMap[key] || null;
        var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
        var netTotal = Math.max(0, clsFee - concAmt);
        var paid = parseFloat(r[6]) || 0, opening = parseFloat(r[11]) || 0;
        var lastRcpt = (r.length > 12 && r[12]) ? String(r[12]).trim() : "";
        out.push({date:(r[7]||"").toString(), regNo:r[0], studentId:r[1], fullName:r[2], iyatta: rIy, tukdi: cur ? cur.tukdi : r[4],
          acYear:r[5], classFee: clsFee, concession: concAmt, concessionReason: concObj ? concObj.reason : "",
          totalFee: netTotal, feePaid:paid, openingDue:opening, pendingFee:Math.max(0, opening + netTotal - paid),
          updatedBy:r[10], receiptNo: lastRcpt, verifySig: qrVerifySig_("FEE", r[0])});
      });
    }
    return wrap(cb, {status:"ok", data: out, totalFeePerStudent: totalForReqClass, defaultFee: defaultTotal, classFees: classFeesMap});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- विद्यार्थी Delete करणे — पूर्ण माहिती आधी DeletedStudents Sheet मध्ये जतन करूनच (V19.32) -----
function doDeleteStudent(p, cb) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    if (!isMasterOrClerk_(p.requesterRole)) {
      return wrap(cb, {status:"error", message:"विद्यार्थी Delete करण्याचा अधिकार Super Master / Master / लिपिक यांना आहे."});
    }
    var regNo = (p.regNo||"").toString().trim();
    if (!regNo) return wrap(cb, {status:"error", message:"Reg No आवश्यक आहे."});
    lockWaitTimed_(lock, 25000); locked = true;
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh) return wrap(cb, {status:"error", message:"Students sheet सापडली नाही."});
    var rowToWrite = findRowByKey(sh, 3, regNo); // कॉलम C = Reg No
    if (!rowToWrite) return wrap(cb, {status:"error", message:"हा Reg No असलेला विद्यार्थी सापडला नाही."});

    var rowData = sh.getRange(rowToWrite, 1, 1, MAIN_HEADERS.length).getValues()[0];
    // V30.11: थेट Student Delete सुरक्षा — LeftStudents मान्यता आवश्यक (Super override फक्त forceReason सह)
    var leftRecGuard = findLeftStudentByRegNo_(sgsActiveSs_(), regNo, ["REMOVED"]);
    var isSuperForce = normRole_(p.requesterRole) === "super" && String(p.forceReason || "").trim().length >= 5;
    if (!leftRecGuard && !isSuperForce) {
      var pendRecGuard = findLeftStudentByRegNo_(sgsActiveSs_(), regNo, ["PENDING_APPROVAL"]);
      var gMsg = pendRecGuard
        ? "⏳ या विद्यार्थ्याची 'नाव कमी विनंती' (LC #" + pendRecGuard.lcSerial + ") प्रलंबित आहे. कृपया प्रथम 'नाव कमी विद्यार्थी' टॅबमधून Master / Super Master मान्यता द्या."
        : "🛡️ थेट विद्यार्थी Delete बंद केले आहे! कृपया प्रथम (1) LC तयार करा, (2) 'नाव कमी विनंती' पाठवा, व (3) Master / Super Master मान्यता द्या — मान्यता मिळाल्यावर विद्यार्थी आपोआप डिलीट होऊन 'नाव कमी विद्यार्थी' रजिस्टरमध्ये कायम राहील.";
      return wrap(cb, { status: "error", code: "left_approval_required", message: gMsg });
    }
    backupDeleted_("Students", MAIN_HEADERS, [rowData], p.requesterUser || "", isSuperForce ? ("विद्यार्थी Delete (Super Force: " + String(p.forceReason).trim() + ")") : "विद्यार्थी Delete");   // V19.40: SGS_Deleted_Backup मध्ये (अपयश आल्यास मुख्य फाइलमध्ये)

    sh.deleteRow(rowToWrite);
    markStudentsBulkChange_();
    invalidateRosterCache_();
    auditApply_(p, "deleteStudent", [{reg: regNo, field: "—", old: "नोंद हटवली: " + auditNorm_(rowData[10]) + " (" + auditNorm_(rowData[6]) + " " + auditNorm_(rowData[7]) + ") — प्रत SGS_Deleted_Backup मध्ये", nw: ""}]);   // V19.61
    logAudit(p.requesterUser, p.requesterRole, "deleteStudent", regNo);
    return wrap(cb, {status:"ok", regNo: regNo});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ----- वर्ग/तुकडी बदल — मेंटेनन्स (V19.20) -----
function doUpdateClassDivision(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    if (!isMasterOrClerk_(d.requesterRole) && d.requesterRole !== "teacher") {
      return {status:"error", message:"अधिकार नाही."};
    }
    lockWaitTimed_(lock, 20000); locked = true;
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh) return {status:"error", message:"Students sheet सापडली नाही."};
    var rowToWrite = findRowByKey(sh, 3, d.regNo); // कॉलम C = Reg No
    if (!rowToWrite) return {status:"error", message:"विद्यार्थी सापडला नाही."};
    var curIyatta = sh.getRange(rowToWrite, 7).getValue().toString().trim();
    var curTukdi = sh.getRange(rowToWrite, 8).getValue().toString().trim();
    if (d.requesterRole === "teacher") {
      var tIyatta = (d.teacherIyatta||"").toString().trim();
      if (curIyatta !== tIyatta) {
        return {status:"error", message:"हा विद्यार्थी आपल्या वर्गाचा नाही."};
      }
      if ((d.iyatta||"").toString().trim() !== curIyatta) {
        return {status:"error", message:"Class Teacher फक्त तुकडी बदलू शकतो, वर्ग नाही."};
      }
    }
    sh.getRange(rowToWrite, 7, 1, 2).setValues([[d.iyatta||"", d.tukdi||""]]);
    recordStudentDelta_([d.regNo]);
    return {rowIndex: rowToWrite, mode:"updated", ref: d.regNo||"",
      oldIyatta: curIyatta, oldTukdi: curTukdi,
      auditChanges: [{reg: d.regNo, field: "Class", old: curIyatta, nw: d.iyatta||""}, {reg: d.regNo, field: "Division", old: curTukdi, nw: d.tukdi||""}]};   // V19.61
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ===== शाळेची एकूण फी ठरवणे — फक्त Super Master / Master (Maintenance पान) =====
function doSaveTotalFee(d) {
  try {
    if (!isMasterOrClerk_(d.requesterRole)) {
      return {status:"error", message:"एकूण फी ठरवण्याचा अधिकार Super Master / Master / लिपिक यांना आहे."};
    }
    var amount = parseFloat(d.totalFee);
    if (isNaN(amount) || amount <= 0) {
      return {status:"error", message:"एकूण फीची रक्कम बरोबर टाका (0 पेक्षा जास्त)."};
    }
    var oldAmount = getTotalFeePerStudent();
    PropertiesService.getScriptProperties().setProperty('TOTAL_FEE_PER_STUDENT', String(amount));
    invalidateFeeConfigMemo_();
    invalidateDashCache_();
    return {rowIndex: 0, mode: "updated", ref: "TotalFee:" + amount, oldTotalFee: oldAmount, newTotalFee: amount};
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

// ----- सांख्यिकी अहवाल — एकाच call मध्ये सर्व माहिती एकत्र (Performance — V19.21) -----
function statsAge(dobStr, asOfStr) {
  if (!dobStr) return null;
  var dIso = parseSheetIso_(dobStr);
  var aIso = parseSheetIso_(asOfStr);
  if (!dIso || !aIso) return null;
  var dp = dIso.split("-"), ap = aIso.split("-");
  var age = parseInt(ap[0], 10) - parseInt(dp[0], 10);
  var mo = parseInt(ap[1], 10) - parseInt(dp[1], 10);
  if (mo < 0 || (mo === 0 && parseInt(ap[2], 10) < parseInt(dp[2], 10))) age--;
  return age;
}

function doGetStatsReport(p, cb) {
  try {
    var ss = sgsActiveSs_();
    var today = fmt(new Date());
    var asOf = (p.asOfDate || "2026-09-30").toString();
    var classMap = {};
    var stStatusMap = getStudentStatusMap_();

    var stSh = ss.getSheetByName("Students");
    if (stSh && stSh.getLastRow() > 1) {
      var rows = stSh.getRange(2, 1, stSh.getLastRow()-1, MAIN_HEADERS.length).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (!r[10] && !r[2]) continue;
        var rgKey = (r[2] || "").toString().trim().toLowerCase();
        if (rgKey && stStatusMap[rgKey] && stStatusMap[rgKey].status === "LEFT") continue;
        var iyatta = (r[6]||"").toString().trim();
        var tukdi = (r[7]||"").toString().trim();
        var key = iyatta + "|" + tukdi;
        if (!classMap[key]) classMap[key] = {
          iyatta: iyatta, tukdi: tukdi, total: 0, absent: 0, fees: 0,
          female: {}, male: {}, ageCounts: {}
        };
        var c = classMap[key];
        c.total++;
        var gender = r[12];
        var cat = (r[29]||"").toString().trim();
        var minority = (r[30]||"").toString().trim().toLowerCase();
        var bucket = gender === "Female" ? c.female : (gender === "Male" ? c.male : null);
        if (bucket) {
          if (CATEGORY_LIST_SRV.indexOf(cat) !== -1) bucket[cat] = (bucket[cat]||0) + 1;
          if (minority === "yes") bucket.Minority = (bucket.Minority||0) + 1;
        }
        var age = statsAge(fmt(r[16]), asOf);
        if (age !== null) c.ageCounts[age] = (c.ageCounts[age]||0) + 1;
      }
    }

    var attRows = readAttendanceDateRows_(today);
    for (var j=0;j<attRows.length;j++) {
      var ar = attRows[j];
      if (fmt(ar[1]) !== today) continue;
      var key2 = (ar[2]||"").toString().trim() + "|" + (ar[3]||"").toString().trim();
      if (classMap[key2]) classMap[key2].absent++;
    }

    // Fees sheet मध्ये आता प्रत्येक installment ला cumulative FeePaid असतो, त्यामुळे सरळ बेरीज न करता
    // प्रत्येक विद्यार्थ्याची फक्त सर्वात अलीकडची (शेवटची) नोंद घ्यावी लागते, मगच वर्गनिहाय बेरीज करायची
    feesEnsureMigrated_();
    feesSummaryRows_(currentAcYear_()).forEach(function(fr) {      // V19.42: चालू वर्षाच्या FeesSummary मधून (प्रत्येक विद्यार्थ्याची एक ओळ)
      var key3 = (fr[3]||"").toString().trim() + "|" + (fr[4]||"").toString().trim();
      if (classMap[key3]) classMap[key3].fees += parseFloat(fr[6]) || 0;
    });

    var classes = Object.keys(classMap).map(function(k){ return classMap[k]; });
    classes.sort(function(a,b){
      var ka = a.iyatta+"|"+a.tukdi, kb = b.iyatta+"|"+b.tukdi;
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });
    return wrap(cb, {status:"ok", classes: classes, today: today, asOfDate: asOf, categoryList: CATEGORY_LIST_SRV});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function assertTeacherStudentClassAccess_(p, regNo, studentId) {
  var role = normRole_(p && p.requesterRole);
  if (role !== "teacher") return null;
  var tCls = String((p && p._tClass) || (((p && p.teacherIyatta) || "") + "|" + ((p && p.teacherTukdi) || ""))).trim();
  var cp = tCls.split("|");
  var tIy = (cp[0] || "").trim();
  var tTuk = (cp[1] || "").trim();
  if (!tIy) {
    return "वर्गशिक्षकाचा वर्ग नेमलेला नसल्याने ही माहिती बदलता येत नाही.";
  }
  var sh = sgsActiveSs_().getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) {
    return "Students यादी उपलब्ध नाही.";
  }
  var row = findRowByKey(sh, 3, regNo) || findRowByKey(sh, 4, studentId);
  if (!row) {
    return "विद्यार्थी सापडला नाही (Reg No: " + (regNo || studentId || "—") + ").";
  }
  var rowIy = String(sh.getRange(row, 7).getValue() || "").trim();
  var rowTuk = String(sh.getRange(row, 8).getValue() || "").trim();
  if (rowIy.toLowerCase() !== tIy.toLowerCase() || (tTuk && rowTuk.toLowerCase() !== tTuk.toLowerCase())) {
    return "वर्गशिक्षक फक्त स्वतःच्या वर्गातील (" + tIy + (tTuk ? " " + tTuk : "") + ") विद्यार्थ्यांचाच फोटो, पत्ता व मोबाईल क्रमांक बदलू शकतात.";
  }
  return null;
}

function canEditPersonalInfoRole_(r) {
  var k = normRole_(r);
  return k === "super" || k === "master" || k === "cert" || k === "deo" || k === "teacher";
}

function sanitizeContactPhone_(v) {
  return String(v === null || v === undefined ? "" : v).replace(/[^0-9+\-\s]/g, "").trim().slice(0, 20);
}

function sanitizeContactAddress_(v) {
  var s = String(v === null || v === undefined ? "" : v).trim();
  if (/^[=+\-@]/.test(s)) s = " " + s;
  return s.slice(0, 400);
}

function patchClassRosterCache_(iyatta, tukdi, regNo, patch) {
  try {
    var iy = String(iyatta || "").trim();
    var tk = String(tukdi || "").trim();
    var rg = String(regNo || "").trim().toLowerCase();
    if (!iy || !rg || !patch) return;
    [false, true].forEach(function(incLeft) {
      var key = "roster_" + rosterVer_() + "_" + encodeURIComponent(iy + "|" + tk) + (incLeft ? "_all" : "");
      var arr = cacheGetBig_(key);
      if (!Array.isArray(arr) || !arr.length) return;
      var changed = false;
      for (var i = 0; i < arr.length; i++) {
        if (String(arr[i].regNo || "").trim().toLowerCase() === rg) {
          Object.keys(patch).forEach(function(pk) { arr[i][pk] = patch[pk]; });
          changed = true;
          break;
        }
      }
      if (changed) cachePutBig_(key, arr, ROSTER_CACHE_TTL);
    });
  } catch (e) {}
}

// ----- विद्यार्थ्याचा पत्ता + संपर्क क्रमांक + WhatsApp + पर्यायी मोबाईल अद्ययावत (वर्गशिक्षक / Admin / DEO) -----
function doSaveStudentContact(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    var role = normRole_(d.requesterRole);
    if (role && !canEditPersonalInfoRole_(role)) {
      return {status:"error", code:"forbidden", message:"ही वैयक्तिक माहिती बदलण्याचा अधिकार नाही."};
    }
    var regKey = String(d.regNo || "").trim();
    var stuIdKey = String(d.studentId || "").trim();
    if (!regKey && !stuIdKey) {
      return {status:"error", message:"विद्यार्थ्याचा Reg No किंवा Student ID आवश्यक आहे."};
    }
    var accessErr = assertTeacherStudentClassAccess_(d, regKey, stuIdKey);
    if (accessErr) return {status:"error", code:"forbidden", message: accessErr};

    lockWaitTimed_(lock, 15000); locked = true;
    var shStu = getOrCreateSheet("Students", MAIN_HEADERS);
    var stuRow = findRowByKey(shStu, 3, regKey) || findRowByKey(shStu, 4, stuIdKey);
    if (!stuRow) {
      return {status:"error", message:"Students यादीत हा विद्यार्थी सापडला नाही."};
    }

    var oldVals = shStu.getRange(stuRow, 1, 1, MAIN_HEADERS.length).getValues()[0];
    var realReg = String(oldVals[2] || regKey).trim();
    var realStuId = String(oldVals[3] || stuIdKey).trim();
    var expContactVer = parseInt(d.expectedEditVer || "0", 10) || 0;
    if (expContactVer > 0 && String(d.forceOverwrite || "") !== "1") {
      var curContactVer = getStudentEditVer_(realReg, realStuId);
      if (curContactVer > expContactVer) {
        return {
          status: "error",
          code: "conflict",
          currentEditVer: curContactVer,
          serverRecord: mapStudentRowObj_(oldVals, stuRow),
          message: "⚠️ या विद्यार्थ्याची माहिती दुसऱ्या डिव्हाइसवरून नुकतीच बदलली आहे (v" + curContactVer + " > तुमची v" + expContactVer + "). कृपया ताजी माहिती आणा किंवा Force Save करा."
        };
      }
    }
    var realName = String(oldVals[10] || d.fullName || "").trim();
    var realIy = String(oldVals[6] || d.iyatta || "").trim();
    var realTuk = String(oldVals[7] || d.tukdi || "").trim();

    var hasContact = d.contact !== undefined;
    var hasAddress = d.address !== undefined;
    var hasWa = d.whatsappMobile !== undefined;
    var hasAlt = (d.alternateMobile !== undefined || d.otherMobile !== undefined);

    var newContact = hasContact ? sanitizeContactPhone_(d.contact) : String(oldVals[24] || "").trim();
    var newAddress = hasAddress ? sanitizeContactAddress_(d.address) : String(oldVals[25] || "").trim();
    var newWa = hasWa ? sanitizeContactPhone_(d.whatsappMobile) : String(oldVals[27] || "").trim();
    var rawAlt = d.alternateMobile !== undefined ? d.alternateMobile : d.otherMobile;
    var newAlt = hasAlt ? sanitizeContactPhone_(rawAlt) : String(oldVals[28] || "").trim();

    // ४ स्वतंत्र setValue ऐवजी एकच बॅच अपडेट (कॉलम २५..२९) — Lock वेळ कमी राहतो
    if (hasContact || hasAddress || hasWa || hasAlt) {
      var slice5 = [newContact, newAddress, oldVals[26] || "", newWa, newAlt];
      shStu.getRange(stuRow, 25, 1, 5).setValues([slice5]);
    }

    // StudentContacts नोंदवहीतही अद्ययावत ठेवा
    var shC = getOrCreateSheet("StudentContacts", CONTACTS_HEADERS);
    var rowC = findRowByKey(shC, 2, realReg);
    var cRow = [
      istTimestamp_(), realReg, realStuId, realName,
      realIy, realTuk, newWa, (newAlt || newContact),
      d.requesterUser || d.updatedBy || ""
    ];
    writeRow(shC, rowC, cRow);

    var newContactVer = bumpStudentEditVer_(realReg, realStuId);
    recordStudentDelta_([realReg]);
    patchClassRosterCache_(realIy, realTuk, realReg, {
      contact: newContact,
      address: newAddress,
      whatsappMobile: newWa,
      alternateMobile: newAlt
    });

    var auditChanges = [];
    if (hasContact) auditChanges.push({reg: realReg, field: "Contact", old: oldVals[24] || "", nw: newContact});
    if (hasAddress) auditChanges.push({reg: realReg, field: "Address", old: oldVals[25] || "", nw: newAddress});
    if (hasWa) auditChanges.push({reg: realReg, field: "WhatsApp Mobile No", old: oldVals[27] || "", nw: newWa});
    if (hasAlt) auditChanges.push({reg: realReg, field: "Alternate Mobile No", old: oldVals[28] || "", nw: newAlt});

    return {
      rowIndex: stuRow,
      mode: "updated",
      ref: realName || realReg,
      message: "✅ विद्यार्थ्याची वैयक्तिक संपर्क व पत्ता माहिती अद्ययावत झाली!",
      auditChanges: auditChanges,
      extra: {
        regNo: realReg,
        editVer: newContactVer,
        contact: newContact,
        address: newAddress,
        whatsappMobile: newWa,
        alternateMobile: newAlt
      }
    };
  } catch(err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doGetStudentContacts(p, cb) {
  try {
    var regNo = (p.regNo||"").toString().trim().toLowerCase();
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var sh = sgsActiveSs_().getSheetByName("StudentContacts");
    var out = [];
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2,1,sh.getLastRow()-1,9).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (regNo && (r[1]||"").toString().trim().toLowerCase() !== regNo) continue;
        if (!regNo && iyatta && (r[4]||"").toString().trim() !== iyatta) continue;
        if (!regNo && tukdi && (r[5]||"").toString().trim() !== tukdi) continue;
        out.push({regNo:r[1], studentId:r[2], fullName:r[3], iyatta:r[4], tukdi:r[5], whatsappMobile:r[6], otherMobile:r[7], updatedBy:r[8]});
      }
    }
    return wrap(cb, {status:"ok", data: out});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Class Teacher's student list (filtered by their assigned class) — V19.35: CacheService सह -----
var ROSTER_CACHE_TTL = 600; // सेकंद (१० मिनिटे) — कोणतीही Student-बदल Save झाल्यास Cache आपोआप रद्द होतो

function rosterVer_() {
  try {
    var c = CacheService.getScriptCache();
    var v = c.get("roster_ver");
    if (!v) { v = String(Date.now()); c.put("roster_ver", v, 21600); }
    return v;
  } catch (e) { return "0"; }
}
function invalidateRosterCache_() {
  try { CacheService.getScriptCache().put("roster_ver", String(Date.now()), 21600); } catch (e) {}
}
function dashVer_() {
  try {
    var c = CacheService.getScriptCache();
    var v = c.get("dash_ver");
    if (!v) { v = String(Date.now()); c.put("dash_ver", v, 21600); }
    return v;
  } catch (e) { return "0"; }
}
function feesCacheVer_() {
  try {
    var c = CacheService.getScriptCache();
    var v = c.get("fees_sum_ver");
    if (!v) { v = String(Date.now()); c.put("fees_sum_ver", v, 21600); }
    return v;
  } catch (e) { return "0"; }
}
function invalidateFeesCache_() {
  try { CacheService.getScriptCache().put("fees_sum_ver", String(Date.now()), 21600); } catch (e) {}
}
function invalidateDashCache_() {
  try {
    var nowStr = String(Date.now());
    var c = CacheService.getScriptCache();
    c.put("dash_ver", nowStr, 21600);
    c.put("fees_sum_ver", nowStr, 21600);
  } catch (e) {}
}
// V19.57: gzip + base64 (cacheGetGz_/cachePutGz_) वर आधारित. आधी: ३०,००० अक्षरे × १२ तुकडे = ३,६०,००० अक्षरांची मर्यादा होती;
// प्रत्यक्ष विद्यार्थी-यादी (२,१२२ विद्यार्थी) ६,५६,८५८ अक्षरांची असल्याने ती Cache होतच नव्हती व प्रत्येक विनंतीत Students Sheet वाचली जात होती.
// नवे key-नाव ("z:" उपसर्ग) असल्याने जुन्या स्वरूपातील नोंदी फक्त miss होतात — कोणताही गोंधळ नाही. Signature तोच (वस्तू आत, वस्तू बाहेर).
function cacheGetBig_(key) {
  var s = cacheGetGz_("z:" + key);
  if (s === null || s === undefined) return null;
  try { return JSON.parse(s); } catch (e) { return null; }
}
function cachePutBig_(key, obj, ttl) {
  try { cachePutGz_("z:" + key, JSON.stringify(obj), ttl); } catch (e) {}
}

function getStudentStatusMap_(noCache) {
  var ckey = "st_status_" + rosterVer_();
  if (!noCache) {
    var hit = cacheGetBig_(ckey);
    if (hit && typeof hit === "object") return hit;
  }
  var map = {};
  try {
    var sh = sgsActiveSs_().getSheetByName("StudentStatus");
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, STUDENT_STATUS_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var rg = String(r[1] || "").trim().toLowerCase();
        if (!rg) continue;
        map[rg] = {
          status: String(r[6] || "ACTIVE").trim().toUpperCase(),
          lcSerial: String(r[7] || "").trim(),
          leaveDate: fmt(r[8]) || String(r[8] || "").trim(),
          updatedBy: String(r[9] || "").trim(),
          timestamp: String(r[0] || "").trim()
        };
      }
    }
  } catch (e) {}
  cachePutBig_(ckey, map, 1800);
  return map;
}
function markStudentStatus_(regNo, studentId, fullName, iyatta, tukdi, status, lcSerial, leaveDate, updatedBy) {
  var rg = String(regNo || "").trim();
  if (!rg) return null;
  var st = String(status || "ACTIVE").trim().toUpperCase();
  if (st !== "LEFT") st = "ACTIVE";
  var sh = getOrCreateSheet("StudentStatus", STUDENT_STATUS_HEADERS);
  var rowNum = findRowByKey(sh, 2, rg);
  var row = [istTimestamp_(), rg, studentId || "", fullName || "", iyatta || "", tukdi || "", st, lcSerial || "", leaveDate || "", updatedBy || ""];
  var res = writeRow(sh, rowNum, row);
  invalidateRosterCache_();
  invalidateDashCache_();
  recordStudentDelta_([rg]);
  return res;
}
function doSetStudentStatus(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"विद्यार्थी स्थिती (Left / Reactivate) बदलण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var regNo = String(d.regNo || "").trim();
    if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
    var nextStatus = String(d.status || "ACTIVE").trim().toUpperCase();
    if (nextStatus !== "LEFT" && nextStatus !== "ACTIVE") nextStatus = "ACTIVE";
    var shStu = sgsActiveSs_().getSheetByName("Students");
    var stuMeta = { studentId: d.studentId || "", fullName: d.fullName || "", iyatta: d.iyatta || "", tukdi: d.tukdi || "" };
    if (shStu && shStu.getLastRow() > 1) {
      var rIdx = findRowByKey(shStu, 3, regNo);
      if (rIdx) {
        var sr = shStu.getRange(rIdx, 1, 1, 12).getValues()[0];
        stuMeta.studentId = String(sr[3] || stuMeta.studentId);
        stuMeta.iyatta = String(sr[6] || stuMeta.iyatta);
        stuMeta.tukdi = String(sr[7] || stuMeta.tukdi);
        stuMeta.fullName = String(sr[10] || stuMeta.fullName);
      }
    }
    var by = resolveUserDisplayName_(d.requesterUser) || normRole_(d.requesterRole);
    markStudentStatus_(regNo, stuMeta.studentId, stuMeta.fullName, stuMeta.iyatta, stuMeta.tukdi, nextStatus, d.lcSerial || "", d.leaveDate || "", by);
    return {
      rowIndex: 0,
      mode: "updated",
      ref: regNo + ":" + nextStatus,
      extra: {regNo: regNo, studentStatus: nextStatus},
      message: nextStatus === "ACTIVE"
        ? ("♻️ विद्यार्थी '" + (stuMeta.fullName || regNo) + "' पुन्हा सक्रिय (Active) केला आहे!")
        : ("🚪 विद्यार्थी '" + (stuMeta.fullName || regNo) + "' Left (LC Issued) चिन्हांकित केला आहे.")
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

function buildRoster_(iyatta, tukdi, includeLeft) {
  var sh = sgsActiveSs_().getSheetByName("Students");
  var stMap = includeLeft ? {} : getStudentStatusMap_();
  var out = [];
  if (sh && sh.getLastRow() > 1) {
    var rows = sh.getRange(2,1,sh.getLastRow()-1,MAIN_HEADERS.length).getValues();
    for (var i=0;i<rows.length;i++) {
      var r = rows[i];
      if (!r[10] && !r[2]) continue;
      var rgK = (r[2] || "").toString().trim().toLowerCase();
      var sInfo = rgK ? stMap[rgK] : null;
      if (!includeLeft && sInfo && sInfo.status === "LEFT") continue;
      if (iyatta && (r[6]||"").toString().trim() !== iyatta) continue;
      if (tukdi && (r[7]||"").toString().trim() !== tukdi) continue;
      out.push({
        _rowIndex: i + 2,
        acYear: r[1], regNo: r[2], studentId: r[3], bookNo: r[4], aadhar: r[5],
        iyatta: r[6], tukdi: r[7], pen: r[8], rollNo: r[9],
        firstName: r[10], fullName: r[10],
        fullNameEng: (r[31] || "").toString().trim(),
        motherName: r[11], gender: r[12],
        religion: r[13], caste: r[14], subcaste: r[15],
        dob: fmt(r[16]), dobWords: r[17],
        nationality: r[18], motherTongue: r[19], birthVillage: r[20],
        prevSchool: r[21], admissionDate: fmt(r[22]), admissionClass: r[23],
        contact: r[24], address: r[25], photoUrl: r[26],
        whatsappMobile: r[27] || "", alternateMobile: r[28] || "",
        category: (r[29] || "").toString().trim(),
        minority: (r[30] || "").toString().trim(),
        studentStatus: sInfo ? sInfo.status : "ACTIVE",
        lcSerial: sInfo ? sInfo.lcSerial : "",
        leftDate: sInfo ? sInfo.leaveDate : ""
      });
    }
  }
  out.sort(function(a,b){ return (parseInt(a.rollNo,10)||0) - (parseInt(b.rollNo,10)||0); });
  return out;
}

function getRosterCached_(iyatta, tukdi, noCache, includeLeft) {
  var key = "roster_v2_" + rosterVer_() + "_" + encodeURIComponent(iyatta + "|" + tukdi) + (includeLeft ? "_all" : "");
  if (!noCache) {
    var hit = cacheGetBig_(key);
    if (hit) return {data: hit, cached: true};
  }
  var data = buildRoster_(iyatta, tukdi, !!includeLeft);
  cachePutBig_(key, data, ROSTER_CACHE_TTL);
  return {data: data, cached: false};
}

function doGetClassStudents(p, cb) {
  try {
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var res = getRosterCached_(iyatta, tukdi, p.nocache === "1", p.includeLeft === "1");
    return wrap(cb, {status:"ok", data: res.data, cached: res.cached});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Notice Board साठी वर्ग-तुकडी यादी — Students sheet मध्ये प्रत्यक्षात असलेल्या इयत्ता-तुकडी जोड्या (V19.34) -----
function doGetClassList(p, cb) {
  try {
    var clKey = "classlist_" + rosterVer_();
    var clHit = cacheGetBig_(clKey);
    if (clHit) return wrap(cb, {status:"ok", data: clHit, cached: true});
    var sh = sgsActiveSs_().getSheetByName("Students");
    var out = [];
    var seen = {};
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 7, sh.getLastRow()-1, 2).getValues(); // कॉलम G=Class, H=Division
      for (var i=0;i<rows.length;i++) {
        var iyatta = (rows[i][0]||"").toString().trim();
        var tukdi = (rows[i][1]||"").toString().trim();
        if (!iyatta) continue;
        var key = iyatta + "|" + tukdi;
        if (seen[key]) continue;
        seen[key] = true;
        out.push({iyatta: iyatta, tukdi: tukdi});
      }
    }
    out.sort(function(a,b){
      var ka = a.iyatta+"|"+a.tukdi, kb = b.iyatta+"|"+b.tukdi;
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });
    cachePutBig_(clKey, out, ROSTER_CACHE_TTL);
    return wrap(cb, {status:"ok", data: out});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- आज वाढदिवस असलेले विद्यार्थी — संपूर्ण शाळेतील (Super Master / Master Dashboard — V19.34) -----
function doGetTodayBirthdays(p, cb) {
  try {
    var ss = sgsActiveSs_();
    var today = fmt(new Date());
    var todayMD = today.slice(5); // MM-DD
    var todayYear = new Date().getFullYear();
    var sh = ss.getSheetByName("Students");
    var stMap = getStudentStatusMap_();
    var out = [];
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow()-1, MAIN_HEADERS.length).getValues();
      for (var i=0;i<rows.length;i++) {
        var r = rows[i];
        if (!r[10] && !r[2]) continue; // रिकामी row वगळा
        var rgK = (r[2] || "").toString().trim().toLowerCase();
        if (rgK && stMap[rgK] && stMap[rgK].status === "LEFT") continue;
        var dobStr = fmt(r[16]);
        if (!dobStr || dobStr.slice(5) !== todayMD) continue;
        var birthYear = parseInt(dobStr.slice(0,4), 10);
        var age = !isNaN(birthYear) ? (todayYear - birthYear) : null;
        out.push({
          iyatta: r[6], tukdi: r[7], regNo: r[2], studentId: r[3], rollNo: r[9],
          fullName: r[10], fullNameEng: (r[31]||"").toString().trim(), dob: dobStr, age: age,
          whatsappMobile: r[27]||"", alternateMobile: r[28]||"", contact: r[24]||"",
          photoUrl: r[26]||""
        });
      }
    }
    out.sort(function(a,b){
      var ka = (a.iyatta||"").toString()+"|"+(a.tukdi||"").toString();
      var kb = (b.iyatta||"").toString()+"|"+(b.tukdi||"").toString();
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });
    return wrap(cb, {status:"ok", data: out, today: today});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ----- Combined Teacher Dashboard & Single-Call Boot Bundle (V19.76) -----
function buildTeacherDashboardObj_(iyatta, tukdi, date, noCache, optRoster) {
  var ckey = "tdash_" + encodeURIComponent(iyatta + "|" + tukdi) + "_" + date + "_" + attVer_() + "_" + rosterVer_() + "_" + dashVer_();
  if (!noCache) { var hit = cacheGetBig_(ckey); if (hit) { hit.cached = true; return hit; } }
  var ss = sgsActiveSs_();

  var roster = optRoster || getRosterCached_(iyatta, tukdi, noCache).data;
  var totalStudents = roster.length;
  var birthdayStudents = [];
  var todayMD = date.slice(5); // MM-DD
  for (var i=0;i<roster.length;i++) {
    var st = roster[i];
    if (st.dob && st.dob.slice(5) === todayMD) {
      birthdayStudents.push({regNo:st.regNo, fullName:st.fullName, dob:st.dob, contact:st.contact});
    }
  }

  var absentList = [];
  var attRows = readAttendanceDateRows_(date);
  for (var j=0;j<attRows.length;j++) {
    var ar = attRows[j];
    if (fmt(ar[1]) !== date) continue;
    if (iyatta && (ar[2]||"").toString().trim() !== iyatta) continue;
    if (tukdi && (ar[3]||"").toString().trim() !== tukdi) continue;
    absentList.push({regNo:ar[4], studentId:ar[5], fullName:ar[6], reason:ar[7]});
  }

  var notices = [];
  try {
    var allN = getNoticesCached_(noCache);
    for (var k = 0; k < allN.length; k++) {
      var n = allN[k];
      if (n.targetClass && n.targetClass !== iyatta + "|" + tukdi && n.targetClass !== iyatta) continue;
      notices.push({timestamp: n.timestamp, date: n.date, title: n.title, message: n.message, postedBy: n.postedBy});
      if (notices.length >= 10) break;
    }
  } catch (eNt) {}

  var lcReqSummaryT = countLcRequestStats_(iyatta, tukdi);
  var rosterRegs = {};
  for (var ri = 0; ri < roster.length; ri++) {
    var rk = (roster[ri].regNo || "").toString().trim().toLowerCase();
    if (rk) rosterRegs[rk] = true;
  }
  var classFeesTotal = 0;
  try {
    feesSummaryRows_(currentAcYear_()).forEach(function(fr) {
      var fk = (fr[0] || "").toString().trim().toLowerCase();
      if (fk && rosterRegs[fk]) classFeesTotal += (parseFloat(fr[6]) || 0);
    });
  } catch (eFee) {}
  var attMarkedToday = absentList.length > 0;
  if (!attMarkedToday) {
    try {
      var marksT = attMarksRowsForDate_(date);
      if (marksT && marksT.length) {
        for (var mi = 0; mi < marksT.length; mi++) {
          if ((marksT[mi][1] || "").toString().trim() === iyatta && (marksT[mi][2] || "").toString().trim() === tukdi) {
            attMarkedToday = true;
            break;
          }
        }
      }
    } catch (eMark) {}
  }
  var leaveOnlyCount = 0;
  var trueAbsentCount = 0;
  for (var ai = 0; ai < absentList.length; ai++) {
    var rs = String(absentList[ai].reason || "").trim();
    if (rs.indexOf("[रजा]") === 0) leaveOnlyCount++;
    else trueAbsentCount++;
  }
  var res = {
    status:"ok",
    totalStudents: totalStudents,
    absentCount: trueAbsentCount,
    leaveCount: leaveOnlyCount,
    todayAbsentCount: trueAbsentCount,
    attMarkedToday: attMarkedToday,
    classFeesTotal: classFeesTotal,
    presentCount: Math.max(0, totalStudents - trueAbsentCount - leaveOnlyCount),
    absentList: absentList,
    birthdayStudents: birthdayStudents,
    notices: notices,
    pendingLcRequestsCount: lcReqSummaryT.pending,
    attBackdateDays: getAttBackdateDays_(),
    rosterVer: deltaVer_(),
    serverToday: todayStr()
  };
  cachePutBig_(ckey, res, 90);
  return res;
}

function doGetTeacherDashboard(p, cb) {
  try {
    var iyatta = (p.iyatta||"").toString().trim();
    var tukdi = (p.tukdi||"").toString().trim();
    var date = (p.date||todayStr()).toString().trim();
    return wrap(cb, buildTeacherDashboardObj_(iyatta, tukdi, date, p.nocache === "1", null));
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doGetTeacherBootBundle(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    var tc = (role === "teacher" && p._tClass) ? scholarClassOf_(p._tClass) : null;
    var iyatta = (tc && tc.iyatta) ? tc.iyatta : (p.iyatta || "").toString().trim();
    var tukdi = (tc && tc.iyatta) ? tc.tukdi : (p.tukdi || "").toString().trim();
    var date = (p.date || todayStr()).toString().trim();
    var noCache = (p.nocache === "1");

    var rosterRes = getRosterCached_(iyatta, tukdi, noCache, false);
    var roster = rosterRes.data || [];
    var dashObj = buildTeacherDashboardObj_(iyatta, tukdi, date, noCache, roster);
    var holidays = getHolidaysList_(noCache);
    var lcReqObj = buildLcRequestsObj_(p);
    return wrap(cb, {
      status: "ok",
      iyatta: iyatta,
      tukdi: tukdi,
      date: date,
      roster: roster,
      dashboard: dashObj,
      holidays: holidays,
      lcRequests: lcReqObj.data || [],
      pendingLcCount: lcReqObj.pendingCount || 0,
      approvedLcCount: lcReqObj.approvedCount || 0,
      attVer: (iyatta && date) ? getAttEditVer_(iyatta, tukdi, date) : 0,
      rosterVer: deltaVer_(),
      serverTimeMs: Date.now(),
      webAppUrl: getLiveWebAppUrl_(),
      cached: !!(rosterRes.cached && dashObj.cached)
    });
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doGetMyLog(p, cb) {
  try {
    var username = (p.username||"").toString().trim().toLowerCase();
    var limit = parseInt(p.limit||"100",10);
    // V19.48: एकावेळी फक्त चालू + मागील महिना (Log_YYYY_MM); स्थलांतरापूर्वी जुनी "Log" सुद्धा
    var curKey = logMonthKey_(new Date());
    var rows = logLegacyTail_(5000).concat(logTailRows_(logPrevKey_(curKey), 20000), logTailRows_(curKey, 20000));
    var tmp = [];
    for (var i=0;i<rows.length;i++) {
      var r = rows[i];
      if (username && (r[1]||"").toString().trim().toLowerCase() !== username) continue;
      var dt = parseLogDate_(r[0]);
      tmp.push({seq: i, t: dt ? dt.getTime() : 0, o: {timestamp:r[0], user:r[1], role:r[2], action:r[3], reference:r[4]}});
    }
    tmp.sort(function(a,b){ return (b.t - a.t) || (b.seq - a.seq); });   // नवे आधी (तारीख, नंतर नोंदीचा क्रम)
    return wrap(cb, {status:"ok", data: tmp.slice(0, limit).map(function(x){ return x.o; })});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function wrap(cb, obj) {
  try { USAGE_CTX_.st = (obj && obj.status) || ""; } catch (eU) {}   // V19.62: वापर-मोजणीसाठी (यश/त्रुटी)
  var json = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function buildAllStudentsPayload_(slim) {
  var sh = sgsActiveSs_().getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) return [];
  var rows = sh.getRange(2, 1, sh.getLastRow()-1, MAIN_HEADERS.length).getValues();
  var verMap = getStudentEditVerMap_();
  var stMap = getStudentStatusMap_();
  var all = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[10] && !r[2]) continue; // रिकामी row वगळा
    var vk = studentVerKey_(r[2], r[3]);
    var rgK = (r[2] || "").toString().trim().toLowerCase();
    var sInfo = rgK ? stMap[rgK] : null;
    if (slim) {
      all.push({
        _rowIndex: i + 2,
        editVer: parseInt(verMap[vk] || "0", 10) || 0,
        acYear: r[1], regNo: r[2], studentId: r[3], aadhar: r[5],
        iyatta: r[6], tukdi: r[7], pen: r[8], rollNo: r[9],
        firstName: r[10], fullNameEng: (r[31]||"").toString().trim(), gender: r[12], dob: fmt(r[16]),
        contact: r[24], photoUrl: r[26], whatsappMobile: r[27] || "",
        studentStatus: sInfo ? sInfo.status : "ACTIVE",
        lcSerial: sInfo ? sInfo.lcSerial : ""
      });
    } else {
      all.push({
        _rowIndex: i + 2,
        editVer: parseInt(verMap[vk] || "0", 10) || 0,
        acYear:r[1], regNo:r[2], studentId:r[3], bookNo:r[4], aadhar:r[5],
        iyatta:r[6], tukdi:r[7], pen:r[8], rollNo:r[9],
        firstName:r[10], fullNameEng:(r[31]||"").toString().trim(), motherName:r[11], gender:r[12],
        religion:r[13], caste:r[14], subcaste:r[15], dob:fmt(r[16]), dobWords:r[17],
        nationality:r[18], motherTongue:r[19], birthVillage:r[20],
        prevSchool:r[21], admissionDate:fmt(r[22]), admissionClass:r[23],
        contact:r[24], address:r[25], photoUrl:r[26],
        whatsappMobile:r[27]||"", alternateMobile:r[28]||"",
        category:r[29]||"", minority:r[30]||"",
        studentStatus: sInfo ? sInfo.status : "ACTIVE",
        lcSerial: sInfo ? sInfo.lcSerial : "",
        leftDate: sInfo ? sInfo.leaveDate : ""
      });
    }
  }
  return all;
}

function doGetAllAction(p, cb) {
  try {
    var slim = String(p.slim || "") === "1";
    var offset = Math.max(0, parseInt(p.offset || "0", 10) || 0);
    var limit = Math.max(0, parseInt(p.limit || "0", 10) || 0);
    var rVer = deltaVer_();
    var cacheKey = (slim ? "students_slim_" : "students_all_") + rVer;
    var all = null, wasCached = false;
    if (String(p.nocache || "") !== "1") {
      var cachedRaw = cacheGetGz_(cacheKey);
      if (cachedRaw) {
        try {
          var cachedArr = JSON.parse(cachedRaw);
          if (Array.isArray(cachedArr)) { all = cachedArr; wasCached = true; }
        } catch (eParse) {}
      }
    }
    if (!all) {
      all = buildAllStudentsPayload_(slim);
      try { cachePutGz_(cacheKey, JSON.stringify(all), 21600); } catch (eCache) {}
    }
    if (limit > 0) {
      var page = all.slice(offset, offset + limit);
      return wrap(cb, {
        status: "ok",
        data: page,
        slim: slim,
        rosterVer: rVer,
        serverTimeMs: Date.now(),
        totalActive: all.length,
        offset: offset,
        limit: limit,
        hasMore: (offset + page.length) < all.length,
        cached: wasCached
      });
    }
    return wrap(cb, {status:"ok", data:all, slim: slim, rosterVer: rVer, serverTimeMs: Date.now(), totalActive: all.length, cached: wasCached});
  } catch(err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doCheckReqStatus(p, cb) {
  try {
    var rid = (p.reqId || "").toString().trim();
    if (!rid) return wrap(cb, {status:"error", message:"reqId आवश्यक आहे."});
    var raw = CacheService.getScriptCache().get("req_" + rid);
    if (!raw) return wrap(cb, {status:"ok", found:false, reqId:rid});
    var parsed = JSON.parse(raw);
    parsed.duplicate = true;
    return wrap(cb, {status:"ok", found:true, reqId:rid, result:parsed});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ===== V23.00 AUTO-WARM TRIGGER + SERVER CACHE WARMUP =====
function hasAutoWarmTrigger_() {
  try {
    return ScriptApp.getProjectTriggers().some(function(t) { return t.getHandlerFunction() === "autoWarmTriggerHandler"; });
  } catch (e) { return false; }
}
function setupAutoWarmTrigger_(enable) {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === "autoWarmTriggerHandler") ScriptApp.deleteTrigger(t);
  });
  if (enable) {
    ScriptApp.newTrigger("autoWarmTriggerHandler")
      .timeBased()
      .everyHours(4)
      .create();
  }
}
function warmServerCaches_() {
  var rVer = deltaVer_();
  var all = buildAllStudentsPayload_(false);
  try { cachePutGz_("students_all_" + rVer, JSON.stringify(all), 21600); } catch (eWa) {}
  try {
    var slim = buildAllStudentsPayload_(true);
    cachePutGz_("students_slim_" + rVer, JSON.stringify(slim), 21600);
  } catch (eWs) {}
  try { doGetDashboardStats({ nocache: "0" }, ""); } catch (eWd) {}
  return { ok: true, studentCount: all.length, rosterVer: rVer };
}
function autoWarmTriggerHandler() {
  try { flushBufferedLogs_(true); } catch (e0) {}
  try { usageFlushClosed_(usageHourKey_()); } catch (e1) {}
  try { recordVersionRegistry_("server", SERVER_VERSION); } catch (e2) {}
  try { warmServerCaches_(); } catch (e3) {}
}

// ===== V21.00 WEEKLY HEALTH TRIGGER + PROPERTY QUOTA CLEANER + SHEET SCAN/REPAIR =====
function hasWeeklyHealthTrigger_() {
  try {
    return ScriptApp.getProjectTriggers().some(function(t) { return t.getHandlerFunction() === "weeklyHealthAuditTriggerHandler"; });
  } catch (e) { return false; }
}
function setupWeeklyHealthTrigger_(enable) {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === "weeklyHealthAuditTriggerHandler") ScriptApp.deleteTrigger(t);
  });
  if (enable) {
    ScriptApp.newTrigger("weeklyHealthAuditTriggerHandler")
      .timeBased()
      .onWeekDay(ScriptApp.WeekDay.SUNDAY)
      .atHour(2)
      .create();
  }
}
function cleanupPropsQuota_() {
  var savedBytes = 0, totalBefore = 0, totalAfter = 0, trimmedKeys = [];
  try {
    var props = PropertiesService.getScriptProperties();
    var all = props.getProperties();
    Object.keys(all).forEach(function(k) { totalBefore += k.length + String(all[k] || "").length; });
    if (all["STUDENTS_DELTA_LOG"] && all["STUDENTS_DELTA_LOG"].length > 4800) {
      try {
        var arr = JSON.parse(all["STUDENTS_DELTA_LOG"]);
        if (Array.isArray(arr) && arr.length > 40) {
          var nextArr = arr.slice(arr.length - 40);
          var nextStr = JSON.stringify(nextArr);
          if (nextStr.length < all["STUDENTS_DELTA_LOG"].length) {
            savedBytes += (all["STUDENTS_DELTA_LOG"].length - nextStr.length);
            props.setProperty("STUDENTS_DELTA_LOG", nextStr);
            trimmedKeys.push("STUDENTS_DELTA_LOG");
          }
        }
      } catch (eDl) {}
    }
    Object.keys(all).forEach(function(k) {
      var val = String(all[k] || "");
      if (/^(SEV_B_|AEV_B_)/.test(k) && val.length > 7400) {
        try {
          var mObj = JSON.parse(val);
          var ks = Object.keys(mObj);
          if (ks.length > 40) {
            var cut = ks.slice(Math.floor(ks.length * 0.25));
            var pruned = {};
            cut.forEach(function(cKey) { pruned[cKey] = mObj[cKey]; });
            var nJson = JSON.stringify(pruned);
            if (nJson.length < val.length) {
              savedBytes += (val.length - nJson.length);
              props.setProperty(k, nJson);
              trimmedKeys.push(k);
            }
          }
        } catch (eBkt) {}
      }
      if (/^(TEMP_|RUN_PHOTORECALL_)/.test(k) && val.length > 0) {
        try {
          var pTmp = JSON.parse(val);
          var ts = parseInt(pTmp && (pTmp.updatedAt || pTmp.startedAt) || "0", 10) || 0;
          if (ts > 0 && (Date.now() - ts) > 86400000) {
            savedBytes += val.length + k.length;
            props.deleteProperty(k);
            trimmedKeys.push(k + "(deleted)");
          }
        } catch (eT) {}
      }
    });
    var afterAll = props.getProperties();
    Object.keys(afterAll).forEach(function(k) { totalAfter += k.length + String(afterAll[k] || "").length; });
  } catch (e) {}
  return { totalBytesBefore: totalBefore, totalBytesAfter: totalAfter, savedBytes: savedBytes, trimmedKeys: trimmedKeys };
}

function scanStudentSheetHealth_(fixBlankRows) {
  var out = {
    totalRows: 0,
    blankRowsCount: 0,
    blankRowIndices: [],
    blankRowsDeleted: 0,
    duplicateRegCount: 0,
    duplicateRegSamples: [],
    duplicateIdCount: 0,
    invalidAadharCount: 0,
    base64PhotoCount: 0,
    blankEngCount: 0
  };
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return out;
    var lr = sh.getLastRow();
    var lc = Math.min(sh.getLastColumn(), MAIN_HEADERS.length);
    var vals = sh.getRange(2, 1, lr - 1, lc).getValues();
    out.totalRows = vals.length;
    var seenReg = {}, seenId = {};
    for (var i = 0; i < vals.length; i++) {
      var r = vals[i];
      var hasAny = false;
      for (var c = 0; c < r.length; c++) {
        if (String(r[c] || "").trim() !== "") { hasAny = true; break; }
      }
      if (!hasAny) {
        out.blankRowsCount++;
        out.blankRowIndices.push(i + 2);
        continue;
      }
      var reg = String(r[2] || "").trim().toLowerCase();
      var sid = String(r[3] || "").trim().toLowerCase();
      var aad = String(r[5] || "").replace(/\D/g, "");
      var ph = String(r[PHOTO_COL - 1] || "").trim();
      if (reg) {
        if (seenReg[reg]) {
          out.duplicateRegCount++;
          if (out.duplicateRegSamples.length < 15) out.duplicateRegSamples.push(String(r[2] || "").trim() + " (" + String(r[10] || "") + " • Row " + (i + 2) + ")");
        } else {
          seenReg[reg] = i + 2;
        }
      }
      if (sid) {
        if (seenId[sid]) out.duplicateIdCount++;
        else seenId[sid] = i + 2;
      }
      if (aad && aad.length !== 12) out.invalidAadharCount++;
      if (ph.indexOf("data:image/") === 0) out.base64PhotoCount++;
      if (String(r[10] || "").trim() && !String(r[31] || "").trim()) out.blankEngCount++;
    }
    if (fixBlankRows && out.blankRowIndices.length > 0) {
      // फक्त पूर्णपणे रिकाम्या ओळी खालून वर डिलीट करा (डेटा सुरक्षित)
      for (var k = out.blankRowIndices.length - 1; k >= 0; k--) {
        try {
          sh.deleteRow(out.blankRowIndices[k]);
          out.blankRowsDeleted++;
        } catch (eDr) {}
      }
    }
  } catch (e) {}
  return out;
}

function recordHealthAuditLog_(source, card, extra) {
  try {
    var sh = getOrCreateSheet("Health_Audit_Log", HEALTH_AUDIT_HEADERS);
    var ex = extra || {};
    var sum = ex.summary || (card.tips && card.tips.length ? card.tips.slice(0, 2).join(" | ") : "सर्व निर्देशांक उत्तम");
    sh.appendRow([
      istTimestamp_(),
      source || "Manual",
      card ? (card.score || 0) : 0,
      card ? (card.grade || "") : "",
      card ? (card.cellPct || 0) : 0,
      (card && card.propSafety) ? (card.propSafety.propsTotalBytes || 0) : 0,
      ex.freedCells || 0,
      ex.photosMigrated || 0,
      card ? (card.duplicateRegCount || 0) : 0,
      card ? (card.blankStudentRows || 0) : 0,
      (card && Array.isArray(card.schemaIssues) && card.schemaIssues.length) ? card.schemaIssues.join("; ") : "OK",
      sum
    ]);
    pruneOldRowsSheet_("Health_Audit_Log", 180, 100);
  } catch (eHa) {}
}

function weeklyHealthAuditTriggerHandler() {
  try { flushBufferedLogs_(true); } catch (e0) {}
  var propRes = cleanupPropsQuota_();
  var scanRes = scanStudentSheetHealth_(true);
  var photoRes = cleanupBase64PhotosInSheet_(15);
  var shrinkRes = { saved: 0 };
  try { shrinkRes = shrinkAllSheetsInternal_(sgsActiveSs_()); } catch (eSh) {}
  try { validateSheetSchema_(true); } catch (eSc) {}
  try { recordVersionRegistry_("server", SERVER_VERSION); } catch (eVr) {}
  try { invalidateRosterCache_(); warmServerCaches_(); } catch (eW) {}
  var card = computeHealthScorecard_();
  recordHealthAuditLog_("Weekly_Trigger", card, {
    freedCells: shrinkRes.saved || 0,
    photosMigrated: photoRes.migrated || 0,
    summary: "Props -" + propRes.savedBytes + "B | रिकाम्या ओळी -" + (scanRes.blankRowsDeleted || 0) + " | सेल्स -" + (shrinkRes.saved || 0)
  });
}

function computePropertySafetyStats_(propsObj) {
  var out = { maxPropBytes: 0, maxPropKey: "", deltaLogBytes: 0, shardedBucketsCount: 0, propLimitBytes: 9216, lockFailCount: 0, propsTotalBytes: 0, propsQuotaLimitBytes: 512000, propsQuotaPct: 0 };
  try {
    var all = propsObj || PropertiesService.getScriptProperties().getProperties();
    Object.keys(all).forEach(function(k) {
      var v = String(all[k] || "");
      var bytes = v.length;
      out.propsTotalBytes += (bytes + k.length);
      if (k.indexOf("SEV_B_") === 0 || k.indexOf("AEV_B_") === 0) out.shardedBucketsCount++;
      if (k === "STUDENTS_DELTA_LOG") out.deltaLogBytes = bytes;
      if (bytes > out.maxPropBytes) {
        out.maxPropBytes = bytes;
        out.maxPropKey = k;
      }
    });
    out.propsQuotaPct = Math.round((out.propsTotalBytes / out.propsQuotaLimitBytes) * 1000) / 10;
  } catch (e) {}
  try { out.lockFailCount = parseInt(CacheService.getScriptCache().get("lock_fail_cnt") || "0", 10) || 0; } catch (eLf) {}
  return out;
}

function computeHealthScorecard_() {
  var props = PropertiesService.getScriptProperties();
  var allProps = {};
  try { allProps = props.getProperties(); } catch (eAp) {}
  var cache = CacheService.getScriptCache();
  var ss = sgsActiveSs_();
  var rVer = deltaVer_();
  var warmChunks = parseInt(cache.get("students_all_" + rVer + "#n") || "0", 10) || 0;
  var warm = warmChunks > 0;
  var autoWarm = hasAutoWarmTrigger_();
  var weeklyHealth = hasWeeklyHealthTrigger_();
  var maCfg = getMonthlyArchiveConfigObj_();
  var autoArchTrig = hasMonthly10thTrigger_();
  var authEnf = authEnforced_();
  var pwHashed = (allProps["PW_HASHED"] === "1");
  var logSt = getBufferedLogStatus_();
  var propSafety = computePropertySafetyStats_(allProps);

  var perfRaw = cache.get("perf_agg");
  var perfAgg = {};
  try { perfAgg = perfRaw ? JSON.parse(perfRaw) : {}; } catch (eP) { perfAgg = {}; }
  var topPerf = [], sumAvg = 0, slowTotal = 0;
  Object.keys(perfAgg).forEach(function(k) {
    var a = perfAgg[k];
    if (!a || !a.n) return;
    var avgMs = Math.round(a.sum / a.n);
    topPerf.push({ action: k, count: a.n, avgMs: avgMs, maxMs: a.max || 0, lastMs: a.last || 0, slowCount: a.slow || 0 });
    sumAvg += avgMs;
    slowTotal += (a.slow || 0);
  });
  topPerf.sort(function(a, b) { return b.avgMs - a.avgMs; });
  var avgActionMs = topPerf.length ? Math.round(sumAvg / topPerf.length) : 0;

  var sheets = ss.getSheets();
  var sheetCount = sheets.length, totalCells = 0, archivableSheets = 0, excessBlankCells = 0;
  var cutoffKey = defaultMonthlyArchiveCutoff_(true).replace("-", "_");
  var perfLogRows = 0, clientErrorRows = 0;
  for (var i = 0; i < sheets.length; i++) {
    var sh = sheets[i], nm = sh.getName();
    var mr = sh.getMaxRows(), mc = sh.getMaxColumns(), lr = sh.getLastRow(), lc = sh.getLastColumn();
    totalCells += mr * mc;
    if (mr > Math.max(lr + 20, GRID_MIN_ROWS)) excessBlankCells += (mr - Math.max(lr + 20, GRID_MIN_ROWS)) * mc;
    var m = /^(Log|Usage|Attendance|AttMarks)_(\d{4})_(\d{2})$/.exec(nm);
    if (m && (m[2] + "_" + m[3]) <= cutoffKey) archivableSheets++;
    if (nm === "Perf_Log" && lr > 1) perfLogRows = lr - 1;
    if (nm === "ClientErrors" && lr > 1) clientErrorRows = lr - 1;
  }

  var studentScan = scanStudentSheetHealth_(false);
  var base64PhotoCount = studentScan.base64PhotoCount || 0;

  var lastBackup = null;
  try { lastBackup = JSON.parse(allProps["LAST_BACKUP"] || "null"); } catch (eB) {}
  var cellPct = Math.round((totalCells / 10000000) * 1000) / 10;
  var schemaGuard = validateSheetSchema_(false);

  var sCells = cellPct < 40 ? 20 : (cellPct < 65 ? 15 : (cellPct < 80 ? 8 : 2));
  var sCache = (warm ? 12 : 3) + (autoWarm ? 8 : 0);
  var sArch = (autoArchTrig ? 10 : 3) + (archivableSheets === 0 ? 10 : (archivableSheets <= 3 ? 6 : 2));
  var sSec = (pwHashed ? 8 : 2) + (authEnf ? 7 : 2);
  var sSpeed = (avgActionMs <= 1200 ? 10 : (avgActionMs <= 2500 ? 7 : 3)) + (!logSt.instantMode ? 5 : 2);
  var sHygiene = (base64PhotoCount === 0 && studentScan.blankRowsCount === 0 && studentScan.duplicateRegCount === 0 ? 5 : 2) + ((lastBackup && lastBackup.ok) ? 5 : 2);
  var totalScore = Math.max(0, Math.min(100, sCells + sCache + sArch + sSec + sSpeed + sHygiene));

  var tips = [];
  if (!warm || !autoWarm) tips.push("🔥 सर्व्हर कॅशे Auto-Warm ट्रिगर (दर ४ तास) चालू करा — पहिल्या वापरकर्त्यालाही जलद वेग मिळेल.");
  if (!weeklyHealth) tips.push("🩺 दर रविवारी स्वयंचलित साप्ताहिक आरोग्य तपासणी (Weekly Health Trigger) चालू करा.");
  if (!autoArchTrig || archivableSheets > 0) tips.push("📦 " + (archivableSheets > 0 ? (archivableSheets + " जुने मासिक शीट्स Archive करण्यासाठी तयार आहेत") : "दर १० तारखेला Auto-Archive चालू करा") + ".");
  if (excessBlankCells > 50000 || studentScan.blankRowsCount > 0) tips.push("✂️ ~" + Math.round(excessBlankCells / 1000) + "K रिकामे सेल्स व " + studentScan.blankRowsCount + " रिकाम्या विद्यार्थी ओळी Auto-Trim ने कमी करा.");
  if (studentScan.duplicateRegCount > 0) tips.push("⚠️ Students शीटमध्ये " + studentScan.duplicateRegCount + " डुप्लिकेट Reg No सापडले: " + studentScan.duplicateRegSamples.slice(0, 3).join(", "));
  if (base64PhotoCount > 0) tips.push("📷 Students शीटमध्ये " + base64PhotoCount + " जुने Base64 फोटो आहेत — Auto-Fix / Photo Recall चालवून Drive URL मध्ये बदला.");
  if (!authEnf || !pwHashed) tips.push("🔐 सर्व पासवर्ड Hash करून Token सक्ती चालू करा.");
  if (!schemaGuard.healthy && schemaGuard.issues.length) tips.push("⚠️ शीट हेडर Schema तपासणीत फरक आढळला: " + schemaGuard.issues[0]);
  if (propSafety.maxPropBytes > 7500 || propSafety.propsQuotaPct > 70) tips.push("⚠️ Property कोटा (" + propSafety.propsQuotaPct + "% | Max " + propSafety.maxPropBytes + "/9216 B) — Auto-Fix चालवून प्रॉपर्टीज स्वच्छ करा.");
  if (propSafety.lockFailCount > 3) tips.push("⏳ मागील ६ तासांत " + propSafety.lockFailCount + " Lock-Timeout झाले — ५० शिक्षकांचे सिंक स्टॅगर तपासणी करा.");

  return {
    score: totalScore,
    grade: totalScore >= 85 ? "A+" : (totalScore >= 70 ? "A" : (totalScore >= 50 ? "B" : "C")),
    breakdown: [
      { key: "cells", label: "शीट सेल वापर (" + cellPct + "%)", score: sCells, max: 20, ok: sCells >= 15 },
      { key: "cache", label: "सर्व्हर Gzip कॅशे & Auto-Warm", score: sCache, max: 20, ok: sCache >= 18 },
      { key: "archive", label: "मासिक १० ता. Auto-Archive", score: sArch, max: 20, ok: sArch >= 16 },
      { key: "security", label: "सुरक्षा (Hash + Token)", score: sSec, max: 15, ok: sSec >= 14 },
      { key: "speed", label: "कृती वेग & बफर्ड लॉग", score: sSpeed, max: 15, ok: sSpeed >= 12 },
      { key: "hygiene", label: "फोटो/ओळी स्वच्छता & बॅकअप", score: sHygiene, max: 10, ok: sHygiene >= 8 }
    ],
    tips: tips,
    serverVersion: SERVER_VERSION,
    schemaVersion: SCHEMA_VERSION,
    schemaHealthy: schemaGuard.healthy,
    schemaIssues: schemaGuard.issues,
    versionRegistry: getVersionRegistrySummary_(),
    capabilities: SERVER_CAPABILITIES,
    acYear: currentAcYear_(),
    rosterVer: rVer,
    studentsCacheWarm: warm,
    studentsCacheChunks: warmChunks,
    autoWarmTrigger: autoWarm,
    weeklyHealthTrigger: weeklyHealth,
    monthlyArchiveEnabled: !!(maCfg.auto10thEnabled && autoArchTrig),
    archivableSheetsCount: archivableSheets,
    excessBlankCells: excessBlankCells,
    blankStudentRows: studentScan.blankRowsCount,
    duplicateRegCount: studentScan.duplicateRegCount,
    duplicateRegSamples: studentScan.duplicateRegSamples,
    duplicateIdCount: studentScan.duplicateIdCount,
    invalidAadharCount: studentScan.invalidAadharCount,
    blankEngCount: studentScan.blankEngCount || 0,
    base64PhotoCount: base64PhotoCount,
    perfLogRows: perfLogRows,
    clientErrorRows: clientErrorRows,
    logBuffer: logSt,
    propSafety: propSafety,
    archCacheVer: archCacheVer_(),
    authEnforced: authEnf,
    passwordsHashed: pwHashed,
    sheetCount: sheetCount,
    totalCells: totalCells,
    cellLimit: 10000000,
    cellPct: cellPct,
    avgActionMs: avgActionMs,
    slowCount: slowTotal,
    lastBackupTime: (lastBackup && lastBackup.time) ? lastBackup.time : "",
    lastBackupOk: !!(lastBackup && lastBackup.ok),
    topPerf: topPerf.slice(0, 8),
    serverTimeMs: Date.now()
  };
}

function doGetSystemDiagnostics(p, cb) {
  try {
    if (normRole_(p.requesterRole) !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"अधिकार फक्त Super Master ला आहे."});
    }
    var card = computeHealthScorecard_();
    card.status = "ok";
    return wrap(cb, card);
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doGetHealthScorecard(p, cb) {
  return doGetSystemDiagnostics(p, cb);
}

function doInstantSyncNow(d) {
  try {
    var flushed = flushBufferedLogs_(true);
    var closedUsage = 0;
    try { closedUsage = usageFlushClosed_(usageHourKey_()); } catch (eU) {}
    var rVer = deltaVer_();
    var cache = CacheService.getScriptCache();
    var warmNeeded = (String(d.warm || "") === "1") || !cache.get("students_all_" + rVer + "#n");
    var warmed = false, studentCount = 0;
    if (warmNeeded) {
      var wr = warmServerCaches_();
      warmed = !!wr.ok;
      studentCount = wr.studentCount || 0;
    }
    var bufSt = getBufferedLogStatus_();
    var msgParts = [];
    if (flushed.flushed > 0) msgParts.push(flushed.flushed + " लॉग नोंदी Sheet मध्ये जतन");
    if (closedUsage > 0) msgParts.push(closedUsage + " Usage नोंदी सिंक");
    if (warmed) msgParts.push(studentCount + " विद्यार्थी कॅशे Warm");
    var summary = msgParts.length ? msgParts.join(" · ") : "सर्व डेटा आधीच अद्ययावत आहे";
    return {
      status: "ok",
      rowIndex: 0,
      mode: "synced",
      count: flushed.flushed || 0,
      ref: "instantSyncNow",
      extra: {
        flushedLogs: flushed.flushed || 0,
        remainingLogs: flushed.remaining || 0,
        flushedUsage: closedUsage,
        warmedCache: warmed,
        studentCount: studentCount,
        rosterVer: deltaVer_(),
        serverTimeMs: Date.now(),
        logBuffer: bufSt
      },
      message: "⚡ त्वरित सिंक पूर्ण! (" + summary + ")"
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function doSetLogBufferMode(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  var instant = (String(d.instant || d.mode || "") === "1" || String(d.mode || "") === "instant");
  PropertiesService.getScriptProperties().setProperty("LOG_INSTANT_MODE", instant ? "1" : "0");
  var fl = instant ? flushBufferedLogs_(true) : { flushed: 0 };
  return {
    rowIndex: 0,
    mode: "updated",
    ref: "setLogBufferMode",
    extra: { logBuffer: getBufferedLogStatus_(), flushedLogs: fl.flushed || 0 },
    message: instant
      ? ("⚡ लॉग मोड: Instant Direct (तात्काळ Sheet वर लिहिले जाईल" + (fl.flushed ? ", " + fl.flushed + " जुने लॉग जतन" : "") + ")")
      : "🚀 लॉग मोड: Buffered Fast (१० नोंदी/१० मि. बॅच + रिअल-टाइम कॅशे वाचन सक्रिय)"
  };
}

function doSetAutoWarmTrigger(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  var enable = (String(d.enable || "1") === "1" || String(d.enable || "") === "true");
  try {
    setupAutoWarmTrigger_(enable);
    var warmRes = enable ? warmServerCaches_() : { ok: false, studentCount: 0 };
    return {
      rowIndex: 0,
      mode: "updated",
      ref: "setAutoWarmTrigger",
      extra: { autoWarmTrigger: hasAutoWarmTrigger_(), warmed: !!warmRes.ok, studentCount: warmRes.studentCount || 0 },
      message: enable
        ? ("🔥 Auto-Warm ट्रिगर चालू (दर ४ तास) + " + (warmRes.studentCount || 0) + " विद्यार्थी कॅशे तयार!")
        : "⏸️ Auto-Warm ट्रिगर बंद केले."
    };
  } catch (err) {
    return { status: "error", message: "Trigger सेटअप अयशस्वी: " + err.toString() };
  }
}

function pruneOldRowsSheet_(sheetName, daysKeep, maxRowsCap) {
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName(sheetName);
    if (!sh || sh.getLastRow() < 2) return 0;
    var last = sh.getLastRow(), cols = sh.getLastColumn() || 1;
    var rows = sh.getRange(2, 1, last - 1, cols).getValues();
    var cutoffMs = Date.now() - (daysKeep * 86400000);
    var keep = [];
    for (var i = 0; i < rows.length; i++) {
      var dt = parseLogDate_(rows[i][0]);
      if (!dt || dt.getTime() >= cutoffMs) keep.push(rows[i]);
    }
    if (maxRowsCap && keep.length > maxRowsCap) keep = keep.slice(keep.length - maxRowsCap);
    var removed = rows.length - keep.length;
    if (removed > 0) {
      sh.getRange(2, 1, last - 1, cols).clearContent();
      if (keep.length) sh.getRange(2, 1, keep.length, cols).setValues(keep);
      var targetMax = Math.max(keep.length + 20, GRID_MIN_ROWS);
      if (sh.getMaxRows() > targetMax) try { sh.deleteRows(targetMax + 1, sh.getMaxRows() - targetMax); } catch (eD) {}
    }
    return removed;
  } catch (e) { return 0; }
}

function cleanupBase64PhotosInSheet_(maxConvert) {
  var cap = Math.max(1, Math.min(25, parseInt(maxConvert, 10) || 10));
  var migrated = 0, skipped = 0;
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return { migrated: 0, skipped: 0 };
    var lr = sh.getLastRow();
    var regs = sh.getRange(2, 3, lr - 1, 1).getValues();
    var photos = sh.getRange(2, PHOTO_COL, lr - 1, 1).getValues();
    for (var i = 0; i < photos.length && migrated < cap; i++) {
      var val = String(photos[i][0] || "").trim();
      if (val.indexOf("data:image/") !== 0) continue;
      var regNo = String(regs[i][0] || "").trim();
      var m = /^data:(image\/[a-zA-Z0-9+.\-]+);base64,(.+)$/i.exec(val);
      if (!regNo || !m || !m[2]) { skipped++; continue; }
      var up = savePhotoData(regNo, m[2], m[1]);
      if (up && up.status === "ok" && up.photoUrl) {
        migrated++;
      } else {
        skipped++;
      }
    }
  } catch (e) {}
  return { migrated: migrated, skipped: skipped };
}

function doScanAndRepairSheetHealth(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  var doFix = (String(d.fix || "0") === "1" || String(d.fix || "") === "true");
  var scan = scanStudentSheetHealth_(doFix);
  var propRes = doFix ? cleanupPropsQuota_() : { savedBytes: 0, totalBytesBefore: 0, totalBytesAfter: 0, trimmedKeys: [] };
  var photoRes = doFix ? cleanupBase64PhotosInSheet_(20) : { migrated: 0, skipped: 0 };
  var shrinkRes = doFix ? shrinkAllSheetsInternal_(sgsActiveSs_()) : { saved: 0, sheets: [] };
  if (doFix) {
    invalidateRosterCache_();
    invalidateDashCache_();
    try { warmServerCaches_(); } catch (eW) {}
  }
  var card = computeHealthScorecard_();
  if (doFix) {
    recordHealthAuditLog_("Sheet_Repair", card, {
      freedCells: shrinkRes.saved || 0,
      photosMigrated: photoRes.migrated || 0,
      summary: "रिकाम्या ओळी -" + scan.blankRowsDeleted + " | Props -" + propRes.savedBytes + "B"
    });
  }
  return {
    rowIndex: 0,
    mode: doFix ? "repaired" : "scanned",
    ref: "scanRepairSheetHealth",
    count: (scan.blankRowsDeleted || 0) + (shrinkRes.saved || 0) + (photoRes.migrated || 0),
    extra: {
      fixed: doFix,
      scan: scan,
      propsCleanedBytes: propRes.savedBytes || 0,
      freedCells: shrinkRes.saved || 0,
      formattedCleaned: shrinkRes.formattedCleaned || 0,
      photosMigrated: photoRes.migrated || 0,
      scorecard: card
    },
    message: doFix
      ? ("✅ शीट दुरुस्ती पूर्ण: रिकाम्या ओळी -" + scan.blankRowsDeleted + ", सेल्स -" + (shrinkRes.saved || 0) + ", फॉरमॅट साफ: " + (shrinkRes.formattedCleaned || 0) + " शीट्स, Props -" + propRes.savedBytes + "B, फोटो Drive +" + photoRes.migrated + (scan.duplicateRegCount ? (" | ⚠️ " + scan.duplicateRegCount + " डुप्लिकेट Reg No Data QC मध्ये पहा.") : ""))
      : ("🔍 स्कॅन पूर्ण: रिकाम्या ओळी=" + scan.blankRowsCount + ", डुप्लिकेट Reg=" + scan.duplicateRegCount + ", Base64 फोटो=" + scan.base64PhotoCount + ", अपूर्ण आधार=" + scan.invalidAadharCount)
  };
}

function doSetWeeklyHealthTrigger(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  var enable = (String(d.enable || "1") === "1" || String(d.enable || "") === "true");
  try {
    setupWeeklyHealthTrigger_(enable);
    return {
      rowIndex: 0,
      mode: "updated",
      ref: "setWeeklyHealthTrigger",
      extra: { weeklyHealthTrigger: hasWeeklyHealthTrigger_() },
      message: enable
        ? "🩺 दर रविवारी स्वयंचलित साप्ताहिक आरोग्य तपासणी चालू केली आहे!"
        : "⏸️ साप्ताहिक आरोग्य तपासणी ट्रिगर बंद केले."
    };
  } catch (err) {
    return { status: "error", message: "Weekly Trigger सेटअप अयशस्वी: " + err.toString() };
  }
}

function doGetHealthAuditLogs(p, cb) {
  if (normRole_(p.requesterRole) !== "super" && normRole_(p.requesterRole) !== "master") {
    return wrap(cb, { status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master ला आहे." });
  }
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Health_Audit_Log");
    var rows = [];
    if (sh && sh.getLastRow() > 1) {
      var vals = sh.getRange(2, 1, sh.getLastRow() - 1, HEALTH_AUDIT_HEADERS.length).getValues();
      for (var i = vals.length - 1; i >= Math.max(0, vals.length - 20); i--) {
        var r = vals[i];
        rows.push({
          timestamp: r[0] || "",
          source: r[1] || "",
          score: parseInt(r[2], 10) || 0,
          grade: r[3] || "",
          cellPct: parseFloat(r[4]) || 0,
          propsTotalBytes: parseInt(r[5], 10) || 0,
          blankCellsSaved: parseInt(r[6], 10) || 0,
          photosMigrated: parseInt(r[7], 10) || 0,
          duplicateRegCount: parseInt(r[8], 10) || 0,
          blankRowsCount: parseInt(r[9], 10) || 0,
          schemaIssues: r[10] || "OK",
          summary: r[11] || ""
        });
      }
    }
    return wrap(cb, { status: "ok", logs: rows, weeklyHealthTrigger: hasWeeklyHealthTrigger_() });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doRunHealthAutoFix(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return { status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे." };
  }
  try {
    var ss = sgsActiveSs_();
    var flushed = flushBufferedLogs_(true);
    var closedUsage = 0;
    try { closedUsage = usageFlushClosed_(usageHourKey_()); } catch (eU) {}
    var propClean = cleanupPropsQuota_();
    var rowScan = scanStudentSheetHealth_(true);
    var photoFix = cleanupBase64PhotosInSheet_(12);
    var perfRemoved = pruneOldRowsSheet_("Perf_Log", 60, 300);
    var errRemoved = pruneOldRowsSheet_("ClientErrors", 30, 500);
    var shrinkRes = shrinkAllSheetsInternal_(ss);
    var autoWarmDone = false, weeklyHealthDone = false;
    try {
      if (!hasAutoWarmTrigger_()) setupAutoWarmTrigger_(true);
      autoWarmDone = hasAutoWarmTrigger_();
    } catch (eAw) {}
    try {
      if (!hasWeeklyHealthTrigger_()) setupWeeklyHealthTrigger_(true);
      weeklyHealthDone = hasWeeklyHealthTrigger_();
    } catch (eWh) {}
    invalidateRosterCache_();
    invalidateDashCache_();
    var warmRes = warmServerCaches_();
    var card = computeHealthScorecard_();
    recordHealthAuditLog_("Auto-Fix", card, {
      freedCells: shrinkRes.saved || 0,
      photosMigrated: photoFix.migrated || 0,
      summary: "Props -" + propClean.savedBytes + "B | रिकाम्या ओळी -" + (rowScan.blankRowsDeleted || 0)
    });
    return {
      rowIndex: 0,
      mode: "updated",
      count: (shrinkRes.saved || 0) + perfRemoved + errRemoved + (flushed.flushed || 0) + (photoFix.migrated || 0) + (rowScan.blankRowsDeleted || 0),
      ref: "runHealthAutoFix",
      extra: {
        flushedLogs: flushed.flushed || 0,
        flushedUsage: closedUsage,
        propsCleanedBytes: propClean.savedBytes || 0,
        blankRowsDeleted: rowScan.blankRowsDeleted || 0,
        photosMigrated: photoFix.migrated || 0,
        perfPruned: perfRemoved,
        errorsPruned: errRemoved,
        freedCells: shrinkRes.saved || 0,
        formattedCleaned: shrinkRes.formattedCleaned || 0,
        warmedStudents: warmRes.studentCount || 0,
        autoWarmTrigger: autoWarmDone,
        weeklyHealthTrigger: weeklyHealthDone,
        scorecard: card
      },
      message: "✅ १-क्लिक Auto-Fix पूर्ण! स्कोअर: " + card.score + "/100 (" + card.grade + ") | मोकळे सेल्स: " + (shrinkRes.saved || 0) + (shrinkRes.formattedCleaned ? (" | फॉरमॅट साफ: " + shrinkRes.formattedCleaned) : "") + (rowScan.blankRowsDeleted ? (" | रिकाम्या ओळी -" + rowScan.blankRowsDeleted) : "") + (propClean.savedBytes ? (" | Props -" + propClean.savedBytes + "B") : "") + (photoFix.migrated ? (" | फोटो Drive: " + photoFix.migrated) : "") + " | कॅशे: " + (warmRes.studentCount || 0) + " विद्यार्थी"
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function doClearServerCaches(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status:"error", code:"forbidden", message:"अधिकार फक्त Super Master ला आहे."};
  }
  try {
    try { flushBufferedLogs_(true); } catch (eFl) {}
    var cache = CacheService.getScriptCache();
    var oldVer = deltaVer_();
    var n = parseInt(cache.get("students_all_" + oldVer + "#n") || "0", 10) || 0;
    var nSlim = parseInt(cache.get("students_slim_" + oldVer + "#n") || "0", 10) || 0;
    var rmKeys = ["perf_agg", "students_all_" + oldVer + "#n", "students_slim_" + oldVer + "#n"];
    for (var i = 0; i < n; i++) rmKeys.push("students_all_" + oldVer + "#" + i);
    for (var j = 0; j < nSlim; j++) rmKeys.push("students_slim_" + oldVer + "#" + j);
    try { cache.removeAll(rmKeys); } catch (eRm) {}
    invalidateRosterCache_();
    invalidateDashCache_();
    var newVer = String(Date.now());
    PropertiesService.getScriptProperties().setProperty("STUDENTS_DELTA_VER", newVer);
    var warmed = false;
    var count = 0;
    if (String(d.warm || "1") === "1") {
      var wr = warmServerCaches_();
      warmed = !!wr.ok;
      count = wr.studentCount || 0;
    }
    return {
      rowIndex: 0,
      mode: "updated",
      count: count,
      ref: "clearServerCaches",
      extra: { rosterVer: newVer, warmed: warmed, studentCount: count },
      message: warmed
        ? ("⚡ सर्व्हर कॅशे साफ करून " + count + " विद्यार्थ्यांचा Gzip कॅशे पुन्हा तयार केला!")
        : "✅ सर्व्हर कॅशे साफ झाला!"
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

// =====================================================
// ⚡ DELTA SYNC + REALTIME DUPLICATE CHECK HELPERS
// =====================================================
function deltaVer_() {
  try {
    var p = PropertiesService.getScriptProperties();
    var v = p.getProperty("STUDENTS_DELTA_VER");
    if (!v) { v = String(Date.now()); p.setProperty("STUDENTS_DELTA_VER", v); }
    return v;
  } catch (e) { return rosterVer_(); }
}

function recordStudentDelta_(regNos) {
  try {
    if (!regNos || !regNos.length) return;
    var now = Date.now();
    var props = PropertiesService.getScriptProperties();
    var list = [];
    try { list = JSON.parse(props.getProperty("STUDENTS_DELTA_LOG") || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    var seen = {};
    var cleaned = [];
    for (var i = 0; i < regNos.length; i++) {
      var rg = (regNos[i] || "").toString().trim();
      if (!rg) continue;
      var k = rg.toLowerCase();
      if (!seen[k]) {
        seen[k] = true;
        cleaned.push({reg: rg, ts: now});
      }
    }
    var cutoff = now - (7 * 24 * 60 * 60 * 1000);
    for (var j = 0; j < list.length && cleaned.length < 250; j++) {
      var it = list[j];
      if (!it || !it.reg || (it.ts || 0) < cutoff) continue;
      var lk = it.reg.toString().trim().toLowerCase();
      if (!seen[lk]) {
        seen[lk] = true;
        cleaned.push({reg: it.reg, ts: it.ts});
      }
    }
    var deltaJson = JSON.stringify(cleaned);
    while (deltaJson.length > 7400 && cleaned.length > 1) {
      cleaned.pop();
      deltaJson = JSON.stringify(cleaned);
    }
    props.setProperties({
      STUDENTS_DELTA_LOG: deltaJson,
      STUDENTS_DELTA_VER: String(now)
    });
  } catch (e) {}
}

function markStudentsBulkChange_() {
  try {
    var now = String(Date.now());
    PropertiesService.getScriptProperties().setProperties({
      STUDENTS_BULK_TS: now,
      STUDENTS_DELTA_VER: now
    });
  } catch (e) {}
}

function mapStudentRowObj_(r, rowIdx, verMap, stMap) {
  var vm = verMap || getStudentEditVerMap_();
  var sm = stMap || getStudentStatusMap_();
  var vk = studentVerKey_(r[2], r[3]);
  var rgK = (r[2] || "").toString().trim().toLowerCase();
  var sInfo = rgK ? sm[rgK] : null;
  return {
    _rowIndex: rowIdx,
    editVer: parseInt(vm[vk] || "0", 10) || 0,
    acYear:r[1], regNo:r[2], studentId:r[3], bookNo:r[4], aadhar:r[5],
    iyatta:r[6], tukdi:r[7], pen:r[8], rollNo:r[9],
    firstName:r[10], fullNameEng:(r[31]||"").toString().trim(), motherName:r[11], gender:r[12],
    religion:r[13], caste:r[14], subcaste:r[15], dob:fmt(r[16]), dobWords:r[17],
    nationality:r[18], motherTongue:r[19], birthVillage:r[20],
    prevSchool:r[21], admissionDate:fmt(r[22]), admissionClass:r[23],
    contact:r[24], address:r[25], photoUrl:r[26],
    whatsappMobile:r[27]||"", alternateMobile:r[28]||"",
    category:r[29]||"", minority:r[30]||"",
    studentStatus: sInfo ? sInfo.status : "ACTIVE",
    lcSerial: sInfo ? sInfo.lcSerial : "",
    leftDate: sInfo ? sInfo.leaveDate : ""
  };
}

function doGetStudentsDelta(p, cb) {
  try {
    var sinceMs = parseFloat(p.sinceMs || "0") || 0;
    var clientVer = (p.rosterVer || "").toString().trim();
    var clientCount = parseInt(p.clientCount || "-1", 10);
    var props = PropertiesService.getScriptProperties();
    var rVer = deltaVer_();
    var bulkTs = parseFloat(props.getProperty("STUDENTS_BULK_TS") || "0") || 0;
    var nowMs = Date.now();

    if (clientVer && clientVer === rVer && sinceMs > 0 && bulkTs <= sinceMs) {
      return wrap(cb, {status:"ok", mode:"unchanged", rosterVer:rVer, serverTimeMs:nowMs, totalActive: isNaN(clientCount) ? -1 : clientCount, data:[]});
    }

    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) {
      return wrap(cb, {status:"ok", mode:"full", rosterVer:rVer, serverTimeMs:nowMs, totalActive:0, data:[]});
    }
    var rows = sh.getRange(2, 1, sh.getLastRow()-1, MAIN_HEADERS.length).getValues();
    var totalActive = 0;
    for (var c = 0; c < rows.length; c++) {
      if (rows[c][10] || rows[c][2]) totalActive++;
    }

    var tooOld = !sinceMs || sinceMs <= 0 || (nowMs - sinceMs) > (7 * 24 * 60 * 60 * 1000);
    var needFull = tooOld || (bulkTs > sinceMs);

    var changedMap = {}, changedCount = 0;
    if (!needFull) {
      var list = [];
      try { list = JSON.parse(props.getProperty("STUDENTS_DELTA_LOG") || "[]"); } catch (eL) { list = []; }
      for (var k = 0; k < list.length; k++) {
        var entry = list[k];
        if (!entry || !entry.reg) continue;
        if ((entry.ts || 0) >= sinceMs) {
          var rk = entry.reg.toString().trim().toLowerCase();
          if (rk && !changedMap[rk]) { changedMap[rk] = true; changedCount++; }
        }
      }
      if (changedCount === 0) {
        if (!isNaN(clientCount) && clientCount >= 0 && clientCount !== totalActive) {
          needFull = true;
        } else {
          return wrap(cb, {status:"ok", mode:"unchanged", rosterVer:rVer, serverTimeMs:nowMs, totalActive:totalActive, data:[]});
        }
      } else if (changedCount > 150) {
        needFull = true;
      }
    }

    var verMapD = getStudentEditVerMap_();
    if (needFull) {
      var all = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!r[10] && !r[2]) continue;
        all.push(mapStudentRowObj_(r, i + 2, verMapD));
      }
      var dOff = Math.max(0, parseInt(p.offset || "0", 10) || 0);
      var dLim = Math.max(0, parseInt(p.limit || "0", 10) || 0);
      if (dLim > 0) {
        var dPage = all.slice(dOff, dOff + dLim);
        return wrap(cb, {status:"ok", mode:"full", rosterVer:rVer, serverTimeMs:nowMs, totalActive:totalActive, offset:dOff, limit:dLim, hasMore:(dOff + dPage.length) < all.length, data:dPage});
      }
      return wrap(cb, {status:"ok", mode:"full", rosterVer:rVer, serverTimeMs:nowMs, totalActive:totalActive, data:all});
    }

    var deltaRows = [];
    for (var j = 0; j < rows.length; j++) {
      var dr = rows[j];
      if (!dr[10] && !dr[2]) continue;
      var rgKey = (dr[2] || "").toString().trim().toLowerCase();
      if (rgKey && changedMap[rgKey]) {
        deltaRows.push(mapStudentRowObj_(dr, j + 2, verMapD));
      }
    }
    return wrap(cb, {status:"ok", mode:"delta", rosterVer:rVer, serverTimeMs:nowMs, totalActive:totalActive, data:deltaRows});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function normDigits_(s) {
  return (s || "").toString().replace(/[^0-9]/g, "");
}

function findDuplicateStudent_(sh, aadhar, studentId, regNo, excludeRow, isNewSave) {
  try {
    if (!sh || sh.getLastRow() < 2) return null;
    var nAad = normDigits_(aadhar);
    if (nAad.length !== 12) nAad = "";
    var nSid = (studentId || "").toString().trim().toLowerCase();
    var nReg = (regNo || "").toString().trim().toLowerCase();
    if (!nAad && !nSid && !(isNewSave && nReg)) return null;
    var rows = sh.getRange(2, 3, sh.getLastRow() - 1, 9).getValues(); // C..K
    for (var i = 0; i < rows.length; i++) {
      var rIdx = i + 2;
      if (excludeRow && rIdx === excludeRow) continue;
      var r = rows[i];
      if (!r[8] && !r[0]) continue;
      var rReg = (r[0] || "").toString().trim();
      var rSid = (r[1] || "").toString().trim();
      var rAad = normDigits_(r[3]);
      var rName = (r[8] || "").toString().trim();
      var rCls = ((r[4] || "") + " " + (r[5] || "")).trim();
      if (isNewSave && nReg && rReg.toLowerCase() === nReg) {
        return { field:"regNo", regNo:rReg, studentId:rSid, fullName:rName, classLabel:rCls,
          message:"⚠️ Reg No '" + rReg + "' आधीच नोंदवला आहे: " + rName + (rCls ? " (" + rCls + ")" : "") + ". कृपया Update वापरा." };
      }
      if (nAad && rAad === nAad) {
        return { field:"aadhar", regNo:rReg, studentId:rSid, fullName:rName, classLabel:rCls,
          message:"⚠️ हा आधार क्रमांक आधीच नोंदवला आहे: " + rName + " (Reg: " + rReg + ")" };
      }
      if (nSid && rSid.toLowerCase() === nSid) {
        return { field:"studentId", regNo:rReg, studentId:rSid, fullName:rName, classLabel:rCls,
          message:"⚠️ हा Student ID आधीच नोंदवला आहे: " + rName + " (Reg: " + rReg + ")" };
      }
    }
  } catch (e) {}
  return null;
}

function doCheckDuplicate(p, cb) {
  try {
    var sh = sgsActiveSs_().getSheetByName("Students");
    var exRow = parseInt(p.excludeRow || p.rowIndex || "0", 10) || 0;
    var dup = findDuplicateStudent_(sh, p.aadhar, p.studentId, p.regNo, exRow, p.isNew === "1");
    if (dup) return wrap(cb, {status:"ok", duplicate:true, match:dup});
    return wrap(cb, {status:"ok", duplicate:false, match:null});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================================
// ===== V19.67 — बल्क Excel / CSV विद्यार्थी इम्पोर्ट (फक्त Super User साठी) =====
// =====================================================================
function doBulkImportStudents(d) {
  var authErr = authSuperOnly_(d, "बल्क Excel डेटा इम्पोर्ट");
  if (authErr) return {status:"error", code:"forbidden", message:authErr};

  var rows = [];
  try { rows = JSON.parse(d.rowsJson || "[]"); } catch (eJson) {
    return {status:"error", message:"अवैध JSON डेटा प्राप्त झाला."};
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    return {status:"error", message:"इम्पोर्ट करण्यासाठी किमान एक विद्यार्थी ओळ आवश्यक आहे."};
  }
  if (rows.length > 200) {
    return {status:"error", message:"एका टप्प्यात कमाल २०० ओळी पाठवा."};
  }

  var mode = String(d.mode || "upsert").toLowerCase();
  if (mode !== "insert_only") mode = "upsert";
  var backupFirst = String(d.backupFirst || "") === "1";

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 25000);
    locked = true;
    var sh = getOrCreateSheet("Students", MAIN_HEADERS);
    if (backupFirst && sh.getLastRow() >= 2) {
      var bkStamp = istTodayIso_() + "_" + Date.now().toString(36).slice(-4);
      makeStudentsBackup_(sh, "Students_BeforeBulkImport_" + bkStamp, "Students_BeforeBulkImport_");
    }

    var lastRow = sh.getLastRow();
    var existingRows = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, MAIN_HEADERS.length).getValues() : [];
    var regToRowIdx = {};
    var sidToRowIdx = {};
    var aadharOwner = {};
    for (var i = 0; i < existingRows.length; i++) {
      var er = existingRows[i];
      var rNum = i + 2;
      var rReg = String(er[2] || "").trim().toLowerCase();
      var rSid = String(er[3] || "").trim().toLowerCase();
      var rAad = normDigits_(er[5]);
      if (rReg) regToRowIdx[rReg] = rNum;
      if (rSid) sidToRowIdx[rSid] = rNum;
      if (rAad.length === 12 && rReg) aadharOwner[rAad] = rReg;
    }

    var acYear = currentAcYear_();
    var ts = istTimestamp_();
    var inserted = 0, updated = 0, skipped = 0;
    var errors = [];
    var changedRegs = [];
    var rowsToAppend = [];

    function pick(itemVal, existingVal) {
      if (itemVal !== undefined && itemVal !== null && String(itemVal).trim() !== "") {
        return String(itemVal).trim();
      }
      return existingVal !== undefined && existingVal !== null ? existingVal : "";
    }

    for (var idx = 0; idx < rows.length; idx++) {
      var it = rows[idx] || {};
      var regNo = String(it.regNo || "").trim();
      var firstName = String(it.firstName || "").trim();
      if (!regNo || !firstName) {
        errors.push("ओळ " + (idx + 1) + ": Reg No व नाव आवश्यक आहे.");
        continue;
      }
      var regKey = regNo.toLowerCase();
      var sid = String(it.studentId || "").trim();
      var nAad = normDigits_(it.aadhar || "");
      if (it.aadhar && String(it.aadhar).trim() !== "" && nAad.length !== 12) {
        errors.push("Reg " + regNo + ": आधार क्रमांक १२ अंकी हवा.");
        continue;
      }
      if (nAad.length === 12 && aadharOwner[nAad] && aadharOwner[nAad] !== regKey) {
        errors.push("Reg " + regNo + ": हा आधार क्रमांक आधीच Reg " + aadharOwner[nAad] + " ला आहे.");
        continue;
      }

      var existingRowNum = regToRowIdx[regKey] || (sid ? sidToRowIdx[sid.toLowerCase()] : 0) || 0;
      if (existingRowNum > 0) {
        if (mode === "insert_only") {
          skipped++;
          continue;
        }
        var oldArr = existingRows[existingRowNum - 2];
        var dobVal = pick(parseSheetIso_(it.dob) || it.dob, oldArr[16]);
        var admVal = pick(parseSheetIso_(it.admissionDate) || it.admissionDate, oldArr[22]);
        var mergedRow = [
          oldArr[0] || ts,
          acYear,
          regNo,
          pick(sid, oldArr[3]),
          pick(it.bookNo, oldArr[4]),
          nAad || oldArr[5] || "",
          pick(it.iyatta, oldArr[6]),
          pick(it.tukdi, oldArr[7]),
          pick(it.pen, oldArr[8]),
          pick(it.rollNo, oldArr[9]),
          pick(firstName, oldArr[10]),
          pick(it.motherName, oldArr[11]),
          pick(it.gender, oldArr[12]),
          pick(it.religion, oldArr[13]),
          pick(it.caste, oldArr[14]),
          pick(it.subcaste, oldArr[15]),
          dobVal,
          pick(it.dobWords, oldArr[17]),
          pick(it.nationality, oldArr[18]),
          pick(it.motherTongue, oldArr[19]),
          pick(it.birthVillage, oldArr[20]),
          pick(it.prevSchool, oldArr[21]),
          admVal,
          pick(it.admissionClass, oldArr[23]),
          pick(it.contact, oldArr[24]),
          pick(it.address, oldArr[25]),
          pick(it.photoUrl, oldArr[26]),
          pick(it.whatsappMobile, oldArr[27]),
          pick(it.alternateMobile, oldArr[28]),
          pick(it.category, oldArr[29]),
          pick(it.minority, oldArr[30]),
          pick(it.fullNameEng, oldArr[31])
        ];
        sh.getRange(existingRowNum, 1, 1, MAIN_HEADERS.length).setValues([mergedRow]);
        existingRows[existingRowNum - 2] = mergedRow;
        if (nAad.length === 12) aadharOwner[nAad] = regKey;
        bumpStudentEditVer_(regNo, sid);
        changedRegs.push(regNo);
        updated++;
      } else {
        var newDob = parseSheetIso_(it.dob) || String(it.dob || "").trim();
        var newAdm = parseSheetIso_(it.admissionDate) || String(it.admissionDate || "").trim();
        var newRow = [
          ts,
          acYear,
          regNo,
          sid,
          String(it.bookNo || "").trim(),
          nAad,
          String(it.iyatta || "").trim(),
          String(it.tukdi || "").trim(),
          String(it.pen || "").trim(),
          String(it.rollNo || "").trim(),
          firstName,
          String(it.motherName || "").trim(),
          String(it.gender || "").trim(),
          String(it.religion || "").trim(),
          String(it.caste || "").trim(),
          String(it.subcaste || "").trim(),
          newDob,
          String(it.dobWords || "").trim(),
          String(it.nationality || "भारतीय").trim(),
          String(it.motherTongue || "मराठी").trim(),
          String(it.birthVillage || "").trim(),
          String(it.prevSchool || "").trim(),
          newAdm,
          String(it.admissionClass || "").trim(),
          String(it.contact || "").trim(),
          String(it.address || "").trim(),
          String(it.photoUrl || "").trim(),
          String(it.whatsappMobile || "").trim(),
          String(it.alternateMobile || "").trim(),
          String(it.category || "").trim(),
          String(it.minority || "").trim(),
          String(it.fullNameEng || "").trim()
        ];
        rowsToAppend.push(newRow);
        var projectedIdx = (lastRow >= 2 ? lastRow : 1) + rowsToAppend.length;
        regToRowIdx[regKey] = projectedIdx;
        if (sid) sidToRowIdx[sid.toLowerCase()] = projectedIdx;
        if (nAad.length === 12) aadharOwner[nAad] = regKey;
        bumpStudentEditVer_(regNo, sid);
        changedRegs.push(regNo);
        inserted++;
      }
    }

    if (rowsToAppend.length > 0) {
      var startAppendRow = Math.max(sh.getLastRow(), 1) + 1;
      ensureRows_(sh, startAppendRow + rowsToAppend.length - 1);
      sh.getRange(startAppendRow, 1, rowsToAppend.length, MAIN_HEADERS.length).setValues(rowsToAppend);
    }
    if (changedRegs.length > 0) {
      recordStudentDelta_(changedRegs);
    }

    return {
      rowIndex: 0,
      mode: mode,
      count: inserted + updated,
      message: "✅ बल्क इम्पोर्ट: " + inserted + " नवे, " + updated + " अपडेट, " + skipped + " वगळले" + (errors.length ? (", " + errors.length + " त्रुटी") : ""),
      extra: {
        inserted: inserted,
        updated: updated,
        skipped: skipped,
        errors: errors.slice(0, 40)
      }
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function doSearchAction(p, cb) {
  try {
    var q = (p.q || "").toString().trim().toLowerCase();
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return wrap(cb,{status:"notfound"});
    var rows = sh.getRange(2,1,sh.getLastRow()-1,MAIN_HEADERS.length).getValues();
    for (var i=0;i<rows.length;i++) {
      var r=rows[i];
      var cands=[
        (r[2]||"").toString().trim().toLowerCase(),
        (r[3]||"").toString().trim().toLowerCase(),
        (r[5]||"").toString().trim().toLowerCase(),
        (r[10]||"").toString().trim().toLowerCase(),
        (r[31]||"").toString().trim().toLowerCase()
      ];
      if (cands.indexOf(q)!==-1) {
        return wrap(cb,{status:"found",rowIndex:i+2,data:mapStudentRowObj_(r, i+2)});
      }
    }
    return wrap(cb,{status:"notfound"});
  } catch(err) {
    return wrap(cb,{status:"error",message:err.toString()});
  }
}
function fmt(v){
  if(!v) return "";
  if (Object.prototype.toString.call(v) === "[object Date]") {
    return isNaN(v.getTime()) ? "" : Utilities.formatDate(v, sheetTz_(), "yyyy-MM-dd");
  }
  var raw = v.toString();
  var norm = raw.trim().replace(/^'+/, "");
  if (typeof marathiDigitsToAscii_ === "function") norm = marathiDigitsToAscii_(norm);
  if (/^\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}(?:$|[\sT])/.test(norm) || /^\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4}$/.test(norm) || /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Z][a-z]{2}\s+\d{1,2}\s+\d{4}\b/.test(norm)) {
    var iso = parseSheetIso_(norm);
    if (iso) return iso;
  }
  return raw;
}

function cleanRegFileName(regNo) {
  var text = (regNo || "student").toString().trim();
  var bad = '\\/:*?"<>|#%&{}$!\'@+=~';
  var out = "";
  for (var i = 0; i < text.length; i++) {
    var ch = text.charAt(i);
    out += bad.indexOf(ch) >= 0 ? "_" : ch;
  }
  return out || "student";
}

function publicDriveUrl(fileId) {
  return "https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1000";
}

function testPhotoFolderAccess() {
  try {
    var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
    var blob = Utilities.newBlob("ok", "text/plain", "_sgs_upload_test.txt");
    var file = folder.createFile(blob);
    file.setTrashed(true);
    return {status:"ok", folderName:folder.getName(), folderId:PHOTO_FOLDER_ID};
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

// V19.45: एकाच नावाच्या अनेक फाइल्स असल्यास सर्वात अलीकडे बदललेली फाइल निवडतो.
function latestFileByName_(folder, name) {
  var best = null, bestT = -1;
  var it = folder.getFilesByName(name);
  while (it.hasNext()) {
    var f = it.next();
    var t = 0;
    try { t = f.getLastUpdated().getTime(); } catch (e) {}
    if (!best || t > bestT) { best = f; bestT = t; }
  }
  return best;
}

function savePhotoData(regNo, photoData, mimeType) {
  var stage = "सुरुवात";   // V19.46.1: त्रुटी-संदेशात कोणता Drive/Sheet कॉल अडला ते दिसावे म्हणून
  try {
    regNo = (regNo || "").toString().trim();
    if (!regNo) return {status:"error", message:"regNo required"};
    if (!photoData) return {status:"error", message:"photoData required"};

    // V19.45: आकार आधी तपासा — पूर्वी जुना फोटो आधी Trash होऊन मग आकार-त्रुटी यायची (जुना फोटो वाया).
    var bytes = Utilities.base64Decode(photoData);
    if (bytes.length > 46080) return {status:"error", message:"Photo size is " + bytes.length + " bytes. Please compress below 45 KB (target <= 40 KB)."};

    stage = "getFolderById (Photo फोल्डर)";
    var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
    var cleanBase = cleanRegFileName(regNo);
    var isWebp = /webp/i.test(String(mimeType || ""));
    var finalMime = isWebp ? "image/webp" : (mimeType || "image/jpeg");
    var fileName = cleanBase + (isWebp ? ".webp" : ".jpg");
    stage = "getFilesByName (जुनी फाइल शोध)";
    var oldFiles = [];
    var exJpg = folder.getFilesByName(cleanBase + ".jpg");
    while (exJpg.hasNext()) oldFiles.push(exJpg.next());
    var exWebp = folder.getFilesByName(cleanBase + ".webp");
    while (exWebp.hasNext()) oldFiles.push(exWebp.next());

    stage = "createFile (नवी फाइल)";
    var blob = Utilities.newBlob(bytes, finalMime, fileName);
    var file = folder.createFile(blob);
    stage = "setSharing (Anyone with link — View)";
    var shareWarning = "";
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (eShare) {
      // V19.47.1: फाइल-स्तरावर sharing नाकारले (उदा. Workspace धोरण) तरी फोल्डरच "Anyone" असेल तर फाइलला तोच प्रवेश मिळतो — चालू ठेवा.
      // फोल्डर खाजगी असल्यास फोटो कोणालाच दिसणार नाही, म्हणून तेव्हा पूर्वीप्रमाणेच अपयश (नवी फाइल Trash, जुनी तशीच).
      var folderPublic = false;
      try {
        var fa = folder.getSharingAccess();
        folderPublic = (fa === DriveApp.Access.ANYONE || fa === DriveApp.Access.ANYONE_WITH_LINK);
      } catch (eFa) {}
      if (!folderPublic) {
        try { file.setTrashed(true); } catch (eT) {}
        throw eShare;
      }
      shareWarning = "फाइल-स्तरावर sharing नाकारले; फोल्डरच्या sharing वर अवलंबून.";
    }
    stage = "setTrashed (जुनी फाइल)";
    oldFiles.forEach(function(f) { try { f.setTrashed(true); } catch (eOld) {} });   // नवी फाइल यशस्वी झाल्यावरच जुनी काढा

    stage = "Students मध्ये लिंक लिहिणे";
    var photoUrl = publicDriveUrl(file.getId());
    var upd = updateStudentPhotoUrl(regNo, photoUrl);
    var okRes = {status:"ok", regNo:regNo, photoUrl:photoUrl, fileId:file.getId(), studentFound:!!upd.found, sheetUpdated:!!upd.updated};
    if (shareWarning) okRes.shareWarning = shareWarning;
    return okRes;
  } catch(err) {
    return {status:"error", message:err.toString() + " [चरण: " + stage + "]"};
  }
}

function handlePhotoUpload(p) {
  var role = normRole_(p && p.requesterRole);
  if (role && !canEditPersonalInfoRole_(role)) {
    return {status:"error", code:"forbidden", message:"फोटो बदलण्याचा अधिकार नाही."};
  }
  var accessErr = assertTeacherStudentClassAccess_(p, p.regNo, p.studentId);
  if (accessErr) return {status:"error", code:"forbidden", message: accessErr};
  return savePhotoData(p.regNo, p.photoData, p.mimeType);
}

function startPhotoChunkUpload(p) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (role && !canEditPersonalInfoRole_(role)) {
      return {status:"error", code:"forbidden", message:"फोटो बदलण्याचा अधिकार नाही."};
    }
    var accessErr = assertTeacherStudentClassAccess_(p, p.regNo, p.studentId);
    if (accessErr) return {status:"error", code:"forbidden", message: accessErr};
    if (!p.uploadId) return {status:"error", message:"uploadId required"};
    var cache = CacheService.getScriptCache();
    cache.put("photo_" + p.uploadId + "_meta", JSON.stringify({
      regNo:p.regNo || "",
      mimeType:p.mimeType || "image/jpeg",
      count:parseInt(p.count || "0", 10)
    }), 600);
    return {status:"ok", uploadId:p.uploadId};
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

function savePhotoChunk(p) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (role && !canEditPersonalInfoRole_(role)) {
      return {status:"error", code:"forbidden", message:"फोटो बदलण्याचा अधिकार नाही."};
    }
    if (!p.uploadId) return {status:"error", message:"uploadId required"};
    if (p.idx === undefined) return {status:"error", message:"idx required"};
    if (p.chunk === undefined) return {status:"error", message:"chunk required"};
    CacheService.getScriptCache().put("photo_" + p.uploadId + "_" + p.idx, p.chunk, 600);
    return {status:"ok", idx:p.idx};
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

function finishPhotoChunkUpload(p) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (role && !canEditPersonalInfoRole_(role)) {
      return {status:"error", code:"forbidden", message:"फोटो बदलण्याचा अधिकार नाही."};
    }
    var accessErr = assertTeacherStudentClassAccess_(p, p.regNo, p.studentId);
    if (accessErr) return {status:"error", code:"forbidden", message: accessErr};
    var uploadId = p.uploadId || "";
    var count = parseInt(p.count || "0", 10);
    if (!uploadId) return {status:"error", message:"uploadId required"};
    if (!count || count < 1) return {status:"error", message:"count required"};
    var cache = CacheService.getScriptCache();
    var keys = [];
    for (var i = 0; i < count; i++) keys.push("photo_" + uploadId + "_" + i);
    var got = cache.getAll(keys);
    var parts = [];
    for (var j = 0; j < count; j++) {
      var part = got["photo_" + uploadId + "_" + j];
      if (part === null || part === undefined) return {status:"error", message:"Missing photo chunk " + (j + 1) + "/" + count};
      parts.push(part);
    }
    return savePhotoData(p.regNo, parts.join(""), p.mimeType || "image/jpeg");
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}

// V19.76: Students मधील Photo URL (PHOTO_COL) लॉक-सुरक्षितपणे अद्ययावत; Cache Storm टाळण्यासाठी फक्त संबंधित वर्गाचा कॅशे Patch करतो.
function updateStudentPhotoUrl(regNo, photoUrl) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = getOrCreateSheet("Students", MAIN_HEADERS);
    var row = findRowByKey(sh, 3, regNo) || findRowByKey(sh, 4, regNo);
    if (!row) return {found:false, updated:false};
    var rowMeta = sh.getRange(row, 3, 1, 25).getValues()[0]; // C..AA
    var cur = (rowMeta[24] || "").toString();
    var realIy = String(rowMeta[4] || "").trim(); // G (col 7 -> index 4 from col 3)
    var realTuk = String(rowMeta[5] || "").trim(); // H (col 8 -> index 5 from col 3)
    if (cur === String(photoUrl)) return {found:true, updated:false, same:true};
    sh.getRange(row, PHOTO_COL).setValue(photoUrl);
    bumpStudentEditVer_(regNo, "");
    recordStudentDelta_([regNo]);
    patchClassRosterCache_(realIy, realTuk, regNo, { photoUrl: photoUrl });
    auditApply_({}, cur ? "photoLinkChange" : "photoLinkSet", [{reg: regNo, field: "Photo URL", old: cur, nw: photoUrl}]);
    return {found:true, updated:true};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function getPhotoUrlByRegNo(regNo) {
  try {
    regNo = (regNo || "").toString().trim();
    if (!regNo) return {status:"error", message:"regNo required"};
    var sh = getOrCreateSheet("Students", MAIN_HEADERS);
    var row = findRowByKey(sh, 3, regNo) || findRowByKey(sh, 4, regNo);
    var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
    var cleanBase = cleanRegFileName(regNo);
    var file = latestFileByName_(folder, cleanBase + ".webp") || latestFileByName_(folder, cleanBase + ".jpg");
    if (file) {
      var photoUrl = publicDriveUrl(file.getId());
      updateStudentPhotoUrl(regNo, photoUrl);
      return {status:"ok", photoUrl:photoUrl};
    }
    if (row) {
      var savedUrl = sh.getRange(row, PHOTO_COL).getValue();   // V19.45: पूर्वी स्तंभ 33 (अस्तित्वात नसलेला) वाचला जायचा
      if (savedUrl) return {status:"ok", photoUrl:savedUrl.toString()};
    }
    return {status:"notfound", photoUrl:""};
  } catch(err) {
    return {status:"error", message:err.toString()};
  }
}


// =====================================================================
// ===== V19.47 — शिष्यवृत्ती नोंदवही (Diary मधील "Scholarship" प्रकारापासून स्वतंत्र) =====
// वार्षिक Sheet "Scholarship_<शै.वर्ष>". नोंद/अद्ययावत: super, master, वर्ग शिक्षक (फक्त स्वतःच्या वर्गाचे — Token मधून सक्ती).
// मिटवणे: फक्त super/master, आधी Deleted_Scholarship मध्ये Backup. नाव/वर्ग server वर विद्यार्थी-यादीतून भरले जाते.
// एकाच विद्यार्थ्याची, एकाच वर्षातील, एकाच नावाची नोंद दुबार होत नाही — अद्ययावत होते.
// =====================================================================
var SCHOLAR_HEADERS = ["Id","Timestamp","AcYear","RegNo","StudentId","FullName","Class","Division","ScholarshipName","Scheme","Amount","Status","Remark","UpdatedBy","UpdatedAt"];
var SCHOLAR_STATUSES = ["प्रलंबित","मंजूर","वितरित"];

function scholarSheet_(year, create) { return getYearSheet_("Scholarship", year, SCHOLAR_HEADERS, create, 4); }
function scholarNorm_(v) { return (v === null || v === undefined ? "" : v).toString().trim().replace(/\s+/g, " ").toLowerCase(); }
function scholarClassOf_(s) { var c = String(s || "").split("|"); return {iyatta: (c[0] || "").trim(), tukdi: (c[1] || "").trim()}; }

// भूमिका तपासणी. परत: {err} किंवा {role, teacherClass:{iyatta,tukdi}|null}
function scholarAuth_(p, forWrite) {
  if (!p._authed) return {err: "शिष्यवृत्ती नोंदवहीसाठी Token सह Login आवश्यक आहे — कृपया पुन्हा Login करा."};
  var r = p.requesterRole;
  if (!isMasterOrClerk_(r) && r !== "teacher") return {err: "शिष्यवृत्ती नोंदवहीचा अधिकार Super / Master / लिपिक / वर्ग शिक्षकाला आहे."};
  if (r === "teacher") {
    var tc = scholarClassOf_(p._tClass);
    if (!tc.iyatta) return {err: "तुमच्या User ला वर्ग नेमलेला नाही — Master कडून Users मध्ये वर्ग भरून घ्या."};
    return {role: r, teacherClass: tc};
  }
  return {role: r, teacherClass: null};
}
var SCH_MEMO_ = {};   // V19.57: एका execution मध्ये एकाच Reg No साठी roster पुन्हा पुन्हा शोधू नये (इतिहास/फी अधिकार-तपासणी अनेकदा बोलावते)
function scholarFindStudent_(regNo) {
  var key = scholarNorm_(regNo);
  if (!key) return null;
  if (SCH_MEMO_.hasOwnProperty(key)) return SCH_MEMO_[key];
  var list = getRosterCached_("", "", false).data || [], found = null;
  for (var i = 0; i < list.length; i++) if (scholarNorm_(list[i].regNo) === key) { found = list[i]; break; }
  SCH_MEMO_[key] = found;
  return found;
}
// Editor मधून Run करा (फक्त वाचन): पूर्ण विद्यार्थी-यादी Cache मध्ये बसते का? (मर्यादा: ३०,००० अक्षरे × १२ तुकडे = ३,६०,००० अक्षरे)
function diagRosterCacheSize() {
  var data = buildRoster_("", ""), str = JSON.stringify(data);
  var b64 = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(str, "text/plain")).getBytes());
  var chunks = Math.ceil(b64.length / 90000);
  var msg = "विद्यार्थी: " + data.length + " | JSON अक्षरे: " + str.length + " | gzip+base64: " + b64.length + " | तुकडे: " + chunks + " (मर्यादा 20) → " + (chunks <= 20 ? "✅ Cache मध्ये बसते" : "❌ बसत नाही");
  Logger.log(msg); return msg;
}
function scholarRowToObj_(r, cur) {
  return {id: r[0], timestamp: r[1], acYear: r[2], regNo: r[3], studentId: r[4], fullName: r[5],
    iyatta: cur ? cur.iyatta : r[6], tukdi: cur ? cur.tukdi : r[7], scholarshipName: r[8], scheme: r[9],
    amount: parseFloat(r[10]) || 0, status: r[11], remark: r[12], updatedBy: r[13], updatedAt: r[14]};
}
function scholarNewId_() { return "SCH" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }

function doSaveScholarship(d) {
  var lock = null;
  try {
    var a = scholarAuth_(d, true);
    if (a.err) return {status: "error", message: a.err};
    var name = (d.scholarshipName || "").toString().trim();
    if (!name) return {status: "error", message: "शिष्यवृत्तीचे नाव आवश्यक आहे."};
    if (name.length > 120) return {status: "error", message: "शिष्यवृत्तीचे नाव खूप मोठे आहे."};
    var status = (d.status || "प्रलंबित").toString().trim();
    if (SCHOLAR_STATUSES.indexOf(status) === -1) return {status: "error", message: "स्थिती: " + SCHOLAR_STATUSES.join(" / ") + " यापैकी हवी."};
    var amtRaw = (d.amount === undefined || d.amount === null || d.amount === "") ? 0 : parseFloat(d.amount);
    if (isNaN(amtRaw) || amtRaw < 0 || amtRaw > 100000000) return {status: "error", message: "रक्कम बरोबर टाका (० किंवा जास्त)."};
    var amount = Math.round(amtRaw * 100) / 100;
    var year = normAcYear_(d.acYear);
    if (isArchivedYear_(year)) return {status: "error", message: archivedMsg_(year)};   // V19.53
    var by = d.auditUser || d.requesterUser || "";
    var ts = new Date().toLocaleString("en-IN");

    lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 20000);
    var sh = scholarSheet_(year, !!!d.id);
    var id = (d.id || "").toString().trim();
    var rowNo = 0, old = null, regNo = (d.regNo || "").toString().trim();

    if (id) {   // Edit: Id ने ओळ शोधा; विद्यार्थी त्या ओळीतूनच ठरतो (क्लायंटच्या regNo वर विश्वास नाही)
      if (!sh) return {status: "error", message: "नोंद सापडली नाही (" + year + ")."};
      var hits = findRowsByValue_(sh, 1, id);
      if (!hits.length) return {status: "error", message: "नोंद सापडली नाही — कदाचित मिटवली गेली आहे."};
      rowNo = hits[0]; old = sh.getRange(rowNo, 1, 1, SCHOLAR_HEADERS.length).getValues()[0];
      regNo = (old[3] || "").toString().trim();
    }
    var stu = scholarFindStudent_(regNo);
    if (!stu) return {status: "error", message: "विद्यार्थी (Reg No: " + regNo + ") सापडला नाही."};
    if (a.teacherClass) {   // शिक्षक: विद्यार्थ्याचा खरा (server वरील) वर्ग == Token मधील वर्ग
      if ((stu.iyatta || "").toString().trim() !== a.teacherClass.iyatta || (stu.tukdi || "").toString().trim() !== a.teacherClass.tukdi) {
        return {status: "error", message: "आपण फक्त स्वतःच्या वर्गाच्या विद्यार्थ्यांची शिष्यवृत्ती नोंद करू शकता."};
      }
    }
    if (!sh) sh = scholarSheet_(year, true);

    // दुबार तपासणी: एकाच विद्यार्थ्याची एकाच वर्षातील एकाच नावाची नोंद (Edit मध्ये स्वतःची ओळ वगळून)
    var sameRows = readRowsAt_(sh, findRowsByValue_(sh, 4, regNo), SCHOLAR_HEADERS.length);
    var rowsList = findRowsByValue_(sh, 4, regNo);
    var dupRow = 0;
    for (var i = 0; i < sameRows.length; i++) {
      if (rowsList[i] === rowNo) continue;
      if (scholarNorm_(sameRows[i][8]) === scholarNorm_(name)) { dupRow = rowsList[i]; break; }
    }
    var mode = "created";
    if (dupRow && !id) { rowNo = dupRow; old = sh.getRange(rowNo, 1, 1, SCHOLAR_HEADERS.length).getValues()[0]; id = (old[0] || "").toString(); mode = "updated"; }
    else if (dupRow && id) return {status: "error", message: "या विद्यार्थ्याची '" + name + "' नावाची नोंद या वर्षात आधीच आहे."};
    else if (id) mode = "updated";

    var row = [id || scholarNewId_(), old ? old[1] : ts, year, regNo, stu.studentId || "", stu.fullName || "",
      (stu.iyatta || "").toString(), (stu.tukdi || "").toString(), name, (d.scheme || "").toString().trim().slice(0, 150), amount, status,
      (d.remark || "").toString().trim().slice(0, 500), by, ts];
    if (rowNo) {
      sh.getRange(rowNo, 1, 1, row.length).setValues([row]);
    } else {
      rowNo = sh.getLastRow() + 1;
      ensureRows_(sh, rowNo);
      sh.getRange(rowNo, 1, 1, row.length).setValues([row]);
    }
    return {rowIndex: rowNo, mode: mode, ref: regNo + " " + name, extra: {id: row[0], acYear: year, fullName: row[5], status: status, amount: amount}};
  } catch (err) {
    return {status: "error", message: err.toString()};
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (eL) {} }
  }
}

function doGetScholarship(p, cb) {
  try {
    var a = scholarAuth_(p, false);
    if (a.err) return wrap(cb, {status: "error", message: a.err});
    var year = p.year ? normAcYear_(p.year) : currentAcYear_();
    var iyatta = (p.iyatta || "").toString().trim(), tukdi = (p.tukdi || "").toString().trim();
    if (a.teacherClass) { iyatta = a.teacherClass.iyatta; tukdi = a.teacherClass.tukdi; }   // शिक्षकाचा वर्ग सक्तीचा
    var regNo = scholarNorm_(p.regNo);
    var sh = scholarSheet_(year, false);
    var out = [];
    if (sh && sh.getLastRow() > 1) {
      var classSet = null;
      if (iyatta || tukdi) {   // वर्ग-बढती/तुकडी बदलानंतरही अचूक: विद्यार्थ्यांची सध्याची वर्ग-यादी वापरा
        classSet = {};
        getRosterCached_(iyatta, tukdi, false).data.forEach(function(st) { classSet[scholarNorm_(st.regNo)] = st; });
      }
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, SCHOLAR_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i], key = scholarNorm_(r[3]);
        if (!key) continue;
        if (regNo && key !== regNo) continue;
        if (classSet && !classSet[key]) continue;
        out.push(scholarRowToObj_(r, classSet ? classSet[key] : null));
      }
    }
    out.sort(function(x, y) { return (x.iyatta + x.tukdi + x.fullName) < (y.iyatta + y.tukdi + y.fullName) ? -1 : 1; });
    var years = listYearSheets_("Scholarship").map(function(s2) { return s2.getName().replace("Scholarship_", ""); });
    var cur = currentAcYear_(); if (years.indexOf(cur) === -1) years.unshift(cur);
    var archYears = archivedYears_();   // V19.53: Archive झालेल्या वर्षांच्या नोंदीही पाहता येतात (फक्त वाचन)
    archYears.forEach(function(ay) { if (years.indexOf(ay) === -1) years.push(ay); });
    years.sort().reverse();
    var isArch = isArchivedYear_(year);
    var resS = {status: "ok", year: year, data: out, years: years, statuses: SCHOLAR_STATUSES, canDelete: !isArch && isMasterOrClerk_(a.role)};
    if (archYears.length) resS.archivedYears = archYears;
    if (isArch) resS.archived = true;
    return wrap(cb, resS);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doDeleteScholarship(p, cb) {
  var lock = null;
  try {
    if (!p._authed || !isMasterOrClerk_(p.requesterRole)) {
      return wrap(cb, {status: "error", message: "शिष्यवृत्ती नोंद मिटवण्याचा अधिकार Super / Master / लिपिक यांना आहे (Token सह Login आवश्यक)."});
    }
    var id = (p.id || "").toString().trim();
    if (!id) return wrap(cb, {status: "error", message: "Id आवश्यक आहे."});
    var year = p.year ? normAcYear_(p.year) : currentAcYear_();
    if (isArchivedYear_(year)) return wrap(cb, {status: "error", message: archivedMsg_(year)});   // V19.53
    lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 20000);
    var sh = scholarSheet_(year, false);
    if (!sh) return wrap(cb, {status: "error", message: "नोंद सापडली नाही (" + year + ")."});
    var hits = findRowsByValue_(sh, 1, id);
    if (!hits.length) return wrap(cb, {status: "error", message: "नोंद सापडली नाही — कदाचित आधीच मिटवली आहे."});
    var rowNo = hits[0];
    var old = sh.getRange(rowNo, 1, 1, SCHOLAR_HEADERS.length).getValues()[0];
    var by = p.auditUser || p.requesterUser || "";
    var okBk = backupDeleted_("Scholarship", SCHOLAR_HEADERS, [old], by, "शिष्यवृत्ती नोंद मिटवली");
    if (!okBk) {   // Backup फाइल न जमल्यास मुख्य फाइलमधील Deleted_Scholarship मध्ये प्रत असल्याची खात्री करा; नसल्यास मिटवू नका
      var main = sgsActiveSs_().getSheetByName("Deleted_Scholarship");
      var found = main && main.getLastRow() > 1 && findRowsByValue_(main, 4, id).length > 0;
      if (!found) return wrap(cb, {status: "error", message: "Backup जतन झाला नाही म्हणून नोंद मिटवली नाही. पुन्हा प्रयत्न करा."});
    }
    sh.deleteRows(rowNo, 1);
    logAudit(by, p.auditRole || p.requesterRole, "deleteScholarship", (old[3] || "") + " " + (old[8] || ""));
    return wrap(cb, {status: "ok", deleted: id});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (eL) {} }
  }
}


// ===== V19.48 — एकदाचे स्थलांतर: Log + Log_Archive → Log_YYYY_MM (+ Log_Unparsed) =====
// • फक्त Super, पुष्टी-शब्द "LOG"; Script Lock (स्वतः घेतो — दुसऱ्या Lock आत बोलावू नका).
// • पुन्हा चालवणे सुरक्षित: Sheet मध्ये आधी असलेल्या सारख्या ओळी (multiset) पुन्हा लिहिल्या जात नाहीत; वेळ-बजेट संपल्यास done=false.
// • सर्व ओळी तपासल्यावरच जुन्या Sheets "Log_OLD_..." नावाने लपवल्या जातात (मिटवत नाही) व flag LOG_MIGRATED=1 बसतो.
function logSig_(r) { return [r[0], r[1], r[2], r[3], r[4]].join("\u0001"); }
function logNormRow_(r) {
  var ts = r[0];
  var raw = ts;
  if (ts instanceof Date) ts = ts.toLocaleString("en-IN");
  return {row: [ts, r[1], r[2], r[3], r[4]], raw: raw};
}
function doMigrateLogs(p, cb) {
  var lock = null;
  try {
    if (!p._authed || p.requesterRole !== "super") return wrap(cb, {status:"error", message:"Log स्थलांतराचा अधिकार फक्त Super Master ला आहे (Token सह Login आवश्यक)."});
    if (String(p.confirm || "") !== "LOG") return wrap(cb, {status:"error", message:"पुष्टीसाठी LOG टाइप करा."});
    if (logMigrated_()) return wrap(cb, {status:"ok", done:true, already:true, message:"स्थलांतर आधीच झाले आहे."});
    lock = LockService.getScriptLock();
    lockWaitTimed_(lock, 30000);
    if (logMigrated_()) return wrap(cb, {status:"ok", done:true, already:true, message:"स्थलांतर आधीच झाले आहे."});
    var t0 = Date.now();
    var budget = parseInt(p.budgetMs || "", 10);
    if (isNaN(budget)) budget = 240000;
    budget = Math.max(3000, Math.min(budget, 270000));
    var ss = sgsActiveSs_();
    var sources = [];
    ["Log", "Log_Archive"].forEach(function(n) { var sh = ss.getSheetByName(n); if (sh) sources.push(sh); });

    // 1) वाचा व महिन्यानुसार गट करा
    var byKey = {}, unparsed = [], total = 0;
    sources.forEach(function(sh) {
      var n = sh.getLastRow();
      if (n < 2) return;
      sh.getRange(2, 1, n - 1, 5).getValues().forEach(function(r) {
        if (!r[0] && !r[1] && !r[2] && !r[3] && !r[4]) return;
        var nr = logNormRow_(r), dt = parseLogDate_(nr.raw);
        total++;
        if (!dt || isNaN(dt.getTime())) { unparsed.push(nr.row); return; }
        var key = Utilities.formatDate(dt, "Asia/Kolkata", "yyyy_MM");
        (byKey[key] = byKey[key] || []).push(nr.row);
      });
    });

    // 2) लिहा (आधीच असलेल्या सारख्या ओळी वगळून)
    function writeInto(sh, rows) {
      var have = {}, last = sh.getLastRow();
      if (last > 1) sh.getRange(2, 1, last - 1, 5).getValues().forEach(function(r) { var g = logSig_(logNormRow_(r).row); have[g] = (have[g] || 0) + 1; });
      var todo = [];
      rows.forEach(function(r) { var g = logSig_(r); if (have[g] > 0) have[g]--; else todo.push(r); });
      if (!todo.length) return 0;
      var start = Math.max(sh.getLastRow(), 1) + 1;
      ensureRows_(sh, start + todo.length - 1);
      sh.getRange(start, 1, todo.length, 5).setValues(todo);
      return todo.length;
    }
    var keys = Object.keys(byKey).sort(), written = 0, doneKeys = 0;
    for (var i = 0; i < keys.length; i++) {
      if (Date.now() - t0 > budget) break;
      written += writeInto(logSheet_(keys[i], true), byKey[keys[i]]);
      doneKeys++;
    }
    if (doneKeys < keys.length) {
      return wrap(cb, {status:"ok", done:false, remainingMonths:keys.length - doneKeys, message:"वेळ-बजेट संपले — पुन्हा चालवा (सुरक्षित)."});
    }
    var unSh = null;
    if (unparsed.length) {
      unSh = ss.getSheetByName("Log_Unparsed");
      if (!unSh) { unSh = ss.insertSheet("Log_Unparsed"); trimNewSheet_(unSh, 5); unSh.appendRow(LOG_HEADERS); }
      written += writeInto(unSh, unparsed);
    }

    // 3) पडताळणी: स्त्रोतातील प्रत्येक ओळ लक्ष्य Sheet मध्ये आहे का
    function covered(sh, rows) {
      var have = {}, last = sh.getLastRow();
      if (last > 1) sh.getRange(2, 1, last - 1, 5).getValues().forEach(function(r) { var g = logSig_(logNormRow_(r).row); have[g] = (have[g] || 0) + 1; });
      for (var j = 0; j < rows.length; j++) { var g2 = logSig_(rows[j]); if (!(have[g2] > 0)) return false; have[g2]--; }
      return true;
    }
    for (var k = 0; k < keys.length; k++) {
      if (!covered(logSheet_(keys[k], false), byKey[keys[k]])) return wrap(cb, {status:"error", message:"पडताळणी अयशस्वी (" + keys[k] + ") — जुने Sheets तसेच ठेवले; पुन्हा चालवा."});
    }
    if (unparsed.length && !covered(unSh, unparsed)) return wrap(cb, {status:"error", message:"पडताळणी अयशस्वी (Log_Unparsed) — जुने Sheets तसेच ठेवले."});

    // 4) जुन्या Sheets लपवा (मिटवू नका) व flag बसवा
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd"), hidden = [];
    sources.forEach(function(sh) {
      var base = "Log_OLD_" + (sh.getName() === "Log_Archive" ? "Archive_" : "") + stamp, nm = base, c = 1;
      while (ss.getSheetByName(nm)) { c++; nm = base + "_" + c; }
      sh.setName(nm);
      try { sh.hideSheet(); } catch (eH) {}
      hidden.push(nm);
    });
    PropertiesService.getScriptProperties().setProperty("LOG_MIGRATED", "1");
    logAudit(p.auditUser || p.requesterUser, p.auditRole || p.requesterRole, "migrateLogs", "rows=" + total + ", months=" + keys.length + ", unparsed=" + unparsed.length);
    return wrap(cb, {status:"ok", done:true, report:{rows: total, written: written, months: keys, unparsed: unparsed.length, hiddenSheets: hidden}});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (eR) {} }
  }
}


// =====================================================================
// ===== V19.46 — Photo link recall (फक्त Super) =====
// PHOTO_FOLDER मधील फोटो फाइल्सच्या नावावरून (विस्तारशिवाय == cleanRegFileName(RegNo)) Students स्तंभ PHOTO_COL (27) मध्ये योग्य लिंक भरतो.
// • गटांमध्ये चालतो: प्रत्येक विनंती ~४ मिनिटांचा वेळ-बजेट वापरते व continuation token परत देते; क्लायंट "पुढील गट" आपोआप मागवतो.
// • पुन्हा चालवणे सुरक्षित (idempotent): आधीच बरोबर लिंक पुन्हा लिहिली जात नाही.
// • dry=1 (डीफॉल्ट): काहीही लिहीत नाही, फक्त अहवाल. फाइल sharing/Trash/मूळ डेटा बदलत नाही; फक्त Photo URL स्तंभ.
// • सत्र-स्थिती (token, आकडे, दावे) Script Cache मध्ये ६ तास (runId नुसार); cache गेल्यास "पुन्हा सुरू करा" संदेश — डेटाला धोका नाही.
// =====================================================================
var PHOTO_RECALL_BUDGET_MS = 240000;
var PHOTO_RECALL_SHARDS = 16;
var PHOTO_RECALL_TTL = 21600;

function photoRecallShard_(key) {
  var h = 0;
  for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 1000003;
  return h % PHOTO_RECALL_SHARDS;
}
function photoIdFromUrl_(url) {
  var m = /[?&]id=([\w-]+)|\/d\/([\w-]+)/.exec((url || "").toString());
  return m ? (m[1] || m[2]) : "";
}
function photoBaseName_(name) {
  name = (name || "").toString();
  var i = name.lastIndexOf(".");
  return i > 0 ? name.substring(0, i) : name;
}

function doPhotoRecall(p, cb) {
  var lock = null;
  try {
    if (!p._authed || p.requesterRole !== "super") {
      return wrap(cb, {status:"error", message:"Photo link recall चा अधिकार फक्त Super Master ला आहे (Token सह Login आवश्यक)."});
    }
    var dry = (p.dry === undefined || p.dry === null || p.dry === "") ? true : (String(p.dry) !== "0");
    var budget = parseInt(p.budgetMs || "", 10);
    if (isNaN(budget)) budget = PHOTO_RECALL_BUDGET_MS;
    budget = Math.max(3000, Math.min(budget, 270000));
    var t0 = Date.now();
    var cache = CacheService.getScriptCache();

    // ---- सत्र-स्थिती ----
    var runId = (p.runId || "").toString().replace(/[^\w-]/g, "");
    var st;
    if (!runId) {
      runId = Utilities.getUuid().replace(/[^\w]/g, "").substring(0, 12);
      st = {dry: dry, token: "", files: 0, nonImage: 0, orphans: 0, orphanSample: [], batches: 0};
    } else {
      var raw = cache.get("prs_" + runId);
      if (!raw) return wrap(cb, {status:"error", code:"runlost", message:"सत्र-स्थिती संपली (cache). कृपया पुन्हा सुरू करा — आधी झालेले बदल सुरक्षित आहेत व पुन्हा चालवणे सुरक्षित आहे."});
      st = JSON.parse(raw);
      dry = !!st.dry;   // सत्राचा मोड बदलता येत नाही
    }

    if (!dry) {
      lock = LockService.getScriptLock();
      try { lockWaitTimed_(lock, 20000); } catch (eL) { lock = null; return wrap(cb, {status:"error", message:"दुसरी प्रक्रिया चालू आहे — थोड्या वेळाने पुन्हा प्रयत्न करा."}); }
    }

    // ---- विद्यार्थी: key (cleanRegFileName(RegNo)) → ओळ, सध्याची लिंक ----
    var sh = getOrCreateSheet("Students", MAIN_HEADERS);
    var last = sh.getLastRow();
    var regVals = last >= 2 ? sh.getRange(2, 3, last - 1, 1).getValues() : [];
    var urlVals = last >= 2 ? sh.getRange(2, PHOTO_COL, last - 1, 1).getValues() : [];
    var byKey = {}, dupRegs = 0;
    for (var i = 0; i < regVals.length; i++) {
      var rg = (regVals[i][0] || "").toString().trim();
      if (!rg) continue;
      var k = cleanRegFileName(rg);
      if (byKey[k]) { dupRegs++; continue; }
      byKey[k] = {row: i + 2, reg: rg, url: (urlVals[i][0] || "").toString()};
    }

    // ---- दावे (claims) shards: key → {i: fileId, t: modified ms, o: मूळ लिंकचा id ("" रिकामी, "x" अनोळखी स्वरूप)} ----
    var shardKeys = [];
    for (var sI = 0; sI < PHOTO_RECALL_SHARDS; sI++) shardKeys.push("prc_" + runId + "_" + sI);
    var got = cache.getAll(shardKeys);
    var shards = [], dirty = {};
    for (var sJ = 0; sJ < PHOTO_RECALL_SHARDS; sJ++) shards.push(got[shardKeys[sJ]] ? JSON.parse(got[shardKeys[sJ]]) : {});

    var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
    var it = st.token ? DriveApp.continueFileIterator(st.token) : folder.getFiles();
    var changed = {};    // row → url (या गटात लिहायचे)
    var processed = 0, finished = false;
    while (true) {
      if (!it.hasNext()) { finished = true; break; }
      if (Date.now() - t0 > budget) break;
      var f = it.next();
      processed++; st.files++;
      var mt = "image/jpeg";
      try { mt = f.getMimeType ? f.getMimeType() : mt; } catch (eM) {}
      if ((mt || "").toString().indexOf("image/") !== 0) { st.nonImage++; continue; }
      var key = photoBaseName_(f.getName());
      var stu = byKey[key];
      if (!stu) {
        st.orphans++;
        if (st.orphanSample.length < 30) st.orphanSample.push(f.getName());
        continue;
      }
      var fid = f.getId(), ft = 0;
      try { ft = f.getLastUpdated().getTime(); } catch (eT) {}
      var sd = shards[photoRecallShard_(key)];
      var c = sd[key];
      if (c && ft <= c.t) continue;           // एकाच नावाची जुनी/समान फाइल — सर्वात अलीकडील आधीच निवडली
      var origId = c ? c.o : (stu.url ? (photoIdFromUrl_(stu.url) || "x") : "");
      sd[key] = {i: fid, t: ft, o: origId};
      dirty[photoRecallShard_(key)] = 1;
      var want = publicDriveUrl(fid);
      if (stu.url !== want) changed[stu.row] = want;
      else delete changed[stu.row];
    }

    // ---- लेखन: एकाच setValues (फक्त बदललेल्या ओळींच्या पल्ल्यात; लेखनापूर्वी ताजे वाचन) ----
    var wrote = 0;
    var rows = Object.keys(changed).map(function(x) { return parseInt(x, 10); });
    if (!dry && rows.length) {
      var minR = Math.min.apply(null, rows), maxR = Math.max.apply(null, rows);
      var fresh = sh.getRange(minR, PHOTO_COL, maxR - minR + 1, 1).getValues();
      var photoAud = [], regByRow = {};   // V19.61: Audit — प्रत्येक बदललेल्या विद्यार्थ्याची जुनी/नवी फोटो-लिंक
      Object.keys(byKey).forEach(function(k) { regByRow[byKey[k].row] = byKey[k].reg; });
      rows.forEach(function(r) { photoAud.push({reg: regByRow[r], field: "Photo URL", old: fresh[r - minR][0], nw: changed[r]}); fresh[r - minR][0] = changed[r]; wrote++; });
      sh.getRange(minR, PHOTO_COL, maxR - minR + 1, 1).setValues(fresh);
      SpreadsheetApp.flush();
      invalidateRosterCache_();
      auditApply_(p, "photoRecall", photoAud);
    }

    // ---- स्थिती जतन ----
    st.batches++;
    st.token = finished ? "" : it.getContinuationToken();
    var putAll = {};
    Object.keys(dirty).forEach(function(d) { putAll[shardKeys[d]] = JSON.stringify(shards[d]); });
    putAll["prs_" + runId] = JSON.stringify(st);
    Object.keys(putAll).forEach(function(k2) { cache.put(k2, putAll[k2], PHOTO_RECALL_TTL); });

    var res = {status:"ok", runId: runId, dry: dry, done: finished, batchFiles: processed, batchWrote: wrote,
      progress: {files: st.files, batches: st.batches}};

    if (finished) {
      var matched = 0, updated = 0, same = 0, claimed = {};
      shards.forEach(function(sd2) {
        Object.keys(sd2).forEach(function(k3) { matched++; claimed[k3] = 1; if (sd2[k3].i === sd2[k3].o) same++; else updated++; });
      });
      var noPhoto = [], noPhotoCount = 0;
      Object.keys(byKey).forEach(function(k4) {
        if (!claimed[k4]) { noPhotoCount++; if (noPhoto.length < 30) noPhoto.push(byKey[k4].reg); }
      });
      res.report = {files: st.files, nonImage: st.nonImage, matched: matched, updated: updated, alreadyCorrect: same,
        studentsWithoutPhoto: noPhotoCount, studentsWithoutPhotoSample: noPhoto,
        filesWithoutStudent: st.orphans, filesWithoutStudentSample: st.orphanSample, duplicateRegNos: dupRegs,
        dry: dry, wouldUpdate: dry ? updated : 0};
      // cache स्वच्छ करा
      shardKeys.forEach(function(k5) { cache.remove(k5); }); cache.remove("prs_" + runId);
      if (!dry) logAudit(p.auditUser || p.requesterUser, p.auditRole || p.requesterRole, "photoRecall", "files=" + st.files + ", updated=" + updated + ", ok=" + same);
    }
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (eR) {} }
  }
}


// =====================================================================
// ===== V19.35 — नवीन Admin सुविधा (Backup / थकबाकी यादी / वर्ग-बढती / हजेरी देखरेख) =====
// =====================================================================

// ---------- 1. आपोआप Backup (Time-driven Trigger) ----------
var BACKUP_KEEP_COPIES = 14;          // प्रत्येक Spreadsheet च्या शेवटच्या किती प्रती ठेवायच्या
var BACKUP_FOLDER_NAME = "SGS_Auto_Backups";
var BACKUP_FOLDER_ID_DEFAULT = "1rRre0FbMJd9BoBbHp9iOHm3nj-aLbQVv";

function getBackupFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("BACKUP_FOLDER_ID") || BACKUP_FOLDER_ID_DEFAULT;
  if (id) {
    try {
      var existing = DriveApp.getFolderById(id);
      if (!props.getProperty("BACKUP_FOLDER_ID")) props.setProperty("BACKUP_FOLDER_ID", id);
      return existing;
    } catch (e) { /* Folder delete झाला असल्यास नवीन बनवा */ }
  }
  var folder = DriveApp.createFolder(BACKUP_FOLDER_NAME);
  props.setProperty("BACKUP_FOLDER_ID", folder.getId());
  return folder;
}

// Spreadsheet IDs: चालू (Students/Users इ.) + Script Property "EXTRA_BACKUP_SS_IDS" मधील (comma-separated) इतर Spreadsheets
function getBackupSpreadsheetIds_() {
  var ids = [];
  try { ids.push(sgsActiveSs_().getId()); } catch (e) {}
  if (typeof SALARY_SHEET_ID === "string" && SALARY_SHEET_ID && ids.indexOf(SALARY_SHEET_ID) === -1) {
    ids.push(SALARY_SHEET_ID);
  }
  var extra = PropertiesService.getScriptProperties().getProperty("EXTRA_BACKUP_SS_IDS") || "";
  extra.split(",").forEach(function(x) {
    x = x.trim();
    if (x && ids.indexOf(x) === -1) ids.push(x);
  });
  return ids;
}

// Trigger या function ला call करतो. Editor मधून manually Run केले तरी चालते.
function backupSpreadsheets() {
  var props = PropertiesService.getScriptProperties();
  var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd_HHmm");
  var result = {time: new Date().toISOString(), stamp: stamp, files: [], errors: []};
  try {
    var folder = getBackupFolder_();
    getBackupSpreadsheetIds_().forEach(function(id) {
      try {
        var file = DriveApp.getFileById(id);
        var baseName = file.getName();
        var copy = file.makeCopy(baseName + "_BACKUP_" + stamp, folder);
        result.files.push({name: copy.getName(), url: copy.getUrl()});
        // जुन्या प्रती काढा — फक्त शेवटच्या BACKUP_KEEP_COPIES ठेवा
        var prefix = baseName + "_BACKUP_";
        var all = [];
        var it = folder.getFiles();
        while (it.hasNext()) {
          var f = it.next();
          if (f.getName().indexOf(prefix) === 0) all.push(f);
        }
        all.sort(function(a, b) { return a.getName() < b.getName() ? 1 : (a.getName() > b.getName() ? -1 : 0); });
        for (var i = BACKUP_KEEP_COPIES; i < all.length; i++) all[i].setTrashed(true);
      } catch (e1) {
        result.errors.push(id + ": " + e1.toString());
      }
    });
  } catch (e) {
    result.errors.push(e.toString());
  }
  result.ok = result.errors.length === 0 && result.files.length > 0;
  if (result.ok) {
    // Backup यशस्वी झाल्यावरच जुन्या Log नोंदी (९० दिवसांपेक्षा जुन्या) Archive करा
    try { result.logArchived = archiveOldLog_(90); } catch (eLg) { result.logArchived = -1; }
  } else {
    notifyBackupFailure_(result);
  }
  props.setProperty("LAST_BACKUP", JSON.stringify(result));
  logAudit("system", "trigger", "autoBackup", result.ok ? (result.files.length + " प्रती") : ("त्रुटी: " + result.errors.join(" | ")));
  return result;
}

function removeBackupTriggers() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === "backupSpreadsheets") ScriptApp.deleteTrigger(t);
  });
  PropertiesService.getScriptProperties().setProperty("BACKUP_SCHEDULE", "off");
}
// Editor मधून एकदा Run करा → रोज पहाटे ~२ वा. Backup
function setupDailyBackupTrigger() {
  removeBackupTriggers();
  ScriptApp.newTrigger("backupSpreadsheets").timeBased().everyDays(1).atHour(2).create();
  PropertiesService.getScriptProperties().setProperty("BACKUP_SCHEDULE", "daily");
}
// किंवा दर रविवारी पहाटे ~२ वा.
function setupWeeklyBackupTrigger() {
  removeBackupTriggers();
  ScriptApp.newTrigger("backupSpreadsheets").timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).create();
  PropertiesService.getScriptProperties().setProperty("BACKUP_SCHEDULE", "weekly");
}
// दुसऱ्या Spreadsheet(s) चे ID Backup यादीत जोडण्यासाठी Editor मधून Run करा: setExtraBackupSpreadsheetIds("ID1,ID2")
function setExtraBackupSpreadsheetIds(csv) {
  PropertiesService.getScriptProperties().setProperty("EXTRA_BACKUP_SS_IDS", (csv || "").toString());
}

function doRunBackup(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"Backup चा अधिकार फक्त Super Master ला आहे."};
  var res = backupSpreadsheets();
  if (!res.ok) return {status:"error", message:"Backup अपूर्ण: " + res.errors.join(" | ")};
  return {rowIndex:0, mode:"created", count: res.files.length, ref:"backup", extra: res};
}

function notifyBackupFailure_(result) {
  try {
    var to = PropertiesService.getScriptProperties().getProperty("BACKUP_ALERT_EMAIL") || "";
    if (!to) { try { to = Session.getEffectiveUser().getEmail(); } catch (e0) {} }
    if (!to) return;
    MailApp.sendEmail(to, "⚠️ SGS School System — Backup अयशस्वी",
      "स्वयंचलित Backup अयशस्वी झाला.\n\nवेळ: " + result.time + "\nत्रुटी:\n" + (result.errors || []).join("\n") +
      "\n\nकृपया Apps Script Editor मध्ये backupSpreadsheets एकदा Run करून परवानग्या/जागा तपासा.");
  } catch (e) { /* Mail पाठवता न आल्यास Backup status मध्ये त्रुटी दिसतेच */ }
}

function doSetBackupSchedule(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"Backup चा अधिकार फक्त Super Master ला आहे."};
  try {
    if (typeof d.alertEmail === "string") {
      var em = d.alertEmail.trim();
      if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return {status:"error", message:"Email चुकीचा आहे."};
      PropertiesService.getScriptProperties().setProperty("BACKUP_ALERT_EMAIL", em);
    }
    if (typeof d.extraIds === "string") {
      var cleaned = d.extraIds.split(",").map(function(x){ return x.trim(); }).filter(function(x){ return !!x; }).join(",");
      setExtraBackupSpreadsheetIds(cleaned);
    }
    var mode = (d.mode || "").toString();
    if (mode === "daily") setupDailyBackupTrigger();
    else if (mode === "weekly") setupWeeklyBackupTrigger();
    else if (mode === "off") removeBackupTriggers();
    else if (mode) return {status:"error", message:"अपेक्षित mode: daily / weekly / off"};
    return {rowIndex:0, mode:"updated", ref:"backupSchedule:" + mode};
  } catch (err) {
    return {status:"error", message:"Trigger सेट करता आला नाही — Apps Script Editor मध्ये setupDailyBackupTrigger एकदा Run करून परवानगी द्या. (" + err.toString() + ")"};
  }
}

function doGetBackupStatus(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"अधिकार फक्त Super Master ला आहे."});
    var props = PropertiesService.getScriptProperties();
    var last = null;
    try { last = JSON.parse(props.getProperty("LAST_BACKUP") || "null"); } catch (e) {}
    return wrap(cb, {status:"ok", last: last, schedule: props.getProperty("BACKUP_SCHEDULE") || "off",
      extraIds: props.getProperty("EXTRA_BACKUP_SS_IDS") || "", keep: BACKUP_KEEP_COPIES,
      alertEmail: props.getProperty("BACKUP_ALERT_EMAIL") || ""});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ---------- 2. शाळा-व्यापी थकबाकी (बाकी-फी) यादी — फक्त Super Master ----------
var CLASS_ORDER_SRV = ["5th","6th","7th","8th","9th","10th"];
function classSortKey_(c) { var i = CLASS_ORDER_SRV.indexOf((c || "").toString().trim()); return i === -1 ? 99 : i; }

function doGetPendingFeesAll(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"ही यादी पाहण्याचा अधिकार फक्त Super Master ला आहे."});
    var ss = sgsActiveSs_();
    var yr = normAcYear_(p.acYear);
    var totalFee = getTotalFeePerStudent();
    var classFeesMap = getClassFeesMap_();
    var concMap = getFeeConcessionsMap_(yr);
    var students = getRosterCached_("", "", p.nocache === "1").data;

    // V19.42: चालू (किंवा निवडलेल्या) वर्षाच्या FeesSummary मधून — प्रत्येक विद्यार्थ्याची एक ओळ
    feesEnsureMigrated_();
    var feeMap = {};
    feesSummaryRows_(yr).forEach(function(fr) {
      var rg = (fr[0] || "").toString().trim().toLowerCase();
      if (rg) feeMap[rg] = {paid: parseFloat(fr[6]) || 0, date: (fr[7] || "").toString(), opening: parseFloat(fr[11]) || 0};
    });

    var out = [], collectedAll = 0, pendingTotal = 0;
    for (var k = 0; k < students.length; k++) {
      var st = students[k];
      var key = (st.regNo || "").toString().trim().toLowerCase();
      var chosen = feeMap[key] || null;
      var paid = chosen ? chosen.paid : 0, opening = chosen ? chosen.opening : 0;
      var clsFee = getTotalFeeForClass_(st.iyatta);
      var concObj = (key && concMap[key]) ? concMap[key] : null;
      var concAmt = concObj ? (parseFloat(concObj.amount) || 0) : 0;
      var netTotal = Math.max(0, clsFee - concAmt);
      collectedAll += paid;
      var pending = Math.max(0, opening + netTotal - paid);
      if (pending <= 0) continue;
      pendingTotal += pending;
      out.push({
        regNo: st.regNo, fullName: st.fullName, iyatta: st.iyatta, tukdi: st.tukdi, rollNo: st.rollNo,
        acYear: st.acYear, classFee: clsFee, concession: concAmt, netTotal: netTotal,
        paid: paid, opening: opening, pending: pending, hasEntry: !!chosen,
        lastPaidDate: chosen ? chosen.date : "",
        mobile: (st.whatsappMobile || st.alternateMobile || st.contact || "").toString()
      });
    }
    out.sort(function(a, b) {
      if (b.pending !== a.pending) return b.pending - a.pending;
      var ca = classSortKey_(a.iyatta), cb2 = classSortKey_(b.iyatta);
      if (ca !== cb2) return ca - cb2;
      return (a.fullName || "").toString().localeCompare((b.fullName || "").toString());
    });
    return wrap(cb, {status:"ok", data: out, totalFee: totalFee, classFees: classFeesMap,
      summary: {totalStudents: students.length, pendingCount: out.length, pendingTotal: pendingTotal, collectedTotal: collectedAll}});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ---------- 3. वर्ग-बढती (Promotion) Tool — फक्त Super Master ----------
var PROMO_LOG_HEADERS = ["Timestamp","BatchId","RegNo","FullName","OldClass","OldDivision","OldAcYear","NewClass","NewAcYear","By","Undone"];

function doPreviewPromotion(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"वर्ग-बढतीचा अधिकार फक्त Super Master ला आहे."});
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    var counts = {};
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!r[10] && !r[2]) continue;
        var c = (r[6] || "").toString().trim();
        if (!c) continue;
        counts[c] = (counts[c] || 0) + 1;
      }
    }
    var classes = Object.keys(counts).sort(function(a, b) { return classSortKey_(a) - classSortKey_(b) || (a < b ? -1 : 1); })
      .map(function(c) {
        var idx = CLASS_ORDER_SRV.indexOf(c);
        var next = (idx !== -1 && idx < CLASS_ORDER_SRV.length - 1) ? CLASS_ORDER_SRV[idx + 1] : "";
        return {iyatta: c, count: counts[c], suggestedNext: next};
      });

    var batches = {};
    var logSh = ss.getSheetByName("PromotionLog");
    if (logSh && logSh.getLastRow() > 1) {
      var lr = logSh.getRange(2, 1, logSh.getLastRow() - 1, 11).getValues();
      for (var j = 0; j < lr.length; j++) {
        if ((lr[j][10] || "").toString() === "Y") continue;
        var b = lr[j][1];
        if (!b) continue;
        if (!batches[b]) batches[b] = {batchId: b, time: lr[j][0], count: 0, by: lr[j][9]};
        batches[b].count++;
      }
    }
    var recent = Object.keys(batches).map(function(k) { return batches[k]; }).slice(-5).reverse();
    return wrap(cb, {status:"ok", classes: classes, recentBatches: recent, classOrder: CLASS_ORDER_SRV, archiveBatches: listArchiveBatches_()});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doPromoteStudents(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"वर्ग-बढतीचा अधिकार फक्त Super Master ला आहे."};
  if ((d.confirm || "") !== "PROMOTE") return {status:"error", message:"खात्रीसाठी PROMOTE टाइप करणे आवश्यक आहे."};
  var map = {};
  try { map = JSON.parse(d.mapJson || "{}"); } catch (e) { return {status:"error", message:"वर्ग-नकाशा वाचता आला नाही."}; }
  var newAcYear = (d.newAcYear || "").toString().trim();
  if (!newAcYear) return {status:"error", message:"नवीन शैक्षणिक वर्ष (उदा. 2026-27) आवश्यक आहे."};
  // V19.65: वर्ष-स्वरूप व क्रम पडताळा — चुकीचे वर्ष (उदा. 2026-26) Students च्या column B मध्ये जाऊ नये
  var nyM = /^(\d{4})-(\d{2})$/.exec(newAcYear);
  if (!nyM || ("0" + ((parseInt(nyM[1], 10) + 1) % 100)).slice(-2) !== nyM[2]) return {status:"error", message:"नवीन शैक्षणिक वर्ष 2026-27 या स्वरूपात (शेवटचे अंक = पुढचे वर्ष) हवे. मिळाले: " + newAcYear};
  var nyDiff = acYearStart_(newAcYear) - acYearStart_(currentAcYear_());
  if (nyDiff !== 0 && nyDiff !== 1) return {status:"error", message:"नवीन वर्ष (" + newAcYear + ") चालू वर्ष (" + currentAcYear_() + ") च्या पुढचे (किंवा तेच, नवे वर्ष आधीच सुरू झाले असल्यास) हवे."};
  var keys = Object.keys(map).filter(function(k) { return map[k] && map[k] !== k; });
  if (!keys.length) return {status:"error", message:"बढती द्यायचा किमान एक वर्ग निवडा."};

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet रिकामी आहे."};
    var n = sh.getLastRow() - 1;

    // सुरक्षेसाठी बढतीपूर्वीची Students sheet ची प्रत (लपवलेली) याच Spreadsheet मध्ये ठेवा
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm");
    var bkName = "Students_BeforePromotion_" + stamp;
    var bk = makeStudentsBackup_(sh, bkName, "Students_BeforePromotion_");   // V19.40: SGS_Deleted_Backup फाइलमध्ये (मुख्य फाइल हलकी)
    // V19.65: बढती सुरू करण्यापूर्वी Backup खरोखर पूर्ण आहे का ते पडताळा (ओळी/स्तंभ + पहिली/शेवटची Reg No); नसेल तर बढती होत नाही
    var bkOk = false;
    try {
      var lastR = sh.getLastRow(), bsh = bk && bk.sheet;
      bkOk = !!bsh && bsh.getLastRow() === lastR && bsh.getLastColumn() === sh.getLastColumn() &&
        String(bsh.getRange(2, 3).getValue()) === String(sh.getRange(2, 3).getValue()) && String(bsh.getRange(lastR, 3).getValue()) === String(sh.getRange(lastR, 3).getValue());
    } catch (eBk) { bkOk = false; }
    if (!bkOk) { try { dropBackup_(bk); } catch (eDr) {} return {status:"error", message:"Students चा Backup पडताळणीत अयशस्वी (ओळी/स्तंभ जुळले नाहीत) — बढती केलेली नाही. पुन्हा प्रयत्न करा."}; }

    var base = sh.getRange(2, 1, n, 11).getValues();             // A..K
    var accYearCol = base.map(function(r) { return [r[1]]; });    // B
    var classDiv = base.map(function(r) { return [r[6], r[7]]; }); // G:H
    var batchId = "P" + stamp;
    var ts = new Date().toLocaleString("en-IN");
    var logRows = [], perClass = {};

    for (var i = 0; i < n; i++) {
      var r = base[i];
      if (!r[10] && !r[2]) continue;
      var oldCls = (r[6] || "").toString().trim();
      var newCls = map[oldCls];
      if (!newCls || newCls === oldCls) continue;
      logRows.push([ts, batchId, r[2], r[10], oldCls, r[7], r[1], newCls, newAcYear, d.requesterUser || "", ""]);
      classDiv[i][0] = newCls;
      accYearCol[i][0] = newAcYear;
      perClass[oldCls + " → " + newCls] = (perClass[oldCls + " → " + newCls] || 0) + 1;
    }
    if (!logRows.length) { dropBackup_(bk); return {status:"error", message:"निवडलेल्या वर्गांमध्ये बढती देण्यासारखे विद्यार्थी सापडले नाहीत."}; }

    sh.getRange(2, 2, n, 1).setValues(accYearCol);
    sh.getRange(2, 7, n, 2).setValues(classDiv);

    var logSh = getOrCreateSheet("PromotionLog", PROMO_LOG_HEADERS);
    ensureRows_(logSh, logSh.getLastRow() + logRows.length);
    logSh.getRange(logSh.getLastRow() + 1, 1, logRows.length, PROMO_LOG_HEADERS.length).setValues(logRows);
    markStudentsBulkChange_();
    invalidateRosterCache_();
    return {rowIndex: 0, mode: "updated", count: logRows.length, ref: "promotion " + batchId,
      extra: {batchId: batchId, backupSheet: bkName, backupExternal: !!bk.external, backupRows: n, perClass: perClass}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doUndoPromotion(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  var batchId = (d.batchId || "").toString().trim();
  if (!batchId) return {status:"error", message:"Batch ID आवश्यक आहे."};
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    var logSh = ss.getSheetByName("PromotionLog");
    if (!sh || !logSh || logSh.getLastRow() < 2) return {status:"error", message:"PromotionLog सापडला नाही."};
    var n = sh.getLastRow() - 1;
    var base = sh.getRange(2, 1, n, 11).getValues();
    var accYearCol = base.map(function(r) { return [r[1]]; });
    var classDiv = base.map(function(r) { return [r[6], r[7]]; });
    var rowByReg = {};
    for (var i = 0; i < n; i++) {
      var rg = (base[i][2] || "").toString().trim().toLowerCase();
      if (rg) rowByReg[rg] = i;
    }
    var lm = logSh.getLastRow() - 1;
    var lr = logSh.getRange(2, 1, lm, 11).getValues();
    var undone = [], restored = 0, skipped = 0, found = 0;
    for (var j = 0; j < lm; j++) {
      undone.push([lr[j][10]]);
      if ((lr[j][1] || "").toString() !== batchId || (lr[j][10] || "").toString() === "Y") continue;
      found++;
      var idx = rowByReg[(lr[j][2] || "").toString().trim().toLowerCase()];
      if (idx === undefined) { skipped++; continue; }
      // विद्यार्थी बढतीनंतर पुन्हा हलवला/बदलला असल्यास त्याला हात लावू नका
      if ((classDiv[idx][0] || "").toString().trim() !== (lr[j][7] || "").toString().trim()) { skipped++; continue; }
      classDiv[idx][0] = lr[j][4];
      if (lr[j][8]) accYearCol[idx][0] = lr[j][6];
      undone[j][0] = "Y";
      restored++;
    }
    if (!found) return {status:"error", message:"हा Batch सापडला नाही किंवा आधीच Undo झाला आहे."};
    sh.getRange(2, 2, n, 1).setValues(accYearCol);
    sh.getRange(2, 7, n, 2).setValues(classDiv);
    logSh.getRange(2, 11, lm, 1).setValues(undone);
    markStudentsBulkChange_();
    invalidateRosterCache_();
    return {rowIndex: 0, mode: "updated", count: restored, ref: "undo " + batchId, extra: {restored: restored, skipped: skipped}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ---------- 4. "आज कोणी हजेरी भरली नाही" — प्रशासकीय देखरेख ----------
function doGetAttendancePending(p, cb) {
  try {
    if (!isMasterOrClerk_(p.requesterRole)) {
      return wrap(cb, {status:"error", message:"ही माहिती पाहण्याचा अधिकार Super Master / Master / लिपिक यांना आहे."});
    }
    var ss = sgsActiveSs_();
    var date = ISO_DATE_RE.test((p.date || "").toString().trim()) ? p.date.toString().trim() : todayStr();
    var dm = ISO_DATE_RE.exec(date);
    var isSunday = new Date(parseInt(dm[1], 10), parseInt(dm[2], 10) - 1, parseInt(dm[3], 10)).getDay() === 0;

    // अपेक्षित वर्ग-शिक्षक: Users sheet मधील role=teacher + AssignedClass + मोबाईल (स्तंभ F)
    var teachers = [];
    var uSh = ss.getSheetByName("Users");
    if (uSh && uSh.getLastRow() > 1) {
      var ucols = Math.min(6, uSh.getMaxColumns());
      var uRows = uSh.getRange(2, 1, uSh.getLastRow() - 1, ucols).getValues();
      for (var i = 0; i < uRows.length; i++) {
        var u = uRows[i];
        if (normRole_(u[2]) !== "teacher") continue;
        var parts = (u[4] || "").toString().split("|");
        if (!parts[0]) continue;
        teachers.push({username: u[0], label: u[3] || u[0], iyatta: parts[0].trim(), tukdi: (parts[1] || "").trim(), mobile: ucols >= 6 ? phoneDigits_(u[5]) : ""});
      }
    }

    // हजेरी भरल्याची नोंद: AttMarks (प्रत्येक Save ची एक ओळ — शून्य-अनुपस्थित Save सुद्धा). AttMarks नसेल तरच Log चा शेवटचा भाग.
    var marked = {};
    var marks = attMarksRowsForDate_(date);
    if (marks !== null) {
      marks.forEach(function(m) {
        marked[(m[1] || "").toString().trim() + "-" + (m[2] || "").toString().trim()] = {by: m[6], time: (m[7] || "").toString().split(",").pop().trim()};
      });
    } else {
      {   // V19.48: त्या तारखेच्या महिन्याची Log_YYYY_MM (स्थलांतरापूर्वी जुनी Log सुद्धा)
        var lRows = logRowsForMonth_(date.slice(0, 7).replace("-", "_"), 4000);
        for (var j = 0; j < lRows.length; j++) {
          var lr = lRows[j];
          if ((lr[3] || "").toString() !== "saveAttendance") continue;
          var ref = (lr[4] || "").toString();
          var sp = ref.lastIndexOf(" ");
          if (sp < 1 || ref.slice(sp + 1) !== date) continue;
          var tm = lr[0] instanceof Date ? Utilities.formatDate(lr[0], "Asia/Kolkata", "HH:mm") : (lr[0] || "").toString();
          marked[ref.slice(0, sp)] = {by: lr[1], time: tm};
        }
      }
    }
    // त्या दिवशी अनुपस्थित विद्यार्थी नोंदवलेले वर्गही "भरले" समजा
    readAttendanceDateRows_(date).forEach(function(r) {
      if (fmt(r[1]) !== date) return;
      var k2 = (r[2] || "").toString().trim() + "-" + (r[3] || "").toString().trim();
      if (!marked[k2]) marked[k2] = {by: r[8], time: ""};
    });

    var pending = [], done = [], covered = {};
    teachers.forEach(function(t) {
      var key = t.iyatta + "-" + t.tukdi;
      covered[key] = true;
      var m = marked[key];
      if (m) done.push({username: t.username, label: t.label, iyatta: t.iyatta, tukdi: t.tukdi, mobile: t.mobile, by: m.by, time: m.time});
      else pending.push({username: t.username, label: t.label, iyatta: t.iyatta, tukdi: t.tukdi, mobile: t.mobile});
    });
    pending.sort(function(a, b) { return classSortKey_(a.iyatta) - classSortKey_(b.iyatta) || (a.tukdi < b.tukdi ? -1 : 1); });

    // Students मध्ये आहेत पण कोणत्याही वर्ग-शिक्षकाला नेमलेले नाहीत असे वर्ग (वर्ग-यादी Cache मधून)
    var unassigned = [], seen = {};
    getRosterCached_("", "", false).data.forEach(function(st) {
      var ci = (st.iyatta || "").toString().trim(), ct = (st.tukdi || "").toString().trim();
      if (!ci) return;
      var ck = ci + "-" + ct;
      if (seen[ck]) return;
      seen[ck] = true;
      if (!covered[ck]) unassigned.push({iyatta: ci, tukdi: ct});
    });
    return wrap(cb, {status:"ok", date: date, isSunday: isSunday, totalExpected: teachers.length,
      pending: pending, done: done, unassigned: unassigned});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}


// =====================================================================
// ===== V19.36 — सुरक्षा: Server-side Login + स्वाक्षरी केलेला Token =====
// =====================================================================
// पूर्वी Role फक्त browser पाठवत होता (कोणीही requesterRole=super पाठवू शकत होता). आता Login ला server Username/Password तपासतो
// व HMAC ने स्वाक्षरी केलेला Token देतो; पुढील प्रत्येक विनंतीत Token तपासून Role server स्वतः ठरवतो.
// स्थलांतर: (१) setSuperCredentials('user_s','पासवर्ड') (२) नवीन Deploy (३) Login चाचणी (४) enableAuthEnforcement()
var TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
var VALID_ROLES = ["super","master","deo","cert","teacher","peon","staff"];
// Users sheet मध्ये "Peon" / " Teacher " / " Staff " असे मोठ्या अक्षरात किंवा space सह लिहिले तरी लहान अक्षरात बदलून तपासतो.
function normRole_(r) { return (r || "").toString().trim().toLowerCase(); }
var AUTH_PUBLIC_ACTIONS = {ping:1, login:1, verify:1};
var TEACHER_CLASS_ACTIONS = {getClassStudents:1, getTeacherDashboard:1, getTeacherBootBundle:1, saveAttendance:1, getAttendance:1, getAttendanceAnalytics:1, getEarlyLeave:1, saveEarlyLeave:1, getScholarship:1, saveScholarship:1, getFees:1, getTransport:1, getAttendanceLockConfig:1, getAbsenceFollowups:1, saveAbsenceFollowup:1, scanContactAndIdDuplicates:1, cleanStudentPhones:1, getClassActivityLog:1, getDiary:1, getLcRequests:1, getClassReportMovements:1, updateStudentEngName:1, checkClassFreshness:1, getStaffQuickDash:1, getAppUpdateConfig:1, getRegisteredDevices:1, revokeRegisteredDevice:1};   // V31
// Peon (शिपाई) फक्त हेच करू शकतो: विद्यार्थी शोध/प्रोफाइल (getAll), घरी जाणाऱ्यांची यादी, मार्क-आउट, स्वतःचा Password बदल, स्वतःचा पगार दाखला
var PEON_ACTIONS = {getAll:1, getStudentsDelta:1, getEarlyLeavePeon:1, markEarlyLeaveOut:1, changePassword:1, getPhotoData:1, getClassTeachers:1, getSalaryMeta:1, getSalaryRecord:1, getAnnualSalary:1, getForm16ArchiveList:1, getForm16ArchivePdf:1, logClientErrors:1, checkReqStatus:1, refreshSessionToken:1, getStaffQuickDash:1, registerDeviceToken:1, unregisterDeviceToken:1, getPushPublicConfig:1, getAppUpdateConfig:1, getRegisteredDevices:1, revokeRegisteredDevice:1};
// Staff (गैर-वर्गशिक्षक कर्मचारी) फक्त स्वतःचा पगार दाखला / वार्षिक विवरणपत्र / जुने Form 16 आणि स्वतःचा Password बदलू शकतो
var STAFF_ACTIONS = {getSalaryMeta:1, getSalaryRecord:1, getAnnualSalary:1, getForm16ArchiveList:1, getForm16ArchivePdf:1, changePassword:1, logClientErrors:1, checkReqStatus:1, refreshSessionToken:1, getStaffQuickDash:1, registerDeviceToken:1, unregisterDeviceToken:1, getPushPublicConfig:1, getAppUpdateConfig:1, getRegisteredDevices:1, revokeRegisteredDevice:1};
var _authSecretMem = null;

function authSecret_() {
  if (_authSecretMem) return _authSecretMem;
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty("AUTH_SECRET");
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("AUTH_SECRET", s); }
  _authSecretMem = s;
  return s;
}
function hmacB64_(msg) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(msg, authSecret_()));
}
function qrSigKey_(type, serialOrReg, extraDate) {
  var t = String(type || "ID").trim().toUpperCase();
  var k = String(serialOrReg || "").trim();
  if (t === "GATEPASS" && extraDate) k = k + "|" + String(extraDate).trim();
  return "QR1|" + t + "|" + k;
}
function qrVerifySig_(type, serialOrReg, extraDate) {
  var s = String(serialOrReg || "").trim();
  if (!s) return "";
  return hmacB64_(qrSigKey_(type, s, extraDate)).slice(0, 22);
}
function qrVerifySigMatches_(type, serialOrReg, sig, extraDate) {
  if (!sig) return false;
  var expected = qrVerifySig_(type, serialOrReg, extraDate);
  if (!expected) return false;
  return safeEq_(expected, String(sig).trim());
}
function checkRateLimit_(bucketKey, maxHits, windowSec, errMsg) {
  try {
    var cache = CacheService.getScriptCache();
    var k = "rl_" + String(bucketKey || "g").replace(/[^A-Za-z0-9_.:-]/g, "_").slice(0, 80);
    var cnt = parseInt(cache.get(k) || "0", 10) || 0;
    if (cnt >= (maxHits || 60)) {
      return { status: "error", code: "rate_limit", message: errMsg || "⏳ खूप जलद विनंत्या आल्या — कृपया थोड्या वेळाने पुन्हा प्रयत्न करा." };
    }
    cache.put(k, String(cnt + 1), windowSec || 60);
  } catch (eRl) {}
  return null;
}
function safeEq_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function signToken_(payload) {
  var b64 = Utilities.base64EncodeWebSafe(JSON.stringify(payload), Utilities.Charset.UTF_8);
  return b64 + "." + hmacB64_(b64);
}
function verifyToken_(tok) {
  try {
    if (!tok) return null;
    var parts = String(tok).split(".");
    if (parts.length !== 2) return null;
    if (!safeEq_(hmacB64_(parts[0]), parts[1])) return null;
    var payload = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString("UTF-8"));
    if (!payload || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) { return null; }
}
function authEnforced_() {
  return PropertiesService.getScriptProperties().getProperty("AUTH_ENFORCE") === "1";
}

// प्रत्येक doGet/doPost च्या सुरुवातीला. null = पुढे जा; object = त्रुटी परत करा.
function applyAuth_(p) {
  var act = (p.action || "").toString();
  // बाहेरून आलेल्या (browser ने पाठवलेल्या) अंतर्गत चिन्हांना मान्यता नाही
  delete p._authed;
  delete p._tClass;   // V19.47: शिक्षकाचा वर्ग फक्त Token मधून (browser ने पाठवलेला नाही)
  AUDIT_CTX_ = {user: "", role: ""};   // V19.61
  if (AUTH_PUBLIC_ACTIONS[act]) return null;
  var payload = verifyToken_(p.token);
  if (payload) {
    p._authed = true;
    p.requesterRole = payload.r;
    p.requesterUser = payload.u;
    p.auditUser = payload.u;
    p.auditRole = payload.r;
    AUDIT_CTX_ = {user: String(payload.u || ""), role: String(payload.r || "")};   // V19.61: d/p नसलेल्या सहाय्यक फंक्शन्ससाठी (उदा. फोटो-लिंक)
    p._tClass = (payload.r === "teacher") ? String(payload.c || "") : "";   // V19.47
    if (payload.r === "peon" && !PEON_ACTIONS[act]) {
      return {status:"error", code:"forbidden", message:"या User ला हे करण्याचा अधिकार नाही."};
    }
    if (payload.r === "staff" && !STAFF_ACTIONS[act]) {
      return {status:"error", code:"forbidden", message:"फक्त स्वतःचा पगार दाखला आणि Password बदलण्याचा अधिकार आहे."};
    }
    if (payload.r === "teacher" && TEACHER_CLASS_ACTIONS[act] && payload.c) {
      var cp = String(payload.c).split("|");
      p.iyatta = (cp[0] || "").trim();
      p.tukdi = (cp[1] || "").trim();
    }
    return null;
  }
  if (authEnforced_()) {
    return {status:"error", code:"auth", message:"Session संपले किंवा Login झाले नाही — कृपया पुन्हा Login करा."};
  }
  return null; // जुने (अजून Enforce न केलेले) व्यवहार जसे आहेत तसे चालतात
}

function doLogin(p, cb) {
  try {
    var rlLogin = checkRateLimit_("login_burst", 120, 60, "⏳ एकाच वेळी खूप Login विनंत्या आल्या — थोड्या वेळाने प्रयत्न करा.");
    if (rlLogin) return wrap(cb, rlLogin);
    var username = (p.username || "").toString().trim();
    var password = (p.password || "").toString();
    if (!username || !password) return wrap(cb, {status:"error", code:"badcred", message:"Username व Password आवश्यक आहे."});
    var cache = CacheService.getScriptCache();
    var fk = "lf_" + username.toLowerCase();
    var fails = parseInt(cache.get(fk) || "0", 10) || 0;
    if (fails >= 8) return wrap(cb, {status:"error", code:"locked", message:"खूप चुकीचे प्रयत्न झाले — १५ मिनिटांनी पुन्हा प्रयत्न करा."});

    var user = null;
    var sh = getUsersSheet();
    if (sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
      for (var i = 0; i < rows.length; i++) {
        if ((rows[i][0] || "").toString().trim() === username && passwordMatches_(rows[i][1], password)) {
          var rl = normRole_(rows[i][2]);
          if (VALID_ROLES.indexOf(rl) === -1) {
            return wrap(cb, {status:"error", code:"badrole", message:"या User चा Role (" + (rows[i][2] || "रिकामा") + ") अमान्य आहे. Users sheet मध्ये Role: super / master / deo / cert / teacher / peon / staff यापैकी एक हवा."});
          }
          user = {role: rl, label: rows[i][3] || username, assignedClass: (rows[i][4] || "").toString()};
          break;
        }
      }
    }
    if (!user) {
      var props = PropertiesService.getScriptProperties();
      var su = props.getProperty("SUPER_USER"), sp = props.getProperty("SUPER_PASS");
      if (su && sp && username === su && safeEq_(password, sp)) user = {role: "super", label: "Super Master User", assignedClass: ""};
    }
    if (!user) {
      cache.put(fk, String(fails + 1), 900);
      logAudit(username, "", "loginFailed", "");
      return wrap(cb, {status:"error", code:"badcred", message:"Username किंवा Password चुकीचा आहे."});
    }
    cache.remove(fk);
    try {
      if (!cache.get("login_seen_" + user.role)) {
        PropertiesService.getScriptProperties().setProperty("LOGIN_SEEN_" + user.role, String(Date.now()));
        cache.put("login_seen_" + user.role, "1", 21600);
      }
    } catch (eSeen) {}   // V19.52/V19.77: दिवसातून/सत्रातून एकदाच Property write (५० शिक्षक लॉगिन गर्दीत वेग)
    try { recordVersionRegistry_(p && p.clientType, p && p.appVersion); } catch (eVrL) {}
    var exp = Date.now() + TOKEN_TTL_MS;
    var token = signToken_({u: username, r: user.role, c: user.assignedClass, exp: exp});
    var schemaGuard = validateSheetSchema_(false);
    logAudit(username, user.role, "login", "");
    return wrap(cb, {status:"ok", token: token, exp: exp,
      version: SERVER_VERSION, schemaVersion: SCHEMA_VERSION, capabilities: SERVER_CAPABILITIES,
      versionRegistry: getVersionRegistrySummary_(),
      schemaHealthy: schemaGuard.healthy, schemaIssues: schemaGuard.issues,
      healthAlerts: getHealthAlertsSummary_(false),
      attBackdateDays: getAttBackdateDays_(), serverToday: todayStr(), serverTimeMs: Date.now(),
      webAppUrl: getLiveWebAppUrl_(), acYear: currentAcYear_(),
      user: {username: username, role: user.role, label: user.label, assignedClass: user.assignedClass}});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// ---- Apps Script Editor मधून Run करण्याचे functions ----
function setSuperCredentials(username, password) {
  if (!username || !password || String(password).length < 8) throw new Error("Username द्या व Password किमान ८ अक्षरी असावा.");
  var props = PropertiesService.getScriptProperties();
  props.setProperty("SUPER_USER", String(username));
  props.setProperty("SUPER_PASS", String(password));
  Logger.log("Super credentials सेट झाले. आता नवीन Deploy करून Login तपासा, मग enableAuthEnforcement() Run करा.");
}
// V19.52: Token सक्ती चालू करण्यापूर्वी — Users मधील प्रत्येक भूमिकेने Token-Login यशस्वीपणे केल्याची खात्री (अन्यथा त्यांना बाहेर पडावे लागेल)
function securityPreflight() {
  var props = PropertiesService.getScriptProperties();
  var roles = {}, defaults = 0, plain = 0, hashed = 0;
  var sh = getUsersSheet();
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function(r) {
      if (!r[0]) return;
      var rl = normRole_(r[2]); roles[rl] = (roles[rl] || 0) + 1;
      var pw = (r[1] || "").toString();
      if (isHashedPw_(pw)) hashed++; else if (pw) plain++;
      if (pw === "Pass@1234") defaults++;
    });
  }
  var seen = {}, missing = [];
  Object.keys(roles).forEach(function(rl) {
    var t = props.getProperty("LOGIN_SEEN_" + rl);
    seen[rl] = t ? new Date(parseInt(t, 10)).toISOString() : "";
    if (!t) missing.push(rl);
  });
  var superOk = !!(props.getProperty("SUPER_USER") && props.getProperty("SUPER_PASS"));
  var rep = {superConfigured: superOk, rolesInUsers: roles, tokenLoginSeen: seen, rolesNeverLoggedInWithToken: missing,
    enforced: authEnforced_(), passwordsHashed: pwHashed_(), plainPasswords: plain, hashedPasswords: hashed, defaultPasswordUsers: defaults,
    readyForEnforcement: superOk && !missing.length};
  Logger.log(JSON.stringify(rep, null, 1));
  return rep;
}
function enableAuthEnforcement() {
  var rep = securityPreflight();
  if (!rep.superConfigured) {
    throw new Error("आधी setSuperCredentials('user_s','पासवर्ड') Run करा, नाहीतर Super Master ला बाहेर पडावे लागेल.");
  }
  if (rep.rolesNeverLoggedInWithToken.length) {
    throw new Error("या भूमिकांनी नवीन (Token) Login अजून एकदाही केलेला नाही: " + rep.rolesNeverLoggedInWithToken.join(", ") +
      ". आधी प्रत्येक भूमिकेच्या एका User ने ॲपमध्ये Login करून पाहा. नंतर पुन्हा Run करा — किंवा तरीही सक्ती करायची असेल तर enableAuthEnforcementForce() Run करा.");
  }
  authSecret_();
  PropertiesService.getScriptProperties().setProperty("AUTH_ENFORCE", "1");
  Logger.log("Token सक्ती चालू. आता Token शिवाय कोणतीही विनंती नाकारली जाईल. (परत जाण्यासाठी: disableAuthEnforcement)");
}
function enableAuthEnforcementForce() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("SUPER_USER") || !props.getProperty("SUPER_PASS")) throw new Error("आधी setSuperCredentials Run करा.");
  authSecret_();
  props.setProperty("AUTH_ENFORCE", "1");
  Logger.log("Token सक्ती (Force) चालू. पूर्व-तपासणी वगळली.");
}
// सर्व साधे Password hash करा. पूर्वअट: Token सक्ती चालू + Super Password सर्व्हरवर. आधी Users ची पूर्ण प्रत "Users_BACKUP_<वेळ>" (लपवलेली) बनते.
function hashAllPasswords() {
  var props = PropertiesService.getScriptProperties();
  if (!authEnforced_()) throw new Error("आधी Token सक्ती चालू करा (enableAuthEnforcement) — नाहीतर जुना Login (साधे Password वाचणारा) बंद पडेल.");
  if (!props.getProperty("SUPER_USER") || !props.getProperty("SUPER_PASS")) throw new Error("आधी setSuperCredentials Run करा.");
  var lock = LockService.getScriptLock();
  lockWaitTimed_(lock, 30000);
  try {
    var ss = sgsActiveSs_(), sh = getUsersSheet();
    var n = sh.getLastRow();
    if (n < 2) { props.setProperty("PW_HASHED", "1"); return {hashed: 0, backup: ""}; }
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm");
    var bk = sh.copyTo(ss); bk.setName("Users_BACKUP_" + stamp);
    try { bk.hideSheet(); } catch (eH) {}
    if (bk.getLastRow() !== n) { ss.deleteSheet(bk); throw new Error("Backup पडताळणी अयशस्वी — काहीही बदलले नाही."); }
    var rng = sh.getRange(2, 2, n - 1, 1), vals = rng.getValues(), cnt = 0;
    for (var i = 0; i < vals.length; i++) {
      var v = (vals[i][0] || "").toString();
      if (v && !isHashedPw_(v)) { vals[i][0] = hashPassword_(v); cnt++; }
    }
    rng.setValues(vals);
    props.setProperty("PW_HASHED", "1");
    Logger.log("Password hash झाले: " + cnt + ". Backup Sheet: Users_BACKUP_" + stamp + " (लपवलेली — पूर्ण साधे Password तिथे आहेत; पडताळणी झाल्यावर ती मिटवा).");
    return {hashed: cnt, backup: "Users_BACKUP_" + stamp};
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// आणीबाणी: सर्वात ताज्या Users_BACKUP_* मधून Password स्तंभ परत आणतो व PW_HASHED=0 करतो
function restoreUsersFromBackup() {
  var ss = sgsActiveSs_();
  var names = ss.getSheets().map(function(x) { return x.getName(); }).filter(function(n) { return /^Users_BACKUP_/.test(n); }).sort();
  if (!names.length) throw new Error("Users_BACKUP_* Sheet सापडली नाही.");
  var bk = ss.getSheetByName(names[names.length - 1]), sh = getUsersSheet();
  var src = bk.getRange(2, 1, bk.getLastRow() - 1, 2).getValues(), cur = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  var map = {}; src.forEach(function(r) { map[(r[0] || "").toString().trim()] = r[1]; });
  var restored = 0;
  for (var i = 0; i < cur.length; i++) { var k = (cur[i][0] || "").toString().trim(); if (map.hasOwnProperty(k)) { cur[i][1] = map[k]; restored++; } }
  sh.getRange(2, 2, cur.length, 1).setValues(cur.map(function(r) { return [r[1]]; }));
  PropertiesService.getScriptProperties().setProperty("PW_HASHED", "0");
  Logger.log("Password परत आणले: " + restored + " (स्त्रोत: " + names[names.length - 1] + ").");
  return {restored: restored, from: names[names.length - 1]};
}
function disableAuthEnforcement() {
  PropertiesService.getScriptProperties().setProperty("AUTH_ENFORCE", "0");
}
// सर्व चालू Login Session तात्काळ रद्द करण्यासाठी (गुप्त की बदलते)
function revokeAllSessions() {
  PropertiesService.getScriptProperties().setProperty("AUTH_SECRET", Utilities.getUuid() + Utilities.getUuid());
  _authSecretMem = null;
}

function doGetSecurityStatus(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"अधिकार फक्त Super Master ला आहे."});
    var props = PropertiesService.getScriptProperties();
    var seedPass = false;
    var sh = getUsersSheet();
    if (sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
      for (var i = 0; i < rows.length; i++) if ((rows[i][1] || "").toString() === "Pass@1234") seedPass = true;
    }
    var pre = securityPreflight();
    return wrap(cb, {status:"ok", enforced: authEnforced_(), tokenActive: !!p._authed,
      superConfigured: !!(props.getProperty("SUPER_USER") && props.getProperty("SUPER_PASS")), defaultPasswordsPresent: seedPass,
      passwordsHashed: pre.passwordsHashed, plainPasswords: pre.plainPasswords, hashedPasswords: pre.hashedPasswords,
      rolesNeverLoggedInWithToken: pre.rolesNeverLoggedInWithToken, readyForEnforcement: pre.readyForEnforcement});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================================
// ===== V19.70 — शासकीय/शाळा सुट्ट्या (Holidays Sheet) + अधिकृत रजा + ७५% अलर्ट =====
// =====================================================================
var DEFAULT_MH_HOLIDAYS_ = [
  { date: "2026-01-26", title: "प्रजासत्ताक दिन", type: "राष्ट्रीय" },
  { date: "2026-02-19", title: "छत्रपती शिवाजी महाराज जयंती", type: "शासकीय" },
  { date: "2026-03-04", title: "धुलिवंदन / होळी", type: "सण" },
  { date: "2026-03-19", title: "गुढीपाडवा", type: "सण" },
  { date: "2026-03-20", title: "रमजान ईद", type: "सण" },
  { date: "2026-04-14", title: "डॉ. बाबासाहेब आंबेडकर जयंती", type: "शासकीय" },
  { date: "2026-05-01", title: "महाराष्ट्र दिन", type: "शासकीय" },
  { date: "2026-08-15", title: "स्वातंत्र्य दिन", type: "राष्ट्रीय" },
  { date: "2026-09-14", title: "गणेश चतुर्थी", type: "सण" },
  { date: "2026-10-02", title: "महात्मा गांधी जयंती", type: "राष्ट्रीय" },
  { date: "2026-10-20", title: "दसरा (विजयादशमी)", type: "सण" },
  { date: "2026-11-08", title: "दिवाळी (लक्ष्मीपूजन)", type: "सण" },
  { date: "2026-12-25", title: "नाताळ (ख्रिसमस)", type: "शासकीय" }
];
function ensureHolidaysSeeded_() {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Holidays");
  if (sh && sh.getLastRow() >= 2) return sh;
  sh = getOrCreateSheet("Holidays", HOLIDAYS_HEADERS);
  try { sh.getRange("A:A").setNumberFormat("@"); } catch (eF) {}
  if (sh.getLastRow() < 2) {
    var curY = currentAcYear_();
    var rows = DEFAULT_MH_HOLIDAYS_.map(function(h) { return [h.date, h.title, h.type, curY, "System"]; });
    sh.getRange(2, 1, rows.length, HOLIDAYS_HEADERS.length).setValues(rows);
  }
  return sh;
}
function getHolidaysList_(noCache) {
  var ckey = "holidays_v1_" + dashVer_();
  if (!noCache) {
    var hit = cacheGetBig_(ckey);
    if (Array.isArray(hit)) return hit;
  }
  var out = [];
  try {
    var sh = ensureHolidaysSeeded_();
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, HOLIDAYS_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var dt = dsParseDay_(r[0]) || fmt(r[0]);
        var title = String(r[1] || "").trim();
        if (!dt || !title) continue;
        out.push({
          date: dt,
          title: title,
          type: String(r[2] || "शासकीय").trim(),
          acYear: String(r[3] || "").trim(),
          updatedBy: String(r[4] || "").trim()
        });
      }
    }
    out.sort(function(a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  } catch (e) {}
  cachePutBig_(ckey, out, 3600);
  return out;
}
function findHolidayOnDate_(dateIso) {
  var d = String(dateIso || "").trim();
  if (!d) return null;
  var list = getHolidaysList_(false);
  for (var i = 0; i < list.length; i++) {
    if (list[i].date === d) return list[i];
  }
  return null;
}
function doGetHolidays(p, cb) {
  try {
    var list = getHolidaysList_(p.nocache === "1");
    return wrap(cb, {status:"ok", data: list});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}
function doSaveHoliday(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"सुट्टी नोंदवण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var date = dsParseDay_(d.date) || String(d.date || "").trim();
    var title = String(d.title || "").trim();
    var type = String(d.type || "शाळा सुट्टी").trim();
    if (!ISO_DATE_RE.test(date) || !title) {
      return {status:"error", message:"वैध तारीख (YYYY-MM-DD) व सुट्टीचे कारण आवश्यक आहे."};
    }
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = ensureHolidaysSeeded_();
    var rowNum = 0;
    if (sh.getLastRow() > 1) {
      var colA = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < colA.length; i++) {
        if ((dsParseDay_(colA[i][0]) || fmt(colA[i][0])) === date) { rowNum = i + 2; break; }
      }
    }
    var by = resolveUserDisplayName_(d.requesterUser) || normRole_(d.requesterRole);
    var res = writeRow(sh, rowNum, [date, title, type, currentAcYear_(), by]);
    invalidateDashCache_();
    return {rowIndex: res.rowIndex, mode: res.mode, ref: date + ":" + title, extra: {list: getHolidaysList_(true)}, message: "✅ सुट्टी जतन झाली (" + date + " — " + title + ")."};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}
function doDeleteHoliday(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"सुट्टी काढण्याचा अधिकार फक्त Master / Super Master ला आहे."};
    }
    var date = dsParseDay_(d.date) || String(d.date || "").trim();
    if (!date) return {status:"error", message:"तारीख आवश्यक आहे."};
    var sh = ensureHolidaysSeeded_();
    var deleted = false;
    if (sh && sh.getLastRow() > 1) {
      var colA = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = colA.length - 1; i >= 0; i--) {
        if ((dsParseDay_(colA[i][0]) || fmt(colA[i][0])) === date) {
          sh.deleteRow(i + 2);
          deleted = true;
        }
      }
    }
    invalidateDashCache_();
    return {rowIndex: 0, mode: deleted ? "deleted" : "noop", ref: "delHoliday:" + date, extra: {list: getHolidaysList_(true)}, message: deleted ? "✅ सुट्टी काढली." : "ℹ️ या तारखेची सुट्टी सापडली नाही."};
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}
function isApprovedLeaveReason_(reason) {
  var r = String(reason || "").trim();
  if (!r) return false;
  return /(अधिकृत|रजा|वैद्यकीय|medical|approved|sick|duty|sport|क्रीडा)/i.test(r);
}

// =====================================================================
// ===== V19.36 — हजेरी विश्लेषण (उपस्थिती % + सलग गैरहजेरी + ७५% अलर्ट) =====
// =====================================================================
function doGetAttendanceAnalytics(p, cb) {
  try {
    var role = p.requesterRole;
    if (!isMasterOrClerk_(role) && role !== "teacher") {
      return wrap(cb, {status:"error", message:"हे विश्लेषण पाहण्याचा अधिकार नाही."});
    }
    var iyatta = (p.iyatta || "").toString().trim();
    var tukdi = (p.tukdi || "").toString().trim();
    var month = (p.month || "").toString().trim();
    var minRun = Math.max(2, parseInt(p.minRun, 10) || 3);
    if (!iyatta) return wrap(cb, {status:"error", message:"वर्ग निवडा."});
    if (!/^\d{4}-\d{2}$/.test(month)) return wrap(cb, {status:"error", message:"महिना YYYY-MM स्वरूपात हवा."});
    var from = month + "-01", to = month + "-31";
    var ckey = "ana2_" + month + "_" + encodeURIComponent(iyatta + "|" + tukdi) + "_" + minRun + "_" + attVer_() + "_" + rosterVer_();
    var hitA = cacheGetBig_(ckey);
    if (hitA) { hitA.cached = true; return wrap(cb, hitA); }

    var roster = getRosterCached_(iyatta, tukdi, false).data;

    // कार्यदिवस = त्या वर्ग-तुकडीसाठी ज्या तारखांना हजेरी Save झाली (शून्य अनुपस्थित असलेल्या Save सह)
    var workByDiv = {};
    function addWork(div, date) {
      if (date < from || date > to) return;
      (workByDiv[div] = workByDiv[div] || {})[date] = true;
    }
    var ss = sgsActiveSs_();
    // कार्यदिवस: AttMarks (प्रत्येक वर्गाची प्रत्येक दिवशीची Save) — नसेल तरच जुनी पद्धत (Log)
    var marksRows = attMarksMonthRows_(month.replace("-", "_"));
    if (marksRows !== null) {
      marksRows.forEach(function(m) {
        var div = (m[1] || "").toString().trim() + "-" + (m[2] || "").toString().trim();
        if (div.indexOf(iyatta + "-") !== 0) return;
        if (tukdi && div !== iyatta + "-" + tukdi) return;
        addWork(div, fmt(m[0]));
      });
    } else {
      {   // V19.48: त्या महिन्याची Log_YYYY_MM (स्थलांतरापूर्वी जुनी Log सुद्धा)
        var lRows = logRowsForMonth_(month.replace("-", "_"), 20000);   // [3]=Action, [4]=Reference
        for (var i = 0; i < lRows.length; i++) {
          if ((lRows[i][3] || "").toString() !== "saveAttendance") continue;
          var ref = (lRows[i][4] || "").toString();
          var sp = ref.lastIndexOf(" ");
          if (sp < 1) continue;
          var div2 = ref.slice(0, sp), dt = ref.slice(sp + 1);
          if (div2.indexOf(iyatta + "-") !== 0) continue;
          if (tukdi && div2 !== iyatta + "-" + tukdi) continue;
          addWork(div2, dt);
        }
      }
    }
    var attRows = readAttendanceRows_(from, to);
    var absByReg = {};
    var absReasonByReg = {};
    for (var a = 0; a < attRows.length; a++) {
      var r = attRows[a];
      var d0 = fmt(r[1]);
      if (d0 < from || d0 > to) continue;
      if ((r[2] || "").toString().trim() !== iyatta) continue;
      if (tukdi && (r[3] || "").toString().trim() !== tukdi) continue;
      addWork(iyatta + "-" + (r[3] || "").toString().trim(), d0); // अनुपस्थित नोंद असलेला दिवसही कार्यदिवस
      var rg = (r[4] || "").toString().trim().toLowerCase();
      (absByReg[rg] = absByReg[rg] || {})[d0] = true;
      (absReasonByReg[rg] = absReasonByReg[rg] || {})[d0] = String(r[7] || "").trim();
    }

    var afLatest = {};
    var afCounts = {};
    try {
      var afList = getAbsenceFollowupsList_(iyatta, tukdi, "", month);
      afList.forEach(function(af) {
        var rk = String(af.regNo || "").trim().toLowerCase();
        if (!rk) return;
        afCounts[rk] = (afCounts[rk] || 0) + 1;
        if (!afLatest[rk]) afLatest[rk] = af;
      });
    } catch (eAf) {}

    var students = [], streaks = [], shortage75 = [], totalPct = 0, counted = 0;
    for (var k = 0; k < roster.length; k++) {
      var st = roster[k];
      var div2 = st.iyatta + "-" + st.tukdi;
      var days = Object.keys(workByDiv[div2] || {}).sort();
      var rgLow = (st.regNo || "").toString().trim().toLowerCase();
      var absDates = absByReg[rgLow] || {};
      var absReasons = absReasonByReg[rgLow] || {};
      var absent = 0, approvedLeave = 0, run = 0, maxRun = 0, runStart = "", bestFrom = "", bestTo = "";
      for (var d = 0; d < days.length; d++) {
        var dayKey = days[d];
        if (absDates[dayKey]) {
          absent++;
          if (isApprovedLeaveReason_(absReasons[dayKey])) approvedLeave++;
          if (run === 0) runStart = dayKey;
          run++;
          if (run > maxRun) { maxRun = run; bestFrom = runStart; bestTo = dayKey; }
        } else { run = 0; }
      }
      var unexcusedAbsent = Math.max(0, absent - approvedLeave);
      var present = Math.max(0, days.length - absent);
      var pct = days.length ? Math.round(present * 1000 / days.length) / 10 : null;
      var effectivePct = days.length ? Math.round((present + approvedLeave) * 1000 / days.length) / 10 : null;
      if (pct !== null) { totalPct += pct; counted++; }
      var mobile = (st.whatsappMobile || st.alternateMobile || st.contact || "").toString();
      var latestAf = afLatest[rgLow] || null;
      var afCnt = afCounts[rgLow] || 0;
      var stObj = {regNo: st.regNo, fullName: st.fullName, rollNo: st.rollNo, iyatta: st.iyatta, tukdi: st.tukdi,
        workingDays: days.length, absent: absent, approvedLeave: approvedLeave, unexcusedAbsent: unexcusedAbsent,
        present: present, pct: pct, effectivePct: effectivePct, maxRun: maxRun, mobile: mobile,
        latestFollowup: latestAf, followupCount: afCnt};
      students.push(stObj);
      if (maxRun >= minRun) streaks.push({regNo: st.regNo, fullName: st.fullName, iyatta: st.iyatta, tukdi: st.tukdi,
        run: maxRun, from: bestFrom, to: bestTo, mobile: mobile,
        latestFollowup: latestAf, followupCount: afCnt});
      if (days.length >= 3 && pct !== null && pct < 75) {
        shortage75.push(stObj);
      }
    }
    students.sort(function(a, b) {
      if (a.tukdi !== b.tukdi) return a.tukdi < b.tukdi ? -1 : 1;
      return (parseInt(a.rollNo, 10) || 0) - (parseInt(b.rollNo, 10) || 0);
    });
    streaks.sort(function(a, b) { return b.run - a.run; });
    shortage75.sort(function(a, b) { return (a.pct || 0) - (b.pct || 0); });
    var workingDays = 0;
    Object.keys(workByDiv).forEach(function(kk) { workingDays = Math.max(workingDays, Object.keys(workByDiv[kk]).length); });
    var resA = {status:"ok", month: month, iyatta: iyatta, tukdi: tukdi, minRun: minRun, workingDays: workingDays,
      avgPct: counted ? Math.round(totalPct * 10 / counted) / 10 : null,
      shortageCount: shortage75.length, shortage75: shortage75,
      students: students, streaks: streaks};
    if (archivedFlagMonth_(month)) resA.archived = true;   // V19.53
    cachePutBig_(ckey, resA, 600);
    return wrap(cb, resA);
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================================
// ===== V19.71 — प्रमाणपत्र रद्द (CertVoid) • मागील हजेरी लॉक • सलग गैरहजर पाठपुरावा =====
// =====================================================================
function getCertVoidMap_(forceRefresh) {
  var ckey = "cert_void_map_v1";
  if (!forceRefresh) {
    var hit = cacheGetBig_(ckey);
    if (hit) return hit;
  }
  var map = {};
  try {
    var sh = sgsActiveSs_().getSheetByName("CertVoid");
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, CERT_VOID_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var t = String(r[1] || "").trim().toUpperCase();
        var s = String(r[2] || "").trim();
        if (!t || !s) continue;
        var st = String(r[5] || "VOID").trim().toUpperCase();
        map[t + "|" + s] = {
          voided: st === "VOID",
          status: st,
          reason: String(r[6] || "").trim(),
          by: String(r[7] || "").trim(),
          role: String(r[8] || "").trim(),
          at: String(r[0] || "").trim()
        };
      }
    }
  } catch (e) {}
  cachePutBig_(ckey, map, 1800);
  return map;
}

function doVoidCertificate(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"प्रमाणपत्र रद्द/पुनर्स्थापित करण्याचा अधिकार फक्त Super Master किंवा Master User यांनाच आहे."};
    }
    var type = String(d.type || "").trim().toUpperCase();
    var serial = String(d.serial || "").trim();
    var restore = String(d.restore || "") === "1";
    var reason = String(d.reason || "").trim();
    if (!type || !serial || (type !== "LC" && type !== "BF" && type !== "AT")) {
      return {status:"error", message:"वैध प्रमाणपत्र प्रकार (LC/BF/AT) व अनुक्रमांक आवश्यक आहे."};
    }
    if (!restore && !reason) {
      return {status:"error", message:"प्रमाणपत्र रद्द करण्यासाठी कारण देणे बंधनकारक आहे."};
    }
    var sheetMap = { LC:"LC", BF:"Bonafide", AT:"Attendance" };
    var ss = sgsActiveSs_();
    var cSh = ss.getSheetByName(sheetMap[type]);
    var regNo = String(d.regNo || "").trim();
    var studentName = String(d.studentName || "").trim();
    var foundRow = false;
    if (cSh && cSh.getLastRow() > 1) {
      var vals = cSh.getRange(2, 1, cSh.getLastRow() - 1, 4).getValues();
      for (var i = 0; i < vals.length; i++) {
        if (String(vals[i][1] || "").trim() === serial) {
          foundRow = true;
          if (!regNo) regNo = String(vals[i][2] || "").trim();
          if (!studentName) studentName = String(vals[i][3] || "").trim();
          break;
        }
      }
    }
    if (!foundRow) {
      return {status:"error", message:"अनुक्रमांक " + serial + " (" + type + ") शाळेच्या नोंदीत सापडला नाही."};
    }
    var sh = getOrCreateSheet("CertVoid", CERT_VOID_HEADERS);
    var rowNum = 0;
    if (sh.getLastRow() > 1) {
      var vRows = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
      for (var j = 0; j < vRows.length; j++) {
        if (String(vRows[j][1] || "").trim().toUpperCase() === type && String(vRows[j][2] || "").trim() === serial) {
          rowNum = j + 2;
          break;
        }
      }
    }
    var by = resolveUserDisplayName_(d.requesterUser) || normRole_(d.requesterRole);
    var byRole = normRole_(d.requesterRole);
    var ts = istTimestamp_();
    var status = restore ? "ACTIVE" : "VOID";
    var finalReason = restore ? (reason || "पुनर्स्थापित (Restored)") : reason;
    var res = writeRow(sh, rowNum, [ts, type, serial, regNo, studentName, status, finalReason, by, byRole]);
    try { CacheService.getScriptCache().remove("cert_void_map_v1"); } catch (eC) {}
    invalidateDashCache_();
    return {
      rowIndex: res.rowIndex,
      mode: res.mode,
      ref: type + "#" + serial + ":" + status,
      extra: {
        type: type,
        serial: serial,
        voided: !restore,
        voidReason: !restore ? finalReason : "",
        voidedBy: by,
        voidedAt: ts
      },
      message: restore
        ? "✅ प्रमाणपत्र (" + type + " #" + serial + ") पुन्हा वैध (Active) केले गेले आहे."
        : "🚫 प्रमाणपत्र (" + type + " #" + serial + ") रद्द (VOID) केले आहे — आता QR स्कॅनवर रद्द स्थिती दिसेल."
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

function getAttBackdateDays_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty("ATT_BACKDATE_DAYS");
    if (raw === null || raw === "") return ATT_BACKDATE_DAYS_DEFAULT;
    var n = parseInt(raw, 10);
    return isNaN(n) ? ATT_BACKDATE_DAYS_DEFAULT : n;
  } catch (e) {
    return ATT_BACKDATE_DAYS_DEFAULT;
  }
}

function doGetAttendanceLockConfig(p, cb) {
  return wrap(cb, {
    status: "ok",
    backdateDays: getAttBackdateDays_(),
    today: todayStr()
  });
}

function doSaveAttendanceLockConfig(d) {
  try {
    if (!isMasterOrSuper_(d.requesterRole)) {
      return {status:"error", code:"forbidden", message:"मागील हजेरी लॉक बदलण्याचा अधिकार फक्त Super / Master ला आहे."};
    }
    var days = parseInt(d.backdateDays, 10);
    if (isNaN(days) || days < -1 || days > 365) {
      return {status:"error", message:"वैध दिवस निवडा (-1 अमर्याद, 0 फक्त आज, 1, 2, 3, 7)."};
    }
    PropertiesService.getScriptProperties().setProperty("ATT_BACKDATE_DAYS", String(days));
    invalidateDashCache_();
    var label = days < 0 ? "लॉक बंद (कोणत्याही मागील तारखेची मुभा)" : (days === 0 ? "फक्त आजची तारीख" : ("आज + मागील " + days + " दिवस"));
    return {
      rowIndex: 0,
      mode: "updated",
      ref: "ATT_BACKDATE_DAYS:" + days,
      extra: { backdateDays: days, today: todayStr() },
      message: "✅ हजेरी संपादन मर्यादा जतन झाली: " + label
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

function getAbsenceFollowupsList_(iyatta, tukdi, regNo, month) {
  var out = [];
  var sh = sgsActiveSs_().getSheetByName("AbsenceFollowup");
  if (!sh || sh.getLastRow() < 2) return out;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, ABSENCE_FOLLOWUP_HEADERS.length).getValues();
  var reqIy = String(iyatta || "").trim();
  var reqTu = String(tukdi || "").trim();
  var reqRg = String(regNo || "").trim().toLowerCase();
  var reqMo = String(month || "").trim();
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    var rRg = String(r[1] || "").trim();
    var rIy = String(r[4] || "").trim();
    var rTu = String(r[5] || "").trim();
    var rMo = String(r[14] || "").trim();
    if (reqIy && rIy !== reqIy) continue;
    if (reqTu && rTu !== reqTu) continue;
    if (reqRg && rRg.toLowerCase() !== reqRg) continue;
    if (reqMo && rMo && rMo !== reqMo) continue;
    out.push({
      timestamp: String(r[0] || "").trim(),
      regNo: rRg,
      studentId: String(r[2] || "").trim(),
      fullName: String(r[3] || "").trim(),
      iyatta: rIy,
      tukdi: rTu,
      streakDays: parseInt(r[6], 10) || 0,
      fromDate: fmt(r[7]) || String(r[7] || "").trim(),
      toDate: fmt(r[8]) || String(r[8] || "").trim(),
      contactMode: String(r[9] || "").trim(),
      reason: String(r[10] || "").trim(),
      status: String(r[11] || "").trim(),
      note: String(r[12] || "").trim(),
      by: String(r[13] || "").trim(),
      month: rMo
    });
  }
  return out;
}

function doGetAbsenceFollowups(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (!isMasterOrClerk_(role) && role !== "teacher") {
      return wrap(cb, {status:"error", code:"forbidden", message:"पाठपुरावा नोंदी पाहण्याचा अधिकार नाही."});
    }
    var list = getAbsenceFollowupsList_(p.iyatta, p.tukdi, p.regNo, p.month);
    return wrap(cb, {status:"ok", data: list});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doSaveAbsenceFollowup(d) {
  try {
    var role = normRole_(d.requesterRole);
    if (!isMasterOrSuper_(role) && role !== "teacher") {
      return {status:"error", code:"forbidden", message:"गैरहजर पाठपुरावा नोंदवण्याचा अधिकार फक्त वर्गशिक्षक / Master / Super ला आहे."};
    }
    var regNo = String(d.regNo || "").trim();
    var fullName = String(d.fullName || "").trim();
    var iyatta = String(d.iyatta || "").trim();
    var tukdi = String(d.tukdi || "").trim();
    var reason = String(d.reason || "").trim();
    var status = String(d.followupStatus || d.status || "पालकांशी बोलणे झाले").trim();
    var mode = String(d.contactMode || "कॉल").trim();
    var note = String(d.note || "").trim();
    var fromDate = String(d.fromDate || "").trim();
    var toDate = String(d.toDate || "").trim();
    var streakDays = parseInt(d.streakDays, 10) || 0;
    var month = String(d.month || (toDate ? toDate.slice(0, 7) : todayStr().slice(0, 7))).trim();
    if (!regNo || !reason) {
      return {status:"error", message:"विद्यार्थ्याचा Reg No व गैरहजेरीचे कारण आवश्यक आहे."};
    }
    var sh = getOrCreateSheet("AbsenceFollowup", ABSENCE_FOLLOWUP_HEADERS);
    var ts = istTimestamp_();
    var by = resolveUserDisplayName_(d.requesterUser) || role;
    var row = [ts, regNo, String(d.studentId || "").trim(), fullName, iyatta, tukdi, streakDays, fromDate, toDate, mode, reason, status, note, by, month];
    var res = writeRow(sh, 0, row);
    attBump_();
    return {
      rowIndex: res.rowIndex,
      mode: "created",
      ref: regNo + ":" + reason,
      extra: {
        followup: {
          timestamp: ts, regNo: regNo, fullName: fullName, iyatta: iyatta, tukdi: tukdi,
          streakDays: streakDays, fromDate: fromDate, toDate: toDate,
          contactMode: mode, reason: reason, status: status, note: note, by: by, month: month
        }
      },
      message: "✅ पाठपुरावा नोंद जतन झाली (" + (fullName || regNo) + " — " + reason + ")."
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}

// =====================================================================
// ===== V19.36 — वर्षअखेर: 10th Pass-out Archive, Roll No. पुन्हा क्रमांक, Log Archive =====
// =====================================================================
var ARCHIVE_PREFIX = "PassedOut_";

function pruneHiddenBackups_(prefix, keep) { pruneBackupSheets_(sgsActiveSs_(), prefix, keep); }
function pruneBackupSheets_(ss, prefix, keep) {
  try {
    var list = ss.getSheets().filter(function(sh) { return sh.getName().indexOf(prefix) === 0; });
    list.sort(function(a, b) { return a.getName() < b.getName() ? 1 : (a.getName() > b.getName() ? -1 : 0); });
    for (var i = keep; i < list.length; i++) ss.deleteSheet(list[i]);
  } catch (e) {}
}

function listArchiveBatches_() {
  var out = [];
  try {
    var ss = sgsActiveSs_();
    ss.getSheets().forEach(function(sh) {
      if (sh.getName().indexOf(ARCHIVE_PREFIX) !== 0 || sh.getLastRow() < 2) return;
      var lc = sh.getLastColumn();
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, lc).getValues();
      var map = {};
      rows.forEach(function(r) {
        var b = (r[lc - 2] || "").toString();
        if (!b) return;
        if (!map[b]) map[b] = {batchId: b, sheet: sh.getName(), time: r[lc - 3], iyatta: (r[6] || "").toString(), count: 0};
        map[b].count++;
      });
      Object.keys(map).forEach(function(k) { out.push(map[k]); });
    });
  } catch (e) {}
  out.sort(function(a, b) { return a.batchId < b.batchId ? 1 : -1; });
  return out.slice(0, 5);
}

function doArchivePassedOut(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  if ((d.confirm || "") !== "ARCHIVE") return {status:"error", message:"खात्रीसाठी ARCHIVE टाइप करणे आवश्यक आहे."};
  var cls = (d.iyatta || "").toString().trim();
  var label = (d.label || "").toString().trim();
  if (!cls) return {status:"error", message:"वर्ग निवडा."};
  if (!/^[0-9A-Za-z_\- ]{3,20}$/.test(label)) return {status:"error", message:"Archive चे नाव (उदा. 2026-27) द्या."};
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet रिकामी आहे."};
    var sc = sh.getLastColumn(), n = sh.getLastRow() - 1;
    var header = sh.getRange(1, 1, 1, sc).getValues()[0];
    var all = sh.getRange(2, 1, n, sc).getValues();
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm");

    var moved = [], kept = [];
    for (var i = 0; i < all.length; i++) {
      var r = all[i];
      if ((r[6] || "").toString().trim() === cls && (r[10] || r[2])) moved.push(r); else kept.push(r);
    }
    if (!moved.length) return {status:"error", message:"त्या वर्गात विद्यार्थी सापडले नाहीत."};

    makeStudentsBackup_(sh, "Students_BeforeArchive_" + stamp, "Students_BeforeArchive_");

    var arName = ARCHIVE_PREFIX + label.replace(/\s+/g, "_");
    var ar = ss.getSheetByName(arName);
    if (!ar) {
      ar = ss.insertSheet(arName);
      trimNewSheet_(ar, sc + 3);
      ar.getRange(1, 1, 1, sc + 3).setValues([header.concat(["ArchivedAt", "BatchId", "ArchivedBy"])]);
      ar.setFrozenRows(1);
    }
    var batchId = "A" + stamp;
    var ts = new Date().toLocaleString("en-IN");
    var outRows = moved.map(function(r) { return r.concat([ts, batchId, d.requesterUser || ""]); });
    ensureRows_(ar, ar.getLastRow() + outRows.length); ensureCols_(ar, sc + 3);
    ar.getRange(ar.getLastRow() + 1, 1, outRows.length, sc + 3).setValues(outRows);

    sh.getRange(2, 1, n, sc).clearContent();
    if (kept.length) sh.getRange(2, 1, kept.length, sc).setValues(kept);
    markStudentsBulkChange_();
    invalidateRosterCache_();
    return {rowIndex: 0, mode: "updated", count: moved.length, ref: "archive " + batchId,
      extra: {batchId: batchId, archiveSheet: arName},
      auditChanges: moved.map(function(r) { return {reg: r[2], field: "Status", old: "Students (" + cls + ")", nw: arName + " [" + batchId + "]"}; })};   // V19.61
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doRestorePassedOut(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  var batchId = (d.batchId || "").toString().trim();
  if (!batchId) return {status:"error", message:"Batch ID आवश्यक आहे."};
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    var sc = sh.getLastColumn();
    var existing = {};
    if (sh.getLastRow() > 1) {
      sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().forEach(function(r) { existing[(r[0] || "").toString().trim().toLowerCase()] = true; });
    }
    var back = [], skipped = 0, found = 0;
    ss.getSheets().forEach(function(ar) {
      if (ar.getName().indexOf(ARCHIVE_PREFIX) !== 0 || ar.getLastRow() < 2) return;
      var lc = ar.getLastColumn();
      var rows = ar.getRange(2, 1, ar.getLastRow() - 1, lc).getValues();
      var keep = [], changed = false;
      rows.forEach(function(r) {
        if ((r[lc - 2] || "").toString() !== batchId) { keep.push(r); return; }
        found++;
        var key = (r[2] || "").toString().trim().toLowerCase();
        if (key && existing[key]) { skipped++; keep.push(r); return; }
        back.push(r.slice(0, sc));
        changed = true;
      });
      if (changed) {
        ar.getRange(2, 1, rows.length, lc).clearContent();
        if (keep.length) ar.getRange(2, 1, keep.length, lc).setValues(keep);
      }
    });
    if (!found) return {status:"error", message:"हा Batch सापडला नाही."};
    if (back.length) { ensureRows_(sh, sh.getLastRow() + back.length); sh.getRange(sh.getLastRow() + 1, 1, back.length, sc).setValues(back); }
    markStudentsBulkChange_();
    invalidateRosterCache_();
    return {rowIndex: 0, mode: "updated", count: back.length, ref: "restore " + batchId, extra: {restored: back.length, skipped: skipped},
      auditChanges: back.map(function(r) { return {reg: r[2], field: "Status", old: "PassedOut_ [" + batchId + "]", nw: "Students (" + auditNorm_(r[6]) + ")"}; })};   // V19.61
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function nameCmp_(a, b) {
  a = (a || "").toString(); b = (b || "").toString();
  try { return a.localeCompare(b, "mr"); } catch (e) { return a < b ? -1 : (a > b ? 1 : 0); }
}
function isGirl_(g) { return /female|मुलगी|girl|स्त्री/i.test((g || "").toString()); }

function doRenumberRolls(d) {
  var rl = normRole_(d.requesterRole);
  if (rl !== "super" && rl !== "master" && rl !== "teacher") {
    return {status:"error", message:"अधिकार फक्त Super Master / Master / Class Teacher ला आहे."};
  }
  var dryRun = (String(d.dryRun || "0") === "1" || String(d.dryRun || "") === "true");
  if (!dryRun && (d.confirm || "") !== "RENUMBER") {
    return {status:"error", message:"खात्रीसाठी RENUMBER टाइप करणे आवश्यक आहे."};
  }
  var expRv = (d.expectedRosterVer || "").toString().trim();
  if (!dryRun && expRv && String(d.forceOverwrite || "") !== "1") {
    var curRv = String(deltaVer_() || "");
    if (curRv && curRv !== expRv) {
      return {status:"error", code:"conflict", currentRosterVer:curRv, message:"⚠️ या वर्गाची माहिती दुसऱ्या डिव्हाइसवरून नुकतीच अद्ययावत झाली आहे. कृपया प्रथम ताजी यादी रिफ्रेश करा आणि पुन्हा प्रयत्न करा."};
    }
  }
  var order = (d.order || "name").toString().trim();
  var nameLangReq = (d.nameLang || "").toString().trim();
  var genderOrdReq = (d.genderOrder || "").toString().trim();
  if (nameLangReq && (nameLangReq === "name" || nameLangReq === "eng_name")) {
    if (genderOrdReq === "girls_first" || genderOrdReq === "boys_first") {
      order = nameLangReq + "_" + genderOrdReq;
    } else {
      order = nameLangReq;
    }
  }
  var validOrders = ["name", "eng_name", "boys_first", "girls_first", "name_boys_first", "name_girls_first", "eng_name_boys_first", "eng_name_girls_first"];
  if (validOrders.indexOf(order) === -1) {
    return {status:"error", message:"क्रम चुकीचा आहे."};
  }
  var useEngName = (order === "eng_name" || order === "eng_name_boys_first" || order === "eng_name_girls_first");
  var genderFirst = (order.indexOf("girls_first") !== -1) ? "girls" : ((order.indexOf("boys_first") !== -1) ? "boys" : "");
  var classes = [];
  try { classes = JSON.parse(d.classesJson || "[]"); } catch (e) { classes = []; }
  var onlyDiv = (d.tukdi || "").toString().trim();
  if (rl === "teacher") {
    var tCls = (d.iyatta || "").toString().trim();
    if (!tCls) return {status:"error", message:"शिक्षकाचा वर्ग उपलब्ध नाही."};
    classes = [tCls];
  } else if (!classes.length && d.iyatta) {
    classes = [(d.iyatta || "").toString().trim()];
  }
  if (!classes.length) return {status:"error", message:"किमान एक वर्ग निवडा."};

  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet रिकामी आहे."};

  function computeRollPlan_(base) {
    var stStatusMap = getStudentStatusMap_();
    var groups = {};
    for (var i = 0; i < base.length; i++) {
      var r = base[i];
      if (!r[10] && !r[2]) continue;
      var regKey = (r[2] || "").toString().trim().toLowerCase();
      if (regKey && stStatusMap[regKey] && stStatusMap[regKey].status === "LEFT") continue;
      var cls = (r[6] || "").toString().trim();
      var div = (r[7] || "").toString().trim();
      if (classes.indexOf(cls) === -1) continue;
      if (onlyDiv && div !== onlyDiv) continue;
      var key = cls + "|" + div;
      (groups[key] = groups[key] || []).push({
        i: i,
        name: r[10],
        engName: (r[31] || "").toString().trim(),
        girl: isGirl_(r[12]),
        reg: (r[2] || "").toString(),
        oldRoll: (r[9] || "").toString().trim(),
        cls: cls,
        div: div
      });
    }
    var changedCount = 0, rollAud = [], samples = [];
    Object.keys(groups).forEach(function(k) {
      var list = groups[k];
      list.sort(function(a, b) {
        if (genderFirst && a.girl !== b.girl) {
          return (genderFirst === "boys") ? (a.girl ? 1 : -1) : (a.girl ? -1 : 1);
        }
        if (useEngName) {
          var ea = (a.engName || transliterateMarathiToEng_(a.name) || "").toLowerCase();
          var eb = (b.engName || transliterateMarathiToEng_(b.name) || "").toLowerCase();
          if (ea !== eb) return ea < eb ? -1 : 1;
        }
        var c = nameCmp_(a.name, b.name);
        return c !== 0 ? c : (a.reg < b.reg ? -1 : (a.reg > b.reg ? 1 : 0));
      });
      list.forEach(function(it, idx) {
        var nw = String(idx + 1);
        if (it.oldRoll !== nw) {
          changedCount++;
          rollAud.push({i: it.i, reg: it.reg, field: "Roll No", old: it.oldRoll, nw: idx + 1});
          if (samples.length < 20) {
            samples.push({regNo: it.reg, fullName: it.name, iyatta: it.cls, tukdi: it.div, oldRoll: it.oldRoll || "—", newRoll: nw});
          }
        }
      });
    });
    return {groups: groups, changedCount: changedCount, rollAud: rollAud, samples: samples};
  }

  if (dryRun) {
    var nPrev = sh.getLastRow() - 1;
    var colsPrev = Math.min(32, Math.max(13, sh.getLastColumn()));
    var basePrev = sh.getRange(2, 1, nPrev, colsPrev).getValues();
    var planPrev = computeRollPlan_(basePrev);
    return {
      rowIndex: 0,
      mode: "preview",
      count: planPrev.changedCount,
      ref: "renumberPreview " + classes.join(","),
      extra: {
        dryRun: true,
        groups: Object.keys(planPrev.groups).length,
        changedCount: planPrev.changedCount,
        samples: planPrev.samples
      },
      message: planPrev.changedCount > 0
        ? ("🔍 पूर्व-तपासणी: " + Object.keys(planPrev.groups).length + " तुकड्यांमधील " + planPrev.changedCount + " विद्यार्थ्यांचे Roll No बदलतील.")
        : "✅ सर्व निवडलेल्या वर्गांचे Roll No आधीच क्रमाने आहेत!"
    };
  }

  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var n = sh.getLastRow() - 1;
    var cols = Math.min(32, Math.max(13, sh.getLastColumn()));
    var base = sh.getRange(2, 1, n, cols).getValues();
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm");
    makeStudentsBackup_(sh, "Students_BeforeRoll_" + stamp, "Students_BeforeRoll_");
    var plan = computeRollPlan_(base);
    var rollCol = base.map(function(r) { return [r[9]]; });
    plan.rollAud.forEach(function(ch) { rollCol[ch.i][0] = ch.nw; });
    if (plan.changedCount > 0) {
      sh.getRange(2, 10, n, 1).setValues(rollCol);
      markStudentsBulkChange_();
      invalidateRosterCache_();
    }
    return {
      rowIndex: 0,
      mode: "updated",
      count: plan.changedCount,
      ref: "renumber " + classes.join(","),
      extra: {dryRun: false, groups: Object.keys(plan.groups).length, changedCount: plan.changedCount, backupSheet: "Students_BeforeRoll_" + stamp, samples: plan.samples},
      auditChanges: plan.rollAud.map(function(ch) { return {reg: ch.reg, field: ch.field, old: ch.old, nw: ch.nw}; }),
      message: "✅ " + plan.changedCount + " विद्यार्थ्यांचे Roll No यशस्वीरित्या अद्ययावत केले!"
    };
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ---- Log Archive ----
function parseLogDate_(v) {
  if (v instanceof Date) return v;
  var s = (v || "").toString();
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); // en-IN: dd/mm/yyyy
  if (m) return new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  return null;
}
function archiveOldLog_(days) {
  if (logMigrated_()) return 0;   // V19.48: मासिक Log_ मुळे आता गरज नाही
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName("Log");
  if (!sh || sh.getLastRow() < 2) return 0;
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var n = sh.getLastRow() - 1;
    var rows = sh.getRange(2, 1, n, 5).getValues();
    var cutoff = new Date(Date.now() - days * 86400000);
    var old = [], keep = [];
    rows.forEach(function(r) {
      var dt = parseLogDate_(r[0]);
      if (dt && dt < cutoff) old.push(r); else keep.push(r);
    });
    if (!old.length) return 0;
    var ar = ss.getSheetByName("Log_Archive");
    if (!ar) { ar = ss.insertSheet("Log_Archive"); trimNewSheet_(ar, 5); ar.appendRow(["Timestamp","User","Role","Action","Reference"]); }
    ensureRows_(ar, ar.getLastRow() + old.length);
    // आधी Archive मध्ये लिहा, मग Log मधून काढा — मध्येच अपयश आल्यास नोंदी हरवत नाहीत
    ar.getRange(ar.getLastRow() + 1, 1, old.length, 5).setValues(old.map(function(r) { r[0] = (r[0] instanceof Date) ? r[0].toLocaleString("en-IN") : r[0]; return r; }));
    sh.getRange(2, 1, n, 5).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, 5).setValues(keep);
    return old.length;
  } finally {
    if (locked) lock.releaseLock();
  }
}
function doArchiveLogNow(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  var days = Math.max(30, parseInt(d.days, 10) || 90);
  try {
    var moved = archiveOldLog_(days);
    return {rowIndex: 0, mode: "updated", count: moved, ref: "archiveLog " + days + "d"};
  } catch (err) {
    return {status:"error", message:err.toString()};
  }
}


// =====================================================================
// ===== V19.37 — घरी जाणारे विद्यार्थी (Early Leave) =====
// =====================================================================
// नोंद: Master/Super = कोणताही वर्ग-तुकडी; वर्ग-शिक्षक = फक्त स्वतःचा वर्ग; Peon = फक्त आजची "परवानगी" यादी पाहून मार्क-आउट.
// एका विद्यार्थ्याची एका दिवसाची एकच नोंद (date + regNo). हजर विद्यार्थ्यांचीच नोंद; गैरहजर (हजेरी नोंदवहीनुसार) नाकारली जाते.
var EL_LEGACY_SHEET = "EarlyLeave";   // जुनी एकच Sheet — आता आठवडानिहाय "EL_<सोमवारची तारीख>" Sheets (V19.41)
var EL_HEADERS = ["Timestamp","Date","Class","Division","RegNo","StudentId","FullName","Type","Period","RecordedBy","RecordedRole","Status","MarkedBy","MarkedAt"];
var EL_TYPES = {permitted:1, unpermitted:1};

// ---- V19.41: आठवडानिहाय Sheet (सोमवार ते रविवार) — "EL_2026-10-05" (सोमवारची तारीख) ----
function elWeekStart_(date) {
  var m = ISO_DATE_RE.exec(date);
  var t = Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  var back = (new Date(t).getUTCDay() + 6) % 7;          // सोमवार=0 … रविवार=6
  var d = new Date(t - back * 86400000);
  function p2(n) { return ("0" + n).slice(-2); }
  return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate());
}
function elWeekSheetName_(date) { return "EL_" + elWeekStart_(date); }
function getELWeekSheet_(date, create) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName(elWeekSheetName_(date));
  if (sh) return sh;
  if (!create) return archiveSheet_(elWeekSheetName_(date));   // V19.53 (फक्त वाचन — लेखनापूर्वी archivedWriteError_ तपासली जाते)
  sh = ss.insertSheet(elWeekSheetName_(date));
  trimNewSheet_(sh, EL_HEADERS.length);
  sh.appendRow(EL_HEADERS);
  sh.getRange("B:B").setNumberFormat("@");
  sh.setFrozenRows(1);
  return sh;
}
// जुनी "EarlyLeave" Sheet एकदाच आठवडानिहाय Sheets मध्ये वाटून (जुनी Sheet "EarlyLeave_OLD_..." नावाने लपवली जाते — काहीही हरवत नाही).
// Lock स्वतः घेतो — म्हणून हे function दुसऱ्या Lock च्या आत बोलावू नये.
function elEnsureMigrated_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty("EL_WEEKLY_MIGRATED") === "1") return;
  var lock = LockService.getScriptLock();
  lockWaitTimed_(lock, 30000);
  try {
    if (props.getProperty("EL_WEEKLY_MIGRATED") === "1") return;
    var ss = sgsActiveSs_();
    var old = ss.getSheetByName(EL_LEGACY_SHEET);
    if (old) {
      var n = old.getLastRow() - 1;
      if (n > 0) {
        var groups = {};
        old.getRange(2, 1, n, 14).getValues().forEach(function(r) {
          var d = fmt(r[1]);
          if (!elDateValid_(d)) return;
          r[1] = d;
          var wk = elWeekStart_(d);
          (groups[wk] = groups[wk] || []).push(r);
        });
        Object.keys(groups).forEach(function(wk) {
          var sh = getELWeekSheet_(wk, true), rows = groups[wk];
          ensureRows_(sh, sh.getLastRow() + rows.length);
          sh.getRange(sh.getLastRow() + 1, 1, rows.length, 14).setValues(rows);
        });
      }
      old.setName("EarlyLeave_OLD_" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm"));
      try { old.hideSheet(); } catch (e) {}
    }
    props.setProperty("EL_WEEKLY_MIGRATED", "1");
  } finally {
    lock.releaseLock();
  }
}
function elDateValid_(d) { return ISO_DATE_RE.test(d || ""); }

function elStudentMap_() {
  var map = {};
  getRosterCached_("", "", false).data.forEach(function(st) { map[(st.regNo || "").toString().trim().toLowerCase()] = st; });
  return map;
}
function elRowToObj_(r, stMap) {
  var st = stMap[(r[4] || "").toString().trim().toLowerCase()] || {};
  var dStr = fmt(r[1]);
  var regStr = (r[4] || "").toString();
  return {date: dStr, iyatta: (r[2] || "").toString(), tukdi: (r[3] || "").toString(), regNo: regStr, studentId: r[5],
    fullName: r[6], type: (r[7] || "").toString(), period: parseInt(r[8], 10) || 0, recordedBy: r[9], recordedRole: r[10],
    status: (r[11] || "").toString(), markedBy: r[12] || "", markedAt: r[13] || "",
    gender: st.gender || "", rollNo: st.rollNo || "", contact: (st.contact || "").toString(), whatsapp: (st.whatsappMobile || "").toString(),
    alt: (st.alternateMobile || "").toString(), photoUrl: st.photoUrl || "",
    verifySig: qrVerifySig_("GATEPASS", regStr, dStr)};
}
function elReadAll_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 14).getValues() : [];
}
function elSort_(list) {
  list.sort(function(a, b) {
    var c = classSortKey_(a.iyatta) - classSortKey_(b.iyatta);
    if (c) return c;
    if (a.tukdi !== b.tukdi) return a.tukdi < b.tukdi ? -1 : 1;
    if (a.period !== b.period) return a.period - b.period;
    return (parseInt(a.rollNo, 10) || 0) - (parseInt(b.rollNo, 10) || 0);
  });
  return list;
}
function elAbsentSet_(date, iyatta, tukdi) {
  var set = {};
  readAttendanceDateRows_(date).forEach(function(r) {
    if (fmt(r[1]) !== date) return;
    if ((r[2] || "").toString().trim() !== iyatta) return;
    if (tukdi && (r[3] || "").toString().trim() !== tukdi) return;
    set[(r[4] || "").toString().trim().toLowerCase()] = true;
  });
  return set;
}

function doGetEarlyLeave(p, cb) {
  try {
    var role = p.requesterRole;
    if (!isMasterOrClerk_(role) && role !== "teacher") return wrap(cb, {status:"error", message:"हे पान पाहण्याचा अधिकार नाही."});
    var date = (p.date || todayStr()).toString().trim();
    if (!elDateValid_(date)) return wrap(cb, {status:"error", message:"तारीख YYYY-MM-DD स्वरूपात हवी."});
    var iyatta = (p.iyatta || "").toString().trim();
    var tukdi = (p.tukdi || "").toString().trim();
    if (role === "teacher" && !iyatta) return wrap(cb, {status:"error", message:"वर्ग-शिक्षकाला वर्ग नेमलेला नाही."});
    elEnsureMigrated_();
    var sh = getELWeekSheet_(date, false);      // फक्त त्या आठवड्याची Sheet (सोमवार–रविवार) वाचली जाते
    var stMap = elStudentMap_();
    var out = [];
    (sh ? elReadAll_(sh) : []).forEach(function(r) {
      if (fmt(r[1]) !== date) return;
      if (iyatta && (r[2] || "").toString().trim() !== iyatta) return;
      if (tukdi && (r[3] || "").toString().trim() !== tukdi) return;
      out.push(elRowToObj_(r, stMap));
    });
    var absent = [];
    if (iyatta) absent = Object.keys(elAbsentSet_(date, iyatta, tukdi));
    var resEl = {status:"ok", date: date, records: elSort_(out), absentRegNos: absent};
    if (archivedFlagDate_(date)) resEl.archived = true;   // V19.53
    return wrap(cb, resEl);
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doSaveEarlyLeave(d) {
  var role = d.requesterRole;
  if (!isMasterOrClerk_(role) && role !== "teacher") return {status:"error", message:"नोंद करण्याचा अधिकार नाही."};
  var date = (d.date || todayStr()).toString().trim();
  if (!elDateValid_(date)) return {status:"error", message:"तारीख YYYY-MM-DD स्वरूपात हवी."};
  if (date > todayStr()) return {status:"error", message:"भविष्यातील तारखेची नोंद करता येत नाही."};
  var archErrEl = archivedWriteError_(date); if (archErrEl) return {status:"error", message: archErrEl};   // V19.53
  var iyatta = (d.iyatta || "").toString().trim();
  var tukdi = (d.tukdi || "").toString().trim();
  if (!iyatta || !tukdi) return {status:"error", message:"वर्ग व तुकडी निवडा."};
  var entries = safeParseJson(d.entriesJson), removes = safeParseJson(d.removeJson);
  if (!entries.length && !removes.length) return {status:"error", message:"जतन करण्यासाठी काहीही बदल नाही."};

  elEnsureMigrated_();
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var roster = {};
    getRosterCached_(iyatta, tukdi, true).data.forEach(function(st) { roster[(st.regNo || "").toString().trim().toLowerCase()] = st; });
    var absent = elAbsentSet_(date, iyatta, tukdi);
    var sh = getELWeekSheet_(date, true);
    var all = elReadAll_(sh);
    var idxOf = {};
    for (var i = 0; i < all.length; i++) idxOf[fmt(all[i][1]) + "|" + (all[i][4] || "").toString().trim().toLowerCase()] = i;

    var ts = new Date().toLocaleString("en-IN");
    var updates = [], appends = [], dels = [], rejected = [];
    entries.forEach(function(e) {
      var key = (e.regNo || "").toString().trim().toLowerCase();
      var st = roster[key];
      if (!st) { rejected.push({regNo: e.regNo, reason: "विद्यार्थी या वर्ग-तुकडीत नाही"}); return; }
      if (absent[key]) { rejected.push({regNo: e.regNo, reason: "गैरहजर विद्यार्थ्याची नोंद करता येत नाही"}); return; }
      var type = (e.type || "").toString();
      var period = parseInt(e.period, 10);
      if (!EL_TYPES[type]) { rejected.push({regNo: e.regNo, reason: "प्रकार चुकीचा"}); return; }
      if (!(period >= 1 && period <= 9)) { rejected.push({regNo: e.regNo, reason: "तासिका क्रमांक १ ते ९ हवा"}); return; }
      var ix = idxOf[date + "|" + key];
      if (ix !== undefined) {
        var row = all[ix];
        var typeChanged = (row[7] || "").toString() !== type;
        row[0] = ts; row[7] = type; row[8] = period; row[9] = d.requesterUser || ""; row[10] = role;
        if (typeChanged) { row[11] = ""; row[12] = ""; row[13] = ""; }
        updates.push(ix);
      } else {
        appends.push([ts, date, iyatta, tukdi, st.regNo, st.studentId || "", st.fullName || "", type, period, d.requesterUser || "", role, "", "", ""]);
      }
    });
    removes.forEach(function(rg) {
      var ix = idxOf[date + "|" + (rg || "").toString().trim().toLowerCase()];
      if (ix !== undefined && (all[ix][2] || "").toString().trim() === iyatta && (all[ix][3] || "").toString().trim() === tukdi) dels.push(ix);
    });

    var delRows = dels.map(function(ix) { return all[ix].slice(0, 14); });
    if (delRows.length) backupDeleted_("EarlyLeave", EL_HEADERS, delRows, d.requesterUser || "", "शिक्षक/Master ने नोंद काढली");
    updates.forEach(function(ix) { sh.getRange(ix + 2, 1, 1, 14).setValues([all[ix]]); });
    if (appends.length) { ensureRows_(sh, sh.getLastRow() + appends.length); sh.getRange(sh.getLastRow() + 1, 1, appends.length, 14).setValues(appends); }
    dels.sort(function(a, b) { return b - a; }).forEach(function(ix) { sh.deleteRow(ix + 2); });

    var saved = updates.length + appends.length;
    if (!saved && !dels.length && rejected.length) return {status:"error", message: rejected[0].reason + (rejected.length > 1 ? " (+" + (rejected.length - 1) + " इतर)" : "")};
    if (saved > 0) {
      try {
        fcmNotifyRoles_(
          ["peon", "teacher"],
          iyatta, tukdi,
          "🚪 गेट पास / लवकर सुट्टी (" + iyatta + " " + tukdi + ")",
          saved + " विद्यार्थ्यांची लवकर सुट्टी नोंद झाली (" + date + ").",
          "sgs_gate_pass",
          "earlyLeave",
          true,
          "gate_" + date + "_" + iyatta + "_" + tukdi,
          d.requesterUser || ""
        );
      } catch (eFcmEl) {}
    }
    return {rowIndex: 0, mode: "updated", count: saved, ref: iyatta + "-" + tukdi + " " + date, extra: {saved: saved, removed: dels.length, rejected: rejected}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// Peon: आजच्या "परवानगी" दिलेल्या विद्यार्थ्यांची यादी
function doGetEarlyLeavePeon(p, cb) {
  try {
    var role = p.requesterRole;
    if (role !== "peon" && !isMasterOrClerk_(role)) return wrap(cb, {status:"error", message:"अधिकार नाही."});
    var date = todayStr();
    elEnsureMigrated_();
    var stMap = elStudentMap_();
    var out = [];
    var elSh = getELWeekSheet_(date, false);    // आजच्या आठवड्याची Sheet (~३०० ओळी)
    (elSh ? elReadAll_(elSh) : []).forEach(function(r) {
      if (fmt(r[1]) !== date || (r[7] || "").toString() !== "permitted") return;
      out.push(elRowToObj_(r, stMap));
    });
    return wrap(cb, {status:"ok", date: date, records: elSort_(out)});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// Peon: विद्यार्थी गेला / गेला नाही / पूर्ववत
function doMarkEarlyLeaveOut(d) {
  var role = d.requesterRole;
  if (role !== "peon" && !isMasterOrClerk_(role)) return {status:"error", message:"अधिकार नाही."};
  var status = (d.status || "").toString();
  if (["gone", "notgone", ""].indexOf(status) === -1) return {status:"error", message:"स्थिती चुकीची आहे."};
  var date = (role === "peon") ? todayStr() : (d.date || todayStr()).toString().trim();
  var key = (d.regNo || "").toString().trim().toLowerCase();
  if (!key) return {status:"error", message:"RegNo आवश्यक आहे."};
  var archErrMk = archivedWriteError_(date); if (archErrMk) return {status:"error", message: archErrMk};   // V19.53
  elEnsureMigrated_();
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var sh = getELWeekSheet_(date, false);
    if (!sh) return {status:"error", message:"त्या दिवसाची नोंद सापडली नाही (शिक्षकाने ती बदलली/काढली असू शकते) — यादी Refresh करा."};
    var all = elReadAll_(sh);
    for (var i = 0; i < all.length; i++) {
      var r = all[i];
      if (fmt(r[1]) !== date || (r[4] || "").toString().trim().toLowerCase() !== key) continue;
      if ((r[7] || "").toString() !== "permitted") return {status:"error", message:"फक्त परवानगी दिलेल्या विद्यार्थ्याचीच मार्क-आउट नोंद करता येते."};
      var when = status ? new Date().toLocaleString("en-IN") : "";
      sh.getRange(i + 2, 12, 1, 3).setValues([[status, status ? (d.requesterUser || "") : "", when]]);
      return {rowIndex: i + 2, mode: "updated", count: 1, ref: (r[6] || "") + " " + (status || "reset") + " " + date, extra: {status: status}};
    }
    return {status:"error", message:"आजची नोंद सापडली नाही (शिक्षकाने ती बदलली/काढली असू शकते) — यादी Refresh करा."};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}


// =====================================================================
// ===== V19.38 — Profile Share Card साठी फोटो (base64) =====
// Drive thumbnail वर CORS नसल्याने browser (html2canvas) तो Canvas वर घेऊ शकत नाही → server वरून data: URL म्हणून देतो.
// =====================================================================
function doGetPhotoData(p, cb) {
  try {
    var regNo = (p.regNo || "").toString().trim();
    if (!regNo) return wrap(cb, {status:"error", message:"regNo required"});
    var file = null;
    // १) Photo फोल्डरमधील <regNo>.jpg
    try {
      file = latestFileByName_(DriveApp.getFolderById(PHOTO_FOLDER_ID), cleanRegFileName(regNo) + ".jpg");
    } catch (e1) {}
    // २) Students मध्ये साठवलेल्या Photo URL मधील File ID
    if (!file) {
      var sh = sgsActiveSs_().getSheetByName("Students");
      var row = sh ? (findRowByKey(sh, 3, regNo) || findRowByKey(sh, 4, regNo)) : 0;
      var url = row ? (sh.getRange(row, PHOTO_COL).getValue() || "").toString() : "";
      var m = /[?&]id=([\w-]+)|\/d\/([\w-]+)/.exec(url);
      if (m) { try { file = DriveApp.getFileById(m[1] || m[2]); } catch (e2) {} }
    }
    if (!file) return wrap(cb, {status:"notfound", message:"फोटो सापडला नाही"});
    var blob = file.getBlob();
    var bytes = blob.getBytes();
    if (bytes.length > 700000) {   // मोठा फोटो — लहान Thumbnail वापरा म्हणजे Response हलका राहतो
      try { blob = file.getThumbnail(); bytes = blob.getBytes(); } catch (e3) {}
    }
    var mime = (blob.getContentType() || "image/jpeg").toString();
    if (mime.indexOf("image/") !== 0) mime = "image/jpeg";
    return wrap(cb, {status:"ok", dataUrl: "data:" + mime + ";base64," + Utilities.base64Encode(bytes)});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}


// =====================================================================
// ===== V19.39 — वर्ग शिक्षक यादी (Sheet: "Class_Teacher") =====
// स्तंभ: A Class (5th-A) | B Class (5 वी) | C Div (अ) | D EMPLOYEE NAME | E कर्मचारी नाव | F MOB NO | G Emp Short Name
// पाहण्याचा अधिकार: Super Master, Master, Data Operator (deo), Peon
// =====================================================================
function doGetClassTeachers(p, cb) {
  try {
    var role = p.requesterRole;
    if (["super", "master", "cert", "deo", "peon"].indexOf(role) === -1) return wrap(cb, {status:"error", message:"वर्ग शिक्षक यादी पाहण्याचा अधिकार नाही."});
    var ctKey = "class_teachers_v1";
    if (p.nocache !== "1") {
      var hit = cacheGetBig_(ctKey);
      if (hit) return wrap(cb, {status:"ok", data: hit, cached: true});
    }
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Class_Teacher");
    if (!sh) {
      ss.getSheets().forEach(function(x) { if (!sh && x.getName().toString().toLowerCase().replace(/[\s_\-]+/g, "") === "classteacher") sh = x; });
    }
    if (!sh) return wrap(cb, {status:"error", message:"\"Class_Teacher\" नावाची Sheet विद्यार्थी-माहितीच्या Google Sheet मध्ये सापडली नाही."});
    var n = sh.getLastRow() - 1;
    var out = [];
    if (n > 0) {
      var rows = sh.getRange(2, 1, n, 7).getValues();
      rows.forEach(function(r, idx) {
        var nameEn = (r[3] || "").toString().trim(), nameMr = (r[4] || "").toString().trim();
        if (!nameEn && !nameMr) return;
        var mob = r[5];
        mob = (typeof mob === "number") ? String(mob) : (mob || "").toString().trim();
        out.push({classKey: (r[0] || "").toString().trim(), classMr: (r[1] || "").toString().trim(), div: (r[2] || "").toString().trim(),
          nameEn: nameEn, nameMr: nameMr, mobile: mob, short: (r[6] || "").toString().trim(), _i: idx});
      });
      out.sort(function(a, b) {
        var c = classSortKey_(a.classKey.split("-")[0]) - classSortKey_(b.classKey.split("-")[0]);
        return c || (a._i - b._i);
      });
      out.forEach(function(o) { delete o._i; });
    }
    cachePutBig_(ctKey, out, 3600);
    return wrap(cb, {status:"ok", data: out});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}


// =====================================================================
// ===== V19.40 — टप्पा १: पाया (लहान Sheet, वेळेचे मोजमाप, साठवण-मीटर, Deleted Backup) =====
// =====================================================================

// ---------- १. लहान आकाराच्या Sheet ----------
// Google ची १ कोटी cells मर्यादा "वाटप केलेले" सर्व cells मोजते — नवीन रिकामी Sheet सुद्धा १०००×२६ = २६,००० cells घेते.
var GRID_MIN_ROWS = 300, GRID_COL_MARGIN = 3, GRID_GROW_CHUNK = 500, GRID_MIN_COLS_SHRINK = 15, SHEET_CELL_LIMIT = 10000000;

function trimNewSheet_(sh, nCols, minRows) {
  try {
    var rows = minRows || GRID_MIN_ROWS, cols = Math.max((nCols || 1) + GRID_COL_MARGIN, 1);
    // नवीन Sheet २६ स्तंभांची असते — जास्त स्तंभ हवे असल्यास वाढवा, कमी हवे असल्यास काढा
    if (sh.getMaxColumns() < cols) sh.insertColumnsAfter(sh.getMaxColumns(), cols - sh.getMaxColumns());
    else if (sh.getMaxColumns() > cols) sh.deleteColumns(cols + 1, sh.getMaxColumns() - cols);
    if (sh.getMaxRows() > rows) sh.deleteRows(rows + 1, sh.getMaxRows() - rows);
  } catch (e) { /* आकार कमी करता आला नाही तरी Sheet चालतेच */ }
}
// setValues ने शेवटच्या ओळीनंतर लिहिण्याआधी जागा वाढवा (appendRow स्वतः वाढवते)
function ensureRows_(sh, needLastRow) {
  var max = sh.getMaxRows();
  if (needLastRow > max) sh.insertRowsAfter(max, Math.max(needLastRow - max, GRID_GROW_CHUNK));
}
function ensureCols_(sh, needCols) {
  var max = sh.getMaxColumns();
  if (needCols > max) sh.insertColumnsAfter(max, needCols - max);
}

// ---------- २. वेळेचे मोजमाप ----------
// प्रत्येक विनंतीचा सर्व्हर-वेळ मोजतो. सर्व विनंत्या न नोंदवता ~३४% नमुना + २ सेकंदांहून जास्त (हळू) सर्व विनंत्या नोंदवल्या जातात
// म्हणजे मोजमापाचाच अतिरिक्त भार कमी राहतो.
var PERF_SLOW_MS = 2000, PERF_SAMPLE = 0.34, PERF_LOG_MAX = 400;
function doGet(e) {
  var t0 = Date.now();
  USAGE_CTX_ = {st: "", lw: 0, lwN: 0, lwMax: 0, lf: 0};   // V19.62: प्रत्येक विनंतीसाठी नवा संदर्भ
  var out = doGetCore_(e);
  var ms = Date.now() - t0, act = (e && e.parameter && e.parameter.action) || "";
  perfRecord_(act, ms);
  usageRecord_(act, ms);
  return out;
}
function doPost(e) {
  var t0 = Date.now();
  USAGE_CTX_ = {st: "", lw: 0, lwN: 0, lwMax: 0, lf: 0};
  var out = doPostCore_(e);
  var ms = Date.now() - t0, act = (e && e.parameter && e.parameter.action) || "";
  perfRecord_(act, ms);
  usageRecord_(act, ms);
  return out;
}
function perfRecord_(action, ms) {
  try {
    if (!action || action === "ping") return;
    var slow = ms >= PERF_SLOW_MS;
    if (!slow && Math.random() > PERF_SAMPLE) return;
    var cache = CacheService.getScriptCache();
    var raw = cache.get("perf_agg");
    var agg = raw ? JSON.parse(raw) : {};
    var a = agg[action] || {n: 0, sum: 0, max: 0, slow: 0};
    a.n++; a.sum += ms; a.last = ms;
    if (ms > a.max) a.max = ms;
    if (slow) a.slow++;
    agg[action] = a;
    cache.put("perf_agg", JSON.stringify(agg), 21600);
    if (slow) {
      var ss = sgsActiveSs_();
      var sh = ss.getSheetByName("Perf_Log");
      if (!sh) { sh = ss.insertSheet("Perf_Log"); trimNewSheet_(sh, 3); sh.appendRow(["Timestamp", "Action", "ServerMs"]); }
      sh.appendRow([new Date().toLocaleString("en-IN"), action, ms]);
      if (sh.getLastRow() > PERF_LOG_MAX) sh.deleteRows(2, 100);
    }
  } catch (err) { /* मोजमाप अपयशी झाले तरी मूळ विनंती चालतेच */ }
}

// ---------- ३. Deleted Backup (स्वतंत्र फाइल) ----------
// "SGS_Deleted_Backup" फाइल Drive मधील "SGS_Data" फोल्डरमध्ये; प्रत्येक नोंद-प्रकारासाठी स्वतंत्र Sheet: Deleted_Students, Deleted_Attendance, Deleted_EarlyLeave, ...
function getDataFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("DATA_FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder("SGS_Data");
  props.setProperty("DATA_FOLDER_ID", f.getId());
  return f;
}
function getDeletedBackupSS_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("DELETED_BACKUP_ID");
  if (id) { try { return sgsOpenById_(id); } catch (e) {} }
  var ss2 = SpreadsheetApp.create("SGS_Deleted_Backup");
  try { DriveApp.getFileById(ss2.getId()).moveTo(getDataFolder_()); } catch (e2) {}
  props.setProperty("DELETED_BACKUP_ID", ss2.getId());
  return ss2;
}
// type: "Students" | "Attendance" | "EarlyLeave" | "Fees" | "Diary" | "Transport" | "Scholarship"
// Backup यशस्वी न झाल्यास मुख्य फाइलमध्येच "Deleted_<type>" मध्ये ठेवतो — नोंद कधीही हरवू नये.
function backupDeleted_(type, headers, rows, by, reason) {
  if (!rows || !rows.length) return false;
  var allHeaders = ["DeletedAt", "DeletedBy", "Reason"].concat(headers);
  var ts = new Date().toLocaleString("en-IN");
  var out = rows.map(function(r) { return [ts, by || "", reason || ""].concat(r); });
  function write(ss) {
    var name = "Deleted_" + type;
    var sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      trimNewSheet_(sh, allHeaders.length);
      sh.getRange(1, 1, 1, allHeaders.length).setValues([allHeaders]);
      sh.setFrozenRows(1);
    }
    ensureRows_(sh, sh.getLastRow() + out.length); ensureCols_(sh, allHeaders.length);
    sh.getRange(sh.getLastRow() + 1, 1, out.length, allHeaders.length).setValues(out);
  }
  try {
    var bk = getDeletedBackupSS_();
    write(bk);
    try { var def = bk.getSheetByName("Sheet1"); if (def && bk.getSheets().length > 1) bk.deleteSheet(def); } catch (e0) {}
    return true;
  } catch (e) {
    try { write(sgsActiveSs_()); } catch (e2) {}
    return false;
  }
}
// Students ची बदलापूर्वीची प्रत (बढती/Archive/Roll No.) — Backup फाइलमध्ये; ते न जमल्यास मुख्य फाइलमध्ये लपवलेली.
function makeStudentsBackup_(sh, name, prefix) {
  var ss = sgsActiveSs_();
  try {
    var bk = getDeletedBackupSS_();
    var cp = sh.copyTo(bk);
    cp.setName(name);
    pruneBackupSheets_(bk, prefix, 5);
    return {ss: bk, sheet: cp, external: true};
  } catch (e) {
    var cp2 = sh.copyTo(ss);
    cp2.setName(name);
    cp2.hideSheet();
    pruneBackupSheets_(ss, prefix, 3);
    return {ss: ss, sheet: cp2, external: false};
  }
}
function dropBackup_(b) { try { b.ss.deleteSheet(b.sheet); } catch (e) {} }

// ---------- ४. साठवण-मीटर, कामगिरी, रिकामी जागा कमी करणे (फक्त Super) ----------
function shrinkTarget_(sh) {
  return {rows: Math.max(sh.getLastRow() + GRID_MIN_ROWS, GRID_MIN_ROWS), cols: Math.max(sh.getLastColumn() + GRID_COL_MARGIN, GRID_MIN_COLS_SHRINK)};
}
function doGetSheetSizes(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"अधिकार फक्त Super Master ला आहे."});
    var ss = sgsActiveSs_();
    var total = 0, savable = 0, list = [];
    ss.getSheets().forEach(function(sh) {
      var cells = sh.getMaxRows() * sh.getMaxColumns();
      var hidden = false; try { hidden = sh.isSheetHidden(); } catch (e) {}
      var save = 0;
      if (!hidden) { var t = shrinkTarget_(sh); save = Math.max(0, cells - Math.min(sh.getMaxRows(), t.rows) * Math.min(sh.getMaxColumns(), t.cols)); }
      total += cells; savable += save;
      list.push({name: sh.getName(), rows: sh.getLastRow(), cols: sh.getLastColumn(), cells: cells, hidden: hidden, savable: save});
    });
    list.sort(function(a, b) { return b.cells - a.cells; });

    var perf = [];
    try {
      var agg = JSON.parse(CacheService.getScriptCache().get("perf_agg") || "{}");
      Object.keys(agg).forEach(function(k) { perf.push({action: k, n: agg[k].n, avg: Math.round(agg[k].sum / agg[k].n), max: agg[k].max, slow: agg[k].slow}); });
      perf.sort(function(a, b) { return b.avg - a.avg; });
    } catch (e) {}
    var slowLog = [];
    var pl = ss.getSheetByName("Perf_Log");
    if (pl && pl.getLastRow() > 1) {
      var n = Math.min(pl.getLastRow() - 1, 25);
      slowLog = pl.getRange(pl.getLastRow() - n + 1, 1, n, 3).getValues().reverse().map(function(r) { return {time: r[0], action: r[1], ms: r[2]}; });
    }
    var backup = {configured: false};
    var bid = PropertiesService.getScriptProperties().getProperty("DELETED_BACKUP_ID");
    if (bid) {
      try {
        var bk = sgsOpenById_(bid), counts = {};
        bk.getSheets().forEach(function(sh) { if (sh.getName().indexOf("Deleted_") === 0) counts[sh.getName().slice(8)] = Math.max(0, sh.getLastRow() - 1); });
        backup = {configured: true, url: bk.getUrl(), counts: counts};
      } catch (e) { backup = {configured: true, error: "Backup फाइल उघडता आली नाही"}; }
    }
    return wrap(cb, {status:"ok", total: total, limit: SHEET_CELL_LIMIT, savable: savable, sheetCount: list.length, sheets: list.slice(0, 40), perf: perf, slow: slowLog, backup: backup});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doShrinkSheets(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  if ((d.confirm || "") !== "SHRINK") return {status:"error", message:"खात्रीसाठी SHRINK टाइप करणे आवश्यक आहे."};
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var saved = 0, done = [], failed = [];
    ss.getSheets().forEach(function(sh) {
      try {
        if (sh.isSheetHidden()) return;          // लपवलेल्या (जुन्या डेटाच्या) Sheets ला हात लावत नाही
        var t = shrinkTarget_(sh), before = sh.getMaxRows() * sh.getMaxColumns();
        if (sh.getMaxColumns() > t.cols) sh.deleteColumns(t.cols + 1, sh.getMaxColumns() - t.cols);
        if (sh.getMaxRows() > t.rows) sh.deleteRows(t.rows + 1, sh.getMaxRows() - t.rows);
        var gain = before - sh.getMaxRows() * sh.getMaxColumns();
        if (gain > 0) { saved += gain; done.push(sh.getName()); }
      } catch (e) { failed.push(sh.getName()); }
    });
    return {rowIndex: 0, mode: "updated", count: done.length, ref: "shrink " + saved, extra: {saved: saved, sheets: done, failed: failed}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}


// =====================================================================
// ===== V19.42 — टप्पा ३: वार्षिक Sheets (Fees + FeesSummary, Diary, Transport) =====
// =====================================================================
// शैक्षणिक वर्ष जून–मे: 2026-06-15 → "2026-27"; 2027-03-10 → "2026-27"
function acYearOfDate_(dateStr) {
  var m = ISO_DATE_RE.exec((dateStr || "").toString());
  if (!m) return currentAcYear_();
  var y = parseInt(m[1], 10), mo = parseInt(m[2], 10);
  var start = mo >= 6 ? y : y - 1;
  return start + "-" + String(start + 1).slice(-2);
}
function currentAcYear_() {
  try {
    var v = PropertiesService.getScriptProperties().getProperty("CURRENT_AC_YEAR");
    if (v && /^\d{4}-\d{2}$/.test(v)) return v;
  } catch (e) {}
  return acYearOfDate_(todayStr());
}
function normAcYear_(v) {
  v = (v || "").toString().trim();
  if (/^\d{4}-\d{2}$/.test(v)) return v;
  var m = /^(\d{4})-(\d{4})$/.exec(v);
  return m ? (m[1] + "-" + m[2].slice(2)) : currentAcYear_();
}

function getYearSheet_(base, year, headers, create, textCol) {
  var ss = sgsActiveSs_();
  var name = base + "_" + year;
  var sh = ss.getSheetByName(name);
  if (sh) return sh;
  if (!create) return archiveSheet_(name);   // V19.53: Archive झालेल्या वर्षाची Sheet (फक्त वाचन)
  sh = ss.insertSheet(name);
  trimNewSheet_(sh, headers.length);
  sh.appendRow(headers);
  if (textCol) sh.getRange(1, textCol, 1, 1).setNumberFormat("@");
  sh.setFrozenRows(1);
  return sh;
}
function listYearSheets_(base) {
  var re = new RegExp("^" + base + "_\\d{4}-\\d{2}$");
  var list = sgsActiveSs_().getSheets().filter(function(sh) { return re.test(sh.getName()); });
  list.sort(function(a, b) { return a.getName() < b.getName() ? 1 : (a.getName() > b.getName() ? -1 : 0); });   // नवीन वर्ष आधी
  return list;
}

// एका स्तंभातील मूल्य (उदा. RegNo) असलेल्या ओळींचे क्रमांक — TextFinder ने (मोठी Sheet वाचल्याशिवाय); न चालल्यास स्तंभ वाचतो
function findRowsByValue_(sh, col, key) {
  key = (key || "").toString().trim();
  if (!key || !sh || sh.getLastRow() < 2) return [];
  var n = sh.getLastRow() - 1;
  try {
    var found = sh.getRange(2, col, n, 1).createTextFinder(key).matchEntireCell(true).findAll();
    return found.map(function(r) { return r.getRow(); }).sort(function(a, b) { return a - b; });
  } catch (e) {
    var vals = sh.getRange(2, col, n, 1).getValues(), out = [], lk = key.toLowerCase();
    for (var i = 0; i < vals.length; i++) if ((vals[i][0] || "").toString().trim().toLowerCase() === lk) out.push(i + 2);
    return out;
  }
}
function readRowsAt_(sh, rows, ncols) {
  if (!rows.length) return [];
  if (rows.length <= 25) return rows.map(function(r) { return sh.getRange(r, 1, 1, ncols).getValues()[0]; });
  var lo = rows[0], hi = rows[rows.length - 1];
  var block = sh.getRange(lo, 1, hi - lo + 1, ncols).getValues();
  return rows.map(function(r) { return block[r - lo]; });
}

// ---------- जुन्या एकाच Sheet चे वार्षिक Sheets मध्ये एकदाचे स्थलांतर ----------
// जुनी Sheet रिकामी असेल तर काढली जाते; नोंदी असतील तर "<नाव>_OLD_<वेळ>" नावाने लपवली जाते (काहीही हरवत नाही). Lock स्वतः घेतो — दुसऱ्या Lock आत बोलावू नये.
function migrateLegacyToYearly_(spec) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty(spec.flag) === "1") return;
  var lock = LockService.getScriptLock();
  lockWaitTimed_(lock, 30000);
  try {
    if (props.getProperty(spec.flag) === "1") return;
    var ss = sgsActiveSs_();
    var old = ss.getSheetByName(spec.legacy);
    if (old) {
      var n = old.getLastRow() - 1;
      if (n > 0) {
        var groups = {};
        old.getRange(2, 1, n, spec.ncols).getValues().forEach(function(r) {
          if (!r.some(function(v) { return v !== "" && v !== null; })) return;
          var y = spec.yearOf(r);
          (groups[y] = groups[y] || []).push(r);
        });
        Object.keys(groups).forEach(function(y) {
          var sh = spec.target(y), rows = groups[y];
          ensureRows_(sh, sh.getLastRow() + rows.length);
          sh.getRange(sh.getLastRow() + 1, 1, rows.length, spec.ncols).setValues(rows);
        });
        if (spec.after) spec.after(Object.keys(groups));
        old.setName(spec.legacy + "_OLD_" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm"));
        try { old.hideSheet(); } catch (e) {}
      } else {
        try { if (ss.getSheets().length > 1) ss.deleteSheet(old); } catch (e) {}
      }
    }
    props.setProperty(spec.flag, "1");
  } finally {
    lock.releaseLock();
  }
}

// ---------- Fees ----------
var FEES_SUMMARY_HEADERS = ["RegNo","StudentId","FullName","Class","Division","AcYear","FeePaid","LastPaidAt","LastAmount","Installments","UpdatedBy","OpeningDue","LastReceiptNo"];
function feesEventSheet_(year, create) { return getYearSheet_("Fees", year, FEES_HEADERS, create); }
function feesSummarySheet_(year, create) { return getYearSheet_("FeesSummary", year, FEES_SUMMARY_HEADERS, create); }
function feesEnsureMigrated_() {
  migrateLegacyToYearly_({legacy: "Fees", flag: "FEES_YEARLY_MIGRATED", ncols: 11,
    yearOf: function(r) { return normAcYear_(r[6]); },
    target: function(y) { return feesEventSheet_(y, true); },
    after: function(years) { years.forEach(rebuildFeesSummary_); }});
}
// सारांश Sheet मिळवा; ती नसेल पण जमा-नोंदी असतील तर त्यावरून आपोआप पुन्हा बांधा
function feesSummaryEnsure_(year) {
  var sh = sgsActiveSs_().getSheetByName("FeesSummary_" + year);
  if (sh) return sh;
  var ev = feesEventSheet_(year, false);
  if (ev && ev.getLastRow() > 1) { rebuildFeesSummary_(year); return sgsActiveSs_().getSheetByName("FeesSummary_" + year); }
  return null;
}
function feesSummaryRows_(year) {
  var ckey = "fees_sum_" + year + "_" + feesCacheVer_();
  var hit = cacheGetBig_(ckey);
  if (hit && Array.isArray(hit)) return hit;
  var sh = feesSummaryEnsure_(year);
  if (!sh || sh.getLastRow() < 2) return [];
  var cols = Math.min(13, Math.max(12, sh.getLastColumn()));
  ensureCols_(sh, 12);
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  cachePutBig_(ckey, rows, 900);
  return rows;
}
function rebuildFeesSummary_(year) {
  var ev = feesEventSheet_(year, false);
  var sum = feesSummarySheet_(year, true);
  var latest = {}, order = [];
  if (ev && ev.getLastRow() > 1) {
    var evCols = Math.min(13, Math.max(11, ev.getLastColumn()));
    ev.getRange(2, 1, ev.getLastRow() - 1, evCols).getValues().forEach(function(r) {
      var rg = (r[1] || "").toString().trim().toLowerCase();
      if (!rg) return;
      var e = latest[rg];
      if (!e) { e = latest[rg] = {n: 0, prev: 0, opening: 0, rcpt: ""}; order.push(rg); }
      if ((r[10] || "").toString() === "OPENING") {        // वर्ष-बदलातील मागील वर्षाची बाकी (जमा नाही)
        e.opening += parseFloat(r[9]) || 0;
        if (!e.row) e.row = r;
        return;
      }
      var paid = parseFloat(r[8]) || 0;
      e.row = r; e.n++; e.last = paid - e.prev; e.prev = paid;
      if (evCols >= 12 && r[11]) e.rcpt = String(r[11]).trim();
    });
  }
  var out = order.map(function(rg) {
    var e = latest[rg], r = e.row;
    return [r[1], r[2], r[3], r[4], r[5], year, e.prev, e.n ? r[0] : "", e.last || 0, e.n, e.n ? r[10] : "OPENING", e.opening || 0, e.rcpt || ""];
  });
  ensureCols_(sum, 13);
  try {
    if (!sum.getRange(1, 12).getValue()) sum.getRange(1, 12).setValue("OpeningDue");
    if (!sum.getRange(1, 13).getValue()) sum.getRange(1, 13).setValue("LastReceiptNo");
  } catch (eh) {}
  if (sum.getLastRow() > 1) sum.getRange(2, 1, sum.getLastRow() - 1, 13).clearContent();
  if (out.length) { ensureRows_(sum, 1 + out.length); sum.getRange(2, 1, out.length, 13).setValues(out); }
  invalidateFeesCache_();
  return out.length;
}
// Super Admin: सारांश चुकीचा वाटल्यास जमा-नोंदींवरून पुन्हा बांधा (जमा-नोंदी हीच मूळ माहिती आहे)
function doRebuildFeesSummary(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  var year = normAcYear_(d.year);
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    feesEnsureMigrated_();
    lockWaitTimed_(lock, 30000); locked = true;
    var n = rebuildFeesSummary_(year);
    return {rowIndex: 0, mode: "updated", count: n, ref: "feesSummary " + year, extra: {year: year, students: n}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ---------- Diary / Transport ----------
function diarySheet_(year, create) { return getYearSheet_("Diary", year, DIARY_HEADERS, create, 2); }
function diaryEnsureMigrated_() {
  migrateLegacyToYearly_({legacy: "DiaryRemarks", flag: "DIARY_YEARLY_MIGRATED", ncols: 10,
    yearOf: function(r) { return acYearOfDate_(fmt(r[1])); },
    target: function(y) { return diarySheet_(y, true); }});
}
function transportEnsureMigrated_() {
  migrateLegacyToYearly_({legacy: "StudentTransport", flag: "TRANSPORT_YEARLY_MIGRATED", ncols: 10,
    yearOf: function() { return currentAcYear_(); },
    target: function(y) { return getYearSheet_("Transport", y, TRANSPORT_HEADERS, true); }});
}


// =====================================================================
// ===== V19.43 — टप्पा ४: हजेरी (AttMarks, Cache, वर्गनिहाय सारांश) =====
// =====================================================================
function phoneDigits_(v) {
  if (v === null || v === undefined) return "";
  return (typeof v === "number" ? String(Math.round(v)) : v.toString()).replace(/[^0-9]/g, "");
}

// हजेरीची "आवृत्ती" — प्रत्येक हजेरी Save वर बदलते; ती Cache keys मध्ये असल्याने जुना Cache आपोआप निरुपयोगी होतो
function attVer_() {
  try {
    var c = CacheService.getScriptCache(), v = c.get("att_ver");
    if (!v) { v = String(Date.now()); c.put("att_ver", v, 21600); }
    return v;
  } catch (e) { return "0"; }
}
function attBump_() { try { CacheService.getScriptCache().put("att_ver", String(Date.now()), 21600); } catch (e) {} }

// ---- AttMarks_YYYY_MM: प्रत्येक वर्ग-तुकडीची प्रत्येक दिवसाची हजेरी-Save ची एक ओळ (विद्यार्थी, गैरहजर, हजर, कोणी, केव्हा) ----
var ATT_MARKS_HEADERS = ["Date","Class","Division","Total","Absent","Present","MarkedBy","SavedAt"];
function attMarksSheet_(date, create) {
  var m = ISO_DATE_RE.exec((date || "").toString());
  if (!m) return null;
  var ss = sgsActiveSs_(), name = "AttMarks_" + m[1] + "_" + m[2];
  var sh = ss.getSheetByName(name);
  if (sh) return sh;
  if (!create) return monthlyArchSheet_(name);   // V19.53 + V19.72: Monthly Archive किंवा Year Archive
  var archMarks = monthlyArchSheet_(name);
  if (archMarks) return archMarks;
  sh = ss.insertSheet(name);
  trimNewSheet_(sh, ATT_MARKS_HEADERS.length);
  sh.appendRow(ATT_MARKS_HEADERS);
  sh.getRange("A:A").setNumberFormat("@");
  sh.setFrozenRows(1);
  return sh;
}
function attMarksRowsForDate_(date) {            // null = त्या महिन्याची AttMarks Sheet अस्तित्वातच नाही
  var sh = attMarksSheet_(date, false);
  if (!sh) return null;
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().filter(function(r) { return fmt(r[0]) === date; });
}
function attMarksMonthRows_(monthKey) {          // monthKey = "YYYY_MM"
  var sh = sgsActiveSs_().getSheetByName("AttMarks_" + monthKey) || monthlyArchSheet_("AttMarks_" + monthKey);   // V19.53 + V19.72
  if (!sh) return null;
  return sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
}
function attMarksUpsert_(date, iyatta, tukdi, absentCount, by) {
  var sh = attMarksSheet_(date, true);
  var total = getRosterCached_(iyatta, tukdi, false).data.length;
  var last = sh.getLastRow(), rowIx = 0;
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, 3).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (fmt(vals[i][0]) === date && (vals[i][1] || "").toString().trim() === iyatta && (vals[i][2] || "").toString().trim() === tukdi) { rowIx = i + 2; break; }
    }
  }
  var row = [date, iyatta, tukdi, total, absentCount, Math.max(0, total - absentCount), by || "", new Date().toLocaleString("en-IN")];
  if (rowIx) sh.getRange(rowIx, 1, 1, 8).setValues([row]); else sh.appendRow(row);
  attBump_();
}

// एका तारखेच्या सर्व गैरहजर नोंदी — महिन्याची मोठी Sheet पूर्ण न वाचता (TextFinder). जुनी "DailyAttendance" Sheet असल्यास ती पूर्ण वाचतो.
function readAttendanceDateRows_(date) {
  var out = [];
  attSheetsForRead_(date, date).forEach(function(sh) {
    if (sh.getName() === ATT_LEGACY_SHEET) {
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().forEach(function(r) { if (fmt(r[1]) === date) out.push(r); });
    } else {
      out = out.concat(readRowsAt_(sh, findRowsByValue_(sh, 2, date), 9));
    }
  });
  return out;
}

// ---- Master/Super: सर्व वर्गांचा महिन्याचा उपस्थिती सारांश (फक्त AttMarks वाचतो) ----
function doGetAttendanceOverview(p, cb) {
  try {
    if (!isMasterOrClerk_(p.requesterRole)) return wrap(cb, {status:"error", message:"हे पाहण्याचा अधिकार Super Master / Master / लिपिक यांना आहे."});
    var month = (p.month || todayStr().slice(0, 7)).toString().trim();
    if (!/^\d{4}-\d{2}$/.test(month)) return wrap(cb, {status:"error", message:"महिना YYYY-MM स्वरूपात हवा."});
    var today = todayStr();
    var ckey = "attov2_" + month + "_" + today + "_" + attVer_() + "_" + rosterVer_();
    var hit = cacheGetBig_(ckey);
    if (hit) { hit.cached = true; return wrap(cb, hit); }

    var students = {};
    var rosterAll = getRosterCached_("", "", false).data;
    rosterAll.forEach(function(st) {
      var k = (st.iyatta || "").toString().trim() + "|" + (st.tukdi || "").toString().trim();
      if (!st.iyatta) return;
      students[k] = (students[k] || 0) + 1;
    });
    var agg = {}, todayMark = {};
    var rows = attMarksMonthRows_(month.replace("-", "_"));
    (rows || []).forEach(function(m) {
      var d = fmt(m[0]);
      var k = (m[1] || "").toString().trim() + "|" + (m[2] || "").toString().trim();
      var a = agg[k] || (agg[k] = {days: {}, total: 0, absent: 0, last: ""});
      a.days[d] = true;
      a.total += parseInt(m[3], 10) || 0;
      a.absent += parseInt(m[4], 10) || 0;
      if (d > a.last) a.last = d;
      if (d === today) todayMark[k] = {absent: parseInt(m[4], 10) || 0};
    });
    var shortageByClass = {};
    try {
      var absCountByReg = {};
      var fromM = month + "-01", toM = month + "-31";
      readAttendanceRows_(fromM, toM).forEach(function(r) {
        var d0 = fmt(r[1]);
        if (d0 < fromM || d0 > toM) return;
        var rg = (r[4] || "").toString().trim().toLowerCase();
        var k = (r[2] || "").toString().trim() + "|" + (r[3] || "").toString().trim();
        if (!rg) return;
        if (!agg[k]) agg[k] = {days: {}, total: 0, absent: 0, last: ""};
        agg[k].days[d0] = true;
        absCountByReg[rg + "|" + k] = (absCountByReg[rg + "|" + k] || 0) + 1;
      });
      rosterAll.forEach(function(st) {
        var k = (st.iyatta || "").toString().trim() + "|" + (st.tukdi || "").toString().trim();
        var a = agg[k];
        var wd = a ? Object.keys(a.days).length : 0;
        if (wd < 3) return;
        var rg = (st.regNo || "").toString().trim().toLowerCase();
        var abs = absCountByReg[rg + "|" + k] || 0;
        var pct = ((wd - abs) * 100.0) / wd;
        if (pct < 75.0) shortageByClass[k] = (shortageByClass[k] || 0) + 1;
      });
    } catch (eShOv) {}

    var out = Object.keys(students).map(function(k) {
      var parts = k.split("|"), a = agg[k];
      return {iyatta: parts[0], tukdi: parts[1], students: students[k],
        days: a ? Object.keys(a.days).length : 0,
        avgPct: (a && a.total) ? Math.round((a.total - a.absent) * 1000 / a.total) / 10 : null,
        absentDays: a ? a.absent : 0, lastDate: a ? a.last : "",
        shortageCount: shortageByClass[k] || 0,
        todayMarked: !!todayMark[k], todayAbsent: todayMark[k] ? todayMark[k].absent : null};
    });
    out.sort(function(a, b) { return classSortKey_(a.iyatta) - classSortKey_(b.iyatta) || (a.tukdi < b.tukdi ? -1 : (a.tukdi > b.tukdi ? 1 : 0)); });
    var res = {status:"ok", month: month, rows: out, hasMarks: rows !== null && rows.length > 0};
    if (archivedFlagMonth_(month)) res.archived = true;   // V19.53
    cachePutBig_(ckey, res, 300);
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}


// =====================================================================
// ===== V19.44 — टप्पा ५: शैक्षणिक वर्ष बदल व Archive =====
// =====================================================================
// क्रम: (१) 10th Pass-out Archive (२) वर्ग-बढती (३) "नवे वर्ष सुरू करा" (४) तपासणी (५) "जुने वर्ष Archive करा"
function acYearStart_(y) { return parseInt((y || "").toString().slice(0, 4), 10) || 0; }
function nextAcYear_(y) { var s = acYearStart_(y) + 1; return s + "-" + String(s + 1).slice(-2); }
// कॅलेंडरनुसार नवे शैक्षणिक वर्ष सुरू होऊन (१५ जूननंतर) "चालू वर्ष" अजून जुनेच असेल तर true
function needsRollover_() {
  var cur = currentAcYear_(), calc = acYearOfDate_(todayStr());
  if (acYearStart_(calc) <= acYearStart_(cur)) return false;
  return todayStr() >= (acYearStart_(calc) + "-06-15");
}
function archivedYears_() {
  var v = PropertiesService.getScriptProperties().getProperty("ARCHIVED_YEARS") || "";
  return v ? v.split(",").filter(function(x) { return /^\d{4}-\d{2}$/.test(x); }) : [];
}
function getArchiveSS_(year, create) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("ARCHIVE_ID_" + year);
  if (id) { try { return sgsOpenById_(id); } catch (e) {} }
  if (!create) return null;
  var ss2 = SpreadsheetApp.create("SGS_Archive_" + year);
  try { DriveApp.getFileById(ss2.getId()).moveTo(getDataFolder_()); } catch (e2) {}
  props.setProperty("ARCHIVE_ID_" + year, ss2.getId());
  try { props.setProperty("ARCHIVE_URL_" + year, ss2.getUrl()); } catch (e3) {}
  return ss2;
}
// चालू फाइलमध्ये नसेल तर त्या वर्षाच्या Archive फाइलमधून
function findYearSheet_(base, year) {
  var sh = getYearSheet_(base, year, null, false);
  if (sh) return sh;
  var ar = getArchiveSS_(year, false);
  return ar ? ar.getSheetByName(base + "_" + year) : null;
}

// =====================================================================
// ===== V19.53 — Archive झालेल्या वर्षांची माहिती अॅपमध्ये फक्त पाहणे =====
// • वाचन-मार्गात: चालू फाइलमध्ये Sheet नसेल आणि ती Archive झालेल्या वर्षाची असेल तर त्या वर्षाच्या SGS_Archive_<वर्ष> फाइलमधून वाचतो.
// • लेखन-मार्गात: Archive झालेल्या वर्षात/तारखेत कोणतीही नोंद/बदल/मिटवणे नाकारले जाते (नाहीतर मुख्य फाइलमध्ये अर्धवट दुबार Sheet बनेल).
// • प्रतिसादात फक्त Archive असल्यास "archived: true" (क्लायंट "📦 Archive — फक्त पाहणे" दाखवतो); इतर वेळी प्रतिसाद पूर्वीसारखाच.
// =====================================================================
var _archMemo = {};
function isArchivedYear_(y) { return !!y && archivedYears_().indexOf(String(y)) !== -1; }
function archiveSS_(year) {
  if (_archMemo[year]) return _archMemo[year];
  var ar = null;
  try { ar = getArchiveSS_(year, false); } catch (e) { ar = null; }
  if (ar) _archMemo[year] = ar;
  return ar;
}
function archiveSheet_(name) {
  var y = sheetYearOf_(name);
  if (!y || !isArchivedYear_(y)) return null;
  var ar = archiveSS_(y);
  return ar ? ar.getSheetByName(name) : null;
}
function archivedFlagYear_(y) { return isArchivedYear_((y || "").toString().trim()); }
function archivedFlagDate_(d) { d = (d || "").toString().trim(); return /^\d{4}-\d{2}-\d{2}$/.test(d) && isArchivedYear_(acYearOfDate_(d)); }
function archivedFlagMonth_(m) { m = (m || "").toString().trim(); return /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && isArchivedYear_(acYearOfDate_(m + "-15")); }
function archivedMsg_(y) { return "📦 " + y + " ची माहिती Archive झाली आहे — ती फक्त पाहता येते, बदलता येत नाही."; }
// लेखनापूर्वी: वर्ष (YYYY-YY) किंवा तारीख (YYYY-MM-DD) Archive झालेल्या वर्षाची असल्यास त्रुटी-संदेश, नाहीतर ""
function archivedWriteError_(v) {
  v = (v || "").toString().trim();
  var y = "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) y = acYearOfDate_(v);
  else if (/^\d{4}-\d{2}$/.test(v)) y = v;
  return (y && isArchivedYear_(y)) ? archivedMsg_(y) : "";
}
// दिलेल्या तारीख-मर्यादेच्या Archive झालेल्या वर्षांतील महिन्यांच्या हजेरी Sheets (फक्त वाचनासाठी; मर्यादा न दिल्यास कधीही नाही — पूर्ण स्कॅन टाळण्यासाठी)
function attArchiveSheets_(fromDate, toDate, skipNames) {
  var fromKey = ISO_DATE_RE.test(fromDate || "") ? fromDate.slice(0, 7).replace("-", "_") : "";
  var toKey = ISO_DATE_RE.test(toDate || "") ? toDate.slice(0, 7).replace("-", "_") : "";
  var out = [], seen = {};
  if (skipNames) Object.keys(skipNames).forEach(function(k) { seen[k] = true; });
  if (!fromKey && !toKey) return out;
  var yrSet = {};
  if (fromDate && ISO_DATE_RE.test(fromDate)) yrSet[acYearOfDate_(fromDate)] = true;
  if (toDate && ISO_DATE_RE.test(toDate)) yrSet[acYearOfDate_(toDate)] = true;
  yrSet[currentAcYear_()] = true;
  Object.keys(yrSet).forEach(function(y) {
    var mAr = monthlyArchSS_(y, false);
    if (!mAr) return;
    mAr.getSheets().forEach(function(sh) {
      var m = ATT_SHEET_RE.exec(sh.getName());
      if (!m) return;
      var k = m[1] + "_" + m[2];
      if ((fromKey && k < fromKey) || (toKey && k > toKey)) return;
      if (seen[sh.getName()]) return;
      seen[sh.getName()] = true;
      out.push(sh);
    });
  });
  archivedYears_().forEach(function(y) {
    var ys = acYearStart_(y), yFrom = ys + "_06", yTo = (ys + 1) + "_05";
    if (fromKey && yTo < fromKey) return;
    if (toKey && yFrom > toKey) return;
    var ar = archiveSS_(y);
    if (!ar) return;
    ar.getSheets().forEach(function(sh) {
      var m = ATT_SHEET_RE.exec(sh.getName());
      if (!m) return;
      var k = m[1] + "_" + m[2];
      if (k < yFrom || k > yTo || (fromKey && k < fromKey) || (toKey && k > toKey)) return;
      if (seen[sh.getName()]) return;
      seen[sh.getName()] = true;
      out.push(sh);
    });
  });
  return out;
}
function attSheetsForRead_(fromDate, toDate) {
  var main = attMonthSheets_(fromDate, toDate), names = {};
  main.forEach(function(sh) { names[sh.getName()] = true; });
  return main.concat(attArchiveSheets_(fromDate, toDate, names));
}

// एका शैक्षणिक वर्षाच्या (जून–मे) सर्व Sheets: वार्षिक + महिनावार हजेरी + AttMarks + आठवडानिहाय घरी-जाणारे
function sheetsOfYear_(ss, year) {
  var y = acYearStart_(year), from = y + "-06", to = (y + 1) + "-05";
  var out = [];
  ss.getSheets().forEach(function(sh) {
    var n = sh.getName(), m;
    if (n === "Fees_" + year || n === "FeesSummary_" + year || n === "Diary_" + year || n === "Transport_" + year || n === "Scholarship_" + year || n === "Att_Summary_" + year) { out.push(sh); return; }
    if ((m = /^(Attendance|AttMarks|Log|Usage)_(\d{4})_(\d{2})$/.exec(n))) { var k = m[2] + "-" + m[3]; if (k >= from && k <= to) out.push(sh); return; }
    if ((m = /^EL_(\d{4}-\d{2}-\d{2})$/.exec(n))) { if (m[1] >= y + "-06-01" && m[1] <= (y + 1) + "-05-31") out.push(sh); }
  });
  return out;
}
function sheetYearOf_(name) {
  var m;
  if ((m = /^(?:Fees|FeesSummary|Diary|Transport|Scholarship|Att_Summary)_(\d{4}-\d{2})$/.exec(name))) return m[1];
  if ((m = /^(?:Attendance|AttMarks|Log|Usage|StudentAudit|PerfLog|ClientErrors)_(\d{4})_(\d{2})$/.exec(name))) return acYearOfDate_(m[1] + "-" + m[2] + "-15");
  if ((m = /^EL_(\d{4}-\d{2}-\d{2})$/.exec(name))) return acYearOfDate_(m[1]);
  return "";
}

// मागील वर्षाची बाकी = (सुरुवातीची बाकी + एकूण फी − जमा), फक्त सध्या Students मध्ये असलेल्या विद्यार्थ्यांसाठी
function computeCarryDues_(prevYear, optRosterOrUncached) {
  var total = getTotalFeePerStudent(), map = {}, concMap = getFeeConcessionsMap_(prevYear);
  feesSummaryRows_(prevYear).forEach(function(r) {
    var rg = (r[0] || "").toString().trim().toLowerCase();
    if (rg) map[rg] = {paid: parseFloat(r[6]) || 0, opening: parseFloat(r[11]) || 0};
  });
  var rosterList = Array.isArray(optRosterOrUncached)
    ? optRosterOrUncached
    : (getRosterCached_("", "", optRosterOrUncached === true).data || []);
  var list = [], sum = 0;
  rosterList.forEach(function(st) {
    var rg = (st.regNo || "").toString().trim().toLowerCase();
    if (!rg) return;
    var m = map[rg] || {paid: 0, opening: 0};
    var clsTotal = getTotalFeeForClass_(st.iyatta);
    var concAmt = concMap[rg] ? (parseFloat(concMap[rg].amount) || 0) : 0;
    var netTotal = Math.max(0, clsTotal - concAmt);
    var due = Math.max(0, m.opening + netTotal - m.paid);
    if (due > 0) { list.push({regNo: st.regNo, studentId: st.studentId || "", fullName: st.fullName || "", iyatta: st.iyatta, tukdi: st.tukdi, due: due}); sum += due; }
  });
  return {list: list, total: sum, feePerStudent: total};
}

function doGetYearStatus(p, cb) {
  try {
    if (p.requesterRole !== "super") return wrap(cb, {status:"error", message:"अधिकार फक्त Super Master ला आहे."});
    var ss = sgsActiveSs_();
    var cur = currentAcYear_();
    var rosterList = getRosterCached_("", "", false).data || [];
    var byYear = {};
    rosterList.forEach(function(st) { var y = (st.acYear || "").toString().trim() || "—"; byYear[y] = (byYear[y] || 0) + 1; });
    var years = {};
    ss.getSheets().forEach(function(sh) {
      var y = sheetYearOf_(sh.getName());
      if (!y) return;
      var o = years[y] || (years[y] = {year: y, sheets: [], cells: 0});
      o.sheets.push({name: sh.getName(), rows: sh.getLastRow(), cells: sh.getMaxRows() * sh.getMaxColumns()});
      o.cells += sh.getMaxRows() * sh.getMaxColumns();
    });
    var props = PropertiesService.getScriptProperties();
    var archives = archivedYears_().map(function(y) { return {year: y, url: props.getProperty("ARCHIVE_URL_" + y) || ""}; });
    var dues = computeCarryDues_(cur, rosterList);
    return wrap(cb, {status:"ok", current: cur, suggested: nextAcYear_(cur), calendarYear: acYearOfDate_(todayStr()), needsRollover: needsRollover_(),
      studentsByYear: byYear, dues: {count: dues.list.length, total: dues.total, feePerStudent: dues.feePerStudent},
      years: Object.keys(years).sort().reverse().map(function(k) { return years[k]; }), archives: archives});
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doStartNewYear(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  if ((d.confirm || "") !== "NEWYEAR") return {status:"error", message:"खात्रीसाठी NEWYEAR टाइप करणे आवश्यक आहे."};
  var newYear = (d.newYear || "").toString().trim();
  if (!/^\d{4}-\d{2}$/.test(newYear)) return {status:"error", message:"नवे वर्ष 2027-28 या स्वरूपात टाका."};
  var prev = currentAcYear_();
  if (acYearStart_(newYear) <= acYearStart_(prev)) return {status:"error", message:"नवे वर्ष चालू वर्षापेक्षा (" + prev + ") पुढचे हवे."};
  if (acYearStart_(newYear) > acYearStart_(prev) + 1) return {status:"error", message:"एकावेळी फक्त पुढचेच वर्ष (" + nextAcYear_(prev) + ") सुरू करता येते."};
  var bkErr = backupStaleErr_(d); if (bkErr) return {status:"error", code:"backup_stale", message: bkErr};   // V19.57
  var carry = (d.carry || "1") !== "0";
  feesEnsureMigrated_(); diaryEnsureMigrated_(); transportEnsureMigrated_();
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var dues = carry ? computeCarryDues_(prev, true) : {list: [], total: 0, feePerStudent: getTotalFeePerStudent()};
    var ev = feesEventSheet_(newYear, true);
    feesSummarySheet_(newYear, true);
    diarySheet_(newYear, true);
    transportSheetForWrite_(newYear);                         // मागील वर्षाची प्रवास-नोंदींची प्रत
    var existing = {};
    if (ev.getLastRow() > 1) ev.getRange(2, 1, ev.getLastRow() - 1, 11).getValues().forEach(function(r) { if ((r[10] || "").toString() === "OPENING") existing[(r[1] || "").toString().trim().toLowerCase()] = true; });
    var ts = new Date().toLocaleString("en-IN");
    var rows = dues.list.filter(function(x) { return !existing[(x.regNo || "").toString().trim().toLowerCase()]; })
      .map(function(x) { return [ts, x.regNo, x.studentId, x.fullName, x.iyatta, x.tukdi, newYear, dues.feePerStudent, 0, x.due, "OPENING"]; });
    if (rows.length) { ensureRows_(ev, ev.getLastRow() + rows.length); ev.getRange(ev.getLastRow() + 1, 1, rows.length, 11).setValues(rows); }
    rebuildFeesSummary_(newYear);
    PropertiesService.getScriptProperties().setProperty("CURRENT_AC_YEAR", newYear);
    invalidateRosterCache_(); attBump_();
    return {rowIndex: 0, mode: "updated", count: rows.length, ref: "newYear " + prev + " → " + newYear,
      extra: {prev: prev, newYear: newYear, carried: rows.length, carriedTotal: dues.total}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doArchiveYear(d) {
  if (d.requesterRole !== "super") return {status:"error", message:"अधिकार फक्त Super Master ला आहे."};
  if ((d.confirm || "") !== "ARCHIVEYEAR") return {status:"error", message:"खात्रीसाठी ARCHIVEYEAR टाइप करणे आवश्यक आहे."};
  var year = (d.year || "").toString().trim();
  if (!/^\d{4}-\d{2}$/.test(year)) return {status:"error", message:"वर्ष 2026-27 या स्वरूपात टाका."};
  var cur = currentAcYear_();
  if (acYearStart_(year) >= acYearStart_(cur)) return {status:"error", message:"चालू (" + cur + ") किंवा पुढचे वर्ष Archive करता येत नाही."};
  var bkErr = backupStaleErr_(d); if (bkErr) return {status:"error", code:"backup_stale", message: bkErr};   // V19.57
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var list = sheetsOfYear_(ss, year);
    if (!list.length) return {status:"error", message:year + " ची Archive करण्यासारखी कोणतीही Sheet मुख्य फाइलमध्ये नाही."};
    var ar = getArchiveSS_(year, true);
    var moved = [], skipped = [], failed = [], freed = 0;
    list.forEach(function(sh) {
      var name = sh.getName();
      try {
        // प्रवासाची Sheet तेव्हाच हलवा जेव्हा चालू वर्षाची प्रत मुख्य फाइलमध्ये आहे (नाहीतर वाचन अडेल)
        if (name === "Transport_" + year && !ss.getSheetByName("Transport_" + cur)) { skipped.push(name + " (चालू वर्षाची Transport Sheet अजून नाही)"); return; }
        var target = ar.getSheetByName(name);
        if (target && target.getLastRow() !== sh.getLastRow()) { ar.deleteSheet(target); target = null; }   // अर्धवट आधीची प्रत — पुन्हा करा
        if (!target) {
          var cp = sh.copyTo(ar);
          cp.setName(name);
          if (cp.getLastRow() !== sh.getLastRow()) { ar.deleteSheet(cp); failed.push(name); return; }   // पडताळणी अयशस्वी — मूळ Sheet तशीच
        }
        freed += sh.getMaxRows() * sh.getMaxColumns();
        ss.deleteSheet(sh);
        moved.push(name);
      } catch (e1) { failed.push(name); }
    });
    try { var def = ar.getSheetByName("Sheet1"); if (def && ar.getSheets().length > 1) ar.deleteSheet(def); } catch (e2) {}
    if (moved.length) {
      var yrs = archivedYears_();
      if (yrs.indexOf(year) === -1) { yrs.push(year); yrs.sort(); PropertiesService.getScriptProperties().setProperty("ARCHIVED_YEARS", yrs.join(",")); }
      archCacheBump_();   // V19.57: Archive वर्षांचे cache केलेले अहवाल/इतिहास रद्द
      attBump_(); invalidateRosterCache_();   // V19.53: Archive नंतर जुने (cache केलेले) हजेरी-उत्तर वापरले जाऊ नये — "archived" पट्टी लगेच दिसावी
    }
    return {rowIndex: 0, mode: "updated", count: moved.length, ref: "archiveYear " + year,
      extra: {year: year, moved: moved, skipped: skipped, failed: failed, freedCells: freed, url: ar.getUrl()}};
  } catch (err) {
    return {status:"error", message:err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}


// =====================================================================
// ===== V19.61 — अ-४ वापरकर्त्यांच्या फोनवरील त्रुटींची नोंद (ClientErrors) + अ-६ Audit ची व्याप्ती =====
// =====================================================================
// ---------- अ-६: Audit (विद्यार्थी + Users) ----------
// Audit मधील फोन क्रमांक मास्क केले जात नाहीत (मालकाचा निर्णय, V19.61); आधार फक्त शेवटचे ४ अंक (auditShow_); Password/hash कधीही नोंदवला जात नाही.
var AUDIT_CTX_ = {user: "", role: ""};     // applyAuth_ मधून (Token वरून) — d/p नसलेल्या सहाय्यक फंक्शन्ससाठी
var USER_AUDIT_HEADERS = ["Timestamp", "By", "ByRole", "Username", "Action", "Field", "Old", "New"];
var AUDIT_BULK_CAP = 600;                  // एका कृतीत जास्तीत जास्त इतक्या Audit ओळी; जास्त असल्यास एक सारांश-ओळ
function auditWho_(d) {
  d = d || {};
  return {user: d.auditUser || d.requesterUser || AUDIT_CTX_.user || "", role: d.auditRole || d.requesterRole || AUDIT_CTX_.role || ""};
}
function auditAppendRows_(name, headers, rows) {
  var sh = getOrCreateSheet(name, headers);
  ensureRows_(sh, sh.getLastRow() + rows.length);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
}
// changes: [{reg, field, old, nw}] — field "—" = घटना-ओळ (नेहमी नोंदवली जाते); अन्यथा old == new असल्यास ओळ नाही.
// कधीही अपवाद फेकत नाही — Audit अपयशाने मूळ Save अडत नाही. परत: नोंदवलेल्या ओळी.
function auditApply_(d, action, changes) {
  try {
    if (!changes || !changes.length) return 0;
    var who = auditWho_(d), ts = new Date().toLocaleString("en-IN"), rows = [];
    for (var i = 0; i < changes.length; i++) {
      var c = changes[i] || {}, f = c.field || "—";
      var a = auditNorm_(c.old), b = auditNorm_(c.nw);
      if (f !== "—" && a === b) continue;
      rows.push([ts, who.user, who.role, auditNorm_(c.reg), action, f, auditShow_(f, a), auditShow_(f, b)]);
    }
    if (!rows.length) return 0;
    var total = rows.length;
    if (total > AUDIT_BULK_CAP) {
      rows = rows.slice(0, AUDIT_BULK_CAP);
      rows.push([ts, who.user, who.role, "—", action, "—", "", "एकूण " + total + " बदल; पहिले " + AUDIT_BULK_CAP + " नोंदवले"]);
    }
    auditAppendRows_("Student_Audit", AUDIT_HEADERS, rows);
    return rows.length;
  } catch (e) { return 0; }
}
// Users व्यवस्थापन: Password किंवा hash कधीही नाही — फक्त "Password बदलला" ही घटना
function userAuditApply_(p, action, username, changes) {
  try {
    if (!changes || !changes.length) return 0;
    var who = auditWho_(p), ts = new Date().toLocaleString("en-IN"), rows = [];
    for (var i = 0; i < changes.length; i++) {
      var c = changes[i] || {}, f = c.field || "—";
      if (/pass/i.test(f)) { f = "Password"; c = {field: "Password", old: "", nw: "बदलला"}; }   // मूल्य कधीही साठवू नका
      var a = auditNorm_(c.old), b = auditNorm_(c.nw);
      if (f !== "—" && f !== "Password" && a === b) continue;
      rows.push([ts, who.user, who.role, username || "", action, f, auditShow_(f, a), auditShow_(f, b)]);
    }
    if (!rows.length) return 0;
    auditAppendRows_("User_Audit", USER_AUDIT_HEADERS, rows);
    return rows.length;
  } catch (e) { return 0; }
}
function userChangeList_(oldRow, newRow) {   // [Username, Password, Role, Label, AssignedClass, Mobile] — Password स्तंभ (१) वगळला जातो
  var names = {2: "Role", 3: "Label", 4: "AssignedClass", 5: "Mobile No."}, out = [];
  for (var i = 2; i <= 5; i++) out.push({field: names[i], old: oldRow ? oldRow[i] : "", nw: newRow[i]});
  return out;
}
function doGetUserAudit(p, cb) {
  try {
    var e = authSuperOnly_(p, "User बदलांचा इतिहास"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var sh = sgsActiveSs_().getSheetByName("User_Audit"), out = [];
    if (sh && sh.getLastRow() > 1) {
      var un = (p.username || "").toString().trim().toLowerCase();
      var n = sh.getLastRow() - 1, take = Math.min(n, 2000);
      var rows = sh.getRange(sh.getLastRow() - take + 1, 1, take, USER_AUDIT_HEADERS.length).getValues();
      for (var i = rows.length - 1; i >= 0 && out.length < 300; i--) {
        var r = rows[i];
        if (un && String(r[3]).trim().toLowerCase() !== un) continue;
        out.push({time: auditTimeText_(r[0]), by: r[1], byRole: r[2], username: r[3], action: r[4], field: r[5], oldVal: r[6], newVal: r[7]});
      }
    }
    return wrap(cb, {status: "ok", data: out});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
// Editor मधून (केवळ वाचन): Student_Audit/User_Audit ची वाढ — cells, वर्षनिहाय ओळी; पर्याय निवडण्यासाठी
function auditGrowthReport() {
  var ss = sgsActiveSs_(), out = [];
  ["Student_Audit", "User_Audit", "ClientErrors"].forEach(function(nm) {
    var sh = ss.getSheetByName(nm); if (!sh) { out.push(nm + ": Sheet नाही"); return; }
    var rows = Math.max(sh.getLastRow() - 1, 0), byYear = {};
    if (rows) sh.getRange(2, 1, rows, 1).getValues().forEach(function(r) {
      var m = /(\d{4})/.exec(auditTimeText_(r[0]) + "") ; var y = m ? m[1] : "?"; byYear[y] = (byYear[y] || 0) + 1; });
    out.push(nm + ": " + rows + " ओळी, वाटप केलेले cells = " + (sh.getMaxRows() * sh.getMaxColumns()) + ", वर्षनिहाय " + JSON.stringify(byYear));
  });
  Logger.log(out.join("\n")); return out;
}

// ---------- अ-४: ClientErrors ----------
var CLIENT_ERR_HEADERS = ["Time", "User", "Role", "AppVer", "Page", "UA", "Type", "Message", "Stack", "Count"];
var CLIENT_ERR_MAX_ROWS = 10000;       // यापेक्षा जास्त झाल्यास सर्वात जुन्या ओळी पुसल्या जातात
var CLIENT_ERR_KEEP_DAYS = 90;         // purgeClientErrors() — पर्याय ब (मध्यम)
var CLIENT_ERR_BATCH_MAX = 10;         // एका विनंतीत जास्तीत जास्त नोंदी
var CLIENT_ERR_HOURLY_MAX = 120;       // एका User कडून तासाला जास्तीत जास्त ओळी (धावत्या त्रुटींपासून संरक्षण)
// सर्व्हरवरही पुन्हा scrub (क्लायंट scrub चुकल्यास): ईमेल, ६+ अंकांचे गट (फोन/Reg No/आधार), regNo=… नमुने
function clientErrScrub_(v, maxLen) {
  var t = String(v === null || v === undefined ? "" : v);
  t = t.replace(/[\w.+\-]+@[\w\-]+\.[\w.\-]+/g, "<email>")
       .replace(/\b(regNo|reg_no|studentId|mobile|phone|aadhar|aadhaar|username|password|token)\s*[=:]\s*[^\s&,;"')]+/gi, "$1=<x>")
       .replace(/(?:\d[ \-]?){6,}/g, "<num>");
  return t.length > maxLen ? t.slice(0, maxLen) : t;
}
function clientErrTime_() { return Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss"); }
function doLogClientErrors(p, cb) {
  try {
    if (!p._authed) return wrap(cb, {status: "error", code: "needauth", message: "Token सह Login आवश्यक आहे."});   // "auth" कोड नाही — क्लायंट Logout होऊ नये
    var list = [];
    try { list = JSON.parse(p.errors || "[]"); } catch (eJ) { return wrap(cb, {status: "error", message: "errors वाचता आले नाही."}); }
    if (!Array.isArray(list) || !list.length) return wrap(cb, {status: "ok", saved: 0});
    list = list.slice(0, CLIENT_ERR_BATCH_MAX);
    var user = String(p.requesterUser || ""), role = String(p.requesterRole || "");
    // तासाला दर-मर्यादा (Cache) — मर्यादा ओलांडल्यास शांतपणे सोडून द्या (ok परत; क्लायंटने पुन्हा पाठवू नये)
    var cache = CacheService.getScriptCache(), rk = "cerr_" + user.toLowerCase().slice(0, 40), used = parseInt(cache.get(rk) || "0", 10) || 0;
    if (used >= CLIENT_ERR_HOURLY_MAX) return wrap(cb, {status: "ok", saved: 0, limited: true});
    var rows = [], now = clientErrTime_();
    for (var i = 0; i < list.length && used + rows.length < CLIENT_ERR_HOURLY_MAX; i++) {
      var x = list[i] || {}, cnt = Math.max(1, Math.min(9999, parseInt(x.c, 10) || 1));
      rows.push([now, user, role, clientErrScrub_(x.v, 20), clientErrScrub_(x.pg, 40), clientErrScrub_(x.ua, 60),
                 clientErrScrub_(x.t, 20), clientErrScrub_(x.m, 300), clientErrScrub_(x.s, 500), cnt]);
    }
    if (!rows.length) return wrap(cb, {status: "ok", saved: 0});
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return wrap(cb, {status: "error", code: "busy", message: "सर्व्हर व्यस्त — नंतर पुन्हा."});   // क्लायंट रांगेत ठेवून नंतर पाठवतो
    try {
      auditAppendRows_("ClientErrors", CLIENT_ERR_HEADERS, rows);
      var sh = sgsActiveSs_().getSheetByName("ClientErrors"), over = sh.getLastRow() - 1 - CLIENT_ERR_MAX_ROWS;
      if (over > 0) sh.deleteRows(2, over);
    } finally { lock.releaseLock(); }
    try { cache.put(rk, String(used + rows.length), 3600); } catch (eC) {}
    return wrap(cb, {status: "ok", saved: rows.length});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
function analyzeClientError_(type, message, stack) {
  var s = (String(type || "") + " " + String(message || "") + " " + String(stack || "")).toLowerCase();
  if (/timeout|abort|failed to fetch|network|socket|unknownhost|econnreset|offline|ssl/.test(s)) {
    return { category: "नेटवर्क/टाइमआउट", severity: "med", causeMr: "धीमे इंटरनेट किंवा Apps Script Cold Start मुळे विनंती वेळेत पूर्ण झाली नाही.", fixMr: "Auto-Warm ट्रिगर चालू ठेवा व चांगल्या नेटवर्कवर पुन्हा सिंक करा." };
  }
  if (/lock|trylock|व्यस्त|simultaneous/.test(s)) {
    return { category: "Lock प्रतीक्षा", severity: "high", causeMr: "एकाच वेळी अनेक वापरकर्त्यांनी Save केल्यामुळे Sheet Lock स्पर्धा झाली.", fixMr: "Lock Jitter Retry सक्रिय ठेवा; गर्दीच्या वेळी Bulk कृती टाळा." };
  }
  if (/schema|column|header|typeerror|referenceerror|nullpointer|syntaxerror|unexpected token|json|parse/.test(s)) {
    return { category: "Schema/कोड त्रुटी", severity: "high", causeMr: "Sheet हेडर कॉलम किंवा डेटा रचनेत तफावत.", fixMr: "Admin मधून '१-क्लिक Schema दुरुस्ती' चालवा व अ‍ॅप आवृत्ती V27.00 वर आणा." };
  }
  if (/auth|session|token|forbidden|unauthorized|expired/.test(s)) {
    return { category: "सत्र/अधिकार", severity: "med", causeMr: "लॉगिन Token कालबाह्य झाले किंवा अपुरा Role अधिकार.", fixMr: "पुन्हा लॉगिन करा किंवा वापरकर्त्याचा Role तपासा." };
  }
  if (/quota|9216|limit|properties|memory|outofmemory|storage/.test(s)) {
    return { category: "कोटा/साठवण", severity: "high", causeMr: "Script Properties (9KB) किंवा ब्राउझर/अ‍ॅप कॅशे मर्यादा गाठली.", fixMr: "Admin Diagnostics मधून '१-क्लिक Auto-Fix' चालवा." };
  }
  return { category: "सामान्य त्रुटी", severity: "low", causeMr: "तात्पुरती डिव्हाइस किंवा अ‍ॅप-स्थितीतील त्रुटी.", fixMr: "पेज/अ‍ॅप रीफ्रेश करून पुन्हा प्रयत्न करा." };
}

// फक्त Super — संदेशानुसार गट (Type+Message): एकूण संख्या, किती user, शेवटची वेळ, आवृत्त्या + स्वयंचलित विश्लेषण
function doGetClientErrors(p, cb) {
  try {
    var e = authSuperOnly_(p, "त्रुटी-नोंद"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var sh = sgsActiveSs_().getSheetByName("ClientErrors"), groups = {}, total = 0, rowsRead = 0, allUsers = {};
    if (sh && sh.getLastRow() > 1) {
      var n = sh.getLastRow() - 1, take = Math.min(n, 5000);
      var rows = sh.getRange(sh.getLastRow() - take + 1, 1, take, CLIENT_ERR_HEADERS.length).getValues();
      rowsRead = rows.length;
      rows.forEach(function(r) {
        var key = r[6] + "|" + r[7], g = groups[key];
        var cnt = parseInt(r[9], 10) || 1; total += cnt;
        if (!g) g = groups[key] = {type: String(r[6]), message: String(r[7]), stack: String(r[8]), count: 0, users: {}, first: String(r[0]), last: String(r[0]), vers: {}, pages: {}};
        g.count += cnt; g.users[String(r[1])] = 1; allUsers[String(r[1])] = 1; g.vers[String(r[3])] = 1; if (r[4]) g.pages[String(r[4])] = 1;
        if (String(r[0]) > g.last) g.last = String(r[0]);
        if (String(r[0]) < g.first) g.first = String(r[0]);
      });
    }
    var catCounts = {}, highCount = 0;
    var out = Object.keys(groups).map(function(k) {
      var g = groups[k];
      var an = analyzeClientError_(g.type, g.message, g.stack);
      catCounts[an.category] = (catCounts[an.category] || 0) + g.count;
      if (an.severity === "high") highCount += g.count;
      return {type: g.type, message: g.message, stack: g.stack, count: g.count, users: Object.keys(g.users).length, first: g.first, last: g.last,
              vers: Object.keys(g.vers).join(", "), pages: Object.keys(g.pages).slice(0, 5).join(", "),
              category: an.category, severity: an.severity, causeMr: an.causeMr, fixMr: an.fixMr};
    }).sort(function(a, b) { return a.last < b.last ? 1 : (a.last > b.last ? -1 : 0); }).slice(0, 300);
    var topGroup = out.slice().sort(function(a, b) { return b.count - a.count; })[0] || null;
    var analysis = {
      totalGroups: out.length,
      affectedUsersCount: Object.keys(allUsers).filter(function(u) { return !!u; }).length,
      highCount: highCount,
      categoryCounts: catCounts,
      topIssue: topGroup ? (topGroup.category + " (" + topGroup.count + "×): " + topGroup.message.slice(0, 90)) : "कोणत्याही त्रुटी नाहीत",
      topFix: topGroup ? topGroup.fixMr : "प्रणाली निरोगी आहे"
    };
    return wrap(cb, {status: "ok", data: out, total: total, rowsRead: rowsRead, analysis: analysis});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
// Editor/trigger: ९० दिवसांपेक्षा जुन्या ओळी पुसा (ओळी वेळेनुसार क्रमाने असतात — फक्त सुरुवातीचा भाग पुसतो). परत: पुसलेल्या ओळी.
function purgeClientErrors() {
  var sh = sgsActiveSs_().getSheetByName("ClientErrors");
  if (!sh || sh.getLastRow() < 2) return 0;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return 0;
  try {
    var cutoff = Utilities.formatDate(new Date(Date.now() - CLIENT_ERR_KEEP_DAYS * 86400000), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
    var times = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), k = 0;
    while (k < times.length && String(times[k][0]) < cutoff) k++;
    if (k > 0) sh.deleteRows(2, k);
    Logger.log("purgeClientErrors: " + k + " ओळी पुसल्या"); return k;
  } finally { lock.releaseLock(); }
}
function setupClientErrorPurgeTrigger() {   // Editor मधून एकदा: दर आठवड्याला purge
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === "purgeClientErrors") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("purgeClientErrors").timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
}


// =====================================================================
// ===== V19.62 — अ-७ Backup "restore drill" (फक्त वाचन) + अ-८ वापर-मोजणी / ताण-अंदाज =====
// =====================================================================
// ---------- अ-८: वापर-मोजणी (Usage_YYYY_MM) ----------
// • doGet/doPost भोवती वेळ + यश/त्रुटी; प्रत्येक Lock (waitLock → lockWaitTimed_) ची प्रतीक्षा-वेळ व अपयश.
// • थेट Sheet मध्ये प्रत्येक विनंती लिहीत नाही: CacheService मध्ये तासानुसार counters (usg_<yyyyMMddHH>), तासाला एकदा Usage_YYYY_MM मध्ये flush.
// • नमुना-दर USAGE_SAMPLE_RATE (डीफॉल्ट १०%): न निवडलेल्या सामान्य विनंतीला शून्य अतिरिक्त Cache/Sheet कॉल. त्रुटी व Lock अपयश नेहमी नोंदवतो (दुर्मिळ). सर्व काही try/catch मध्ये — मोजणी चुकली तरी मूळ विनंती चालतेच.
// • Cache वर लिखाण Lock शिवाय (read-modify-write) → समवर्ती विनंत्यांत थोडी संख्या हरवू शकते; म्हणून आकडे "अंदाज" आहेत.
var USAGE_SAMPLE_RATE = 0.1;
var USAGE_CACHE_TTL = 21600;      // CacheService कमाल ६ तास
var USAGE_CTX_ = {st: "", lw: 0, lwN: 0, lwMax: 0, lf: 0};
var USAGE_HEADERS = ["Hour", "Action", "Samples", "EstCount", "AvgMs", "MaxMs", "Errors", "LockWaitAvgMs", "LockWaitMaxMs", "LockFails", "SampleRate"];
// diagTimings चा तुमचा निकाल (2026-11-02, खरी Sheet; २ धाव) — ८ से. पेक्षा धीमी कृती नाही; सर्वात धीमी getYearEndCheck
var USAGE_DIAG_BASELINE = {source: "diagTimings (Editor, खऱ्या Sheet वर, २०२६-११-०२)", maxAction: "getYearEndCheck", maxMs: 4276, over8s: 0, saveAssumedMs: 1500};

function acquireScriptLockWithRetry_(lock, ms, maxAttempts) {
  var totalBudget = Math.max(2000, parseInt(ms, 10) || 15000);
  var attempts = Math.max(2, parseInt(maxAttempts, 10) || 3);
  var start = Date.now();
  var slice = Math.max(1200, Math.floor(totalBudget / attempts));
  for (var i = 0; i < attempts; i++) {
    var remaining = totalBudget - (Date.now() - start);
    if (remaining <= 0) break;
    var tryMs = (i === attempts - 1) ? remaining : Math.min(slice, remaining);
    if (lock.tryLock(tryMs)) return true;
    if (i < attempts - 1 && (Date.now() - start + 250) < totalBudget) {
      Utilities.sleep(80 + Math.floor(Math.random() * 140));
    }
  }
  return false;
}

function lockWaitTimed_(lock, ms) {
  var t = Date.now();
  try {
    if (!acquireScriptLockWithRetry_(lock, ms, 3)) {
      lock.waitLock(1000);
    }
  } catch (e) {
    try {
      USAGE_CTX_.lf++; USAGE_CTX_.lw += Date.now() - t;
      var lc = CacheService.getScriptCache();
      var prevLf = parseInt(lc.get("lock_fail_cnt") || "0", 10) || 0;
      lc.put("lock_fail_cnt", String(prevLf + 1), 21600);
    } catch (e2) {}
    throw e;
  }   // अपयश — मूळ अपवाद तसाच
  try { var w = Date.now() - t; USAGE_CTX_.lw += w; USAGE_CTX_.lwN++; if (w > USAGE_CTX_.lwMax) USAGE_CTX_.lwMax = w; } catch (e3) {}
}
function usageHourKey_(d) { return "usg_" + Utilities.formatDate(d || new Date(), "Asia/Kolkata", "yyyyMMddHH"); }
function usageRecord_(action, ms) {
  try {
    if (!action || action === "ping") return;
    var c = USAGE_CTX_ || {}, err = (c.st === "error") ? 1 : 0, lf = c.lf || 0;
    var sampled = USAGE_SAMPLE_RATE > 0 && Math.random() < USAGE_SAMPLE_RATE;
    if (!sampled && !err && !lf) return;                      // सामान्य न-निवडलेली विनंती: शून्य अतिरिक्त कॉल
    var cache = CacheService.getScriptCache(), key = usageHourKey_();
    var raw = cache.get(key), b = raw ? JSON.parse(raw) : null, isNew = !b;
    if (!b) b = {r: USAGE_SAMPLE_RATE, a: {}};
    var a = b.a[action] || (b.a[action] = [0, 0, 0, 0, 0, 0, 0, 0]);   // n, sumMs, maxMs, err, lwN, lwSum, lwMax, lf
    if (sampled) { a[0]++; a[1] += ms; if (ms > a[2]) a[2] = ms; a[4] += c.lwN || 0; a[5] += c.lw || 0; if ((c.lwMax || 0) > a[6]) a[6] = c.lwMax; }
    a[3] += err; a[7] += lf;
    cache.put(key, JSON.stringify(b), USAGE_CACHE_TTL);
    if (isNew) usageFlushClosed_(key);                        // नवा तास सुरू = मागील तास Sheet मध्ये (तासाला एकदा)
  } catch (e) { /* मोजणी अपयशी झाली तरी मूळ विनंती चालतेच */ }
}
function usageBucketRows_(key, b) {
  var h = key.slice(4), hourText = h.slice(0, 4) + "-" + h.slice(4, 6) + "-" + h.slice(6, 8) + " " + h.slice(8, 10), rate = b.r || 1, rows = [];
  Object.keys(b.a || {}).forEach(function(act) {
    var a = b.a[act], n = a[0], est = n ? Math.round(n / rate) : 0;
    if (!n && !a[3] && !a[7]) return;
    rows.push([hourText, act, n, Math.max(est, a[3]), n ? Math.round(a[1] / n) : 0, a[2], a[3], a[4] ? Math.round(a[5] / a[4]) : 0, a[6], a[7], rate]);
  });
  return rows;
}
// बंद झालेले (चालू तास वगळून) तासांचे buckets → दिवसागणिक एकत्रित सारांश (Usage_YYYY_MM मध्ये ~१५–२०x कमी ओळी)
function usageFlushClosed_(curKey) {
  var cache = CacheService.getScriptCache(), idx = [];
  try { idx = JSON.parse(cache.get("usg_idx") || "[]"); } catch (e0) { idx = []; }
  if (curKey && idx.indexOf(curKey) < 0) idx.push(curKey);
  var closed = idx.filter(function(k) { return k !== curKey; });
  if (!closed.length) { cache.put("usg_idx", JSON.stringify(idx.slice(-30)), USAGE_CACHE_TTL); return 0; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) { cache.put("usg_idx", JSON.stringify(idx.slice(-30)), USAGE_CACHE_TTL); return 0; }
  var written = 0;
  try {
    var byMonthDayAct = {}, done = [];
    closed.forEach(function(k) {
      var raw = cache.get(k); done.push(k); if (!raw) return;
      var b = JSON.parse(raw), rows = usageBucketRows_(k, b); if (!rows.length) return;
      var m = k.slice(4, 8) + "_" + k.slice(6, 8);
      m = k.slice(4, 8) + "_" + k.slice(8, 10);
      rows.forEach(function(r) {
        var dayKey = String(r[0]).slice(0, 10) + " 12";
        var act = String(r[1]);
        var dMap = byMonthDayAct[m] || (byMonthDayAct[m] = {});
        var ak = dayKey + "|" + act;
        if (!dMap[ak]) {
          dMap[ak] = [dayKey, act, r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]];
        } else {
          var prev = dMap[ak];
          var totN = (prev[2] || 0) + (r[2] || 0);
          prev[4] = totN ? Math.round(((prev[4] || 0) * (prev[2] || 0) + (r[4] || 0) * (r[2] || 0)) / totN) : 0;
          prev[5] = Math.max(prev[5] || 0, r[5] || 0);
          prev[7] = totN ? Math.round(((prev[7] || 0) * (prev[2] || 0) + (r[7] || 0) * (r[2] || 0)) / totN) : 0;
          prev[8] = Math.max(prev[8] || 0, r[8] || 0);
          prev[2] = totN;
          prev[3] = (prev[3] || 0) + (r[3] || 0);
          prev[6] = (prev[6] || 0) + (r[6] || 0);
          prev[9] = (prev[9] || 0) + (r[9] || 0);
        }
      });
    });
    Object.keys(byMonthDayAct).forEach(function(m) {
      var sh = getOrCreateSheet("Usage_" + m, USAGE_HEADERS);
      var existing = {};
      if (sh.getLastRow() > 1) {
        var curVals = sh.getRange(2, 1, sh.getLastRow() - 1, USAGE_HEADERS.length).getValues();
        for (var i = 0; i < curVals.length; i++) {
          var dk = String(curVals[i][0] || "").slice(0, 10) + " 12|" + String(curVals[i][1] || "");
          existing[dk] = { rowIdx: i + 2, vals: curVals[i] };
        }
      }
      var toAppend = [];
      Object.keys(byMonthDayAct[m]).forEach(function(ak) {
        var r = byMonthDayAct[m][ak];
        if (existing[ak]) {
          var ex = existing[ak].vals;
          var totN = (+ex[2] || 0) + (r[2] || 0);
          var avgMs = totN ? Math.round(((+ex[4] || 0) * (+ex[2] || 0) + (r[4] || 0) * (r[2] || 0)) / totN) : 0;
          var lwAvg = totN ? Math.round(((+ex[7] || 0) * (+ex[2] || 0) + (r[7] || 0) * (r[2] || 0)) / totN) : 0;
          var merged = [
            r[0], r[1], totN, (+ex[3] || 0) + (r[3] || 0), avgMs, Math.max(+ex[5] || 0, r[5] || 0),
            (+ex[6] || 0) + (r[6] || 0), lwAvg, Math.max(+ex[8] || 0, r[8] || 0), (+ex[9] || 0) + (r[9] || 0), r[10]
          ];
          sh.getRange(existing[ak].rowIdx, 1, 1, USAGE_HEADERS.length).setValues([merged]);
          written++;
        } else {
          toAppend.push(r);
        }
      });
      if (toAppend.length) {
        ensureRows_(sh, sh.getLastRow() + toAppend.length);
        sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, USAGE_HEADERS.length).setValues(toAppend);
        written += toAppend.length;
      }
    });
    done.forEach(function(k) { cache.remove(k); });
    idx = idx.filter(function(k) { return done.indexOf(k) < 0; });
  } finally { lock.releaseLock(); }
  cache.put("usg_idx", JSON.stringify(idx.slice(-30)), USAGE_CACHE_TTL);
  return written;
}
function usageFlush() { return usageFlushClosed_(usageHourKey_()); }   // तासाचा Trigger
function setupUsageFlushTrigger() {                                      // Editor मधून एकदा: दर तासाला (Trigger संख्या मर्यादा २०; रोजचा runtime नगण्य)
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === "usageFlush") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("usageFlush").timeBased().everyHours(1).create();
}
function usageFlushNow() {                                               // Editor/चाचणी: चालू तासासह सर्व flush
  var cache = CacheService.getScriptCache(), idx = []; try { idx = JSON.parse(cache.get("usg_idx") || "[]"); } catch (e) {}
  var cur = usageHourKey_(); if (idx.indexOf(cur) < 0) { idx.push(cur); cache.put("usg_idx", JSON.stringify(idx), USAGE_CACHE_TTL); }
  return usageFlushClosed_("usg_none");
}
function usageLoadRows_(sinceText) {   // [{hour, action, n, est, avg, max, err, lwAvg, lwMax, lf}] — Sheets (flush झालेले) + Cache (अजून flush नसलेले)
  var out = [], ss = sgsActiveSs_(), seenMonths = {};
  var now = new Date(), months = [];
  for (var i = 0; i < 2; i++) { var d = new Date(now.getTime() - i * 31 * 86400000); var m = Utilities.formatDate(d, "Asia/Kolkata", "yyyy_MM"); if (!seenMonths[m]) { seenMonths[m] = 1; months.push(m); } }
  months.forEach(function(m) {
    var sh = ss.getSheetByName("Usage_" + m); if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, USAGE_HEADERS.length).getValues().forEach(function(r) {
      var hour = String(r[0]); if (hour < sinceText) return;
      out.push({hour: hour, action: String(r[1]), n: +r[2] || 0, est: +r[3] || 0, avg: +r[4] || 0, max: +r[5] || 0, err: +r[6] || 0, lwAvg: +r[7] || 0, lwMax: +r[8] || 0, lf: +r[9] || 0});
    });
  });
  var cache = CacheService.getScriptCache(), idx = []; try { idx = JSON.parse(cache.get("usg_idx") || "[]"); } catch (e) {}
  var cur = usageHourKey_(); if (idx.indexOf(cur) < 0) idx.push(cur);
  idx.forEach(function(k) {
    try {
      var raw = cache.get(k); if (!raw) return;
      usageBucketRows_(k, JSON.parse(raw)).forEach(function(r) { if (String(r[0]) >= sinceText) out.push({hour: String(r[0]), action: r[1], n: r[2], est: r[3], avg: r[4], max: r[5], err: r[6], lwAvg: r[7], lwMax: r[8], lf: r[9]}); });
    } catch (e) {}
  });
  return out;
}
function clampInt_(v, lo, hi, def) { var n = parseInt(v, 10); if (isNaN(n)) n = def; return Math.max(lo, Math.min(hi, n)); }
// ताण-अंदाज: T शिक्षक W मिनिटांत हजेरी Save करतात; Save Lock मध्ये एकामागून एक (वरची मर्यादा: संपूर्ण विनंती Lock मध्ये) — खरी चाचणी नव्हे, अंदाज
function usageScenarios_(avgSaveMs, avgLockWaitMs, teachers) {
  var S = avgSaveMs / 1000, out = [];
  [2, 5, 15].forEach(function(W) {
    var span = W * 60, serial = teachers * S, rho = serial / span, maxWait = Math.max(0, serial - span) + S;
    var concurrent = (teachers / span) * (S + avgLockWaitMs / 1000);
    var level = maxWait > 20 ? "high" : (rho > 0.7 ? "mid" : "ok");
    out.push({windowMin: W, teachers: teachers, util: Math.round(rho * 100), maxWaitSec: Math.round(maxWait), concurrent: Math.round(concurrent * 10) / 10, level: level});
  });
  return out;
}
function doGetUsageStats(p, cb) {
  try {
    var e = authSuperOnly_(p, "वापर-आकडेवारी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var days = clampInt_(p.days, 1, 31, 7), teachers = clampInt_(p.teachers, 1, 1000, 100);
    var since = Utilities.formatDate(new Date(Date.now() - days * 86400000), "Asia/Kolkata", "yyyy-MM-dd HH");
    var rows = usageLoadRows_(since), byA = {}, byH = {}, byHD = {}, totalEst = 0, totalErr = 0, totalLf = 0;
    rows.forEach(function(r) {
      var a = byA[r.action] || (byA[r.action] = {action: r.action, n: 0, est: 0, sumMs: 0, max: 0, err: 0, lwSum: 0, lwMax: 0, lf: 0});
      a.n += r.n; a.est += r.est; a.sumMs += r.avg * r.n; if (r.max > a.max) a.max = r.max; a.err += r.err; a.lwSum += r.lwAvg * r.n; if (r.lwMax > a.lwMax) a.lwMax = r.lwMax; a.lf += r.lf;
      totalEst += r.est; totalErr += r.err; totalLf += r.lf;
      byH[r.hour] = (byH[r.hour] || 0) + r.est;
      var hh = r.hour.slice(11, 13); byHD[hh] = (byHD[hh] || 0) + r.est;
    });
    var actions = Object.keys(byA).map(function(k) { var a = byA[k]; return {action: a.action, samples: a.n, est: a.est, avgMs: a.n ? Math.round(a.sumMs / a.n) : 0, maxMs: a.max, err: a.err, lockAvgMs: a.n ? Math.round(a.lwSum / a.n) : 0, lockMaxMs: a.lwMax, lockFails: a.lf}; })
      .sort(function(x, y) { return y.est - x.est; });
    var peak = null; Object.keys(byH).forEach(function(h) { if (!peak || byH[h] > peak.est) peak = {hour: h, est: byH[h]}; });
    var hours = Object.keys(byHD).sort().map(function(h) { return {h: h, est: byHD[h]}; });
    var sv = byA["saveAttendance"], measured = !!(sv && sv.n >= 20), saveMs = measured ? Math.round(sv.sumMs / sv.n) : USAGE_DIAG_BASELINE.saveAssumedMs, lockAvg = (sv && sv.n) ? Math.round(sv.lwSum / sv.n) : 0;
    var tips = [];
    tips.push("diagTimings (तुमचा निकाल): ८ से. पेक्षा धीमी कृती " + USAGE_DIAG_BASELINE.over8s + "; सर्वात धीमी " + USAGE_DIAG_BASELINE.maxAction + " ≈ " + (USAGE_DIAG_BASELINE.maxMs / 1000).toFixed(1) + " से. (Super साठी, क्वचित) — म्हणून कोणतेही ऑप्टिमायझेशन केलेले नाही.");
    if (!measured) tips.push("saveAttendance चे पुरेसे नमुने अजून नाहीत (" + (sv ? sv.n : 0) + "/20) — ताण-अंदाजात गृहीत " + saveMs + " ms वापरले आहे. सकाळच्या हजेरीनंतर पुन्हा पाहा.");
    if (totalLf > 0) tips.push("⚠️ Lock अपयश " + totalLf + " — एकाच वेळी जास्त Save होत आहेत. क्लायंटची Pending Saves रांग नोंदी वाचवते; वर्गांना हजेरी थोड्या वेळाने भरण्यास सांगण्याचा विचार करा.");
    if (totalEst && totalErr / totalEst > 0.05) tips.push("⚠️ त्रुटींचे प्रमाण " + Math.round(totalErr * 100 / totalEst) + "% — 🐞 त्रुटी टॅब पाहा.");
    tips.push("Google मर्यादा (अधिकृत पान, २०२६-०९-०३ अद्ययावत): एका वापरकर्त्याचे एकाच वेळी ३० executions, प्रति script १,०००; प्रत्येक execution कमाल ६ मिनिटे. वेब-ॲप 'मी' म्हणून चालत असल्यास सर्व शिक्षक एकाच खात्याच्या ३० मर्यादेत मोजले जातात.");
    return wrap(cb, {status: "ok", days: days, sampleRate: USAGE_SAMPLE_RATE, hasData: rows.length > 0, totalEst: totalEst, totalErr: totalErr, totalLockFails: totalLf, actions: actions.slice(0, 40), peak: peak, hours: hours,
      scenarios: usageScenarios_(saveMs, lockAvg, teachers), scenarioBasis: {saveMs: saveMs, measured: measured, lockAvgMs: lockAvg, teachers: teachers}, baseline: USAGE_DIAG_BASELINE, tips: tips,
      note: "आकडे नमुन्यावरून काढलेले अंदाज (दर " + Math.round(USAGE_SAMPLE_RATE * 100) + "%); खऱ्या Sheet/Apps Script वर मोजलेले."});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
// Usage_YYYY_MM चे जतन-धोरण (पर्याय ब: १२ महिने) — पुसण्याआधी यादी; स्वयंचलित पुसणे नाही (ब-११ मध्ये मंजुरी)
function usageRetentionReport() {
  var cutoff = Utilities.formatDate(new Date(Date.now() - 365 * 86400000), "Asia/Kolkata", "yyyy_MM"), out = [];
  sgsActiveSs_().getSheets().forEach(function(sh) { var m = /^Usage_(\d{4}_\d{2})$/.exec(sh.getName()); if (m && m[1] < cutoff) out.push(sh.getName() + " (" + sh.getLastRow() + " ओळी)"); });
  Logger.log("१२ महिन्यांपेक्षा जुन्या Usage Sheets: " + (out.join(", ") || "नाहीत")); return out;
}

// ---------- अ-७: Backup restore drill — फक्त वाचन (स्रोतावर किंवा प्रतीवर काहीही लिहित नाही; logAudit सुद्धा नाही) ----------
// निकाल: Logger + Script Property LAST_DRILL {time, ok, level, details}; अपयश/इशारा असल्यास ईमेल (BACKUP_ALERT_EMAIL). Restore स्वयंचलित नाही — RESTORE_चेकलिस्ट.md पाहा.
var DRILL_MAX_FILES_PER_RUN = 2;
var DRILL_BUDGET_MS = 270000;                // ६ मिनिटांच्या मर्यादेपेक्षा खूप आधी थांबतो
var DRILL_WEB_BUDGET_MS = 15000;             // Super बटण (वेब विनंती) — क्लायंट Timeout पूर्वी
function drillStamp_(name) {
  var m = /_BACKUP_(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})$/.exec(String(name));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 5, +m[5] - 30)) : null;   // नावातील वेळ IST → UTC
}
function drillSources_() {
  var out = [];
  getBackupSpreadsheetIds_().forEach(function(id) {
    var name = ""; try { name = DriveApp.getFileById(id).getName(); } catch (e) { name = ""; }
    out.push({id: id, name: name});
  });
  return out;
}
function drillLatestCopy_(folder, baseName) {
  var prefix = baseName + "_BACKUP_", best = null, it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.getName().indexOf(prefix) === 0 && (!best || f.getName() > best.getName())) best = f; }
  return best;
}
function drillCheckSource_(src) {
  var r = {id: src.id, name: src.name || src.id, level: "ok", notes: []};
  function note(level, msg) { r.notes.push({level: level, msg: msg}); if (level === "fail" || (level === "warn" && r.level === "ok")) r.level = level; }
  try {
    if (!src.name) { note("fail", "स्रोत फाइल उघडता/नाव मिळाले नाही"); return r; }
    var copyFile = drillLatestCopy_(getBackupFolder_(), src.name);
    if (!copyFile) { note("fail", "Backup फोल्डरमध्ये प्रत सापडली नाही"); return r; }
    r.copy = copyFile.getName();
    // (१) प्रतीचे वय
    var st = drillStamp_(r.copy), sched = PropertiesService.getScriptProperties().getProperty("BACKUP_SCHEDULE") || "off";
    if (!st) note("warn", "प्रतीच्या नावावरून वेळ कळली नाही");
    else {
      var ageH = (Date.now() - st.getTime()) / 3600000; r.ageH = Math.round(ageH);
      var warnH = sched === "daily" ? 36 : 8 * 24, failH = sched === "daily" ? 8 * 24 : 15 * 24;
      if (ageH > failH) note("fail", "प्रत खूप जुनी — " + Math.round(ageH / 24) + " दिवस"); else if (ageH > warnH) note("warn", "प्रत जुनी — " + Math.round(ageH / 24 * 10) / 10 + " दिवस (वेळापत्रक: " + sched + ")");
      else note("ok", "प्रतीचे वय ~" + Math.round(ageH) + " तास");
    }
    var copySS, srcSS, isMain = false;
    try { copySS = sgsOpenById_(copyFile.getId()); } catch (eo) { note("fail", "प्रत उघडत नाही: " + String(eo).slice(0, 80)); return r; }
    try { isMain = sgsActiveSs_().getId() === src.id; } catch (e1) {}
    try { srcSS = isMain ? sgsActiveSs_() : sgsOpenById_(src.id); } catch (e2) { note("warn", "स्रोत उघडता आला नाही — तुलना करता आली नाही"); srcSS = null; }
    // (२)(३)(४) महत्त्वाच्या Sheets
    var names = [];
    if (isMain && srcSS) {
      ["Students", "Users", "LC", "Class_Teacher", "Student_Audit"].forEach(function(n) { names.push({n: n, must: n === "Students" || n === "Users" || n === "LC"}); });
      var cy = currentAcYear_(), ym = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy_MM");
      ["Fees_" + cy, "Attendance_" + ym].forEach(function(n) { names.push({n: n, must: false}); });
    } else if (srcSS) { srcSS.getSheets().slice(0, 12).forEach(function(sh) { names.push({n: sh.getName(), must: false}); }); }
    var checked = 0;
    names.forEach(function(x) {
      var sSh = srcSS ? srcSS.getSheetByName(x.n) : null, cSh = copySS.getSheetByName(x.n);
      if (!sSh && !x.must) return;                                   // स्रोतात नाही = तपासायचे नाही
      if (!cSh) { note(x.must ? "fail" : "warn", "प्रतीत Sheet नाही: " + x.n); return; }
      var sRows = sSh ? sSh.getLastRow() : 0, cRows = cSh.getLastRow(), cCols = Math.max(1, Math.min(cSh.getLastColumn(), 8));
      checked++;
      if (cRows <= 1 && sRows > 1) { note("fail", x.n + ": प्रत रिकामी (स्रोत " + sRows + " ओळी)"); return; }
      if (sSh && cRows > sRows) note("warn", x.n + ": प्रत स्रोतापेक्षा मोठी (" + cRows + " > " + sRows + ")");
      else if (sSh && sRows > 20 && cRows < sRows * 0.8) note("warn", x.n + ": प्रतीत खूप कमी ओळी (" + cRows + " / " + sRows + ")");
      try { cSh.getRange(1, 1, 1, cCols).getValues(); if (cRows > 0) cSh.getRange(cRows, 1, 1, cCols).getValues(); }
      catch (er) { note("fail", x.n + ": पहिली/शेवटची ओळ वाचता आली नाही"); }
    });
    r.sheetsChecked = checked;
    // (५) Users मध्ये किमान एक super
    if (isMain) {
      var us = copySS.getSheetByName("Users");
      if (us && us.getLastRow() > 1) {
        var hasSuper = us.getRange(2, 3, us.getLastRow() - 1, 1).getValues().some(function(v) { return String(v[0]).trim().toLowerCase() === "super"; });
        if (!hasSuper) note("fail", "प्रतीतील Users मध्ये एकही super नाही");
        else note("ok", "Users मध्ये super आहे");
      }
    }
    if (r.level === "ok" && !r.notes.some(function(n) { return n.level !== "ok"; })) r.notes.push({level: "ok", msg: "सर्व तपासण्या ठीक (" + checked + " Sheets)"});
  } catch (e) { note("fail", "तपासणी त्रुटी: " + String(e).slice(0, 120)); }
  return r;
}
function drillNotify_(res) {
  try {
    var to = PropertiesService.getScriptProperties().getProperty("BACKUP_ALERT_EMAIL") || "";
    if (!to) { try { to = Session.getEffectiveUser().getEmail(); } catch (e0) {} }
    if (!to) return;
    MailApp.sendEmail(to, (res.level === "fail" ? "❌" : "⚠️") + " SGS School System — Backup तपासणी: " + (res.level === "fail" ? "अपयश" : "इशारा"),
      "Backup restore-तपासणी (फक्त वाचन) चा निकाल: " + res.level + "\nवेळ: " + res.time + "\n\n" + res.details.join("\n") + "\n\nपुनर्संचयनाच्या पायऱ्यांसाठी RESTORE_चेकलिस्ट.md पाहा.");
  } catch (e) { /* ईमेल जाऊ शकला नाही तरी LAST_DRILL मध्ये निकाल आहे */ }
}
// एक टप्पा: DRILL_MAX_FILES_PER_RUN फाइल्स / budgetMs. अपूर्ण असल्यास स्थिती DRILL_STATE मध्ये (२४ तास); पूर्ण = LAST_DRILL.
function drillRun_(budgetMs) {
  var props = PropertiesService.getScriptProperties(), t0 = Date.now(), st = null;
  try { st = JSON.parse(props.getProperty("DRILL_STATE") || "null"); } catch (e) { st = null; }
  if (!st || (Date.now() - st.startedAt) > 24 * 3600000) st = {startedAt: Date.now(), done: [], results: []};
  var sources = drillSources_(), processed = 0;
  for (var i = 0; i < sources.length; i++) {
    var s = sources[i]; if (st.done.indexOf(s.id) >= 0) continue;
    if (processed >= DRILL_MAX_FILES_PER_RUN || (Date.now() - t0) > budgetMs) break;
    st.results.push(drillCheckSource_(s)); st.done.push(s.id); processed++;
  }
  var complete = sources.every(function(s) { return st.done.indexOf(s.id) >= 0; });
  if (!complete) { props.setProperty("DRILL_STATE", JSON.stringify(st).slice(0, 8500)); return {complete: false, done: st.done.length, total: sources.length}; }
  var level = "ok", lines = [];
  st.results.forEach(function(r) {
    if (r.level === "fail") level = "fail"; else if (r.level === "warn" && level === "ok") level = "warn";
    r.notes.forEach(function(n) { if (n.level !== "ok" || r.notes.length === 1) lines.push((n.level === "fail" ? "❌ " : (n.level === "warn" ? "⚠️ " : "✅ ")) + r.name + (r.copy ? " [" + r.copy + "]" : "") + " — " + n.msg); });
    if (r.level === "ok" && !lines.some(function(l) { return l.indexOf(r.name) >= 0; })) lines.push("✅ " + r.name + " — ठीक");
  });
  var res = {time: new Date().toISOString(), ok: level === "ok", level: level, files: st.results.length, details: lines.slice(0, 30)};
  var json = JSON.stringify(res); if (json.length > 8500) { res.details = res.details.slice(0, 8); json = JSON.stringify(res); }
  props.setProperty("LAST_DRILL", json); props.deleteProperty("DRILL_STATE");
  Logger.log("Backup तपासणी: " + level + "\n" + lines.join("\n"));
  if (level !== "ok") drillNotify_(res);
  return {complete: true, last: res};
}
function backupRestoreDrill() {              // Editor / मासिक Trigger
  var t0 = Date.now(), r;
  do { r = drillRun_(DRILL_BUDGET_MS); } while (!r.complete && (Date.now() - t0) < DRILL_BUDGET_MS - 20000);   // अपूर्ण राहिल्यास स्थिती DRILL_STATE मध्ये — पुढच्या धावेत/बटणाने पुढे
  return r;
}
function setupRestoreDrillTrigger() {        // Editor मधून एकदा: दर महिन्याच्या १ तारखेला पहाटे ~४ वा.
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === "backupRestoreDrill") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("backupRestoreDrill").timeBased().onMonthDay(1).atHour(4).create();
}
function doRunRestoreDrill(p, cb) {
  try {
    var e = authSuperOnly_(p, "Backup तपासणी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var r = drillRun_(DRILL_WEB_BUDGET_MS);
    return wrap(cb, {status: "ok", complete: r.complete, done: r.done, total: r.total, last: r.last || null});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
function doGetRestoreDrill(p, cb) {
  try {
    var e = authSuperOnly_(p, "Backup तपासणी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var props = PropertiesService.getScriptProperties(), last = null, st = null;
    try { last = JSON.parse(props.getProperty("LAST_DRILL") || "null"); } catch (e1) {}
    try { st = JSON.parse(props.getProperty("DRILL_STATE") || "null"); } catch (e2) {}
    return wrap(cb, {status: "ok", last: last, running: !!st, progress: st ? st.done.length : 0});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}


// =====================================================================
// ===== V19.63 — ब-९ वर्ष-अखेर मार्गदर्शक (wizard) + ब-१० मुख्याध्यापकांचा रोजचा सारांश =====
// =====================================================================
// ---------- ब-९: वर्ष-अखेर मार्गदर्शक ----------
// कोणताही नवा विध्वंसक तर्क नाही: प्रत्येक पायरी विद्यमान action ला (runBackup, archivePassedOut, promoteStudents, startNewYear, archiveYear) क्लायंटकडून बोलावते;
// त्यांचे गेट/पुष्टी (ARCHIVE / PROMOTE / NEWYEAR / ARCHIVEYEAR, backupStaleErr_) तसेच राहतात. हे सर्व्हर-कोड फक्त स्थिती ओळखते व "पायरी पूर्ण/वगळली + कारण" नोंदवते (Script Property YEAREND_<वर्ष>).
// क्रम (विद्यमान कोडच्या टिप्पणीप्रमाणे, doArchivePassedOut वर्गानुसार निवडतो म्हणून Pass-out बढतीच्या आधी): १ Backup → २ डेटा तपासणी → ३ थकबाकी आढावा → ४ शेवटच्या वर्गाची LC → ५ Pass-out Archive → ६ बढती → ७ नवे वर्ष → ८ जुने वर्ष Archive → ९ अंतिम पडताळणी
var YE_STEP_COUNT = 9;
function prevAcYear_(y) { var s = acYearStart_(y) - 1; return s + "-" + String(s + 1).slice(-2); }
function yeKey_(year) { return "YEAREND_" + year; }
function yeLoad_(year) {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(yeKey_(year)) || "null"); if (o && o.steps) return o; } catch (e) {}
  return {steps: {}};
}
function yeSave_(year, rec) {
  var json = JSON.stringify(rec); if (json.length > 8500) { Object.keys(rec.steps).forEach(function(k) { if (rec.steps[k].r) rec.steps[k].r = String(rec.steps[k].r).slice(0, 60); }); json = JSON.stringify(rec); }
  PropertiesService.getScriptProperties().setProperty(yeKey_(year), json);
}
function yeIsComplete_(st) { return st === "done" || st === "auto" || st === "skipped"; }
function yeClosingYear_(p) {
  var y = String((p && p.year) || "").trim(), cur = currentAcYear_();
  if (/^\d{4}-\d{2}$/.test(y)) return y;
  var prev = prevAcYear_(cur), rec = yeLoad_(prev);
  if (rec.steps && Object.keys(rec.steps).length && !yeIsComplete_(rec.steps[9] ? rec.steps[9].s : "")) return prev;   // नवे वर्ष सुरू झाल्यावरही (पायरी ९ बाकी) मागील वर्षाचा wizard चालू
  return cur;
}
function yeCompute_(closing) {
  var cur = currentAcYear_(), newYear = nextAcYear_(closing), rec = yeLoad_(closing), ss = sgsActiveSs_();
  var roster = getRosterCached_("", "", false).data, last = CLASS_ORDER_SRV[CLASS_ORDER_SRV.length - 1], counts = {};
  roster.forEach(function(st) { var c = (st.iyatta || "").toString().trim() || "—"; counts[c] = (counts[c] || 0) + 1; });
  var lastCount = counts[last] || 0, det = {}, info = {};
  // १ Backup (४८ तास)
  var lastBk = null; try { lastBk = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_BACKUP") || "null"); } catch (e1) {}
  var bkT = (lastBk && lastBk.ok && lastBk.time) ? new Date(lastBk.time).getTime() : 0, fresh = !!(bkT && (Date.now() - bkT) <= 48 * 3600000);
  det[1] = fresh; info[1] = {fresh: fresh, hoursAgo: bkT ? Math.round((Date.now() - bkT) / 3600000) : null};
  // २ डेटा तपासणी
  var q = dqCompute_(roster, 3), dqN = Object.keys(q.byStudent).length; det[2] = dqN === 0; info[2] = {issues: dqN};
  // ३ थकबाकी आढावा — फक्त नवे वर्ष सुरू होण्यापूर्वी मोजतो
  info[3] = {};
  if (acYearStart_(cur) <= acYearStart_(closing)) { try { var dues = computeCarryDues_(closing); info[3] = {count: dues.list.length, total: Math.round(dues.total), lastClassCount: dues.list.filter(function(x) { return (x.iyatta || "").toString().trim() === last; }).length}; } catch (e2) {} }
  // ४ शेवटच्या वर्गाची LC
  var lcSet = {}, lcSh = ss.getSheetByName("LC");
  if (lcSh && lcSh.getLastRow() > 1) lcSh.getRange(2, 3, lcSh.getLastRow() - 1, 1).getValues().forEach(function(r) { var k = (r[0] || "").toString().trim().toLowerCase(); if (k) lcSet[k] = 1; });
  var lcPending = 0; roster.forEach(function(st) { if ((st.iyatta || "").toString().trim() === last && !lcSet[(st.regNo || "").toString().trim().toLowerCase()]) lcPending++; });   // doGetYearEndCheck प्रमाणेच: LC स्तंभ ३ च्या मूल्याशी regNo जुळवतो
  det[4] = lastCount === 0 || lcPending === 0; info[4] = {lastClass: last, lastCount: lastCount, lcPending: lcPending};
  // ६ बढती: PromotionLog मध्ये newYear साठी (Undo न झालेल्या) ओळी
  var promoN = 0, pl = ss.getSheetByName("PromotionLog");
  if (pl && pl.getLastRow() > 1) pl.getRange(2, 1, pl.getLastRow() - 1, 11).getValues().forEach(function(r) { if ((r[8] || "").toString().trim() === newYear && (r[10] || "").toString() !== "Y") promoN++; });
  det[6] = promoN > 0; info[6] = {promoted: promoN};
  det[5] = lastCount === 0 || promoN > 0; info[5] = {lastClass: last, count: lastCount, label: closing};
  det[7] = acYearStart_(cur) >= acYearStart_(newYear); info[7] = {newYear: newYear, cur: cur};
  det[8] = archivedYears_().indexOf(closing) >= 0; info[8] = {year: closing, startedAt: rec.steps[7] ? rec.steps[7].t : null};
  // बढतीपूर्वीची वर्गनिहाय संख्या (पडताळणीसाठी) — फक्त ५/६/७ आढळण्यापूर्वी एकदाच
  if (!rec.snap && !det[6] && !det[7] && lastCount > 0) { rec.snap = {t: new Date().toISOString(), counts: counts, total: roster.length}; try { yeSave_(closing, rec); } catch (e3) {} }
  // ९ अंतिम पडताळणी
  var verify = null;
  if (det[7]) {
    var snap = rec.snap ? rec.snap.counts : null, rows = [], allOk = (cur === newYear);
    CLASS_ORDER_SRV.forEach(function(c, i) {
      var before = snap ? (snap[c] || 0) : null, expected = null;
      if (snap && i > 0) expected = snap[CLASS_ORDER_SRV[i - 1]] || 0;     // पाचवी: नवे प्रवेश अज्ञात → तुलना नाही
      var actual = counts[c] || 0, ok = (expected === null) ? true : (expected === actual);
      if (expected !== null && !ok) allOk = false;
      rows.push({cls: c, before: before, expected: expected, actual: actual, ok: ok});
    });
    var poName = ARCHIVE_PREFIX + closing, poSh = ss.getSheetByName(poName), poActual = poSh ? Math.max(0, poSh.getLastRow() - 1) : null, poExp = snap ? (snap[last] || 0) : null;
    if (poExp !== null && poActual !== null && poActual !== poExp) allOk = false;
    var notNew = roster.filter(function(st) { return (st.acYear || "").toString().trim() !== newYear; }).length;
    if (notNew > 0) allOk = false;
    verify = {curOk: cur === newYear, current: cur, newYear: newYear, noSnapshot: !snap, classes: rows, passedOut: {sheet: poName, expected: poExp, actual: poActual}, notNewYear: notNew, allOk: allOk && !!snap, archived: det[8]};
  }
  var steps = [], active = 0;
  for (var n = 1; n <= YE_STEP_COUNT; n++) {
    var r = rec.steps[n], status = r ? r.s : (det[n] ? "auto" : "pending");
    steps.push({n: n, status: status, by: r ? r.by : (det[n] ? "आपोआप" : ""), time: r ? r.t : null, reason: r ? (r.r || "") : "", info: info[n] || {}});
  }
  for (var k = 0; k < steps.length; k++) { if (!yeIsComplete_(steps[k].status)) { active = steps[k].n; steps[k].status = "active"; break; } }
  if (active) for (var m = active; m < steps.length; m++) { if (steps[m].n > active && !yeIsComplete_(steps[m].status)) steps[m].status = "locked"; }
  return {closing: closing, newYear: newYear, current: cur, lastClass: last, active: active, complete: active === 0, steps: steps, verify: verify, det: det, hasSnapshot: !!rec.snap};
}
function doGetYearEndWizard(p, cb) {
  try {
    var e = authSuperOnly_(p, "वर्ष-अखेर मार्गदर्शक"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var st = yeCompute_(yeClosingYear_(p)); delete st.det; st.status = "ok";
    return wrap(cb, st);
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
function doSetYearEndStep(p, cb) {
  try {
    var e = authSuperOnly_(p, "वर्ष-अखेर मार्गदर्शक"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var closing = String(p.year || "").trim();
    if (!/^\d{4}-\d{2}$/.test(closing)) return wrap(cb, {status: "error", message: "वर्ष 2026-27 या स्वरूपात हवे."});
    var n = parseInt(p.step, 10); if (!(n >= 1 && n <= YE_STEP_COUNT)) return wrap(cb, {status: "error", message: "पायरी १ ते ९ मध्ये हवी."});
    var status = String(p.status || ""); if (status !== "done" && status !== "skipped") return wrap(cb, {status: "error", message: "स्थिती done किंवा skipped हवी."});
    var reason = String(p.reason || "").trim().slice(0, 150);
    if (status === "skipped" && reason.length < 5) return wrap(cb, {status: "error", message: "वगळण्याचे/स्वीकारण्याचे कारण (किमान ५ अक्षरे) लिहा."});
    var st = yeCompute_(closing);
    for (var i = 1; i < n; i++) if (!yeIsComplete_(st.steps[i - 1].status)) return wrap(cb, {status: "error", message: "आधी पायरी " + i + " पूर्ण करा किंवा कारणासह वगळा."});
    var cs = st.steps[n - 1].status;
    if (cs === "done" || cs === "skipped") return wrap(cb, {status: "error", message: "ही पायरी आधीच नोंदवलेली आहे."});   // "auto" (डेटावरून आढळलेली) पायरी "done" म्हणून नोंदवता येते (कोणी/केव्हा)
    if (status === "done") {
      var okDone = (n === 3) ? true : (n === 9 ? !!(st.verify && st.verify.allOk) : !!st.det[n]);
      if (!okDone) return wrap(cb, {status: "error", message: "या पायरीची पूर्वअट पूर्ण नाही — तपशील पाहा, किंवा कारण लिहून वगळा/स्वीकारा."});
    }
    var rec = yeLoad_(closing); rec.steps[n] = {s: status, by: String(p.requesterUser || ""), t: new Date().toISOString(), r: reason};
    yeSave_(closing, rec);
    logAudit(p.requesterUser, p.requesterRole, "yearEndStep", closing + ":" + n + ":" + status + (reason ? ":" + reason : ""));
    var out = yeCompute_(closing); delete out.det; out.status = "ok";
    return wrap(cb, out);
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}

// ---------- ब-१०: मुख्याध्यापकांचा रोजचा सारांश (super / master) ----------
// फक्त वाचन; एक तारीख. स्रोत: AttMarks_YYYY_MM (वर्गनिहाय हजेरी), Users (वर्ग-शिक्षक), EL_<सोमवार> (घरी जाणारे), Fees_<वर्ष> (जमा = cumulative FeePaid मधील फरक), Notices, Student_Audit.
// टीप: Timestamp स्तंभ en-IN स्वरूपात (दिवस/महिना/वर्ष) लिहिले जातात — Sheet चे locale भारत असल्याचे गृहीत; Date मूल्य आल्यास IST मध्ये बदलतो.
function dsParseDay_(v) {
  if (Object.prototype.toString.call(v) === "[object Date]") { try { return Utilities.formatDate(v, "Asia/Kolkata", "yyyy-MM-dd"); } catch (e) { return ""; } }
  var t = String(v === null || v === undefined ? "" : v).trim(), m;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t))) return m[1] + "-" + m[2] + "-" + m[3];
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t))) return m[3] + "-" + (m[2].length < 2 ? "0" : "") + m[2] + "-" + (m[1].length < 2 ? "0" : "") + m[1];
  return "";
}
function dsTeachers_() {
  var out = [], uSh = sgsActiveSs_().getSheetByName("Users");
  if (!uSh || uSh.getLastRow() < 2) return out;
  var ucols = Math.min(6, uSh.getMaxColumns());
  uSh.getRange(2, 1, uSh.getLastRow() - 1, ucols).getValues().forEach(function(u) {
    if (normRole_(u[2]) !== "teacher") return;
    var parts = (u[4] || "").toString().split("|"); if (!parts[0]) return;
    out.push({username: u[0], label: u[3] || u[0], iyatta: parts[0].trim(), tukdi: (parts[1] || "").trim(), mobile: ucols >= 6 ? phoneDigits_(u[5]) : ""});
  });
  return out;
}
function dailySummaryCompute_(date) {
  var today = todayStr(), dm = ISO_DATE_RE.exec(date), dow = new Date(+dm[1], +dm[2] - 1, +dm[3]).getDay();
  var res = {date: date, weekday: dow, isSunday: dow === 0, today: date === today, future: date > today};
  if (res.future) { res.dayType = "future"; res.message = "भविष्यातील तारीख — माहिती उपलब्ध नाही."; return res; }
  var ss = sgsActiveSs_();
  // १ उपस्थिती
  var marks = attMarksRowsForDate_(date), byKey = {};
  (marks || []).forEach(function(m) { byKey[(m[1] || "").toString().trim() + "-" + (m[2] || "").toString().trim()] = {iyatta: (m[1] || "").toString().trim(), tukdi: (m[2] || "").toString().trim(), total: parseInt(m[3], 10) || 0, absent: parseInt(m[4], 10) || 0, present: parseInt(m[5], 10) || 0, by: m[6] || "", time: (m[7] || "").toString().split(",").pop().trim()}; });
  var classes = Object.keys(byKey).map(function(k) { var c = byKey[k]; c.pct = c.total ? Math.round(c.present * 1000 / c.total) / 10 : null; return c; })
    .sort(function(a, b) { return classSortKey_(a.iyatta) - classSortKey_(b.iyatta) || (a.tukdi < b.tukdi ? -1 : (a.tukdi > b.tukdi ? 1 : 0)); });
  var tot = {total: 0, absent: 0, present: 0}; classes.forEach(function(c) { tot.total += c.total; tot.absent += c.absent; tot.present += c.present; });
  tot.pct = tot.total ? Math.round(tot.present * 1000 / tot.total) / 10 : null;
  var pending = [], covered = {};
  dsTeachers_().forEach(function(t) { var k = t.iyatta + "-" + t.tukdi; covered[k] = true; if (!byKey[k]) pending.push({iyatta: t.iyatta, tukdi: t.tukdi, teacher: t.label, mobile: t.mobile}); });
  pending.sort(function(a, b) { return classSortKey_(a.iyatta) - classSortKey_(b.iyatta) || (a.tukdi < b.tukdi ? -1 : 1); });
  var noTeacher = {}; getRosterCached_("", "", false).data.forEach(function(st) { var ci = (st.iyatta || "").toString().trim(), ct = (st.tukdi || "").toString().trim(), k = ci + "-" + ct; if (ci && !covered[k] && !byKey[k]) noTeacher[k] = {iyatta: ci, tukdi: ct}; });
  res.attendance = {hasMarks: marks !== null, filled: classes.length, classes: classes, totals: tot, pending: pending, noTeacher: Object.keys(noTeacher).map(function(k) { return noTeacher[k]; }).sort(function(a, b) { return classSortKey_(a.iyatta) - classSortKey_(b.iyatta); })};
  if (res.isSunday) { res.dayType = "sunday"; res.message = "रविवार — सुट्टी"; }
  else if (!classes.length) { res.dayType = res.today ? "nodata_today" : "nodata_past"; res.message = res.today ? "आज अजून कोणत्याही वर्गाची हजेरी भरलेली नाही." : "या दिवशी कोणत्याही वर्गाची हजेरी नोंदलेली नाही — सुट्टी असावी."; }
  else res.dayType = "normal";
  // २ घरी जाणारे (EL_<आठवडा>)
  var el = {permitted: 0, gone: 0, notGone: 0, other: 0, total: 0};
  try {
    var esh = getELWeekSheet_(date, false);
    if (esh) elReadAll_(esh).forEach(function(r) {
      if (fmt(r[1]) !== date) return; el.total++;
      var type = (r[7] || "").toString(), stt = (r[11] || "").toString();
      if (type === "permitted") { el.permitted++; if (stt === "gone") el.gone++; else if (stt === "notgone") el.notGone++; } else el.other++;
    });
  } catch (eE) {}
  res.earlyLeave = el;
  // ३ फी जमा (त्या दिवसाची) — Fees_<वर्ष> मध्ये FeePaid cumulative असतो; जमा = त्या विद्यार्थ्याच्या मागील नोंदीतील फरक. एकाच वाचनात.
  var fees = {total: 0, count: 0, byClass: [], year: acYearOfDate_(date)}, fcls = {};
  try {
    var ev = findYearSheet_("Fees", fees.year);
    if (ev && ev.getLastRow() > 1) {
      var prev = {};
      ev.getRange(2, 1, ev.getLastRow() - 1, 11).getValues().forEach(function(r) {
        var rg = (r[1] || "").toString().trim().toLowerCase(); if (!rg || (r[10] || "").toString() === "OPENING") return;
        var paid = parseFloat(r[8]) || 0, delta = paid - (prev[rg] || 0); prev[rg] = paid;
        if (delta > 0 && dsParseDay_(r[0]) === date) { fees.total += delta; fees.count++; var c = (r[4] || "").toString().trim() || "—"; fcls[c] = (fcls[c] || 0) + delta; }
      });
    }
  } catch (eF) {}
  fees.total = Math.round(fees.total * 100) / 100;
  fees.byClass = Object.keys(fcls).sort(function(a, b) { return classSortKey_(a) - classSortKey_(b); }).map(function(c) { return {cls: c, amount: Math.round(fcls[c] * 100) / 100}; });
  res.fees = fees;
  // ४ नोटीस
  var notices = [], nSh = ss.getSheetByName("Notices");
  if (nSh && nSh.getLastRow() > 1) nSh.getRange(2, 1, nSh.getLastRow() - 1, 6).getValues().forEach(function(r) { if (fmt(r[1]) === date) notices.push({title: (r[2] || "").toString().slice(0, 120), postedBy: (r[4] || "").toString(), targetClass: (r[5] || "").toString()}); });
  res.notices = notices;
  // ५ विद्यार्थी-बदल (Student_Audit — फक्त संख्या; फोन/माहिती नाही)
  var ch = {total: 0, students: 0, byAction: []}, aSh = ss.getSheetByName("Student_Audit");
  if (aSh && aSh.getLastRow() > 1) {
    var take = Math.min(aSh.getLastRow() - 1, 4000), seen = {}, acts = {};
    aSh.getRange(aSh.getLastRow() - take + 1, 1, take, 5).getValues().forEach(function(r) {
      if (dsParseDay_(r[0]) !== date) return; ch.total++;
      var rg = (r[3] || "").toString().trim().toLowerCase(); if (rg && rg !== "—") seen[rg] = 1;
      var a = (r[4] || "").toString(); acts[a] = (acts[a] || 0) + 1;
    });
    ch.students = Object.keys(seen).length;
    ch.byAction = Object.keys(acts).sort(function(a, b) { return acts[b] - acts[a]; }).slice(0, 8).map(function(a) { return {action: a, count: acts[a]}; });
  }
  res.changes = ch;
  return res;
}
function doGetDailySummary(p, cb) {
  try {
    var e = authSuperMaster_(p, "रोजचा सारांश"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var date = ISO_DATE_RE.test((p.date || "").toString().trim()) ? p.date.toString().trim() : todayStr();
    var ckey = "dsum_" + date + "_" + attVer_() + "_" + rosterVer_() + "_" + dashVer_(), hit = (p.nocache === "1") ? null : cacheGetBig_(ckey);
    if (hit) { hit.cached = true; hit.status = "ok"; return wrap(cb, hit); }
    var res = dailySummaryCompute_(date);
    try { cachePutBig_(ckey, res, date === todayStr() ? 120 : 600); } catch (eC) {}
    res.status = "ok";
    return wrap(cb, res);
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}


// =====================================================================
// ===== V19.64 — ब-११ डेटा-धारण: जतन-अहवाल (केवळ वाचन) =====
// =====================================================================
// कालावधी = मालकाने निवडलेला "पर्याय ब (मध्यम)". हे फंक्शन काहीही पुसत नाही, काहीही लिहित नाही (Sheet तयार करणेही नाही) — फक्त "काय पुसले जाईल" याची यादी देते.
// पुसणे: स्वयंचलित नाही; मंजुरीनंतर हाताने, आणि पुसण्यापूर्वी backupDeleted_ किंवा Archive. अपवाद: purgeClientErrors() (९० दिवस; V19.61) — ते Trigger ने स्वतः चालते.
var RET_POLICY = {logMonths: 24, auditYears: 3, errDays: 90, usageMonths: 12, deletedYears: 3, perfDays: 90};
function retCutoffDay_(days) { return Utilities.formatDate(new Date(Date.now() - days * 86400000), "Asia/Kolkata", "yyyy-MM-dd"); }
function retCountOlder_(sh, col, cutoffDay) {   // col = १-आधारित; Timestamp स्तंभ dsParseDay_ ने (Date / en-IN / ISO)
  if (!sh || sh.getLastRow() < 2) return {rows: 0, old: 0, oldest: ""};
  var vals = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues(), old = 0, oldest = "";
  vals.forEach(function(r) { var d = dsParseDay_(r[0]); if (!d) return; if (!oldest || d < oldest) oldest = d; if (d < cutoffDay) old++; });
  return {rows: vals.length, old: old, oldest: oldest};
}
function retentionReport() {
  var ss = sgsActiveSs_(), P = RET_POLICY, items = [];
  function add(name, policy, found, detail) { items.push({data: name, policy: policy, found: found, detail: detail || ""}); }
  // १ Activity Log — Log_YYYY_MM मासिक Sheets (२४ महिन्यांपेक्षा जुन्या)
  var cutMonth = Utilities.formatDate(new Date(Date.now() - P.logMonths * 30.44 * 86400000), "Asia/Kolkata", "yyyy_MM"), oldLogs = [];
  ss.getSheets().forEach(function(sh) { var m = /^Log_(\d{4}_\d{2})$/.exec(sh.getName()); if (m && m[1] < cutMonth) oldLogs.push(sh.getName() + " (" + Math.max(0, sh.getLastRow() - 1) + " ओळी)"); });
  add("Activity Log (Log_YYYY_MM)", P.logMonths + " महिने", oldLogs.length, oldLogs.join(", "));
  // २ Student_Audit / User_Audit (३ वर्षांपेक्षा जुन्या ओळी)
  var cutA = retCutoffDay_(P.auditYears * 365);
  var a1 = retCountOlder_(ss.getSheetByName("Student_Audit"), 1, cutA), a2 = retCountOlder_(ss.getSheetByName("User_Audit"), 1, cutA);
  add("Student_Audit", P.auditYears + " वर्षे", a1.old, "एकूण " + a1.rows + " ओळी; सर्वात जुनी: " + (a1.oldest || "—"));
  add("User_Audit", P.auditYears + " वर्षे", a2.old, "एकूण " + a2.rows + " ओळी; सर्वात जुनी: " + (a2.oldest || "—"));
  // ३ ClientErrors (९० दिवस) — purgeClientErrors() आधीच चालते
  var c1 = retCountOlder_(ss.getSheetByName("ClientErrors"), 1, retCutoffDay_(P.errDays));
  add("ClientErrors", P.errDays + " दिवस", c1.old, "एकूण " + c1.rows + " ओळी (purgeClientErrors() साप्ताहिक Trigger ने पुसते)");
  // ४ Perf_Log (धीम्या विनंत्यांची नोंद) — ९० दिवस (प्रस्ताव)
  var p1 = retCountOlder_(ss.getSheetByName("Perf_Log"), 1, retCutoffDay_(P.perfDays));
  add("Perf_Log", P.perfDays + " दिवस (प्रस्ताव)", p1.old, "एकूण " + p1.rows + " ओळी");
  // ५ Usage_YYYY_MM (१२ महिने)
  var cutU = Utilities.formatDate(new Date(Date.now() - P.usageMonths * 30.44 * 86400000), "Asia/Kolkata", "yyyy_MM"), oldU = [];
  ss.getSheets().forEach(function(sh) { var m = /^Usage_(\d{4}_\d{2})$/.exec(sh.getName()); if (m && m[1] < cutU) oldU.push(sh.getName() + " (" + Math.max(0, sh.getLastRow() - 1) + " ओळी)"); });
  add("Usage_YYYY_MM", P.usageMonths + " महिने", oldU.length, oldU.join(", "));
  // ६ हटवलेल्या नोंदींचा Backup (Deleted_*) — फक्त DELETED_BACKUP_ID असल्यास उघडतो; नवीन फाइल कधीही बनवत नाही
  var delId = PropertiesService.getScriptProperties().getProperty("DELETED_BACKUP_ID"), delOld = 0, delTotal = 0, delNote = "DELETED_BACKUP_ID नाही — तपासले नाही";
  if (delId) {
    try {
      var dss = sgsOpenById_(delId), cutD = retCutoffDay_(P.deletedYears * 365);
      dss.getSheets().forEach(function(sh) { if (/^Deleted_/.test(sh.getName())) { var r = retCountOlder_(sh, 1, cutD); delOld += r.old; delTotal += r.rows; } });
      delNote = "एकूण " + delTotal + " ओळी (Deleted_* Sheets)";
    } catch (e) { delNote = "Deleted Backup फाइल उघडली नाही: " + String(e).slice(0, 80); }
  }
  add("हटवलेल्या नोंदींचा Backup (Deleted_*)", P.deletedYears + " वर्षे", delOld, delNote);
  // ७ Backup प्रती (Drive) — संख्या (विद्यमान pruning: keep)
  add("Backup प्रती (Drive)", "प्रत्येक फाइलच्या शेवटच्या " + BACKUP_KEEP_COPIES + " प्रती (विद्यमान pruning)", 0, "जुन्या प्रती आपोआप कचऱ्यात जातात (setTrashed; नावात _BACKUP_)");
  // ८ फक्त माहितीसाठी (कायम): Archive फाइल्स
  var po = ss.getSheets().filter(function(sh) { return sh.getName().indexOf(ARCHIVE_PREFIX) === 0; }).map(function(sh) { return sh.getName() + " (" + Math.max(0, sh.getLastRow() - 1) + ")"; });
  add("PassedOut_* (Archive) व वर्षनिहाय Archive फाइल्स", "कायम", 0, po.join(", ") || "PassedOut_ Sheet नाही");
  var total = items.reduce(function(a, x) { return a + (x.found || 0); }, 0);
  var out = {generated: new Date().toISOString(), policy: "पर्याय ब (मध्यम)", totalOld: total, items: items, note: "फक्त यादी — काहीही पुसले नाही. पुसण्यापूर्वी backupDeleted_ किंवा Archive; मंजुरीशिवाय स्वयंचलित पुसणे नाही."};
  Logger.log(JSON.stringify(out, null, 1)); return out;
}


// =====================================================================
// ===== V19.65 — शैक्षणिक वर्ष: डॅशबोर्ड बॅज, Students column B चालू वर्षाशी जुळवणी =====
// =====================================================================
// नियम: Students चा column B (शैक्षणिक वर्ष) = चालू शैक्षणिक वर्ष (CURRENT_AC_YEAR; नसल्यास तारखेवरून). नवी/दुरुस्त नोंद Save करताना सर्व्हर तो आपोआप ठेवतो (handleAction).
// बढतीने (doPromoteStudents) बढती मिळालेल्यांचा column B पुढचे वर्ष होतो; उर्वरित (बढती न मिळालेले इ.) "नवे वर्ष सुरू करा" नंतर syncStudentsAcYear ने जुळवता येतात.
function acYearInfo_() {
  var cur = currentAcYear_(), dateYear = acYearOfDate_(todayStr()), fromProp = false;
  try { fromProp = !!PropertiesService.getScriptProperties().getProperty("CURRENT_AC_YEAR"); } catch (e) {}
  var roster = getRosterCached_("", "", false).data, counts = {}, mismatch = 0, future = 0, sample = [];
  roster.forEach(function(st) {
    var y = (st.acYear || "").toString().trim() || "—"; counts[y] = (counts[y] || 0) + 1;
    if (y !== cur) {
      mismatch++;
      if (/^\d{4}-\d{2}$/.test(y) && acYearStart_(y) > acYearStart_(cur)) future++;
      if (sample.length < 8) sample.push({regNo: st.regNo, name: st.fullName, year: y});
    }
  });
  var promoPending = 0, pl = sgsActiveSs_().getSheetByName("PromotionLog");
  if (pl && pl.getLastRow() > 1) pl.getRange(2, 9, pl.getLastRow() - 1, 3).getValues().forEach(function(r) {   // [NewAcYear, By, Undone]
    var ny = (r[0] || "").toString().trim();
    if (/^\d{4}-\d{2}$/.test(ny) && acYearStart_(ny) > acYearStart_(cur) && (r[2] || "").toString() !== "Y") promoPending++;
  });
  var diff = acYearStart_(cur) - acYearStart_(dateYear);
  return {current: cur, dateYear: dateYear, fromProperty: fromProp, aheadOfDate: diff > 0, behindDate: diff < 0, total: roster.length, counts: counts, mismatch: mismatch, future: future, promoPending: promoPending, sample: sample};
}
function doGetAcYearInfo(p, cb) {
  try {
    var e = authSuperMaster_(p, "शैक्षणिक वर्ष माहिती"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var acKey = "acyear_info_" + rosterVer_();
    var info = (p.nocache !== "1") ? cacheGetBig_(acKey) : null;
    if (!info) {
      info = acYearInfo_();
      cachePutBig_(acKey, info, 600);
    }
    info.status = "ok";
    info.canSync = (p.requesterRole === "super") && info.mismatch > 0 && info.future === 0 && info.promoPending === 0;
    return wrap(cb, info);
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
}
// फक्त Super: Students च्या column B मध्ये चालू वर्षापेक्षा वेगळे असलेले सर्व चालू वर्षाशी जुळवा. आधी Students चा Backup (पडताळणीसह); नंतर फक्त column B बदलतो.
// नकार: चालू वर्षापेक्षा पुढचे वर्ष असलेले विद्यार्थी असल्यास, किंवा बढती झाली पण नवे वर्ष सुरू न झाल्यास (ती वर्ष-अखेरची मधली स्थिती आहे — आधी "नवे वर्ष सुरू करा").
function doSyncStudentsAcYear(p, cb) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    var e = authSuperOnly_(p, "Students शैक्षणिक वर्ष जुळवणी"); if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    if ((p.confirm || "") !== "SYNC") return wrap(cb, {status: "error", message: "खात्रीसाठी SYNC टाइप करणे आवश्यक आहे."});
    lockWaitTimed_(lock, 30000); locked = true;
    var info = acYearInfo_(), cur = info.current;
    if (info.future > 0) return wrap(cb, {status: "error", message: "काही विद्यार्थ्यांचे वर्ष चालू वर्षापेक्षा (" + cur + ") पुढचे आहे (" + info.future + ") — बढती झाली असून नवे वर्ष सुरू झालेले नाही, किंवा चालू वर्ष (CURRENT_AC_YEAR) चुकीचे आहे. आधी ते तपासा; जुळवणी केलेली नाही."});
    if (info.promoPending > 0) return wrap(cb, {status: "error", message: "बढती झाली आहे पण नवे वर्ष सुरू झालेले नाही — आधी 'नवे वर्ष सुरू करा'. जुळवणी केलेली नाही."});
    if (info.mismatch === 0) return wrap(cb, {status: "ok", count: 0, current: cur, message: "सर्व विद्यार्थ्यांचे वर्ष आधीच " + cur + " आहे."});
    var sh = sgsActiveSs_().getSheetByName("Students"); if (!sh || sh.getLastRow() < 2) return wrap(cb, {status: "error", message: "Students sheet रिकामी आहे."});
    var n = sh.getLastRow() - 1;
    var stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMdd_HHmm"), bkName = "Students_BeforeAcYearSync_" + stamp;
    var bk = makeStudentsBackup_(sh, bkName, "Students_BeforeAcYearSync_"), bkOk = false;
    try {
      var lastR = sh.getLastRow(), bsh = bk && bk.sheet;
      bkOk = !!bsh && bsh.getLastRow() === lastR && bsh.getLastColumn() === sh.getLastColumn() && String(bsh.getRange(2, 3).getValue()) === String(sh.getRange(2, 3).getValue()) && String(bsh.getRange(lastR, 3).getValue()) === String(sh.getRange(lastR, 3).getValue());
    } catch (eB) { bkOk = false; }
    if (!bkOk) { try { dropBackup_(bk); } catch (eD) {} return wrap(cb, {status: "error", message: "Students चा Backup पडताळणीत अयशस्वी — जुळवणी केलेली नाही."}); }
    var base = sh.getRange(2, 1, n, 11).getValues(), col = [], changes = [];
    for (var i = 0; i < n; i++) {
      var r = base[i], y = (r[1] || "").toString().trim();
      if ((r[10] || r[2]) && y !== cur) { changes.push({reg: r[2], field: MAIN_HEADERS[1], old: y, nw: cur}); /* Field = Students च्या column B चे शीर्षक (बदलांचा इतिहास एकसमान) */ col.push([cur]); } else col.push([r[1]]);
    }
    sh.getRange(2, 2, n, 1).setValues(col);   // फक्त column B
    markStudentsBulkChange_();
    invalidateRosterCache_();
    auditApply_(p, "syncAcYear", changes);
    logAudit(p.requesterUser, p.requesterRole, "syncAcYear", changes.length + " → " + cur);
    return wrap(cb, {status: "ok", count: changes.length, current: cur, backupSheet: bkName, backupExternal: !!bk.external, backupRows: n});
  } catch (err) { return wrap(cb, {status: "error", message: err.toString()}); }
  finally { if (locked) lock.releaseLock(); }
}
// ============================================================================
// SALARY CERTIFICATE & ANNUAL STATEMENT (SHALARTH - MARCH TO FEBRUARY)
// + SELF-SERVICE LOCK FOR ALL 84 STAFF + PROVISIONING HELPERS
// ============================================================================
var SALARY_SHEET_ID = "1l1cWZhH8o2iuZnh9UAGbSJI0uU093x_hdVm4yYcCOsE";
var SALARY_ADMIN_ROLES = ["super", "master", "cert"];
var SALARY_SELF_ROLES = ["teacher", "deo", "peon", "staff"];

function isSalaryAdminRole_(role) {
  return SALARY_ADMIN_ROLES.indexOf(normRole_(role)) !== -1;
}

function isSalarySelfServiceRole_(role) {
  return SALARY_SELF_ROLES.indexOf(normRole_(role)) !== -1;
}

function salNum_(v) {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return isNaN(v) ? 0 : v;
  var n = parseFloat(v.toString().replace(/,/g, "").trim());
  return isNaN(n) ? 0 : n;
}

function salStr_(v) {
  if (v === null || v === undefined) return "";
  return v.toString().trim();
}

function last10Digits_(v) {
  if (v === null || v === undefined) return "";
  var s = (typeof v === "number")
    ? String(Math.round(v))
    : v.toString().replace(/\.0+$/, "");
  var d = s.replace(/[^0-9]/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

function findSalarySheet_(salSs, candidateNames) {
  for (var i = 0; i < candidateNames.length; i++) {
    var exact = salSs.getSheetByName(candidateNames[i]);
    if (exact) return exact;
  }
  var normTargets = candidateNames.map(function(n) {
    return n.toLowerCase().replace(/[\s_]+/g, "");
  });
  var sheets = salSs.getSheets();
  for (var s = 0; s < sheets.length; s++) {
    var nm = sheets[s].getName().toLowerCase().replace(/[\s_]+/g, "");
    if (normTargets.indexOf(nm) !== -1) return sheets[s];
  }
  return null;
}

function findSalaryHeaderRow_(values) {
  var maxScan = Math.min(values.length, 6);
  for (var r = 0; r < maxScan; r++) {
    var row = values[r];
    var hasSid = false;
    var hasName = false;
    for (var c = 0; c < row.length; c++) {
      var h = salStr_(row[c]).toUpperCase();
      if (h === "SHALARTH ID") hasSid = true;
      if (h === "EMPLOYEE NAME") hasName = true;
    }
    if (hasSid && hasName) return r;
  }
  return -1;
}

function buildHeaderIndexMap_(headerRow) {
  var map = {};
  for (var c = 0; c < headerRow.length; c++) {
    var key = salStr_(headerRow[c]).toUpperCase();
    if (key && map[key] === undefined) {
      map[key] = c;
    }
  }
  return map;
}

function parseMonthTabInfo_(tabName) {
  var mMap = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
    apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
    aug: 8, august: 8, sep: 9, sept: 9, september: 9,
    oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
  };
  var mNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var m = /^([A-Za-z]+)[_\-\s]+(\d{2,4})$/.exec(salStr_(tabName));
  if (!m) return null;
  var mo = mMap[m[1].toLowerCase()];
  var yr = parseInt(m[2], 10);
  if (!mo || isNaN(yr)) return null;
  if (yr < 100) yr += 2000;
  var yy = ("0" + (yr % 100)).slice(-2);

  // आर्थिक वर्ष: मार्च ते फेब्रुवारी (March to February)
  var fyStart = mo >= 3 ? yr : (yr - 1);
  var fyEnd = ("0" + ((fyStart + 1) % 100)).slice(-2);

  return {
    tabName: tabName,
    year: yr,
    month: mo,
    sortKey: yr * 100 + mo,
    label: mNames[mo] + "-" + yy,
    fy: fyStart + "-" + fyEnd
  };
}

function readSalaryMonths_(salSs) {
  var months = [];
  var seen = {};
  var monthSh = findSalarySheet_(salSs, ["Month"]);
  if (monthSh && monthSh.getLastRow() >= 1) {
    var vals = monthSh.getRange(1, 1, Math.min(monthSh.getLastRow(), 150), 4).getValues();
    for (var i = 0; i < vals.length; i++) {
      var tab = salStr_(vals[i][1]);
      if (!tab || seen[tab]) continue;
      if (!salSs.getSheetByName(tab)) continue;
      var info = parseMonthTabInfo_(tab);
      seen[tab] = true;
      months.push({
        tabName: tab,
        label: info ? info.label : (salStr_(vals[i][2]) || tab),
        date: vals[i][0] instanceof Date
          ? Utilities.formatDate(vals[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy")
          : salStr_(vals[i][0])
      });
    }
  }
  // Month शीटमध्ये नसलेले पण अस्तित्वात असलेले नवीन महिन्यांचे टॅब देखील जोडा
  var sheets = salSs.getSheets();
  for (var s = 0; s < sheets.length; s++) {
    var name = sheets[s].getName();
    var parsed = parseMonthTabInfo_(name);
    if (parsed && !seen[name]) {
      seen[name] = true;
      months.push({ tabName: name, label: parsed.label, date: "" });
    }
  }
  months.sort(function(a, b) {
    var ka = (parseMonthTabInfo_(a.tabName) || { sortKey: 0 }).sortKey;
    var kb = (parseMonthTabInfo_(b.tabName) || { sortKey: 0 }).sortKey;
    return kb - ka;
  });
  return months;
}

function readEmpStaticMap_(salSs) {
  var out = {};
  var sh = findSalarySheet_(salSs, ["Emp_Static", "Emp Static"]);
  if (!sh || sh.getLastRow() < 2) return out;
  var vals = sh.getDataRange().getValues();
  var hRow = findSalaryHeaderRow_(vals);
  if (hRow === -1) hRow = 0;
  var hMap = buildHeaderIndexMap_(vals[hRow]);
  var sidIdx = hMap["SHALARTH ID"] !== undefined ? hMap["SHALARTH ID"] : 1;
  var nameIdx = hMap["EMPLOYEE NAME"] !== undefined ? hMap["EMPLOYEE NAME"] : 2;
  var mobIdx = hMap["MOB NO"] !== undefined ? hMap["MOB NO"]
    : (hMap["MOBILE NO"] !== undefined ? hMap["MOBILE NO"]
    : (hMap["MOBILE"] !== undefined ? hMap["MOBILE"] : 3));
  for (var r = hRow + 1; r < vals.length; r++) {
    var row = vals[r];
    var sid = salStr_(row[sidIdx]).toUpperCase();
    if (!sid) continue;
    var postRaw = hMap["POST NAME"] !== undefined ? salStr_(row[hMap["POST NAME"]]) : "";
    var cleanPost = postRaw.replace(/\d{6,}$/, "").trim();
    var pfSeries = hMap["PF SERIES"] !== undefined ? salStr_(row[hMap["PF SERIES"]]) : "";
    var pfAcc = hMap["GPF/DCPS ACCOUNT NO."] !== undefined ? salStr_(row[hMap["GPF/DCPS ACCOUNT NO."]]) : "";
    var pfDisplay = (pfSeries && pfSeries !== "DCPS" && pfSeries !== "-" && pfAcc && pfAcc.indexOf(pfSeries) === -1)
      ? (pfSeries + "-" + pfAcc)
      : pfAcc;
    out[sid] = {
      name: salStr_(row[nameIdx]),
      mobile: salStr_(row[mobIdx]),
      adharNo: hMap["EID/UID NO"] !== undefined ? salStr_(row[hMap["EID/UID NO"]]) : "",
      designation: cleanPost,
      payMatrix: hMap["PAY MATRIX"] !== undefined ? salStr_(row[hMap["PAY MATRIX"]]) : "",
      pfAcNo: pfDisplay,
      bankName: hMap["BANK NAME"] !== undefined ? salStr_(row[hMap["BANK NAME"]]) : "",
      bankAccountNo: hMap["ACCOUNT NUMBER"] !== undefined ? salStr_(row[hMap["ACCOUNT NUMBER"]]) : "",
      pranNo: (hMap["PRAN NO"] !== undefined && salStr_(row[hMap["PRAN NO"]]) !== "-") ? salStr_(row[hMap["PRAN NO"]]) : "",
      panNo: hMap["PAN NO"] !== undefined ? salStr_(row[hMap["PAN NO"]]) : (hMap["PAN"] !== undefined ? salStr_(row[hMap["PAN"]]) : "")
    };
  }
  return out;
}

function readLatestMonthMap_(salSs, months) {
  var latestMap = {};
  for (var m = 0; m < months.length; m++) {
    var sh = salSs.getSheetByName(months[m].tabName);
    if (!sh || sh.getLastRow() < 2) continue;
    var lVals = sh.getDataRange().getValues();
    var hRow = findSalaryHeaderRow_(lVals);
    if (hRow === -1) continue;
    var hMap = buildHeaderIndexMap_(lVals[hRow]);
    var sIdx = hMap["SHALARTH ID"] !== undefined ? hMap["SHALARTH ID"] : 0;
    var foundCount = 0;
    for (var r = hRow + 1; r < lVals.length; r++) {
      var lr = lVals[r];
      var lSid = salStr_(lr[sIdx]).toUpperCase();
      if (!lSid) continue;
      foundCount++;
      var gpf = hMap["GPF NO"] !== undefined ? salStr_(lr[hMap["GPF NO"]]) : "";
      var dcps = hMap["DCPS NO"] !== undefined ? salStr_(lr[hMap["DCPS NO"]]) : "";
      latestMap[lSid] = {
        name: hMap["EMPLOYEE NAME"] !== undefined ? salStr_(lr[hMap["EMPLOYEE NAME"]]) : "",
        designation: hMap["DESIGNATION"] !== undefined ? salStr_(lr[hMap["DESIGNATION"]]) : "",
        mobile: hMap["MOB NO"] !== undefined ? salStr_(lr[hMap["MOB NO"]]) : "",
        panNo: hMap["PAN NO"] !== undefined ? salStr_(lr[hMap["PAN NO"]]) : "",
        adharNo: hMap["ADHAR NO"] !== undefined ? salStr_(lr[hMap["ADHAR NO"]]) : "",
        pfAcNo: (gpf && gpf.toUpperCase() !== "NA-" && gpf.toUpperCase() !== "NA") ? gpf : dcps,
        pranNo: hMap["PRAN NO"] !== undefined ? salStr_(lr[hMap["PRAN NO"]]) : "",
        payMatrix: hMap["PAY MATRIX"] !== undefined ? salStr_(lr[hMap["PAY MATRIX"]]) : "",
        bankName: hMap["BANK NAME"] !== undefined ? salStr_(lr[hMap["BANK NAME"]]) : "",
        bankAccountNo: hMap["BANK ACCOUNT NUMBER"] !== undefined ? salStr_(lr[hMap["BANK ACCOUNT NUMBER"]]) : ""
      };
    }
    if (foundCount > 0) break;
  }
  return latestMap;
}

function buildSalaryEmployeesInternal_(salSs, months, staticMap) {
  var latestMap = readLatestMonthMap_(salSs, months);
  var employees = [];
  var seenSid = {};

  var sidSh = findSalarySheet_(salSs, ["Shalarth ID", "Shalarth_ID", "ShalarthID"]);
  if (sidSh && sidSh.getLastRow() >= 2) {
    var sVals = sidSh.getDataRange().getValues();
    var shRow = findSalaryHeaderRow_(sVals);
    if (shRow === -1) shRow = 0;
    var sMap = buildHeaderIndexMap_(sVals[shRow]);
    var snIdx = sMap["SN"] !== undefined ? sMap["SN"] : 0;
    var nameIdx = sMap["EMPLOYEE NAME"] !== undefined ? sMap["EMPLOYEE NAME"] : 1;
    var sidIdx = sMap["SHALARTH ID"] !== undefined ? sMap["SHALARTH ID"] : 2;
    for (var i = shRow + 1; i < sVals.length; i++) {
      var empName = salStr_(sVals[i][nameIdx]);
      var empSid = salStr_(sVals[i][sidIdx]);
      if (!empName && !empSid) continue;
      var key = empSid.toUpperCase();
      if (key) seenSid[key] = true;
      var st = staticMap[key] || {};
      var lt = latestMap[key] || {};
      employees.push({
        sn: parseInt(sVals[i][snIdx], 10) || i,
        shalarthId: empSid,
        name: empName || lt.name || st.name || "",
        designation: lt.designation || st.designation || "",
        mobile: lt.mobile || st.mobile || "",
        _altMobile: st.mobile || "",
        panNo: lt.panNo || st.panNo || "",
        adharNo: lt.adharNo || st.adharNo || "",
        pfAcNo: lt.pfAcNo || st.pfAcNo || "",
        pranNo: lt.pranNo || st.pranNo || "",
        payMatrix: lt.payMatrix || st.payMatrix || "",
        bankName: lt.bankName || st.bankName || "",
        bankAccountNo: lt.bankAccountNo || st.bankAccountNo || ""
      });
    }
  }

  // Fallback: जर Shalarth ID शीट रिकामी असेल किंवा नाव जुळले नसेल तर Emp_Static / ताज्या महिन्यावरून यादी तयार करा
  if (employees.length === 0) {
    var allKeys = {};
    Object.keys(staticMap).forEach(function(k) { allKeys[k] = true; });
    Object.keys(latestMap).forEach(function(k) { allKeys[k] = true; });
    var idx = 1;
    Object.keys(allKeys).forEach(function(k) {
      var st = staticMap[k] || {};
      var lt = latestMap[k] || {};
      employees.push({
        sn: idx++,
        shalarthId: k,
        name: lt.name || st.name || k,
        designation: lt.designation || st.designation || "",
        mobile: lt.mobile || st.mobile || "",
        _altMobile: st.mobile || "",
        panNo: lt.panNo || "",
        adharNo: lt.adharNo || st.adharNo || "",
        pfAcNo: lt.pfAcNo || st.pfAcNo || "",
        pranNo: lt.pranNo || st.pranNo || "",
        payMatrix: lt.payMatrix || st.payMatrix || "",
        bankName: lt.bankName || st.bankName || "",
        bankAccountNo: lt.bankAccountNo || st.bankAccountNo || ""
      });
    });
    employees.sort(function(a, b) {
      return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : (a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0);
    });
  }

  return employees;
}

function toPublicSalaryEmp_(e) {
  return {
    sn: e.sn,
    shalarthId: e.shalarthId,
    name: e.name,
    designation: e.designation,
    mobile: e.mobile,
    panNo: e.panNo,
    adharNo: e.adharNo,
    pfAcNo: e.pfAcNo,
    pranNo: e.pranNo,
    payMatrix: e.payMatrix,
    bankName: e.bankName,
    bankAccountNo: e.bankAccountNo
  };
}

function resolveRequesterMobile10_(p) {
  var reqUser = salStr_(p.requesterUser);
  if (!reqUser) return "";
  var reqMob = last10Digits_(reqUser);
  try {
    var uSh = getUsersSheet();
    ensureCols_(uSh, 6);
    if (uSh.getLastRow() > 1) {
      var rows = uSh.getRange(2, 1, uSh.getLastRow() - 1, 6).getValues();
      for (var i = 0; i < rows.length; i++) {
        var uName = salStr_(rows[i][0]);
        if (uName === reqUser || (reqMob && last10Digits_(uName) === reqMob)) {
          var col6Mob = last10Digits_(rows[i][5]);
          if (col6Mob) return col6Mob;
          break;
        }
      }
    }
  } catch (e) {}
  return reqMob;
}

function empMatchesMobile10_(emp, mob10) {
  if (!mob10 || mob10.length < 10) return false;
  return last10Digits_(emp.mobile) === mob10 || last10Digits_(emp._altMobile) === mob10;
}

function resolveSalaryAccess_(p, cb) {
  p = p || {};
  var rRole = normRole_(p.requesterRole);
  if (isSalaryAdminRole_(rRole)) {
    return { access: { selfService: false, role: rRole, mobile10: "" } };
  }
  if (isSalarySelfServiceRole_(rRole)) {
    return { access: { selfService: true, role: rRole, mobile10: resolveRequesterMobile10_(p) } };
  }
  return {
    denied: wrap(cb, {
      status: "error",
      code: "forbidden",
      message: "पगार दाखला पाहण्याचा अधिकार नाही."
    })
  };
}

function readMonthSlipForEmployee_(sh, tabName, shalarthId, staticMap) {
  if (!sh || sh.getLastRow() < 2) return null;
  var vals = sh.getDataRange().getValues();
  var hRow = findSalaryHeaderRow_(vals);
  if (hRow === -1) return null;
  var hMap = buildHeaderIndexMap_(vals[hRow]);
  var sidIdx = hMap["SHALARTH ID"] !== undefined ? hMap["SHALARTH ID"] : 0;
  var target = salStr_(shalarthId).toUpperCase();

  var row = null;
  for (var r = hRow + 1; r < vals.length; r++) {
    if (salStr_(vals[r][sidIdx]).toUpperCase() === target) {
      row = vals[r];
      break;
    }
  }
  if (!row) return null;

  function gNum(key) {
    var idx = hMap[key];
    return idx === undefined ? 0 : salNum_(row[idx]);
  }
  function gStr(key) {
    var idx = hMap[key];
    return idx === undefined ? "" : salStr_(row[idx]);
  }

  var info = parseMonthTabInfo_(tabName);
  var basicPay = gNum("BASIC PAY");
  var da = gNum("D.A");
  var hra = gNum("HRA");
  var ta = gNum("T.A");
  var taArrears = gNum("T.A ARREARS");
  var daArrears = gNum("DA ARREARS");
  var hraArrears = gNum("HRA ARREARS");
  var npsEmprAllow = gNum("NPS EMPR ALLOW");
  var seventhPayDiff = 0; // BASIC ARREARS ignored per sheet mapping
  var otherEarnings = 0;  // TRIBAL ALLOWANCE, WASHING ALLOWANCE, CLA ignored per sheet mapping
  var totalPaySheet = gNum("TOTAL PAY");
  var grossCalc = basicPay + da + hra + ta + taArrears + daArrears + hraArrears + npsEmprAllow;
  var grossTotal = totalPaySheet > 0 ? totalPaySheet : grossCalc;

  var provFund = gNum("GPF"); // GPF ADV, DCPS REGULAR/DELAYED/RECOVERIES ignored per sheet mapping
  var profTax = gNum("PT");
  var revStamp = gNum("REVENUE STAMP");
  var npsEmprDed = gNum("NPS EMPR CONTRI"); // NPS EMPR CONTRI ARR ignored
  var npsEmpContri = gNum("NPS EMP CONTRI"); // NPS EMP CONTRI ARR ignored
  var society1 = gNum("CO-OP BANK");         // SOCIETY -I
  var lic = gNum("NGR(LIC)");
  var society2 = gNum("NGR(SOCIETY LOAN)");  // SOCIETY -II
  var society3 = gNum("NGR(RD)");            // SOCIETY -III
  var incomeTax = gNum("NGR(OTHER DEDUCTION)"); // INCOME TAX (sheet col), NGR(MISC), NGR(OTHER RECOVERY) ignored
  var otherDeductions = 0;
  var totalDeductions = provFund + profTax + revStamp + npsEmprDed + npsEmpContri +
    society1 + lic + society2 + society3 + incomeTax;

  var netSheet = gNum("EMPLOYEE NET SALARY");
  var netSalary = netSheet > 0 ? netSheet : (grossTotal - totalDeductions);

  var gpfNo = gStr("GPF NO");
  var dcpsNo = gStr("DCPS NO");
  var pfAcNo = (gpfNo && gpfNo.toUpperCase() !== "NA-" && gpfNo.toUpperCase() !== "NA") ? gpfNo : dcpsNo;
  var st = (staticMap && staticMap[target]) ? staticMap[target] : {};

  return {
    shalarthId: gStr("SHALARTH ID"),
    employeeName: gStr("EMPLOYEE NAME") || st.name || "",
    designation: gStr("DESIGNATION") || st.designation || "",
    schoolName: gStr("NAME OF SCHOOL") || "S.G.S. HIGH SCH., PACHORA",
    udiseCode: gStr("SCHOOL UDISE CODE") || "27031201718",
    ddoCode: gStr("SCHOOL SHALARTH DDO CODE"),
    monthTab: tabName,
    monthLabel: info ? info.label : tabName,
    payMatrix: gStr("PAY MATRIX") || st.payMatrix || "",
    panNo: gStr("PAN NO"),
    adharNo: gStr("ADHAR NO") || st.adharNo || "",
    pfAcNo: pfAcNo || st.pfAcNo || "",
    pranNo: gStr("PRAN NO") || st.pranNo || "",
    mobile: gStr("MOB NO") || st.mobile || "",
    bankName: gStr("BANK NAME") || st.bankName || "",
    branchName: gStr("BRANCH NAME"),
    bankAccountNo: gStr("BANK ACCOUNT NUMBER") || st.bankAccountNo || "",
    bankIfsc: gStr("BANK IFSC CODE"),
    basicPay: basicPay,
    da: da,
    daArrears: daArrears,
    seventhPayDiff: seventhPayDiff,
    hra: hra,
    ta: ta,
    npsEmprAllow: npsEmprAllow,
    taArrears: taArrears,
    hraArrears: hraArrears,
    otherEarnings: otherEarnings,
    grossTotal: grossTotal,
    provFund: provFund,
    npsEmprDed: npsEmprDed,
    npsEmpContri: npsEmpContri,
    incomeTax: incomeTax,
    profTax: profTax,
    society1: society1,
    society2: society2,
    society3: society3,
    lic: lic,
    revStamp: revStamp,
    otherDeductions: otherDeductions,
    totalDeductions: totalDeductions,
    netSalary: netSalary
  };
}

function doGetSalaryMeta(p, cb) {
  var gate = resolveSalaryAccess_(p, cb);
  if (gate.denied) return gate.denied;
  var access = gate.access;
  try {
    var salKey = "sal_meta_v1";
    var cachedMeta = (p.nocache !== "1") ? cacheGetBig_(salKey) : null;
    var months, rawEmployees;
    if (cachedMeta && cachedMeta.months && cachedMeta.rawEmployees) {
      months = cachedMeta.months;
      rawEmployees = cachedMeta.rawEmployees;
    } else {
      var salSs = sgsOpenById_(SALARY_SHEET_ID);
      months = readSalaryMonths_(salSs);
      var staticMap = readEmpStaticMap_(salSs);
      rawEmployees = buildSalaryEmployeesInternal_(salSs, months, staticMap);
      cachePutBig_(salKey, { months: months, rawEmployees: rawEmployees }, 600);
    }

    var outEmployees;
    if (access.selfService) {
      outEmployees = access.mobile10
        ? rawEmployees.filter(function(e) { return empMatchesMobile10_(e, access.mobile10); }).map(toPublicSalaryEmp_)
        : [];
    } else {
      outEmployees = rawEmployees.map(toPublicSalaryEmp_);
    }

    return wrap(cb, {
      status: "ok",
      selfService: access.selfService,
      months: months,
      employees: outEmployees
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: "शालार्थ शीट त्रुटी: " + err.message });
  }
}

function authorizeSelfServiceShalarthId_(salSs, staticMap, access, requestedSid, cb) {
  if (!access.mobile10) {
    return {
      denied: wrap(cb, {
        status: "error",
        code: "forbidden",
        message: "तुमच्या Login खात्यात १० अंकी मोबाईल क्रमांक नोंदवलेला नाही. कृपया Super Master शी संपर्क साधा."
      })
    };
  }
  var months = readSalaryMonths_(salSs);
  var rawEmployees = buildSalaryEmployeesInternal_(salSs, months, staticMap);
  var matched = rawEmployees.filter(function(e) { return empMatchesMobile10_(e, access.mobile10); });
  if (matched.length === 0) {
    return {
      denied: wrap(cb, {
        status: "error",
        code: "forbidden",
        message: "तुमचा मोबाईल क्रमांक (" + access.mobile10 + ") शालार्थ पगार शीटमधील नोंदीशी जुळला नाही."
      })
    };
  }
  var reqUpper = salStr_(requestedSid).toUpperCase();
  if (reqUpper) {
    for (var i = 0; i < matched.length; i++) {
      if (salStr_(matched[i].shalarthId).toUpperCase() === reqUpper) {
        return { shalarthId: matched[i].shalarthId, months: months };
      }
    }
    return {
      denied: wrap(cb, {
        status: "error",
        code: "forbidden",
        message: "फक्त स्वतःचाच पगार दाखला पाहण्याचा अधिकार आहे."
      })
    };
  }
  return { shalarthId: matched[0].shalarthId, months: months };
}

function doGetSalaryRecord(p, cb) {
  var gate = resolveSalaryAccess_(p, cb);
  if (gate.denied) return gate.denied;
  var access = gate.access;
  try {
    var sid = salStr_(p.shalarthId);
    var monthTab = salStr_(p.monthTab);
    if (!monthTab || (!access.selfService && !sid)) {
      return wrap(cb, { status: "error", message: "Shalarth ID आणि महिना आवश्यक आहे." });
    }
    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var staticMap = readEmpStaticMap_(salSs);
    if (access.selfService) {
      var authSid = authorizeSelfServiceShalarthId_(salSs, staticMap, access, sid, cb);
      if (authSid.denied) return authSid.denied;
      sid = authSid.shalarthId;
    }
    var sh = salSs.getSheetByName(monthTab);
    if (!sh) {
      return wrap(cb, { status: "error", message: "शीट सापडली नाही: " + monthTab });
    }
    var slip = readMonthSlipForEmployee_(sh, monthTab, sid, staticMap);
    if (!slip) {
      return wrap(cb, { status: "error", message: monthTab + " मध्ये Shalarth ID '" + sid + "' ची नोंद सापडली नाही." });
    }
    return wrap(cb, { status: "ok", slip: slip });
  } catch (err) {
    return wrap(cb, { status: "error", message: "पगार नोंद त्रुटी: " + err.message });
  }
}

function doGetAnnualSalary(p, cb) {
  var gate = resolveSalaryAccess_(p, cb);
  if (gate.denied) return gate.denied;
  var access = gate.access;
  try {
    var sid = salStr_(p.shalarthId);
    var fy = salStr_(p.fy);
    if (!fy || (!access.selfService && !sid)) {
      return wrap(cb, { status: "error", message: "Shalarth ID आणि आर्थिक वर्ष (FY) आवश्यक आहे." });
    }
    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var staticMap = readEmpStaticMap_(salSs);
    var allMonths;
    if (access.selfService) {
      var authSid = authorizeSelfServiceShalarthId_(salSs, staticMap, access, sid, cb);
      if (authSid.denied) return authSid.denied;
      sid = authSid.shalarthId;
      allMonths = authSid.months;
    } else {
      allMonths = readSalaryMonths_(salSs);
    }

    var fyMonths = [];
    for (var i = 0; i < allMonths.length; i++) {
      var info = parseMonthTabInfo_(allMonths[i].tabName);
      if (info && info.fy === fy) {
        fyMonths.push({ tabName: allMonths[i].tabName, sortKey: info.sortKey });
      }
    }
    fyMonths.sort(function(a, b) { return a.sortKey - b.sortKey; });

    var slips = [];
    for (var j = 0; j < fyMonths.length; j++) {
      var sh = salSs.getSheetByName(fyMonths[j].tabName);
      var slip = readMonthSlipForEmployee_(sh, fyMonths[j].tabName, sid, staticMap);
      if (slip) slips.push(slip);
    }

    var st = staticMap[sid.toUpperCase()] || {};
    var lastSlip = slips.length > 0 ? slips[slips.length - 1] : null;
    var emp = {
      shalarthId: sid,
      name: (lastSlip && lastSlip.employeeName) || st.name || "",
      designation: (lastSlip && lastSlip.designation) || st.designation || "",
      mobile: (lastSlip && lastSlip.mobile) || st.mobile || "",
      panNo: (lastSlip && lastSlip.panNo) || "",
      adharNo: (lastSlip && lastSlip.adharNo) || st.adharNo || "",
      pfAcNo: (lastSlip && lastSlip.pfAcNo) || st.pfAcNo || "",
      pranNo: (lastSlip && lastSlip.pranNo) || st.pranNo || "",
      payMatrix: (lastSlip && lastSlip.payMatrix) || st.payMatrix || "",
      bankName: (lastSlip && lastSlip.bankName) || st.bankName || "",
      bankAccountNo: (lastSlip && lastSlip.bankAccountNo) || st.bankAccountNo || ""
    };

    return wrap(cb, { status: "ok", fy: fy, employee: emp, months: slips });
  } catch (err) {
    return wrap(cb, { status: "error", message: "वार्षिक पगार विवरणपत्र त्रुटी: " + err.message });
  }
}

// ============================================================================
// ADMIN HELPERS (Apps Script Editor मधून Run करा)
// 1) auditStaffMobileMatches()   -> 84 कर्मचारी vs Users sheet पडताळणी
// 2) provisionMissingStaffUsers() -> शिल्लक कर्मचाऱ्यांची 'staff' खाती (Pass@1234) तयार करा
// ============================================================================
function auditStaffMobileMatches() {
  var salSs = sgsOpenById_(SALARY_SHEET_ID);
  var months = readSalaryMonths_(salSs);
  var staticMap = readEmpStaticMap_(salSs);
  var emps = buildSalaryEmployeesInternal_(salSs, months, staticMap);

  var uSh = getUsersSheet();
  ensureCols_(uSh, 6);
  var uRows = uSh.getLastRow() > 1 ? uSh.getRange(2, 1, uSh.getLastRow() - 1, 6).getValues() : [];

  var userByMob = {};
  var userMobsList = [];
  for (var i = 0; i < uRows.length; i++) {
    var uname = salStr_(uRows[i][0]);
    if (!uname) continue;
    var role = normRole_(uRows[i][2]);
    var label = salStr_(uRows[i][3]);
    var mUser = last10Digits_(uname);
    var mCol6 = last10Digits_(uRows[i][5]);
    var entry = { row: i + 2, username: uname, role: role, label: label, mUser: mUser, mCol6: mCol6 };
    if (mUser) userByMob[mUser] = entry;
    if (mCol6) userByMob[mCol6] = entry;
    if (role === "teacher" || role === "peon" || role === "staff") {
      userMobsList.push(entry);
    }
  }

  var matched = [];
  var missingUser = [];
  var noMobile = [];
  var empMobSet = {};
  var roleCounts = {};

  for (var e = 0; e < emps.length; e++) {
    var emp = emps[e];
    var m1 = last10Digits_(emp.mobile);
    var m2 = last10Digits_(emp._altMobile);
    if (m1) empMobSet[m1] = true;
    if (m2) empMobSet[m2] = true;

    if (!m1 && !m2) {
      noMobile.push(emp.name + " (" + emp.shalarthId + ")");
      continue;
    }
    var hit = (m1 && userByMob[m1]) || (m2 && userByMob[m2]);
    if (hit) {
      matched.push(emp.name + " -> " + hit.username + " [" + hit.role + "]");
      roleCounts[hit.role] = (roleCounts[hit.role] || 0) + 1;
    } else {
      missingUser.push(emp.name + " (" + emp.shalarthId + ") | Mob: " + (m1 || m2));
    }
  }

  var unmatchedUsers = [];
  for (var u = 0; u < userMobsList.length; u++) {
    var ue = userMobsList[u];
    var mEff = ue.mCol6 || ue.mUser;
    if (!mEff || !empMobSet[mEff]) {
      unmatchedUsers.push("Row " + ue.row + ": " + ue.username + " [" + ue.role + "] (" + ue.label + ")");
    }
  }

  Logger.log("=== SHALARTH vs USERS AUDIT ===");
  Logger.log("एकूण Shalarth कर्मचारी: " + emps.length);
  Logger.log("आधीच Users मध्ये जुळलेले: " + matched.length + " -> " + JSON.stringify(roleCounts));
  Logger.log("Users मध्ये नसलेले (नवीन 'staff' बनवण्यासाठी तयार): " + missingUser.length);
  Logger.log("Shalarth मध्ये मोबाईल क्रमांक नसलेले: " + noMobile.length);
  if (missingUser.length) Logger.log("--- Missing Users List ---\n" + missingUser.join("\n"));
  if (noMobile.length) Logger.log("--- No Mobile in Shalarth ---\n" + noMobile.join("\n"));
  if (unmatchedUsers.length) Logger.log("--- Users (teacher/peon/staff) न जुळलेले मोबाईल ---\n" + unmatchedUsers.join("\n"));

  return {
    totalShalarth: emps.length,
    matchedCount: matched.length,
    roleCounts: roleCounts,
    missingUserCount: missingUser.length,
    noMobileCount: noMobile.length,
    unmatchedUsersCount: unmatchedUsers.length
  };
}

function provisionMissingStaffUsers() {
  var lock = LockService.getScriptLock();
  lockWaitTimed_(lock, 30000);
  try {
    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var months = readSalaryMonths_(salSs);
    var staticMap = readEmpStaticMap_(salSs);
    var emps = buildSalaryEmployeesInternal_(salSs, months, staticMap);

    var uSh = getUsersSheet();
    ensureCols_(uSh, 6);
    var uRows = uSh.getLastRow() > 1 ? uSh.getRange(2, 1, uSh.getLastRow() - 1, 6).getValues() : [];

    var existingMob10 = {};
    for (var i = 0; i < uRows.length; i++) {
      var m1 = last10Digits_(uRows[i][0]);
      var m2 = last10Digits_(uRows[i][5]);
      if (m1) existingMob10[m1] = true;
      if (m2) existingMob10[m2] = true;
    }

    var hashedMode = pwHashed_();
    var toAppend = [];
    var alreadyExists = 0;
    var noMobileList = [];

    for (var e = 0; e < emps.length; e++) {
      var emp = emps[e];
      var mMain = last10Digits_(emp.mobile);
      var mAlt = last10Digits_(emp._altMobile);
      if ((mMain && existingMob10[mMain]) || (mAlt && existingMob10[mAlt])) {
        alreadyExists++;
        continue;
      }
      var m10 = mMain || mAlt;
      if (!m10) {
        noMobileList.push(emp.name + " (" + emp.shalarthId + ")");
        continue;
      }
      existingMob10[m10] = true;
      var pwVal = hashedMode ? hashPassword_("Pass@1234") : "Pass@1234";
      toAppend.push([String(m10), pwVal, "staff", emp.name || String(m10), "", String(m10)]);
    }

    if (toAppend.length > 0) {
      var startRow = uSh.getLastRow() + 1;
      ensureRows_(uSh, startRow + toAppend.length - 1);
      uSh.getRange(startRow, 1, toAppend.length, 6).setValues(toAppend);
    }

    Logger.log("=== PROVISION STAFF USERS SUMMARY ===");
    Logger.log("एकूण Shalarth कर्मचारी: " + emps.length);
    Logger.log("आधीच Users मध्ये असलेले (बदल केला नाही): " + alreadyExists);
    Logger.log("नवीन 'staff' खाती तयार (Password: Pass@1234): " + toAppend.length);
    Logger.log("मोबाईल नसल्यामुळे वगळलेले: " + noMobileList.length);
    if (noMobileList.length) Logger.log("मोबाईल नसलेले:\n" + noMobileList.join("\n"));

    return {
      totalShalarth: emps.length,
      alreadyInUsers: alreadyExists,
      createdStaff: toAppend.length,
      skippedNoMobile: noMobileList.length
    };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// ही function Apps Script Editor मध्ये एकदा Run करून Google Sheet ला परवानगी (Allow) द्या
function testSalarySheetAccess() {
  var ss = sgsOpenById_(SALARY_SHEET_ID);
  var months = readSalaryMonths_(ss);
  var staticMap = readEmpStaticMap_(ss);
  var emps = buildSalaryEmployeesInternal_(ss, months, staticMap);
  Logger.log("Connected Salary Sheet: " + ss.getName() + " | Months: " + months.length + " | Employees: " + emps.length);
}

// ============================================================================
// OPTION 1C & 6A — SUPER ADMIN SECURITY & STAFF SYNC API ENDPOINTS
// ============================================================================
function requireSuperAuthed_(p) {
  if (normRole_(p.requesterRole) !== "super") {
    return {status:"error", code:"forbidden", message:"हा अधिकार फक्त Super Master ला आहे."};
  }
  if (!p._authed) {
    return {status:"error", code:"auth", message:"Token आधारित Login आवश्यक आहे — कृपया पुन्हा Login करा."};
  }
  return null;
}

function doEnableAuthEnforcementApi(d) {
  var err = requireSuperAuthed_(d);
  if (err) return err;
  try {
    if (String(d.force || "") === "1") {
      enableAuthEnforcementForce();
      return {status:"ok", mode:"updated", ref:"AUTH_ENFORCE=1(force)", message:"✅ Token सक्ती (Force) चालू केली!"};
    }
    enableAuthEnforcement();
    return {status:"ok", mode:"updated", ref:"AUTH_ENFORCE=1", message:"✅ Token सक्ती चालू केली!"};
  } catch (ex) {
    return {status:"error", message: ex.message || ex.toString()};
  }
}

function doDisableAuthEnforcementApi(d) {
  var err = requireSuperAuthed_(d);
  if (err) return err;
  try {
    disableAuthEnforcement();
    return {status:"ok", mode:"updated", ref:"AUTH_ENFORCE=0", message:"⚠️ Token सक्ती तात्पुरती बंद केली."};
  } catch (ex) {
    return {status:"error", message: ex.message || ex.toString()};
  }
}

function doHashAllPasswordsApi(d) {
  var err = requireSuperAuthed_(d);
  if (err) return err;
  try {
    var res = hashAllPasswords();
    return {
      status:"ok",
      mode:"updated",
      count: res.hashed || 0,
      ref: res.backup || "",
      extra: res,
      message: "✅ " + (res.hashed || 0) + " Password hash झाले (Backup: " + (res.backup || "—") + ")."
    };
  } catch (ex) {
    return {status:"error", message: ex.message || ex.toString()};
  }
}

function doRevokeAllSessionsApi(d) {
  var err = requireSuperAuthed_(d);
  if (err) return err;
  try {
    revokeAllSessions();
    return {status:"ok", mode:"updated", ref:"revokeAllSessions", message:"🔒 सर्व सक्रिय Session रद्द केले! आता सर्वांना पुन्हा Login करावे लागेल."};
  } catch (ex) {
    return {status:"error", message: ex.message || ex.toString()};
  }
}

function doAuditStaffUsers(p, cb) {
  try {
    if (normRole_(p.requesterRole) !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"अधिकार फक्त Super Master ला आहे."});
    }
    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var months = readSalaryMonths_(salSs);
    var staticMap = readEmpStaticMap_(salSs);
    var emps = buildSalaryEmployeesInternal_(salSs, months, staticMap);

    var uSh = getUsersSheet();
    ensureCols_(uSh, 6);
    var uRows = uSh.getLastRow() > 1 ? uSh.getRange(2, 1, uSh.getLastRow() - 1, 6).getValues() : [];

    var userByMob = {};
    var userMobsList = [];
    for (var i = 0; i < uRows.length; i++) {
      var uname = salStr_(uRows[i][0]);
      if (!uname) continue;
      var role = normRole_(uRows[i][2]);
      var label = salStr_(uRows[i][3]);
      var mUser = last10Digits_(uname);
      var mCol6 = last10Digits_(uRows[i][5]);
      var entry = { row: i + 2, username: uname, role: role, label: label, mUser: mUser, mCol6: mCol6 };
      if (mUser) userByMob[mUser] = entry;
      if (mCol6) userByMob[mCol6] = entry;
      if (role === "teacher" || role === "peon" || role === "staff") {
        userMobsList.push(entry);
      }
    }

    var matched = [];
    var missingUser = [];
    var noMobile = [];
    var empMobSet = {};
    var roleCounts = {};

    for (var e = 0; e < emps.length; e++) {
      var emp = emps[e];
      var m1 = last10Digits_(emp.mobile);
      var m2 = last10Digits_(emp._altMobile);
      if (m1) empMobSet[m1] = true;
      if (m2) empMobSet[m2] = true;
      if (!m1 && !m2) {
        noMobile.push((emp.name || "—") + " (" + emp.shalarthId + ")");
        continue;
      }
      var hit = (m1 && userByMob[m1]) || (m2 && userByMob[m2]);
      if (hit) {
        matched.push((emp.name || "") + " -> " + hit.username + " [" + hit.role + "]");
        roleCounts[hit.role] = (roleCounts[hit.role] || 0) + 1;
      } else {
        missingUser.push((emp.name || "") + " (" + emp.shalarthId + ") | Mob: " + (m1 || m2));
      }
    }

    var unmatchedUsers = [];
    for (var u = 0; u < userMobsList.length; u++) {
      var ue = userMobsList[u];
      var mEff = ue.mCol6 || ue.mUser;
      if (!mEff || !empMobSet[mEff]) {
        unmatchedUsers.push(ue.username + " [" + ue.role + "] — " + (ue.label || ""));
      }
    }

    return wrap(cb, {
      status: "ok",
      totalShalarth: emps.length,
      matchedCount: matched.length,
      roleCounts: roleCounts,
      missingUserCount: missingUser.length,
      noMobileCount: noMobile.length,
      unmatchedUsersCount: unmatchedUsers.length,
      missingUsers: missingUser,
      noMobileList: noMobile,
      unmatchedUsers: unmatchedUsers
    });
  } catch (err) {
    return wrap(cb, {status:"error", message:"कर्मचारी पडताळणी त्रुटी: " + (err.message || err.toString())});
  }
}

function doProvisionStaffUsersApi(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status:"error", code:"forbidden", message:"अधिकार फक्त Super Master ला आहे."};
  }
  if (authEnforced_() && !d._authed) {
    return {status:"error", code:"auth", message:"Token आवश्यक आहे."};
  }
  try {
    var rep = provisionMissingStaffUsers();
    return {
      status: "ok",
      mode: "created",
      count: rep.createdStaff || 0,
      ref: "created:" + (rep.createdStaff || 0),
      extra: rep,
      message: "✅ नवीन 'staff' खाती तयार: " + (rep.createdStaff || 0) + " | आधीचे: " + (rep.alreadyInUsers || 0) + " | मोबाईल नसलेले: " + (rep.skippedNoMobile || 0)
    };
  } catch (err) {
    return {status:"error", message: err.message || err.toString()};
  }
}

// ============================================================================
// FORM 16 GOOGLE DRIVE ARCHIVE (2018-19 .. 2025-26+) — PAN BASED LOOKUP
// ============================================================================
var FORM16_DRIVE_FOLDER_ID_DEFAULT = "1T8G9LAv5zZbb1NfXq-robEmpNUmBqzZx";

function getForm16DriveFolderId_() {
  try {
    var prop = PropertiesService.getScriptProperties().getProperty("FORM16_DRIVE_FOLDER_ID");
    if (prop && salStr_(prop)) return salStr_(prop);
  } catch (e) {}
  return FORM16_DRIVE_FOLDER_ID_DEFAULT;
}

function normalizePan_(v) {
  return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function resolveEmployeeForForm16Archive_(salSs, access, requestedSid, cb) {
  var months = readSalaryMonths_(salSs);
  var staticMap = readEmpStaticMap_(salSs);
  var employees = buildSalaryEmployeesInternal_(salSs, months, staticMap);

  var sid = salStr_(requestedSid);
  if (access.selfService) {
    var authRes = authorizeSelfServiceShalarthId_(salSs, staticMap, access, sid, cb);
    if (authRes.denied) return { denied: authRes.denied };
    sid = authRes.shalarthId;
  }
  if (!sid) {
    return { denied: wrap(cb, { status: "error", message: "कर्मचारी Shalarth ID आवश्यक आहे." }) };
  }

  var sidUpper = sid.toUpperCase();
  var emp = null;
  for (var i = 0; i < employees.length; i++) {
    if (salStr_(employees[i].shalarthId).toUpperCase() === sidUpper) {
      emp = employees[i];
      break;
    }
  }
  var pan = emp ? normalizePan_(emp.panNo) : "";
  if (!pan && staticMap[sidUpper] && staticMap[sidUpper].panNo) {
    pan = normalizePan_(staticMap[sidUpper].panNo);
  }
  if (!pan) {
    for (var m = 0; m < months.length && m < 6; m++) {
      var mSh = salSs.getSheetByName(months[m].tabName);
      var slip = readMonthSlipForEmployee_(mSh, months[m].tabName, sid, staticMap);
      if (slip && normalizePan_(slip.panNo)) {
        pan = normalizePan_(slip.panNo);
        break;
      }
    }
  }
  return {
    shalarthId: sid,
    name: (emp && emp.name) || (staticMap[sidUpper] && staticMap[sidUpper].name) || sid,
    panNo: pan
  };
}

function searchDriveFolderByPan_(folder, panUpper, fyLabel, out, seenFileIds, depth) {
  if (!folder || depth > 2) return;
  try {
    var q = "title contains '" + panUpper + "' and trashed = false";
    var it = folder.searchFiles(q);
    while (it.hasNext()) {
      var f = it.next();
      var fid = f.getId();
      if (seenFileIds[fid]) continue;
      var mime = String(f.getMimeType() || "");
      var fname = String(f.getName() || "");
      if (fname.toUpperCase().indexOf(panUpper) === -1) continue;
      if (mime.indexOf("pdf") === -1 && !/\.pdf$/i.test(fname)) continue;
      seenFileIds[fid] = true;
      var part = /PART[_\s\-]*A/i.test(fname) ? "Part A"
        : (/PART[_\s\-]*B/i.test(fname) ? "Part B" : "Form 16");
      var ayMatch = fname.match(/(20\d{2}[\-_]\d{2,4})/);
      var modDate = "";
      try { modDate = Utilities.formatDate(f.getLastUpdated(), "Asia/Kolkata", "dd/MM/yyyy"); } catch (eD) {}
      out.push({
        fileId: fid,
        fileName: fname,
        fyFolder: fyLabel || "Archive",
        part: part,
        assessmentYear: ayMatch ? ayMatch[1] : "",
        sizeBytes: f.getSize() || 0,
        updatedAt: modDate
      });
    }
  } catch (eSearch) {
    var itAll = folder.getFiles();
    while (itAll.hasNext()) {
      var f2 = itAll.next();
      var fid2 = f2.getId();
      if (seenFileIds[fid2]) continue;
      var fn2 = String(f2.getName() || "");
      if (fn2.toUpperCase().indexOf(panUpper) === -1) continue;
      if (String(f2.getMimeType() || "").indexOf("pdf") === -1 && !/\.pdf$/i.test(fn2)) continue;
      seenFileIds[fid2] = true;
      var part2 = /PART[_\s\-]*A/i.test(fn2) ? "Part A"
        : (/PART[_\s\-]*B/i.test(fn2) ? "Part B" : "Form 16");
      var ayM2 = fn2.match(/(20\d{2}[\-_]\d{2,4})/);
      var mod2 = "";
      try { mod2 = Utilities.formatDate(f2.getLastUpdated(), "Asia/Kolkata", "dd/MM/yyyy"); } catch (eD2) {}
      out.push({
        fileId: fid2,
        fileName: fn2,
        fyFolder: fyLabel || "Archive",
        part: part2,
        assessmentYear: ayM2 ? ayM2[1] : "",
        sizeBytes: f2.getSize() || 0,
        updatedAt: mod2
      });
    }
  }
}

function folderTreeContainsFileId_(folder, fileId, panUpper, depth) {
  if (!folder || depth > 3) return false;
  try {
    var q = "title contains '" + panUpper + "' and trashed = false";
    var it = folder.searchFiles(q);
    while (it.hasNext()) {
      if (it.next().getId() === fileId) return true;
    }
  } catch (eSearch) {
    try {
      var itAll = folder.getFiles();
      while (itAll.hasNext()) {
        if (itAll.next().getId() === fileId) return true;
      }
    } catch (eFiles) {}
  }
  if (depth < 3) {
    try {
      var subs = folder.getFolders();
      while (subs.hasNext()) {
        if (folderTreeContainsFileId_(subs.next(), fileId, panUpper, depth + 1)) return true;
      }
    } catch (eSubs) {}
  }
  return false;
}

function isFileInsideForm16Folder_(file, targetFolderId, panUpper) {
  var fileId = "";
  try { fileId = file.getId(); } catch (eId) {}
  try {
    var queue = [];
    var seenParents = {};
    var parents = file.getParents();
    while (parents.hasNext()) {
      var p0 = parents.next();
      if (p0.getId() === targetFolderId) return true;
      queue.push({ folder: p0, depth: 1 });
    }
    while (queue.length > 0) {
      var cur = queue.shift();
      var cid = cur.folder.getId();
      if (cid === targetFolderId) return true;
      if (seenParents[cid] || cur.depth >= 5) continue;
      seenParents[cid] = true;
      try {
        var gp = cur.folder.getParents();
        while (gp.hasNext()) {
          var nextP = gp.next();
          if (nextP.getId() === targetFolderId) return true;
          queue.push({ folder: nextP, depth: cur.depth + 1 });
        }
      } catch (eGp) {}
    }
  } catch (e) {}

  // Fallback for Shared/Shortcut/cross-owner subfolders: verify directly downward from rootId
  if (fileId && panUpper) {
    try {
      var rootFolder = DriveApp.getFolderById(targetFolderId);
      if (folderTreeContainsFileId_(rootFolder, fileId, panUpper, 0)) return true;
    } catch (eDown) {}
  }
  return false;
}

function testForm16DriveAccess() {
  var rootId = getForm16DriveFolderId_();
  var rootFolder = DriveApp.getFolderById(rootId);
  var subNames = [];
  var totalPdfs = 0;
  var subFolders = rootFolder.getFolders();
  while (subFolders.hasNext()) {
    var sub = subFolders.next();
    var c = 0;
    var fIt = sub.getFiles();
    while (fIt.hasNext()) { fIt.next(); c++; }
    totalPdfs += c;
    subNames.push(sub.getName() + " (" + c + " files)");
  }
  Logger.log("Folder: " + rootFolder.getName() + " [" + rootId + "]");
  Logger.log("Subfolders (" + subNames.length + "): " + subNames.join(", "));
  Logger.log("Total files across subfolders: " + totalPdfs);
  return {
    status: "ok",
    folderName: rootFolder.getName(),
    folderId: rootId,
    subfolders: subNames,
    totalFiles: totalPdfs
  };
}

function doGetForm16ArchiveList(p, cb) {
  if (!p || (typeof p === "object" && !p.action && !p.shalarthId && !p.requesterRole && !p.requesterUser)) {
    return testForm16DriveAccess();
  }
  p = p || {};
  var gate = resolveSalaryAccess_(p, cb);
  if (gate.denied) return gate.denied;
  var access = gate.access;
  try {
    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var target = resolveEmployeeForForm16Archive_(salSs, access, p.shalarthId, cb);
    if (target.denied) return target.denied;

    if (!target.panNo || !/^[A-Z]{5}\d{4}[A-Z]$/.test(target.panNo)) {
      return wrap(cb, {
        status: "error",
        message: "शालार्थ नोंदीमध्ये '" + target.name + "' यांचा वैध PAN क्रमांक सापडला नाही (पगार शीटमध्ये PAN NO तपासा)."
      });
    }

    var rootId = getForm16DriveFolderId_();
    var rootFolder = DriveApp.getFolderById(rootId);
    var files = [];
    var seenIds = {};

    var subFolders = rootFolder.getFolders();
    while (subFolders.hasNext()) {
      var sub = subFolders.next();
      var fyName = salStr_(sub.getName());
      searchDriveFolderByPan_(sub, target.panNo, fyName, files, seenIds, 1);
      try {
        var nested = sub.getFolders();
        while (nested.hasNext()) {
          searchDriveFolderByPan_(nested.next(), target.panNo, fyName, files, seenIds, 2);
        }
      } catch (eN) {}
    }
    searchDriveFolderByPan_(rootFolder, target.panNo, "Archive", files, seenIds, 0);

    files.sort(function(a, b) {
      if (a.fyFolder !== b.fyFolder) return a.fyFolder > b.fyFolder ? -1 : 1;
      return a.fileName < b.fileName ? -1 : (a.fileName > b.fileName ? 1 : 0);
    });

    return wrap(cb, {
      status: "ok",
      shalarthId: target.shalarthId,
      employeeName: target.name,
      panNo: target.panNo,
      folderId: rootId,
      files: files
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: "Google Drive Form 16 यादी त्रुटी: " + (err.message || err.toString()) });
  }
}

function doGetForm16ArchivePdf(p, cb) {
  p = p || {};
  var gate = resolveSalaryAccess_(p, cb);
  if (gate.denied) return gate.denied;
  var access = gate.access;
  try {
    var fileId = salStr_(p.fileId);
    if (!fileId) return wrap(cb, { status: "error", message: "File ID आवश्यक आहे." });

    var salSs = sgsOpenById_(SALARY_SHEET_ID);
    var target = resolveEmployeeForForm16Archive_(salSs, access, p.shalarthId, cb);
    if (target.denied) return target.denied;
    if (!target.panNo) {
      return wrap(cb, { status: "error", message: "वैध PAN क्रमांक सापडला नाही." });
    }

    var file = DriveApp.getFileById(fileId);
    var fname = String(file.getName() || "");
    if (fname.toUpperCase().indexOf(target.panNo) === -1) {
      return wrap(cb, { status: "error", code: "forbidden", message: "ही Form 16 PDF तुमच्या PAN क्रमांकाशी जुळत नाही." });
    }
    var rootId = getForm16DriveFolderId_();
    if (!isFileInsideForm16Folder_(file, rootId, target.panNo)) {
      return wrap(cb, { status: "error", code: "forbidden", message: "फक्त अधिकृत Form No. 16 फोल्डरमधील PDF डाउनलोड करता येतात." });
    }

    var blob = file.getBlob();
    var bytes = blob.getBytes();
    if (bytes.length > 6 * 1024 * 1024) {
      return wrap(cb, { status: "error", message: "PDF आकार खूप मोठा आहे (6 MB मर्यादा)." });
    }
    var b64 = Utilities.base64Encode(bytes);
    return wrap(cb, {
      status: "ok",
      fileId: fileId,
      fileName: fname,
      mimeType: "application/pdf",
      sizeBytes: bytes.length,
      base64: b64
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: "Form 16 PDF डाउनलोड त्रुटी: " + (err.message || err.toString()) });
  }
}

// =====================================================================
// ===== V19.69 — वार्षिक पदोन्नती पूर्व-तपासणी व शाळा-व्यापी फी तुलना अहवाल =====
// =====================================================================
function doGetPrePromotionCheck(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (role !== "super" && role !== "master") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही पूर्व-तपासणी फक्त Super Master / Master पाहू शकतात."});
    }
    var ss = sgsActiveSs_();
    var curYear = currentAcYear_();
    var nextYear = nextAcYear_(curYear);
    var lastClass = CLASS_ORDER_SRV[CLASS_ORDER_SRV.length - 1];
    var roster = getRosterCached_("", "", true).data || [];

    var regSeen = {}, penSeen = {};
    var dupRegs = [], dupPens = [], missingDiv = [], missingRoll = [], wrongYear = [], lastClassStudents = [];
    var classCounts = {};

    roster.forEach(function(st) {
      var rg = String(st.regNo || "").trim();
      var nm = String(st.fullName || "").trim();
      var iy = String(st.iyatta || "").trim();
      var tk = String(st.tukdi || "").trim();
      var rn = String(st.rollNo || "").trim();
      var pen = String(st.pen || "").trim();
      var yr = String(st.acYear || "").trim();
      var clsLbl = (iy + " " + tk).trim();

      classCounts[iy || "रिक्त"] = (classCounts[iy || "रिक्त"] || 0) + 1;

      if (rg) {
        var rKey = rg.toLowerCase();
        if (regSeen[rKey]) dupRegs.push(rg + " (" + nm + ", " + clsLbl + ")");
        else regSeen[rKey] = true;
      }
      if (pen) {
        var pKey = pen.toLowerCase();
        if (penSeen[pKey]) dupPens.push(pen + " — " + nm + " (" + rg + ")");
        else penSeen[pKey] = true;
      }
      if (!tk) missingDiv.push(rg + " — " + nm + " (" + iy + ")");
      if (!rn) missingRoll.push(rg + " — " + nm + " (" + clsLbl + ")");
      if (yr && yr !== curYear) wrongYear.push(rg + " — " + nm + " (" + yr + ")");
      if (iy === lastClass) lastClassStudents.push({regNo: rg, fullName: nm, tukdi: tk});
    });

    // Pending LC approval requests
    var pendingLcReqs = [];
    var lcReqSh = ss.getSheetByName("LCRequests");
    if (lcReqSh && lcReqSh.getLastRow() > 1) {
      lcReqSh.getRange(2, 1, lcReqSh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues().forEach(function(r) {
        var st = String(r[9] || "").trim().toUpperCase();
        if (st === "PENDING" || st === "APPROVED") {
          pendingLcReqs.push(String(r[4] || "") + " — " + String(r[6] || "") + " (" + String(r[7] || "") + " " + String(r[8] || "") + " • " + st + ")");
        }
      });
    }

    // 10th / Last class students without LC
    var lcSet = {};
    var lcSh = ss.getSheetByName("LC");
    if (lcSh && lcSh.getLastRow() > 1) {
      lcSh.getRange(2, 3, lcSh.getLastRow() - 1, 1).getValues().forEach(function(r) {
        var k = String(r[0] || "").trim().toLowerCase();
        if (k) lcSet[k] = true;
      });
    }
    var lastNoLc = lastClassStudents.filter(function(st) {
      return !lcSet[String(st.regNo || "").trim().toLowerCase()];
    }).map(function(st) {
      return st.regNo + " — " + st.fullName + (st.tukdi ? " (" + st.tukdi + ")" : "");
    });

    // Unsettled fee dues
    feesEnsureMigrated_();
    var concMapPp = getFeeConcessionsMap_(curYear);
    var feeMap = {};
    feesSummaryRows_(curYear).forEach(function(fr) {
      var k = String(fr[0] || "").trim().toLowerCase();
      if (k) feeMap[k] = { paid: parseFloat(fr[6]) || 0, opening: parseFloat(fr[11]) || 0 };
    });
    var duesCount = 0, duesSum = 0, lastClassDuesCount = 0, lastClassDuesSum = 0;
    roster.forEach(function(st) {
      var k = String(st.regNo || "").trim().toLowerCase();
      var f = feeMap[k] || { paid: 0, opening: 0 };
      var clsFee = getTotalFeeForClass_(st.iyatta);
      var concAmt = (k && concMapPp[k]) ? (parseFloat(concMapPp[k].amount) || 0) : 0;
      var netTotal = Math.max(0, clsFee - concAmt);
      var pending = Math.max(0, f.opening + netTotal - f.paid);
      if (pending > 0) {
        duesCount++;
        duesSum += pending;
        if (String(st.iyatta || "").trim() === lastClass) {
          lastClassDuesCount++;
          lastClassDuesSum += pending;
        }
      }
    });

    // Fresh backup status (48 hours)
    var lastBk = null;
    try { lastBk = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_BACKUP") || "null"); } catch (eBk) {}
    var bkTimeMs = (lastBk && lastBk.ok && lastBk.time) ? new Date(lastBk.time).getTime() : 0;
    var bkHoursAgo = bkTimeMs ? Math.round((Date.now() - bkTimeMs) / 3600000) : null;
    var bkFresh = !!(bkTimeMs && (Date.now() - bkTimeMs) <= 48 * 3600000);

    var checks = [
      {
        key: "backup",
        title: "ताजा Backup स्थिती (४८ तास)",
        level: bkFresh ? "ok" : "blocker",
        count: bkFresh ? 0 : 1,
        detail: bkFresh
          ? "✅ " + bkHoursAgo + " तासांपूर्वी यशस्वी Backup उपलब्ध आहे."
          : "❌ ताजा Backup आढळला नाही — पदोन्नतीपूर्वी Backup घेणे अत्यंत आवश्यक आहे.",
        items: []
      },
      {
        key: "dup_reg",
        title: "दुबार Reg No तपासणी",
        level: dupRegs.length ? "blocker" : "ok",
        count: dupRegs.length,
        detail: dupRegs.length ? "❌ " + dupRegs.length + " दुबार Reg No सापडले (पदोन्नतीपूर्वी दुरुस्त करा)." : "✅ एकही दुबार Reg No नाही.",
        items: dupRegs.slice(0, 25)
      },
      {
        key: "dup_pen",
        title: "दुबार PEN क्रमांक",
        level: dupPens.length ? "warn" : "ok",
        count: dupPens.length,
        detail: dupPens.length ? "⚠️ " + dupPens.length + " दुबार PEN क्रमांक आढळले." : "✅ एकही दुबार PEN नाही.",
        items: dupPens.slice(0, 25)
      },
      {
        key: "lc_requests",
        title: "प्रलंबित LC विनंत्या (Approval / Issue बाकी)",
        level: pendingLcReqs.length ? "warn" : "ok",
        count: pendingLcReqs.length,
        detail: pendingLcReqs.length ? "⚠️ " + pendingLcReqs.length + " LC विनंत्या प्रलंबित आहेत — बढतीपूर्वी निकाली काढा." : "✅ सर्व LC विनंत्या पूर्ण आहेत.",
        items: pendingLcReqs.slice(0, 25)
      },
      {
        key: "last_class_lc",
        title: lastClass + " (शेवटचा वर्ग) Pass-out व LC",
        level: lastClassStudents.length ? "warn" : "ok",
        count: lastNoLc.length,
        detail: lastClassStudents.length
          ? "⚠️ " + lastClass + " मध्ये " + lastClassStudents.length + " विद्यार्थी आहेत (LC बाकी: " + lastNoLc.length + ") — बढतीपूर्वी Pass-out Archive करा."
          : "✅ " + lastClass + " मध्ये शिल्लक विद्यार्थी नाहीत.",
        items: lastNoLc.slice(0, 25)
      },
      {
        key: "missing_div",
        title: "तुकडी (Division) रिकामी असलेले विद्यार्थी",
        level: missingDiv.length ? "warn" : "ok",
        count: missingDiv.length,
        detail: missingDiv.length ? "⚠️ " + missingDiv.length + " विद्यार्थ्यांची तुकडी रिकामी आहे." : "✅ सर्व विद्यार्थ्यांची तुकडी भरलेली आहे.",
        items: missingDiv.slice(0, 25)
      },
      {
        key: "missing_roll",
        title: "रोल नं. (Roll No) रिकामा असलेले विद्यार्थी",
        level: missingRoll.length ? "warn" : "ok",
        count: missingRoll.length,
        detail: missingRoll.length ? "⚠️ " + missingRoll.length + " विद्यार्थ्यांचा रोल नं. रिकामा आहे." : "✅ सर्व विद्यार्थ्यांचे रोल नं. भरलेले आहेत.",
        items: missingRoll.slice(0, 25)
      },
      {
        key: "wrong_year",
        title: "शैक्षणिक वर्ष विसंगती (चालू: " + curYear + ")",
        level: wrongYear.length ? "warn" : "ok",
        count: wrongYear.length,
        detail: wrongYear.length ? "⚠️ " + wrongYear.length + " विद्यार्थ्यांचे वर्ष " + curYear + " पेक्षा वेगळे आहे." : "✅ सर्व विद्यार्थी चालू वर्ष " + curYear + " मध्ये आहेत.",
        items: wrongYear.slice(0, 25)
      },
      {
        key: "fee_dues",
        title: "अपूर्ण फी थकबाकी आढावा",
        level: duesCount > 0 ? "warn" : "ok",
        count: duesCount,
        detail: duesCount > 0
          ? "ℹ️ " + duesCount + " विद्यार्थ्यांची एकूण ₹" + Math.round(duesSum) + " फी बाकी (" + lastClass + ": " + lastClassDuesCount + " विद्यार्थी, ₹" + Math.round(lastClassDuesSum) + ")."
          : "✅ सर्व विद्यार्थ्यांची फी पूर्ण जमा आहे.",
        items: []
      }
    ];

    var blockers = checks.filter(function(c) { return c.level === "blocker"; }).length;
    var warnings = checks.filter(function(c) { return c.level === "warn"; }).length;
    return wrap(cb, {
      status: "ok",
      currentYear: curYear,
      suggestedNewYear: nextYear,
      lastClass: lastClass,
      totalStudents: roster.length,
      ready: blockers === 0,
      blockersCount: blockers,
      warningsCount: warnings,
      checkedAt: Utilities.formatDate(new Date(), "Asia/Kolkata", "dd-MM-yyyy HH:mm"),
      classCounts: classCounts,
      checks: checks
    });
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

function doGetSchoolFeeComparison(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (role !== "super" && role !== "master") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही शाळा-व्यापी फी तुलना पाहण्याचा अधिकार फक्त Master / Super Master यांना आहे."});
    }
    feesEnsureMigrated_();
    var years = feeYearList_();
    var year = normAcYear_(p.acYear);
    var dateFrom = (p.dateFrom || "").toString().trim();
    var dateTo = (p.dateTo || "").toString().trim();
    var totalFee = getTotalFeePerStudent();
    var classFeesMap = getClassFeesMap_();
    var concMap = getFeeConcessionsMap_(year);

    var fArch = isArchivedYear_(year);
    var evSh = findYearSheet_("Fees", year);
    if (fArch && !evSh && !archiveSS_(year)) {
      return wrap(cb, {status:"error", code:"archive_missing", message:"📦 " + year + " ची Archive फाइल उघडता आली नाही."});
    }

    var roster = getRosterCached_("", "", false).data || [];
    var rosterByReg = {};
    roster.forEach(function(st) {
      var k = String(st.regNo || "").trim().toLowerCase();
      if (k) rosterByReg[k] = st;
    });

    // वर्ग-तुकडी निहाय तुलना (FeesSummary_<year> + Students roster + वर्गनिहाय फी + सवलत)
    var sumByReg = {};
    feesSummaryRows_(year).forEach(function(fr) {
      var rg = String(fr[0] || "").trim().toLowerCase();
      if (!rg) return;
      sumByReg[rg] = {
        regNo: String(fr[0] || "").trim(),
        fullName: String(fr[2] || "").trim(),
        iyatta: String(fr[3] || "").trim(),
        tukdi: String(fr[4] || "").trim(),
        paid: parseFloat(fr[6]) || 0,
        opening: parseFloat(fr[11]) || 0
      };
    });

    var groups = {};
    function ensureGrp(iy, tk) {
      var key = (iy || "इतर") + "|" + (tk || "");
      if (!groups[key]) {
        groups[key] = {
          iyatta: iy || "इतर",
          tukdi: tk || "",
          classFee: getTotalFeeForClass_(iy),
          students: 0,
          paidFull: 0,
          partial: 0,
          unpaid: 0,
          concessionSum: 0,
          expected: 0,
          openingDue: 0,
          collected: 0,
          pending: 0,
          pct: 0
        };
      }
      return groups[key];
    }

    if (year === currentAcYear_()) {
      roster.forEach(function(st) {
        var iy = String(st.iyatta || "").trim();
        var g = ensureGrp(iy, String(st.tukdi || "").trim());
        var k = String(st.regNo || "").trim().toLowerCase();
        var f = sumByReg[k];
        var paid = f ? f.paid : 0;
        var opening = f ? f.opening : 0;
        var clsFee = getTotalFeeForClass_(iy);
        var concAmt = (k && concMap[k]) ? (parseFloat(concMap[k].amount) || 0) : 0;
        var netTotal = Math.max(0, clsFee - concAmt);
        var exp = opening + netTotal;
        var pend = Math.max(0, exp - paid);
        g.students++;
        g.concessionSum += concAmt;
        g.expected += exp;
        g.openingDue += opening;
        g.collected += paid;
        g.pending += pend;
        if (pend <= 0 && exp > 0) g.paidFull++;
        else if (paid > 0) g.partial++;
        else g.unpaid++;
      });
    } else {
      Object.keys(sumByReg).forEach(function(k) {
        var f = sumByReg[k];
        var st = rosterByReg[k];
        var iy = f.iyatta || (st ? st.iyatta : "");
        var g = ensureGrp(iy, f.tukdi || (st ? st.tukdi : ""));
        var clsFee = getTotalFeeForClass_(iy);
        var concAmt = (k && concMap[k]) ? (parseFloat(concMap[k].amount) || 0) : 0;
        var netTotal = Math.max(0, clsFee - concAmt);
        var exp = f.opening + netTotal;
        var pend = Math.max(0, exp - f.paid);
        g.students++;
        g.concessionSum += concAmt;
        g.expected += exp;
        g.openingDue += f.opening;
        g.collected += f.paid;
        g.pending += pend;
        if (pend <= 0 && exp > 0) g.paidFull++;
        else if (f.paid > 0) g.partial++;
        else g.unpaid++;
      });
    }

    var TUKDI_ORD = ["अ","ब","क","ड","इ","फ","ग","ह","आय"];
    var classRows = Object.keys(groups).map(function(k) {
      var g = groups[k];
      g.expected = Math.round(g.expected);
      g.concessionSum = Math.round(g.concessionSum);
      g.openingDue = Math.round(g.openingDue);
      g.collected = Math.round(g.collected);
      g.pending = Math.round(g.pending);
      g.pct = g.expected > 0 ? Math.round((g.collected / g.expected) * 1000) / 10 : 0;
      return g;
    });
    classRows.sort(function(a, b) {
      var ca = classSortKey_(a.iyatta), cb2 = classSortKey_(b.iyatta);
      if (ca !== cb2) return ca - cb2;
      var ta = TUKDI_ORD.indexOf(a.tukdi), tb = TUKDI_ORD.indexOf(b.tukdi);
      if (ta !== tb) return (ta === -1 ? 99 : ta) - (tb === -1 ? 99 : tb);
      return a.tukdi < b.tukdi ? -1 : (a.tukdi > b.tukdi ? 1 : 0);
    });

    var totStudents = 0, totPaidFull = 0, totPartial = 0, totUnpaid = 0;
    var totExpected = 0, totOpening = 0, totCollected = 0, totPending = 0, totConcession = 0;
    classRows.forEach(function(g) {
      totStudents += g.students;
      totPaidFull += g.paidFull;
      totPartial += g.partial;
      totUnpaid += g.unpaid;
      totConcession += g.concessionSum;
      totExpected += g.expected;
      totOpening += g.openingDue;
      totCollected += g.collected;
      totPending += g.pending;
    });
    var overallPct = totExpected > 0 ? Math.round((totCollected / totExpected) * 1000) / 10 : 0;

    // तारखेनुसार फी वसुली रजिस्टर (Fees_<year> मधून प्रत्येक जमा/दुरुस्ती नोंद)
    var register = [];
    var dailyMap = {};
    if (evSh && evSh.getLastRow() > 1) {
      var evCols = Math.min(13, Math.max(11, evSh.getLastColumn()));
      var evRows = evSh.getRange(2, 1, evSh.getLastRow() - 1, evCols).getValues();
      var prevPaidByReg = {};
      for (var i = 0; i < evRows.length; i++) {
        var r = evRows[i];
        var rg = String(r[1] || "").trim().toLowerCase();
        if (!rg) continue;
        if (String(r[10] || "") === "OPENING") continue;
        var cumPaid = parseFloat(r[8]) || 0;
        var prevPaid = prevPaidByReg[rg] || 0;
        var instAmt = Math.round(cumPaid - prevPaid);
        prevPaidByReg[rg] = cumPaid;

        var dtIso = dsParseDay_(r[0]) || fmt(r[0]) || String(r[0] || "").slice(0, 10);
        if (dateFrom && dtIso < dateFrom) continue;
        if (dateTo && dtIso > dateTo) continue;

        var rcpt = evCols >= 12 ? String(r[11] || "").trim() : "";
        var note = evCols >= 13 ? String(r[12] || "").trim() : "";

        register.push({
          date: dtIso,
          receiptNo: rcpt,
          note: note,
          regNo: String(r[1] || "").trim(),
          fullName: String(r[3] || "").trim(),
          iyatta: String(r[4] || "").trim(),
          tukdi: String(r[5] || "").trim(),
          amount: instAmt,
          cumPaid: Math.round(cumPaid),
          pending: Math.max(0, Math.round(parseFloat(r[9]) || 0)),
          updatedBy: String(r[10] || "").trim()
        });
        if (!dailyMap[dtIso]) dailyMap[dtIso] = { date: dtIso, count: 0, amount: 0 };
        dailyMap[dtIso].count++;
        dailyMap[dtIso].amount += instAmt;
      }
    }
    register.reverse();
    var registerTotal = register.reduce(function(acc, x) { return acc + x.amount; }, 0);
    var dailyTotals = Object.keys(dailyMap).sort().reverse().map(function(k) { return dailyMap[k]; });

    return wrap(cb, {
      status: "ok",
      acYear: year,
      years: years,
      totalFeePerStudent: totalFee,
      classFees: classFeesMap,
      archived: fArch,
      totals: {
        students: totStudents,
        paidFull: totPaidFull,
        partial: totPartial,
        unpaid: totUnpaid,
        concessionSum: totConcession,
        expected: totExpected,
        openingDue: totOpening,
        collected: totCollected,
        pending: totPending,
        pct: overallPct
      },
      classes: classRows,
      registerCount: register.length,
      registerTotal: registerTotal,
      register: register.slice(0, 600),
      dailyTotals: dailyTotals.slice(0, 90)
    });
  } catch (err) {
    return wrap(cb, {status:"error", message:err.toString()});
  }
}

// =====================================================================
// ===== V19.72 — मासिक बॅकअप (दर १० तारखेला), Att_Summary, Drive CSV व Backup Viewer =====
// =====================================================================
var _monthlyArchMemo = {};
var ATT_SUMMARY_HEADERS = ["Month", "RegNo", "FullName", "Iyatta", "Tukdi", "WorkingDays", "Absent", "ApprovedLeave", "Present", "Pct", "EffectivePct", "UpdatedAt"];
var MONTHLY_BACKUP_SHEETS = [
  { key: "Attendance", label: "गैरहजर हजेरी (Attendance)" },
  { key: "AttMarks", label: "वर्गनिहाय हजेरी सारांश (AttMarks)" },
  { key: "AttSummary", label: "मासिक विद्यार्थी गोषवारा (AttSummary)" },
  { key: "StudentAudit", label: "विद्यार्थी बदल इतिहास (StudentAudit)" },
  { key: "Log", label: "कृती लॉग (Log)" },
  { key: "Usage", label: "वापर आकडेवारी (Usage)" },
  { key: "PerfLog", label: "वेग लॉग (PerfLog)" },
  { key: "ClientErrors", label: "ॲप त्रुटी लॉग (ClientErrors)" }
];

function getMonthlyArchiveSS_(year, create) {
  year = String(year || currentAcYear_()).trim();
  if (!create && _monthlyArchMemo[year]) return _monthlyArchMemo[year];
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("MONTHLY_ARCHIVE_SS_ID_" + year);
  if (id) {
    try {
      var opened = sgsOpenById_(id);
      _monthlyArchMemo[year] = opened;
      return opened;
    } catch (e) {}
  }
  if (!create) return null;
  var ss2 = SpreadsheetApp.create("SGS_Monthly_Archive_" + year);
  try { DriveApp.getFileById(ss2.getId()).moveTo(getDataFolder_()); } catch (eMv) {}
  props.setProperty("MONTHLY_ARCHIVE_SS_ID_" + year, ss2.getId());
  try { props.setProperty("MONTHLY_ARCHIVE_SS_URL_" + year, ss2.getUrl()); } catch (eU) {}
  _monthlyArchMemo[year] = ss2;
  return ss2;
}
function monthlyArchSS_(year, create) {
  return getMonthlyArchiveSS_(year, !!create);
}
function monthlyArchSheet_(name) {
  var y = sheetYearOf_(name);
  if (y) {
    var mAr = monthlyArchSS_(y, false);
    if (mAr) {
      var shM = mAr.getSheetByName(name);
      if (shM) return shM;
    }
  }
  return archiveSheet_(name);
}
function getMonthlyArchiveFolder_(create) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("MONTHLY_ARCHIVE_FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  if (!create) return null;
  var parent = getDataFolder_();
  var it = parent.getFoldersByName("SGS_Archive_Logs");
  var f = it.hasNext() ? it.next() : parent.createFolder("SGS_Archive_Logs");
  props.setProperty("MONTHLY_ARCHIVE_FOLDER_ID", f.getId());
  return f;
}
function readAttSummaryForStudentYear_(year, regNo) {
  var out = {};
  try {
    var rg = String(regNo || "").trim().toLowerCase();
    if (!rg) return out;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Att_Summary_" + year) || monthlyArchSheet_("Att_Summary_" + year);
    if (!sh || sh.getLastRow() < 2) return out;
    var rows = readRowsAt_(sh, findRowsByValue_(sh, 2, rg), ATT_SUMMARY_HEADERS.length);
    rows.forEach(function(r) {
      var mo = String(r[0] || "").trim();
      if (!mo) return;
      out[mo] = {
        workingDays: parseInt(r[5], 10) || 0,
        absent: parseInt(r[6], 10) || 0,
        approvedLeave: parseInt(r[7], 10) || 0,
        present: parseInt(r[8], 10) || 0
      };
    });
  } catch (e) {}
  return out;
}

function getMonthlyArchiveConfigObj_() {
  var def = {
    auto10thEnabled: false,
    archiveAttendance: true,
    archiveAudit: true,
    csvAgeMonths: 6,
    autoTrim: true,
    pruneTempDays: 30
  };
  try {
    var raw = PropertiesService.getScriptProperties().getProperty("MONTHLY_ARCHIVE_CFG");
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === "object") {
        def.auto10thEnabled = !!p.auto10thEnabled;
        if (typeof p.archiveAttendance === "boolean") def.archiveAttendance = p.archiveAttendance;
        if (typeof p.archiveAudit === "boolean") def.archiveAudit = p.archiveAudit;
        if (p.csvAgeMonths !== undefined) def.csvAgeMonths = Math.max(1, Math.min(36, parseInt(p.csvAgeMonths, 10) || 6));
        if (typeof p.autoTrim === "boolean") def.autoTrim = p.autoTrim;
        if (p.pruneTempDays !== undefined) def.pruneTempDays = Math.max(7, Math.min(180, parseInt(p.pruneTempDays, 10) || 30));
      }
    }
  } catch (e) {}
  return def;
}
function hasMonthly10thTrigger_() {
  try {
    return ScriptApp.getProjectTriggers().some(function(t) { return t.getHandlerFunction() === "monthly10thMaintenance"; });
  } catch (e) { return false; }
}
function setupMonthly10thTrigger_(enable) {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === "monthly10thMaintenance") ScriptApp.deleteTrigger(t);
  });
  if (enable) {
    ScriptApp.newTrigger("monthly10thMaintenance").timeBased().onMonthDay(10).atHour(3).create();
  }
}

function monthKeyShift_(ymDash, deltaMonths) {
  var m = /^(\d{4})-(\d{2})$/.exec(String(ymDash || "").trim());
  if (!m) return "";
  var y = parseInt(m[1], 10), mo = parseInt(m[2], 10) - 1 + deltaMonths;
  var d = new Date(y, mo, 1);
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2);
}
function defaultMonthlyArchiveCutoff_(includePrevMonth) {
  var today = todayStr(); // yyyy-MM-dd (IST)
  var curMonth = today.slice(0, 7);
  var day = parseInt(today.slice(8, 10), 10) || 1;
  // १० तारखेनंतर किंवा मॅन्युअल IncludePrev वर मागचा बंद महिना (<= curMonth - 1); अन्यथा <= curMonth - 2
  return (includePrevMonth || day >= 10) ? monthKeyShift_(curMonth, -1) : monthKeyShift_(curMonth, -2);
}

function buildAndSaveMonthlyAttSummary_(monthDash) {
  try {
    var monthKey = monthDash.replace("-", "_");
    var ss = sgsActiveSs_();
    var attSh = ss.getSheetByName("Attendance_" + monthKey);
    var marksSh = ss.getSheetByName("AttMarks_" + monthKey);
    if (!attSh && !marksSh) return { built: 0, year: "" };

    var acY = acYearOfDate_(monthDash + "-15");
    var roster = getRosterCached_("", "", false).data;
    var workByDiv = {};
    if (marksSh && marksSh.getLastRow() > 1) {
      marksSh.getRange(2, 1, marksSh.getLastRow() - 1, 3).getValues().forEach(function(r) {
        var dt = fmt(r[0]);
        if (!dt || dt.slice(0, 7) !== monthDash) return;
        var dv = String(r[1] || "").trim() + "|" + String(r[2] || "").trim();
        (workByDiv[dv] = workByDiv[dv] || {})[dt] = true;
      });
    }
    var absByReg = {}, absReasonByReg = {};
    if (attSh && attSh.getLastRow() > 1) {
      attSh.getRange(2, 1, attSh.getLastRow() - 1, 9).getValues().forEach(function(r) {
        var dt = fmt(r[1]);
        if (!dt || dt.slice(0, 7) !== monthDash) return;
        var dv = String(r[2] || "").trim() + "|" + String(r[3] || "").trim();
        (workByDiv[dv] = workByDiv[dv] || {})[dt] = true;
        var rg = String(r[4] || "").trim().toLowerCase();
        if (!rg) return;
        (absByReg[rg] = absByReg[rg] || {})[dt] = true;
        (absReasonByReg[rg] = absReasonByReg[rg] || {})[dt] = String(r[7] || "").trim();
      });
    }
    var ts = istTimestamp_();
    var sumRows = [];
    roster.forEach(function(st) {
      var dv = String(st.iyatta || "").trim() + "|" + String(st.tukdi || "").trim();
      var days = Object.keys(workByDiv[dv] || {});
      if (!days.length) return;
      var rg = String(st.regNo || "").trim().toLowerCase();
      var absMap = absByReg[rg] || {}, rsnMap = absReasonByReg[rg] || {};
      var absCnt = 0, apvCnt = 0;
      days.forEach(function(d) {
        if (absMap[d]) {
          absCnt++;
          if (isApprovedLeaveReason_(rsnMap[d])) apvCnt++;
        }
      });
      var wd = days.length, pres = Math.max(0, wd - absCnt);
      var pct = wd ? Math.round(pres * 1000 / wd) / 10 : 0;
      var effPct = wd ? Math.round((pres + apvCnt) * 1000 / wd) / 10 : 0;
      sumRows.push([monthDash, st.regNo, st.fullName || "", st.iyatta || "", st.tukdi || "", wd, absCnt, apvCnt, pres, pct, effPct, ts]);
    });
    if (!sumRows.length) return { built: 0, year: acY };

    var sumSh = getOrCreateSheet("Att_Summary_" + acY, ATT_SUMMARY_HEADERS);
    if (sumSh.getLastRow() > 1) {
      var oldVals = sumSh.getRange(2, 1, sumSh.getLastRow() - 1, ATT_SUMMARY_HEADERS.length).getValues();
      var kept = oldVals.filter(function(r) { return String(r[0] || "").trim() !== monthDash; });
      if (kept.length !== oldVals.length) {
        sumSh.getRange(2, 1, oldVals.length, ATT_SUMMARY_HEADERS.length).clearContent();
        if (kept.length) sumSh.getRange(2, 1, kept.length, ATT_SUMMARY_HEADERS.length).setValues(kept);
      }
    }
    var writeRow = sumSh.getLastRow() + 1;
    // जर clearContent नंतर lastRow जुनीच असेल तर प्रत्यक्षात रिकाम्या नसलेल्या ओळी नंतर लिहा
    if (sumSh.getLastRow() > 1) {
      var colA = sumSh.getRange(2, 1, sumSh.getLastRow() - 1, 1).getValues();
      var nonEmpty = 0;
      for (var k = 0; k < colA.length; k++) { if (String(colA[k][0] || "").trim()) nonEmpty = k + 1; }
      writeRow = nonEmpty + 2;
    }
    ensureRows_(sumSh, writeRow + sumRows.length - 1);
    sumSh.getRange(writeRow, 1, sumRows.length, ATT_SUMMARY_HEADERS.length).setValues(sumRows);
    return { built: sumRows.length, year: acY };
  } catch (e) {
    return { built: 0, year: "", error: e.toString() };
  }
}

function moveSheetToBookVerified_(srcSS, sh, destSS, destName) {
  var name = destName || sh.getName();
  var srcRows = sh.getLastRow();
  var target = destSS.getSheetByName(name);
  if (target && target.getLastRow() !== srcRows) {
    destSS.deleteSheet(target);
    target = null;
  }
  if (!target) {
    var cp = sh.copyTo(destSS);
    cp.setName(name);
    if (cp.getLastRow() !== srcRows) {
      destSS.deleteSheet(cp);
      return { ok: false, freed: 0 };
    }
  }
  try { var def = destSS.getSheetByName("Sheet1"); if (def && destSS.getSheets().length > 1) destSS.deleteSheet(def); } catch (eD) {}
  var freed = sh.getMaxRows() * sh.getMaxColumns();
  srcSS.deleteSheet(sh);
  return { ok: true, freed: freed };
}

function sheetRowsToCsvText_(sh) {
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 1 || lc < 1) return "";
  var vals = sh.getRange(1, 1, lr, lc).getValues();
  return "\uFEFF" + vals.map(function(row) {
    return row.map(function(c) {
      var s = (c instanceof Date) ? Utilities.formatDate(c, "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss") : String(c === null || c === undefined ? "" : c);
      if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
      return s;
    }).join(",");
  }).join("\n");
}

function exportSheetToDriveCsvAndDelete_(bookSS, sh, folder, csvFileName) {
  var lr = sh.getLastRow();
  if (lr < 1) return { ok: false, freed: 0 };
  var csvText = sheetRowsToCsvText_(sh);
  if (!csvText) return { ok: false, freed: 0 };
  var oldIt = folder.getFilesByName(csvFileName);
  while (oldIt.hasNext()) oldIt.next().setTrashed(true);
  var file = folder.createFile(csvFileName, csvText, MimeType.CSV);
  if (!file || file.getSize() <= 0) return { ok: false, freed: 0 };
  var freed = sh.getMaxRows() * sh.getMaxColumns();
  if (bookSS.getSheets().length > 1) {
    bookSS.deleteSheet(sh);
  }
  return { ok: true, freed: freed, fileName: csvFileName, rows: Math.max(0, lr - 1) };
}

function shrinkAllSheetsInternal_(ss) {
  var saved = 0, trimmedNames = [], formattedCleaned = 0;
  ss.getSheets().forEach(function(sh) {
    try {
      if (sh.isSheetHidden()) return;
      var t = shrinkTarget_(sh), before = sh.getMaxRows() * sh.getMaxColumns();
      var lr = Math.max(1, sh.getLastRow()), lc = Math.max(1, sh.getLastColumn());
      var mr = sh.getMaxRows(), mc = sh.getMaxColumns();
      var didFmt = false;
      if (mc > lc) {
        try { sh.getRange(1, lc + 1, mr, mc - lc).clearFormat(); didFmt = true; } catch (eFc) {}
      }
      if (mr > lr) {
        try { sh.getRange(lr + 1, 1, mr - lr, Math.min(lc, mc)).clearFormat(); didFmt = true; } catch (eFr) {}
      }
      if (didFmt) formattedCleaned++;
      if (mc > t.cols) sh.deleteColumns(t.cols + 1, mc - t.cols);
      if (mr > t.rows) sh.deleteRows(t.rows + 1, mr - t.rows);
      var gain = before - sh.getMaxRows() * sh.getMaxColumns();
      if (gain > 0) { saved += gain; trimmedNames.push(sh.getName()); }
    } catch (e) {}
  });
  return { saved: saved, sheets: trimmedNames, formattedCleaned: formattedCleaned };
}

function parseStampPrefixYmd_(name) {
  var m = /_(\d{4})(\d{2})(\d{2})_/.exec(String(name || ""));
  return m ? (m[1] + "-" + m[2] + "-" + m[3]) : "";
}

function pruneTempBackupTabsAndDrive_(keepDays) {
  var ss = sgsActiveSs_();
  var cutoffDay = retCutoffDay_(keepDays || 30);
  var removedTabs = 0, trashedDrive = 0;
  try {
    var bk = getDeletedBackupSS_();
    ss.getSheets().forEach(function(sh) {
      var nm = sh.getName();
      if (!/^(Students_BeforeAcYearSync_|Students_BeforePromo_|Students_BeforeBulk_|DailyAttendance_OLD_|Log_OLD_)/.test(nm)) return;
      var dt = parseStampPrefixYmd_(nm);
      if (dt && dt < cutoffDay) {
        var mv = moveSheetToBookVerified_(ss, sh, bk, nm);
        if (mv.ok) removedTabs++;
      }
    });
  } catch (e1) {}
  try {
    var folder = getDataFolder_();
    var it = folder.getFiles();
    while (it.hasNext()) {
      var f = it.next();
      var fn = f.getName();
      if (fn.indexOf("_BACKUP_") === -1) continue;
      var dt2 = parseStampPrefixYmd_(fn);
      if (dt2 && dt2 < cutoffDay) {
        f.setTrashed(true);
        trashedDrive++;
      }
    }
  } catch (e2) {}
  return { removedTabs: removedTabs, trashedDrive: trashedDrive };
}

function archiveAuditRowsBeforeCutoff_(ss, cutoffMonthDash, dryRun) {
  var sh = ss.getSheetByName("Student_Audit");
  if (!sh || sh.getLastRow() < 2) return { months: [], totalRows: 0, remainingRows: 0 };
  var last = sh.getLastRow();
  var rows = sh.getRange(2, 1, last - 1, AUDIT_HEADERS.length).getValues();
  var byMonth = {}, keepRows = [], movedCount = 0;
  rows.forEach(function(r) {
    var dIso = dsParseDay_(r[0]) || fmt(r[0]);
    var ym = (dIso && dIso.length >= 7) ? dIso.slice(0, 7) : "";
    if (ym && ym <= cutoffMonthDash) {
      (byMonth[ym] = byMonth[ym] || []).push(r);
      movedCount++;
    } else {
      keepRows.push(r);
    }
  });
  if (dryRun || !movedCount) {
    return { months: Object.keys(byMonth).sort(), totalRows: movedCount, remainingRows: keepRows.length };
  }
  var okMonths = [];
  Object.keys(byMonth).sort().forEach(function(ym) {
    var acY = acYearOfDate_(ym + "-15");
    var destSS = getMonthlyArchiveSS_(acY, true);
    var tabName = "StudentAudit_" + ym.replace("-", "_");
    var destSh = destSS.getSheetByName(tabName);
    if (!destSh) {
      destSh = destSS.insertSheet(tabName);
      trimNewSheet_(destSh, AUDIT_HEADERS.length);
      destSh.getRange(1, 1, 1, AUDIT_HEADERS.length).setValues([AUDIT_HEADERS]);
      try { destSh.setFrozenRows(1); } catch (eF) {}
    }
    var batch = byMonth[ym];
    var beforeRows = destSh.getLastRow();
    ensureRows_(destSh, beforeRows + batch.length);
    destSh.getRange(beforeRows + 1, 1, batch.length, AUDIT_HEADERS.length).setValues(batch);
    if (destSh.getLastRow() >= beforeRows + batch.length) okMonths.push(ym);
  });
  if (okMonths.length === Object.keys(byMonth).length) {
    sh.getRange(2, 1, last - 1, AUDIT_HEADERS.length).clearContent();
    if (keepRows.length) {
      sh.getRange(2, 1, keepRows.length, AUDIT_HEADERS.length).setValues(keepRows);
    }
    var targetMax = Math.max(keepRows.length + 50, GRID_MIN_ROWS);
    if (sh.getMaxRows() > targetMax) {
      try { sh.deleteRows(targetMax + 1, sh.getMaxRows() - targetMax); } catch (eDel) {}
    }
  }
  return { months: okMonths, totalRows: movedCount, remainingRows: keepRows.length };
}

function runMonthlySheetArchive_(opts) {
  opts = opts || {};
  var cfg = getMonthlyArchiveConfigObj_();
  var dryRun = !!opts.dryRun;
  var includePrev = !!opts.includePrevMonth;
  var cutoffDash = (opts.cutoffMonth && /^\d{4}-\d{2}$/.test(opts.cutoffMonth))
    ? opts.cutoffMonth
    : defaultMonthlyArchiveCutoff_(includePrev);
  var cutoffKey = cutoffDash.replace("-", "_");
  var csvCutoffDash = monthKeyShift_(todayStr().slice(0, 7), -(cfg.csvAgeMonths || 6));
  var csvCutoffKey = csvCutoffDash ? csvCutoffDash.replace("-", "_") : "";

  var lock = LockService.getScriptLock();
  var locked = false;
  if (!dryRun) { lockWaitTimed_(lock, 30000); locked = true; }
  try {
    var ss = sgsActiveSs_();
    var movedSheets = [], failedSheets = [], summariesBuilt = [], csvConverted = [];
    var freedCells = 0, auditRes = { months: [], totalRows: 0, remainingRows: 0 }, trimmed = { saved: 0, sheets: [] }, pruned = { removedTabs: 0, trashedDrive: 0 };
    var archiveUrls = {};

    // १) Log_YYYY_MM, Usage_YYYY_MM, Attendance_YYYY_MM, AttMarks_YYYY_MM हलवण्याची यादी
    var candidates = [];
    ss.getSheets().forEach(function(sh) {
      var n = sh.getName(), m;
      if ((m = /^(Log|Usage)_(\d{4})_(\d{2})$/.exec(n))) {
        if ((m[2] + "_" + m[3]) <= cutoffKey) candidates.push({ sh: sh, type: m[1], ym: m[2] + "-" + m[3], key: m[2] + "_" + m[3] });
      } else if (cfg.archiveAttendance && (m = /^(Attendance|AttMarks)_(\d{4})_(\d{2})$/.exec(n))) {
        if ((m[2] + "_" + m[3]) <= cutoffKey) candidates.push({ sh: sh, type: m[1], ym: m[2] + "-" + m[3], key: m[2] + "_" + m[3] });
      }
    });

    // Attendance किंवा AttMarks हलवण्यापूर्वी Att_Summary_<Year> बनवा
    if (cfg.archiveAttendance) {
      var attMonthsDone = {};
      candidates.forEach(function(c) {
        if (c.type !== "Attendance" && c.type !== "AttMarks") return;
        if (attMonthsDone[c.ym]) return;
        attMonthsDone[c.ym] = true;
        if (dryRun) {
          summariesBuilt.push({ month: c.ym, built: -1 });
        } else {
          var sr = buildAndSaveMonthlyAttSummary_(c.ym);
          if (sr.built > 0) summariesBuilt.push({ month: c.ym, built: sr.built, year: sr.year });
        }
      });
    }

    if (dryRun) {
      candidates.forEach(function(c) {
        movedSheets.push(c.sh.getName());
        freedCells += c.sh.getMaxRows() * c.sh.getMaxColumns();
      });
    } else {
      candidates.forEach(function(c) {
        var acY = acYearOfDate_(c.ym + "-15");
        var destSS = getMonthlyArchiveSS_(acY, true);
        try { archiveUrls[acY] = destSS.getUrl(); } catch (eU) {}
        var mv = moveSheetToBookVerified_(ss, c.sh, destSS, c.sh.getName());
        if (mv.ok) {
          movedSheets.push(c.sh.getName());
          freedCells += mv.freed;
        } else {
          failedSheets.push(c.sh.getName());
        }
      });
    }

    // २) Student_Audit (मागील महिन्यांच्या ओळी)
    if (cfg.archiveAudit) {
      auditRes = archiveAuditRowsBeforeCutoff_(ss, cutoffDash, dryRun);
    }

    // ३) > csvAgeMonths (उदा. ६ महिने) जुने Log / Usage / StudentAudit / PerfLog / ClientErrors → Drive CSV (० Sheet Cells)
    if (csvCutoffKey) {
      var driveFolder = dryRun ? null : getMonthlyArchiveFolder_(true);
      var booksToScan = [ss];
      var props = PropertiesService.getScriptProperties(), allP = props.getProperties();
      Object.keys(allP).forEach(function(pk) {
        if (pk.indexOf("MONTHLY_ARCHIVE_SS_ID_") === 0) {
          try { booksToScan.push(sgsOpenById_(allP[pk])); } catch (eBk) {}
        }
      });
      booksToScan.forEach(function(bk) {
        bk.getSheets().forEach(function(sh) {
          var n = sh.getName(), m;
          if ((m = /^(Log|Usage|StudentAudit|PerfLog|ClientErrors)_(\d{4})_(\d{2})$/.exec(n))) {
            var k = m[2] + "_" + m[3];
            if (k <= csvCutoffKey) {
              var csvName = n + ".csv";
              if (dryRun) {
                csvConverted.push(csvName);
                freedCells += sh.getMaxRows() * sh.getMaxColumns();
              } else {
                var cv = exportSheetToDriveCsvAndDelete_(bk, sh, driveFolder, csvName);
                if (cv.ok) {
                  csvConverted.push(csvName);
                  if (bk.getId() === ss.getId()) freedCells += cv.freed;
                }
              }
            }
          }
        });
      });
    }

    // ४) Auto-Trim रिकाम्या Cells व जुन्या तात्पुरत्या बॅकअपची स्वच्छता
    if (!dryRun && cfg.autoTrim) {
      trimmed = shrinkAllSheetsInternal_(ss);
      freedCells += trimmed.saved;
    }
    var photoCleanup = { migrated: 0, skipped: 0 };
    if (!dryRun) {
      photoCleanup = cleanupBase64PhotosInSheet_(10);
      pruned = pruneTempBackupTabsAndDrive_(cfg.pruneTempDays || 30);
      attBump_();
      try { CacheService.getScriptCache().remove("sheetcap_v1"); } catch (eC) {}
    }

    var report = {
      status: "ok",
      dryRun: dryRun,
      ranAt: istTimestamp_(),
      cutoffMonth: cutoffDash,
      csvCutoffMonth: csvCutoffDash,
      movedCount: movedSheets.length,
      movedSheets: movedSheets,
      failedSheets: failedSheets,
      summariesBuilt: summariesBuilt,
      auditRowsMoved: auditRes.totalRows,
      auditMonths: auditRes.months,
      auditRemaining: auditRes.remainingRows,
      csvConvertedCount: csvConverted.length,
      csvConverted: csvConverted,
      trimmedCells: trimmed.saved,
      trimmedSheets: trimmed.sheets.length,
      prunedTempTabs: pruned.removedTabs,
      prunedDriveBackups: pruned.trashedDrive,
      freedCells: freedCells,
      archiveUrls: archiveUrls
    };
    if (!dryRun) {
      try { PropertiesService.getScriptProperties().setProperty("LAST_MONTHLY_ARCHIVE", JSON.stringify(report)); } catch (ePr) {}
      logAudit(opts.user || "system", opts.role || "trigger", "monthlyArchive", "moved=" + movedSheets.length + ", audit=" + auditRes.totalRows + ", csv=" + csvConverted.length + ", freed=" + freedCells);
    }
    return report;
  } finally {
    if (locked) lock.releaseLock();
  }
}

function monthly10thMaintenance() {
  var cfg = getMonthlyArchiveConfigObj_();
  if (!cfg.auto10thEnabled) return { skipped: true };
  return runMonthlySheetArchive_({ dryRun: false, includePrevMonth: true, user: "trigger10th", role: "system" });
}

function listAvailableMonthlyBackups_() {
  var byMonth = {}, archiveFiles = [], props = PropertiesService.getScriptProperties(), allP = props.getProperties();
  function addEntry(ym, sheetType, source, label) {
    if (!/^\d{4}-\d{2}$/.test(ym)) return;
    if (!byMonth[ym]) byMonth[ym] = { month: ym, types: {}, sourceLabels: {} };
    byMonth[ym].types[sheetType] = source;
    byMonth[ym].sourceLabels[sheetType] = label;
  }
  function scanBook(ss, sourceTag, label) {
    ss.getSheets().forEach(function(sh) {
      var n = sh.getName(), m;
      if ((m = /^(Attendance|AttMarks|Log|Usage|StudentAudit|PerfLog|ClientErrors)_(\d{4})_(\d{2})$/.exec(n))) {
        addEntry(m[2] + "-" + m[3], m[1], sourceTag, label);
      }
    });
  }
  var mainSS = sgsActiveSs_();
  scanBook(mainSS, "main", "मुख्य Sheet");
  if (mainSS.getSheetByName("Student_Audit")) {
    addEntry(todayStr().slice(0, 7), "StudentAudit", "main", "मुख्य Student_Audit");
  }
  mainSS.getSheets().forEach(function(sh) {
    if (sh.getName().indexOf("Att_Summary_") === 0 && sh.getLastRow() > 1) {
      var vals = sh.getRange(2, 1, Math.min(sh.getLastRow() - 1, 2000), 1).getValues();
      var seenS = {};
      vals.forEach(function(r) { var ym = String(r[0] || "").trim(); if (ym && !seenS[ym]) { seenS[ym] = 1; addEntry(ym, "AttSummary", "main", sh.getName()); } });
    }
  });
  Object.keys(allP).forEach(function(pk) {
    if (pk.indexOf("MONTHLY_ARCHIVE_SS_ID_") === 0) {
      var yr = pk.slice(22);
      try {
        var b = sgsOpenById_(allP[pk]);
        scanBook(b, "monthly_archive", "Monthly Archive (" + yr + ")");
        archiveFiles.push({ year: yr, kind: "monthly", url: allP["MONTHLY_ARCHIVE_SS_URL_" + yr] || b.getUrl(), name: b.getName() });
      } catch (e1) {}
    } else if (pk.indexOf("ARCHIVE_ID_") === 0) {
      var yr2 = pk.slice(11);
      try {
        var b2 = sgsOpenById_(allP[pk]);
        scanBook(b2, "year_archive", "Year Archive (" + yr2 + ")");
      } catch (e2) {}
    }
  });
  try {
    var folder = getMonthlyArchiveFolder_(false);
    if (folder) {
      var it = folder.getFiles();
      while (it.hasNext()) {
        var f = it.next(), fn = f.getName();
        var mc = /^(Attendance|AttMarks|Log|Usage|StudentAudit|PerfLog|ClientErrors)_(\d{4})_(\d{2})\.csv$/i.exec(fn);
        if (mc) {
          addEntry(mc[2] + "-" + mc[3], mc[1], "drive_csv", "Drive CSV (" + fn + ")");
        }
      }
    }
  } catch (e3) {}
  var months = Object.keys(byMonth).sort().reverse().map(function(ym) {
    return {
      month: ym,
      types: Object.keys(byMonth[ym].types).sort(),
      sources: byMonth[ym].types,
      labels: byMonth[ym].sourceLabels
    };
  });
  return { months: months, archiveFiles: archiveFiles };
}

function doGetMonthlyArchiveConfig(p, cb) {
  try {
    var e = authSuperMaster_(p, "मासिक बॅकअप व ऑप्टिमायझेशन");
    if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var cfg = getMonthlyArchiveConfigObj_();
    var lastRun = null;
    try { lastRun = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_MONTHLY_ARCHIVE") || "null"); } catch (eL) {}
    var avail = listAvailableMonthlyBackups_();
    var preview = runMonthlySheetArchive_({ dryRun: true, includePrevMonth: true });
    return wrap(cb, {
      status: "ok",
      config: cfg,
      triggerInstalled: hasMonthly10thTrigger_(),
      lastRun: lastRun,
      availableMonths: avail.months,
      archiveFiles: avail.archiveFiles,
      sheetTypes: MONTHLY_BACKUP_SHEETS,
      preview: preview
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doGetMonthlyBackupData(p, cb) {
  try {
    var e = authSuperMaster_(p, "मासिक बॅकअप पाहणे");
    if (e) return wrap(cb, {status: "error", code: "forbidden", message: e});
    var month = String(p.month || "").trim();
    var sheetType = String(p.sheetType || "Log").trim();
    var search = String(p.search || "").trim().toLowerCase();
    var limit = Math.max(20, Math.min(1000, parseInt(p.limit, 10) || 250));
    if (!/^\d{4}-\d{2}$/.test(month)) return wrap(cb, {status: "error", message: "महिना YYYY-MM स्वरूपात हवा."});
    var ymKey = month.replace("-", "_");
    var acY = acYearOfDate_(month + "-15");
    var headers = [], rawRows = [], source = "", sourceLabel = "";

    function readFromSheet(sh, srcTag, lbl) {
      if (!sh || sh.getLastRow() < 1) return false;
      var lr = sh.getLastRow(), lc = sh.getLastColumn();
      var vals = sh.getRange(1, 1, lr, lc).getValues();
      headers = (vals[0] || []).map(function(x) { return String(x || ""); });
      rawRows = vals.slice(1).map(function(r) {
        return r.map(function(c) {
          if (c instanceof Date) return Utilities.formatDate(c, "Asia/Kolkata", "yyyy-MM-dd HH:mm");
          return String(c === null || c === undefined ? "" : c);
        });
      });
      source = srcTag;
      sourceLabel = lbl;
      return true;
    }

    if (sheetType === "AttSummary") {
      var ss = sgsActiveSs_();
      var sumSh = ss.getSheetByName("Att_Summary_" + acY) || monthlyArchSheet_("Att_Summary_" + acY);
      if (readFromSheet(sumSh, "main", "Att_Summary_" + acY)) {
        rawRows = rawRows.filter(function(r) { return String(r[0] || "").trim() === month; });
      }
    } else {
      var tabName = sheetType + "_" + ymKey;
      var ssMain = sgsActiveSs_();
      var found = readFromSheet(ssMain.getSheetByName(tabName), "main", "मुख्य Sheet (" + tabName + ")");
      if (!found && sheetType === "StudentAudit") {
        var saSh = ssMain.getSheetByName("Student_Audit");
        if (readFromSheet(saSh, "main", "मुख्य Student_Audit (" + month + ")")) {
          rawRows = rawRows.filter(function(r) {
            var d = dsParseDay_(r[0]) || fmt(r[0]) || String(r[0] || "");
            return d.slice(0, 7) === month;
          });
        }
      }
      if (!found) {
        var mAr = monthlyArchSS_(acY, false);
        if (mAr) found = readFromSheet(mAr.getSheetByName(tabName), "monthly_archive", "Monthly Archive (" + acY + " • " + tabName + ")");
      }
      if (!found) {
        var yAr = archiveSS_(acY);
        if (yAr) found = readFromSheet(yAr.getSheetByName(tabName), "year_archive", "Year Archive (" + acY + " • " + tabName + ")");
      }
      if (!found) {
        var folder = getMonthlyArchiveFolder_(false);
        if (folder) {
          var csvIt = folder.getFilesByName(tabName + ".csv");
          if (csvIt.hasNext()) {
            var csvTxt = csvIt.next().getBlob().getDataAsString("UTF-8").replace(/^\uFEFF/, "");
            var parsed = Utilities.parseCsv(csvTxt);
            if (parsed && parsed.length) {
              headers = parsed[0] || [];
              rawRows = parsed.slice(1);
              source = "drive_csv";
              sourceLabel = "Drive CSV (" + tabName + ".csv)";
              found = true;
            }
          }
        }
      }
    }

    var totalRows = rawRows.length;
    var filtered = search ? rawRows.filter(function(r) {
      for (var i = 0; i < r.length; i++) {
        if (String(r[i] || "").toLowerCase().indexOf(search) !== -1) return true;
      }
      return false;
    }) : rawRows;
    var sliced = filtered.slice(-limit).reverse();
    return wrap(cb, {
      status: "ok",
      month: month,
      sheetType: sheetType,
      source: source,
      sourceLabel: sourceLabel,
      headers: headers,
      rows: sliced,
      totalRows: totalRows,
      filteredRows: filtered.length,
      truncated: filtered.length > limit
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doSaveMonthlyArchiveConfig(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status: "error", code: "forbidden", message: "मासिक बॅकअप सेटिंग्ज बदलण्याचा अधिकार फक्त Super Master ला आहे."};
  }
  try {
    var cur = getMonthlyArchiveConfigObj_();
    var next = {
      auto10thEnabled: (d.auto10thEnabled !== undefined) ? (String(d.auto10thEnabled) === "1" || String(d.auto10thEnabled) === "true") : cur.auto10thEnabled,
      archiveAttendance: (d.archiveAttendance !== undefined) ? (String(d.archiveAttendance) === "1" || String(d.archiveAttendance) === "true") : cur.archiveAttendance,
      archiveAudit: (d.archiveAudit !== undefined) ? (String(d.archiveAudit) === "1" || String(d.archiveAudit) === "true") : cur.archiveAudit,
      csvAgeMonths: (d.csvAgeMonths !== undefined) ? Math.max(1, Math.min(36, parseInt(d.csvAgeMonths, 10) || 6)) : cur.csvAgeMonths,
      autoTrim: (d.autoTrim !== undefined) ? (String(d.autoTrim) === "1" || String(d.autoTrim) === "true") : cur.autoTrim,
      pruneTempDays: cur.pruneTempDays
    };
    PropertiesService.getScriptProperties().setProperty("MONTHLY_ARCHIVE_CFG", JSON.stringify(next));
    var trigMsg = "";
    try {
      setupMonthly10thTrigger_(next.auto10thEnabled);
      trigMsg = next.auto10thEnabled ? "दर महिन्याच्या १० तारखेला पहाटे ३ वा. Auto-Archive सुरू!" : "Auto-Archive Trigger बंद केले.";
    } catch (eT) {
      trigMsg = "सेटिंग जतन झाले; Trigger साठी Editor मधून परवानगी द्या (" + eT.toString() + ")";
    }
    logAudit(d.requesterUser || "super", d.requesterRole || "super", "saveMonthlyArchiveConfig", JSON.stringify(next));
    return { rowIndex: 0, mode: "updated", ref: "monthlyArchiveConfig", extra: { config: next, triggerInstalled: hasMonthly10thTrigger_() }, message: "✅ " + trigMsg };
  } catch (err) {
    return {status: "error", message: err.toString()};
  }
}

function doRunMonthlyArchiveNow(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status: "error", code: "forbidden", message: "मासिक Archive चालवण्याचा अधिकार फक्त Super Master ला आहे."};
  }
  var dryRun = String(d.dryRun || "0") === "1";
  if (!dryRun && String(d.confirm || "").trim().toUpperCase() !== "ARCHIVE10") {
    return {status: "error", message: "खात्रीसाठी ARCHIVE10 टाइप करणे आवश्यक आहे."};
  }
  var res = runMonthlySheetArchive_({
    dryRun: dryRun,
    includePrevMonth: String(d.includePrevMonth || "1") === "1",
    cutoffMonth: String(d.cutoffMonth || "").trim(),
    user: d.requesterUser || "super",
    role: d.requesterRole || "super"
  });
  if (res.status !== "ok") return res;
  return {
    rowIndex: 0,
    mode: dryRun ? "preview" : "updated",
    count: res.movedCount + res.csvConvertedCount,
    ref: "monthlyArchive:" + res.cutoffMonth,
    extra: res,
    message: dryRun
      ? ("🔍 पूर्व-तपासणी: " + res.movedCount + " शीट्स, " + res.auditRowsMoved + " Audit ओळी व ~" + res.freedCells + " cells मोकळे होऊ शकतात.")
      : ("✅ मासिक Archive पूर्ण! " + res.movedCount + " शीट्स, " + res.auditRowsMoved + " Audit ओळी, " + res.csvConvertedCount + " Drive CSV आणि " + res.freedCells + " cells मोकळे केले.")
  };
}

// =====================================================================
// ===== V28.00 — Boot Bundle, Silent Refresh, Recycle Bin, Orphan Cleaner, 90d Trim, Dupes, Formula Audit & 7d Trend =====
// =====================================================================

function doRefreshSessionToken(p, cb) {
  try {
    var payload = verifyToken_(p.token);
    if (!payload) {
      return wrap(cb, {status: "error", code: "auth", message: "Session संपले — कृपया पुन्हा Login करा."});
    }
    var exp = Date.now() + TOKEN_TTL_MS;
    var fresh = signToken_({u: payload.u, r: payload.r, c: payload.c || "", exp: exp});
    return wrap(cb, {
      status: "ok",
      token: fresh,
      exp: exp,
      serverTimeMs: Date.now(),
      version: SERVER_VERSION
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doGetDashboardBootBundle(p, cb) {
  try {
    var rl = normRole_(p.requesterRole);
    var nocache = (p.nocache === "1");
    try { recordVersionRegistry_(p && p.clientType, p && p.appVersion); } catch (eVr) {}
    var rVer = deltaVer_();
    var warmCache = false;
    try { warmCache = !!CacheService.getScriptCache().get("students_all_" + rVer + "#n"); } catch (eWc) {}
    var schemaGuard = validateSheetSchema_(false);
    var dashStats = computeDashboardStatsInternal_(nocache);
    var dailySummary = null;
    if (rl === "super" || rl === "master") {
      try {
        var todayIso = todayStr();
        var dKey = "dsum_" + todayIso + "_" + attVer_() + "_" + rosterVer_() + "_" + dashVer_();
        dailySummary = (!nocache) ? cacheGetBig_(dKey) : null;
        if (!dailySummary) {
          dailySummary = dailySummaryCompute_(todayIso);
          try { cachePutBig_(dKey, dailySummary, 120); } catch (eDc) {}
        }
      } catch (eDs) {}
    }
    var acInfo = null;
    if (rl === "super" || rl === "master") {
      try {
        var acKey = "acyear_info_" + rosterVer_();
        acInfo = (!nocache) ? cacheGetBig_(acKey) : null;
        if (!acInfo) {
          acInfo = acYearInfo_();
          try { cachePutBig_(acKey, acInfo, 600); } catch (eAc) {}
        }
        acInfo.canSync = (rl === "super") && acInfo.mismatch > 0 && acInfo.future === 0 && acInfo.promoPending === 0;
      } catch (eAi) {}
    }
    var curAc = currentAcYear_();
    var yearSummary = {
      current: curAc,
      suggested: nextAcYear_(curAc),
      calendarYear: acYearOfDate_(todayStr()),
      needsRollover: needsRollover_()
    };
    return wrap(cb, {
      status: "ok",
      version: SERVER_VERSION,
      schemaVersion: SCHEMA_VERSION,
      capabilities: SERVER_CAPABILITIES,
      acYear: curAc,
      webAppUrl: getLiveWebAppUrl_(),
      serverTimeMs: Date.now(),
      serverToday: todayStr(),
      rosterVer: rVer,
      studentsCacheWarm: warmCache,
      attBackdateDays: getAttBackdateDays_(),
      schemaHealthy: schemaGuard.healthy,
      schemaIssues: schemaGuard.issues,
      healthAlerts: getHealthAlertsSummary_(false),
      versionRegistry: getVersionRegistrySummary_(),
      dashStats: dashStats,
      dailySummary: dailySummary,
      acYearInfo: acInfo,
      yearSummary: yearSummary
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doGetDeletedBackupList(p, cb) {
  try {
    var rl = normRole_(p.requesterRole);
    if (rl !== "super" && rl !== "master") {
      return wrap(cb, {status: "error", code: "forbidden", message: "Recycle Bin अधिकार फक्त Master / Super Master ला आहे."});
    }
    var type = String(p.type || "Students").trim();
    var allowedTypes = ["Students", "Scholarship", "EarlyLeave", "Transport", "Attendance", "Fees"];
    if (allowedTypes.indexOf(type) === -1) type = "Students";
    var shName = "Deleted_" + type;
    var sh = null;
    try {
      var bkId = PropertiesService.getScriptProperties().getProperty("DELETED_BACKUP_ID");
      if (bkId) sh = sgsOpenById_(bkId).getSheetByName(shName);
    } catch (eBk) {}
    if (!sh) sh = sgsActiveSs_().getSheetByName(shName);

    var items = [];
    if (sh && sh.getLastRow() > 1) {
      var lr = sh.getLastRow(), lc = Math.min(sh.getLastColumn() || 1, 36);
      var rows = sh.getRange(2, 1, lr - 1, lc).getValues();
      for (var i = rows.length - 1; i >= 0 && items.length < 80; i--) {
        var r = rows[i];
        var deletedAt = String(r[0] || "").trim();
        var deletedBy = String(r[1] || "").trim();
        var reason = String(r[2] || "").trim();
        if (!deletedAt && !r[5] && !r[4]) continue;
        var key = "", title = "", subtitle = "";
        if (type === "Students") {
          key = String(r[5] || "").trim(); // Reg No (3 + 2)
          title = String(r[13] || "").trim() || key; // Full Name (3 + 10)
          subtitle = [String(r[9] || "").trim(), String(r[10] || "").trim()].filter(Boolean).join(" ") + (key ? " • Reg: " + key : "");
        } else {
          key = String(r[4] || r[3] || "").trim();
          title = String(r[5] || r[4] || type).trim();
          subtitle = [String(r[3] || "").trim(), String(r[6] || "").trim()].filter(Boolean).join(" • ");
        }
        items.push({
          backupRow: i + 2,
          type: type,
          deletedAt: deletedAt,
          deletedBy: deletedBy,
          reason: reason,
          key: key,
          title: title,
          subtitle: subtitle
        });
      }
    }
    return wrap(cb, {status: "ok", type: type, items: items, count: items.length});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doRestoreDeletedRecord(d) {
  var rl = normRole_(d.requesterRole);
  if (rl !== "super" && rl !== "master") {
    return {status: "error", code: "forbidden", message: "नोंद रिस्टोअर करण्याचा अधिकार फक्त Master / Super Master ला आहे."};
  }
  var type = String(d.type || "Students").trim();
  var backupRow = parseInt(d.backupRow, 10) || 0;
  if (backupRow < 2) return {status: "error", message: "अवैध बॅकअप ओळ क्रमांक."};
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var shName = "Deleted_" + type;
    var bkSh = null;
    try {
      var bkId = PropertiesService.getScriptProperties().getProperty("DELETED_BACKUP_ID");
      if (bkId) bkSh = sgsOpenById_(bkId).getSheetByName(shName);
    } catch (eBk) {}
    if (!bkSh) bkSh = sgsActiveSs_().getSheetByName(shName);
    if (!bkSh || bkSh.getLastRow() < backupRow) {
      return {status: "error", message: "बॅकअप नोंद सापडली नाही (कदाचित आधीच रिस्टोअर झाली असेल)."};
    }
    var lc = bkSh.getLastColumn() || 4;
    var fullRow = bkSh.getRange(backupRow, 1, 1, lc).getValues()[0];
    var payload = fullRow.slice(3);
    var ss = sgsActiveSs_();
    var targetSheetName = (type === "EarlyLeave" ? "EarlyLeave" : type);
    var targetSh = ss.getSheetByName(targetSheetName);
    if (!targetSh) return {status: "error", message: "लक्ष्य शीट '" + targetSheetName + "' सापडली नाही."};

    var restoredLabel = String(payload[2] || payload[1] || payload[0] || "").trim();
    if (type === "Students") {
      var regNo = String(payload[2] || "").trim();
      restoredLabel = String(payload[10] || regNo || "").trim();
      if (regNo && findRowByKey(targetSh, 3, regNo) > 0) {
        return {status: "error", message: "Reg No '" + regNo + "' आधीच Students मध्ये अस्तित्वात आहे!"};
      }
      while (payload.length < MAIN_HEADERS.length) payload.push("");
      if (payload.length > MAIN_HEADERS.length) payload = payload.slice(0, MAIN_HEADERS.length);
      ensureCols_(targetSh, MAIN_HEADERS.length);
      targetSh.appendRow(payload);
      markStudentsBulkChange_();
      invalidateRosterCache_();
    } else {
      var tCols = targetSh.getLastColumn() || payload.length;
      while (payload.length < tCols) payload.push("");
      if (payload.length > tCols) payload = payload.slice(0, tCols);
      targetSh.appendRow(payload);
      invalidateDashCache_();
    }
    bkSh.deleteRow(backupRow);
    return {
      rowIndex: targetSh.getLastRow(),
      mode: "restored",
      ref: "restore:" + type + ":" + restoredLabel,
      count: 1,
      extra: {type: type, restoredLabel: restoredLabel},
      message: "✅ '" + restoredLabel + "' (" + type + ") यशस्वीरित्या परत रिस्टोअर केले!"
    };
  } catch (err) {
    return {status: "error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function extractDriveIdFromUrl_(u) {
  var s = String(u || "").trim();
  if (!s) return "";
  var m = /[?&]id=([A-Za-z0-9_-]{10,})/.exec(s) || /\/d\/([A-Za-z0-9_-]{10,})/.exec(s);
  return m ? m[1] : "";
}

function scanOrphanDrivePhotosInternal_() {
  var ss = sgsActiveSs_();
  var activeIds = {};
  ss.getSheets().forEach(function(sh) {
    var nm = sh.getName();
    if (nm !== "Students" && nm.indexOf(ARCHIVE_PREFIX) !== 0) return;
    if (sh.getLastRow() < 2 || sh.getLastColumn() < PHOTO_COL) return;
    var vals = sh.getRange(2, PHOTO_COL, sh.getLastRow() - 1, 1).getValues();
    vals.forEach(function(r) {
      var id = extractDriveIdFromUrl_(r[0]);
      if (id) activeIds[id] = true;
    });
  });
  var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
  var it = folder.getFiles();
  var totalFiles = 0, orphans = [], orphanBytes = 0, capped = false;
  while (it.hasNext()) {
    if (totalFiles >= 800) { capped = true; break; }
    var f = it.next();
    totalFiles++;
    var fid = f.getId();
    if (!activeIds[fid]) {
      var sz = 0;
      try { sz = f.getSize() || 0; } catch (eS) {}
      orphanBytes += sz;
      orphans.push({id: fid, name: f.getName(), kb: Math.round(sz / 1024)});
    }
  }
  return {
    totalFiles: totalFiles,
    orphanCount: orphans.length,
    orphanKb: Math.round(orphanBytes / 1024),
    capped: capped,
    samples: orphans.slice(0, 25),
    allOrphanIds: orphans.map(function(o) { return o.id; })
  };
}

function doScanOrphanDrivePhotos(p, cb) {
  if (normRole_(p.requesterRole) !== "super") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे."});
  }
  try {
    var res = scanOrphanDrivePhotosInternal_();
    res.status = "ok";
    delete res.allOrphanIds;
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doArchiveOrphanDrivePhotos(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे."};
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return {status: "error", message: "सर्व्हर व्यस्त आहे — कृपया पुन्हा प्रयत्न करा."};
  try {
    var scan = scanOrphanDrivePhotosInternal_();
    if (!scan.allOrphanIds.length) {
      return {rowIndex: 0, mode: "ok", count: 0, extra: {moved: 0, orphanCount: 0}, message: "✅ Drive मध्ये कोणतेही अतिरिक्त/अनाथ फोटो नाहीत!"};
    }
    var dataFolder = getDataFolder_();
    var archFolder = null;
    var sub = dataFolder.getFoldersByName("Archive_Orphan_Photos");
    archFolder = sub.hasNext() ? sub.next() : dataFolder.createFolder("Archive_Orphan_Photos");
    var maxMove = Math.min(80, scan.allOrphanIds.length);
    var moved = 0;
    for (var i = 0; i < maxMove; i++) {
      try {
        DriveApp.getFileById(scan.allOrphanIds[i]).moveTo(archFolder);
        moved++;
      } catch (eMv) {}
    }
    return {
      rowIndex: 0,
      mode: "archived",
      count: moved,
      ref: "archiveOrphanDrivePhotos",
      extra: {moved: moved, remaining: Math.max(0, scan.orphanCount - moved), freedKb: scan.orphanKb},
      message: "✅ " + moved + " अनाथ फोटो 'Archive_Orphan_Photos' फोल्डरमध्ये सुरक्षित हलवले!"
    };
  } catch (err) {
    return {status: "error", message: err.toString()};
  } finally {
    lock.releaseLock();
  }
}

function doTrimOldLogs90d(d) {
  if (normRole_(d.requesterRole) !== "super") {
    return {status: "error", code: "forbidden", message: "अधिकार फक्त Super Master ला आहे."};
  }
  var dryRun = (String(d.dryRun || "0") === "1" || String(d.dryRun || "") === "true");
  var days = Math.max(30, parseInt(d.days || "90", 10) || 90);
  var cutoffMs = Date.now() - (days * 86400000);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return {status: "error", message: "सर्व्हर व्यस्त आहे — कृपया पुन्हा प्रयत्न करा."};
  try {
    var ss = sgsActiveSs_();
    var targets = ["ClientErrors", "Health_Audit_Log", "Perf_Log", "Student_Audit", "User_Audit"];
    var bk = (!dryRun) ? getDeletedBackupSS_() : null;
    var details = [], totalMoved = 0;
    targets.forEach(function(name) {
      var sh = ss.getSheetByName(name);
      if (!sh || sh.getLastRow() < 2) return;
      var lr = sh.getLastRow(), lc = sh.getLastColumn() || 1;
      var hdrs = sh.getRange(1, 1, 1, lc).getValues()[0];
      var rows = sh.getRange(2, 1, lr - 1, lc).getValues();
      var oldRows = [], keepRows = [];
      rows.forEach(function(r) {
        var dt = parseLogDate_(r[0]);
        if (dt && dt.getTime() < cutoffMs) oldRows.push(r);
        else keepRows.push(r);
      });
      if (!oldRows.length) return;
      totalMoved += oldRows.length;
      details.push({sheet: name, oldCount: oldRows.length, keepCount: keepRows.length});
      if (!dryRun) {
        try {
          var archName = "Archive_" + name;
          var ash = bk.getSheetByName(archName);
          if (!ash) {
            ash = bk.insertSheet(archName);
            ash.getRange(1, 1, 1, lc).setValues([hdrs]);
            ash.setFrozenRows(1);
          }
          ensureRows_(ash, ash.getLastRow() + oldRows.length);
          ensureCols_(ash, lc);
          ash.getRange(ash.getLastRow() + 1, 1, oldRows.length, lc).setValues(oldRows);
        } catch (eAr) {}
        sh.getRange(2, 1, lr - 1, lc).clearContent();
        if (keepRows.length) sh.getRange(2, 1, keepRows.length, lc).setValues(keepRows);
      }
    });
    var shrinkRes = (!dryRun && totalMoved > 0) ? shrinkAllSheetsInternal_(ss) : {saved: 0};
    return {
      rowIndex: 0,
      mode: dryRun ? "preview" : "trimmed",
      count: totalMoved,
      ref: "trimOldLogs90d",
      extra: {dryRun: dryRun, days: days, totalMoved: totalMoved, freedCells: shrinkRes.saved || 0, details: details},
      message: dryRun
        ? ("🔍 पूर्व-तपासणी (" + days + "+ दिवस जुन्या): " + totalMoved + " लॉग ओळी आर्काइव्ह करण्यायोग्य आहेत.")
        : (totalMoved > 0 ? ("✅ " + totalMoved + " जुन्या लॉग ओळी सुरक्षित Archive करून मुख्य शीट हलकी केली (मोकळे सेल्स: " + (shrinkRes.saved || 0) + ")!") : "✅ " + days + " दिवसांपेक्षा जुने लॉग नाहीत.")
    };
  } catch (err) {
    return {status: "error", message: err.toString()};
  } finally {
    lock.releaseLock();
  }
}

function normIndianPhone10_(raw) {
  var s = String(raw || "").trim();
  if (!s) return "";
  var d = s.replace(/\D/g, "");
  if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
  else if (d.length === 11 && d.indexOf("0") === 0) d = d.slice(1);
  return d;
}

function formatAadhaarFull_(raw) {
  var d = String(raw || "").replace(/\D/g, "");
  if (d.length === 12) return d.slice(0, 4) + " " + d.slice(4, 8) + " " + d.slice(8, 12);
  return d;
}

function resolveTeacherScope_(obj) {
  var tIyatta = "", tTukdi = "";
  if (obj && obj._tClass) {
    var cp = String(obj._tClass).split("|");
    tIyatta = String(cp[0] || "").trim();
    tTukdi = String(cp[1] || "").trim();
  }
  if (!tIyatta && obj) {
    tIyatta = String(obj.iyatta || obj.teacherIyatta || "").trim();
    tTukdi = String(obj.tukdi || obj.teacherTukdi || "").trim();
  }
  return { iyatta: tIyatta, tukdi: tTukdi };
}

function doScanContactAndIdDuplicates(p, cb) {
  var rl = normRole_(p.requesterRole);
  if (rl !== "super" && rl !== "master" && rl !== "teacher") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master / Class Teacher ला आहे."});
  }
  var isTeacher = (rl === "teacher");
  var scope = isTeacher ? resolveTeacherScope_(p) : { iyatta: "", tukdi: "" };
  if (isTeacher && !scope.iyatta) {
    return wrap(cb, {status: "error", message: "शिक्षकाचा वर्ग उपलब्ध नाही."});
  }
  var classScopeLabel = isTeacher ? [scope.iyatta, scope.tukdi].filter(Boolean).join(" ") : "";
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) {
      return wrap(cb, {status: "ok", classScope: classScopeLabel, dupMobCount: 0, dupAadharCount: 0, dupPenCount: 0, messyPhonesCount: 0, truncated: false, items: [], messyPhones: []});
    }
    var lr = sh.getLastRow();
    var lc = Math.min(sh.getLastColumn(), MAIN_HEADERS.length);
    var rows = sh.getRange(2, 1, lr - 1, lc).getValues();
    var mobMap = {}, aadMap = {}, penMap = {};
    var messyPhones = [], messyPhonesCount = 0;
    var maxItems = 500, maxMessy = 500;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var reg = String(r[2] || "").trim();
      var nm = String(r[10] || "").trim();
      if (!reg && !nm) continue;
      var iy = String(r[6] || "").trim();
      var tk = String(r[7] || "").trim();
      var cls = [iy, tk].filter(Boolean).join(" ");
      var inScope = !isTeacher || (iy === scope.iyatta && (!scope.tukdi || tk === scope.tukdi));
      var label = nm + " (" + cls + " • " + reg + ")";
      var entry = { label: label, inScope: inScope };

      var rawMob = (lc >= 25) ? String(r[24] || "").trim() : "";
      var normMob = normIndianPhone10_(rawMob);
      if (inScope && rawMob && normMob.length === 10 && rawMob !== normMob) {
        messyPhonesCount++;
        if (messyPhones.length < maxMessy) {
          messyPhones.push({regNo: reg, fullName: nm, iyatta: iy, tukdi: tk, field: "मोबाईल", raw: rawMob, clean: normMob});
        }
      }
      var rawWa = (lc >= 28) ? String(r[27] || "").trim() : "";
      var normWa = normIndianPhone10_(rawWa);
      if (inScope && rawWa && normWa.length === 10 && rawWa !== normWa) {
        messyPhonesCount++;
        if (messyPhones.length < maxMessy) {
          messyPhones.push({regNo: reg, fullName: nm, iyatta: iy, tukdi: tk, field: "WhatsApp", raw: rawWa, clean: normWa});
        }
      }
      var rawAlt = (lc >= 29) ? String(r[28] || "").trim() : "";
      var normAlt = normIndianPhone10_(rawAlt);
      if (inScope && rawAlt && normAlt.length === 10 && rawAlt !== normAlt) {
        messyPhonesCount++;
        if (messyPhones.length < maxMessy) {
          messyPhones.push({regNo: reg, fullName: nm, iyatta: iy, tukdi: tk, field: "पर्यायी", raw: rawAlt, clean: normAlt});
        }
      }

      if (normMob.length === 10) (mobMap[normMob] = mobMap[normMob] || []).push(entry);
      var aad = String(r[5] || "").replace(/\D/g, "");
      if (aad.length === 12) (aadMap[aad] = aadMap[aad] || []).push(entry);
      var pen = String(r[8] || "").trim();
      if (pen.length >= 6) (penMap[pen] = penMap[pen] || []).push(entry);
    }
    var items = [], dupMobCount = 0, dupAadharCount = 0, dupPenCount = 0, truncated = false;
    function matchesScope_(arr) {
      if (!isTeacher) return true;
      for (var j = 0; j < arr.length; j++) { if (arr[j].inScope) return true; }
      return false;
    }
    function labelsOf_(arr) {
      return arr.map(function(x) { return x.label; });
    }
    Object.keys(aadMap).forEach(function(k) {
      var arr = aadMap[k];
      if (arr.length > 1 && matchesScope_(arr)) {
        dupAadharCount++;
        if (items.length < maxItems) items.push({kind: "आधार", value: formatAadhaarFull_(k), students: labelsOf_(arr)});
        else truncated = true;
      }
    });
    Object.keys(penMap).forEach(function(k) {
      var arr = penMap[k];
      if (arr.length > 1 && matchesScope_(arr)) {
        dupPenCount++;
        if (items.length < maxItems) items.push({kind: "PEN", value: k, students: labelsOf_(arr)});
        else truncated = true;
      }
    });
    Object.keys(mobMap).forEach(function(k) {
      var arr = mobMap[k];
      if (arr.length > 2 && matchesScope_(arr)) {
        dupMobCount++;
        if (items.length < maxItems) items.push({kind: "मोबाईल", value: k, students: labelsOf_(arr)});
        else truncated = true;
      }
    });
    if (messyPhonesCount > messyPhones.length) truncated = true;
    return wrap(cb, {
      status: "ok",
      classScope: classScopeLabel,
      dupMobCount: dupMobCount,
      dupAadharCount: dupAadharCount,
      dupPenCount: dupPenCount,
      messyPhonesCount: messyPhonesCount,
      truncated: truncated,
      items: items,
      messyPhones: messyPhones
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doCleanStudentPhones(d) {
  var rl = normRole_(d.requesterRole);
  if (rl !== "super" && rl !== "master" && rl !== "teacher") {
    return {status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master / Class Teacher ला आहे."};
  }
  var isTeacher = (rl === "teacher");
  var scope = isTeacher ? resolveTeacherScope_(d) : { iyatta: "", tukdi: "" };
  if (isTeacher && !scope.iyatta) {
    return {status: "error", message: "शिक्षकाचा वर्ग उपलब्ध नाही."};
  }
  var scopeLabel = isTeacher ? [scope.iyatta, scope.tukdi].filter(Boolean).join(" ") : "संपूर्ण शाळा";
  var dryRun = (String(d.dryRun || "0") === "1" || String(d.dryRun || "") === "true");
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return {status: "error", message: "सर्व्हर व्यस्त आहे — कृपया पुन्हा प्रयत्न करा."};
  try {
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {rowIndex: 0, mode: "ok", count: 0, message: "Students शीट रिकामी आहे."};
    var n = sh.getLastRow() - 1;
    var classVals = isTeacher ? sh.getRange(2, 7, n, 2).getValues() : null;
    var cols = [25, 28, 29]; // 1-based: Contact (Y=25), WhatsApp (AB=28), Alternate (AC=29)
    var totalFixed = 0, lc = sh.getLastColumn();
    cols.forEach(function(c1) {
      if (lc < c1) return;
      var vals = sh.getRange(2, c1, n, 1).getValues();
      var dirty = false;
      for (var i = 0; i < vals.length; i++) {
        if (isTeacher) {
          var iy = String(classVals[i][0] || "").trim();
          var tk = String(classVals[i][1] || "").trim();
          if (iy !== scope.iyatta || (scope.tukdi && tk !== scope.tukdi)) continue;
        }
        var raw = String(vals[i][0] || "").trim();
        if (!raw) continue;
        var norm = normIndianPhone10_(raw);
        if (norm.length === 10 && norm !== raw) {
          vals[i][0] = norm;
          dirty = true;
          totalFixed++;
        }
      }
      if (dirty && !dryRun) {
        sh.getRange(2, c1, n, 1).setValues(vals);
      }
    });
    if (!dryRun && totalFixed > 0) {
      markStudentsBulkChange_();
      invalidateRosterCache_();
    }
    return {
      rowIndex: 0,
      mode: dryRun ? "preview" : "cleaned",
      count: totalFixed,
      ref: "cleanStudentPhones",
      extra: {dryRun: dryRun, fixedCount: totalFixed, classScope: scopeLabel},
      message: dryRun
        ? ("🔍 पूर्व-तपासणी (" + scopeLabel + "): " + totalFixed + " मोबाईल नंबर १०-अंकी स्वरूपात स्वच्छ केले जातील.")
        : (totalFixed > 0 ? ("✅ " + totalFixed + " मोबाईल नंबर यशस्वीरित्या १०-अंकी फॉरमॅटमध्ये स्वच्छ केले! (" + scopeLabel + ")") : ("✅ सर्व मोबाईल नंबर आधीच स्वच्छ आहेत (" + scopeLabel + ")."))
    };
  } catch (err) {
    return {status: "error", message: err.toString()};
  } finally {
    lock.releaseLock();
  }
}

function doGetClassActivityLog(p, cb) {
  var rl = normRole_(p.requesterRole);
  if (rl !== "super" && rl !== "master" && rl !== "deo" && rl !== "teacher") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Class Teacher / DEO / Master / Super ला आहे."});
  }
  var fieldCat = String(p.fieldCat || "all").trim().toLowerCase();
  var isTeacher = (rl === "teacher");
  var scope = isTeacher ? resolveTeacherScope_(p) : {
    iyatta: String(p.iyatta || "").trim(),
    tukdi: String(p.tukdi || "").trim()
  };
  if (isTeacher && !scope.iyatta) {
    return wrap(cb, {status: "error", message: "शिक्षकाचा वर्ग उपलब्ध नाही."});
  }
  var limit = Math.min(Math.max(parseInt(p.limit || "50", 10) || 50, 10), 120);
  try {
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    var regToName = {};
    var regInScope = {};
    if (shStu && shStu.getLastRow() >= 2) {
      var sRows = shStu.getRange(2, 1, shStu.getLastRow() - 1, Math.min(11, shStu.getLastColumn())).getValues();
      for (var i = 0; i < sRows.length; i++) {
        var reg = String(sRows[i][2] || "").trim();
        if (!reg) continue;
        var iy = String(sRows[i][6] || "").trim();
        var tk = String(sRows[i][7] || "").trim();
        regToName[reg.toLowerCase()] = String(sRows[i][10] || "").trim();
        if (!scope.iyatta || (iy === scope.iyatta && (!scope.tukdi || tk === scope.tukdi))) {
          regInScope[reg.toLowerCase()] = true;
        }
      }
    }
    var ash = ss.getSheetByName("Student_Audit");
    var items = [];
    if (ash && ash.getLastRow() >= 2) {
      var last = ash.getLastRow();
      var take = Math.min(last - 1, 600);
      var startRow = last - take + 1;
      var aRows = ash.getRange(startRow, 1, take, AUDIT_HEADERS.length).getValues();
      for (var j = aRows.length - 1; j >= 0 && items.length < limit; j--) {
        var ar = aRows[j];
        var rNo = String(ar[3] || "").trim();
        var rKey = rNo.toLowerCase();
        if (scope.iyatta && (!rKey || !regInScope[rKey])) continue;
        var fName = String(ar[5] || "");
        if (fieldCat && fieldCat !== "all") {
          var fl = fName.toLowerCase();
          var catOk = (fieldCat === "name" && /name|नाव/.test(fl)) ||
            (fieldCat === "class" && /class|iyatta|tukdi|div|roll|वर्ग|तुकडी|रोल/.test(fl)) ||
            (fieldCat === "id" && /aadhar|pen|student|id|uid|आधार/.test(fl)) ||
            (fieldCat === "contact" && /contact|mobile|phone|whatsapp|address|पत्ता|मोबाईल/.test(fl));
          if (!catOk) continue;
        }
        items.push({
          time: auditTimeText_(ar[0]),
          user: String(ar[1] || ""),
          role: String(ar[2] || ""),
          regNo: rNo,
          studentName: rKey ? (regToName[rKey] || "") : "",
          action: String(ar[4] || ""),
          field: fName,
          oldVal: String(ar[6] || ""),
          newVal: String(ar[7] || "")
        });
      }
    }
    return wrap(cb, {
      status: "ok",
      classScope: [scope.iyatta, scope.tukdi].filter(Boolean).join(" ") || "संपूर्ण शाळा",
      items: items
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function auditSheetFormulasInternal_() {
  var ss = sgsActiveSs_();
  var sheets = ss.getSheets();
  var brokenCount = 0, volatileCount = 0, samples = [];
  var errRe = /^#(REF!|ERROR!|NAME\?|VALUE!|N\/A|DIV\/0!|NUM!)/i;
  var volRe = /\b(INDIRECT|OFFSET|NOW|TODAY|RAND|RANDBETWEEN)\s*\(/i;
  for (var s = 0; s < sheets.length; s++) {
    var sh = sheets[s];
    var lr = Math.min(sh.getLastRow(), 2500), lc = Math.min(sh.getLastColumn(), 40);
    if (lr < 1 || lc < 1) continue;
    var rng = sh.getRange(1, 1, lr, lc);
    var formulas = rng.getFormulas();
    var disp = rng.getDisplayValues();
    for (var r = 0; r < formulas.length; r++) {
      for (var c = 0; c < formulas[r].length; c++) {
        var f = formulas[r][c];
        var dv = String(disp[r][c] || "").trim();
        if (errRe.test(dv)) {
          brokenCount++;
          if (samples.length < 25) samples.push({sheet: sh.getName(), cell: "R" + (r + 1) + "C" + (c + 1), kind: "Error", detail: dv + (f ? " (" + f.slice(0, 40) + ")" : "")});
        } else if (f && volRe.test(f)) {
          volatileCount++;
          if (samples.length < 25) samples.push({sheet: sh.getName(), cell: "R" + (r + 1) + "C" + (c + 1), kind: "Volatile", detail: f.slice(0, 50)});
        }
      }
    }
  }
  return {brokenCount: brokenCount, volatileCount: volatileCount, healthy: brokenCount === 0, samples: samples};
}

function doAuditSheetFormulas(p, cb) {
  var rl = normRole_(p.requesterRole);
  if (rl !== "super" && rl !== "master") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master ला आहे."});
  }
  try {
    var res = auditSheetFormulasInternal_();
    res.status = "ok";
    return wrap(cb, res);
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

function doGetServerTrend7d(p, cb) {
  var rl = normRole_(p.requesterRole);
  if (rl !== "super" && rl !== "master") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Master / Super Master ला आहे."});
  }
  try {
    var days = [];
    var byDay = {};
    for (var i = 6; i >= 0; i--) {
      var dObj = new Date(Date.now() - i * 86400000);
      var iso = Utilities.formatDate(dObj, "Asia/Kolkata", "yyyy-MM-dd");
      var lbl = Utilities.formatDate(dObj, "Asia/Kolkata", "dd/MM");
      var entry = {date: iso, label: lbl, sumMs: 0, perfN: 0, slowCount: 0, errorCount: 0, healthScore: 0};
      days.push(entry);
      byDay[iso] = entry;
    }
    var ss = sgsActiveSs_();
    var pSh = ss.getSheetByName("Perf_Log");
    if (pSh && pSh.getLastRow() > 1) {
      var pTake = Math.min(pSh.getLastRow() - 1, 1500);
      var pRows = pSh.getRange(pSh.getLastRow() - pTake + 1, 1, pTake, Math.min(pSh.getLastColumn(), 5)).getValues();
      pRows.forEach(function(r) {
        var dk = dsParseDay_(r[0]);
        if (!dk || !byDay[dk]) return;
        var ms = parseInt(r[3], 10) || parseInt(r[2], 10) || 0;
        if (ms > 0) {
          byDay[dk].sumMs += ms;
          byDay[dk].perfN++;
          if (ms >= 3000) byDay[dk].slowCount++;
        }
      });
    }
    var eSh = ss.getSheetByName("ClientErrors");
    if (eSh && eSh.getLastRow() > 1) {
      var eTake = Math.min(eSh.getLastRow() - 1, 1500);
      var eRows = eSh.getRange(eSh.getLastRow() - eTake + 1, 1, eTake, Math.min(eSh.getLastColumn(), 10)).getValues();
      eRows.forEach(function(r) {
        var dk = dsParseDay_(r[0]);
        if (!dk || !byDay[dk]) return;
        byDay[dk].errorCount += (parseInt(r[9], 10) || 1);
      });
    }
    var hSh = ss.getSheetByName("Health_Audit_Log");
    if (hSh && hSh.getLastRow() > 1) {
      var hTake = Math.min(hSh.getLastRow() - 1, 60);
      var hRows = hSh.getRange(hSh.getLastRow() - hTake + 1, 1, hTake, 4).getValues();
      hRows.forEach(function(r) {
        var dk = dsParseDay_(r[0]);
        if (!dk || !byDay[dk]) return;
        var sc = parseInt(r[2], 10) || 0;
        if (sc > 0) byDay[dk].healthScore = sc;
      });
    }
    // Live today cache snapshot merge
    try {
      var todayIso = istTodayIso_();
      var perfRaw = CacheService.getScriptCache().get("perf_agg");
      if (perfRaw && byDay[todayIso]) {
        var agg = JSON.parse(perfRaw);
        Object.keys(agg).forEach(function(k) {
          var a = agg[k];
          if (a && a.n) {
            byDay[todayIso].sumMs += (a.sum || 0);
            byDay[todayIso].perfN += a.n;
            byDay[todayIso].slowCount += (a.slow || 0);
          }
        });
      }
    } catch (eLive) {}
    var outDays = days.map(function(x) {
      return {
        date: x.date,
        label: x.label,
        avgMs: x.perfN ? Math.round(x.sumMs / x.perfN) : 0,
        requests: x.perfN,
        slowCount: x.slowCount,
        errorCount: x.errorCount,
        healthScore: x.healthScore
      };
    });
    return wrap(cb, {status: "ok", days: outDays});
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// ===== V28+: नवीन प्रवेश / वर्ग बदल / LC (शाळा सोडलेले) रिपोर्ट (वर्गशिक्षकाला फक्त स्वतःचा वर्ग) =====
function doGetClassReportMovements(p, cb) {
  var rl = normRole_(p.requesterRole);
  if (p._authed && rl !== "super" && rl !== "master" && rl !== "cert" && rl !== "teacher") {
    return wrap(cb, {status: "error", code: "forbidden", message: "अधिकार फक्त Class Teacher / Master / Cert / Super ला आहे."});
  }
  var isTeacher = (rl === "teacher");
  var scope = isTeacher ? resolveTeacherScope_(p) : {
    iyatta: String(p.iyatta || "").trim(),
    tukdi: String(p.tukdi || "").trim()
  };
  if (isTeacher && !scope.iyatta) {
    return wrap(cb, {status: "error", code: "forbidden", message: "शिक्षकाचा वर्ग नेमलेला नाही."});
  }
  var filterClasses = (!isTeacher && p.classes) ? String(p.classes).split(",").map(function(x){ return x.trim(); }).filter(Boolean) : (scope.iyatta ? [scope.iyatta] : []);
  var filterDivs = (!isTeacher && p.divisions) ? String(p.divisions).split(",").map(function(x){ return x.trim(); }).filter(Boolean) : (scope.tukdi ? [scope.tukdi] : []);
  function inScope(iy, tk) {
    var ci = String(iy || "").trim(), ct = String(tk || "").trim();
    if (filterClasses.length && filterClasses.indexOf(ci) === -1) return false;
    if (filterDivs.length && filterDivs.indexOf(ct) === -1) return false;
    return true;
  }
  var dFrom = dsParseDay_(p.dateFrom || "") || "";
  var dTo = dsParseDay_(p.dateTo || "") || "";
  function inDateRange(rawDate) {
    if (!dFrom && !dTo) return true;
    var dk = dsParseDay_(rawDate);
    if (!dk) return false;
    if (dFrom && dk < dFrom) return false;
    if (dTo && dk > dTo) return false;
    return true;
  }

  try {
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    var regToInfo = {};
    var admissions = [];
    var leftList = [];
    var seenLeftReg = {};

    if (shStu && shStu.getLastRow() >= 2) {
      var nCols = Math.min(shStu.getLastColumn(), 38);
      var sRows = shStu.getRange(2, 1, shStu.getLastRow() - 1, nCols).getValues();
      for (var i = 0; i < sRows.length; i++) {
        var r = sRows[i];
        var reg = String(r[2] || "").trim();
        if (!reg) continue;
        var iy = String(r[6] || "").trim();
        var tk = String(r[7] || "").trim();
        var name = String(r[10] || "").trim();
        var roll = String(r[9] || "").trim();
        var admDate = r[23] || "";
        var admClass = String(r[24] || "").trim();
        var status = String(r[34] || "ACTIVE").trim().toUpperCase();
        var lcSerial = String(r[35] || "").trim();
        var leftDate = r[36] || "";
        regToInfo[reg.toLowerCase()] = { name: name, iyatta: iy, tukdi: tk, rollNo: roll };

        if (!inScope(iy, tk)) continue;
        var admIso = dsParseDay_(admDate) || "";
        if (admIso && inDateRange(admIso)) {
          admissions.push({
            date: admIso,
            regNo: reg,
            rollNo: roll,
            fullName: name,
            iyatta: iy,
            tukdi: tk,
            detail: admClass ? ("प्रवेश इयत्ता: " + admClass) : "नवीन प्रवेश",
            status: status
          });
        }
        if (status === "LEFT" && (!dFrom && !dTo || inDateRange(leftDate))) {
          seenLeftReg[reg.toLowerCase()] = true;
          leftList.push({
            date: dsParseDay_(leftDate) || "",
            regNo: reg,
            rollNo: roll,
            fullName: name,
            iyatta: iy,
            tukdi: tk,
            detail: lcSerial ? ("LC क्र.: " + lcSerial) : "शाळा सोडली (LEFT)",
            status: "LEFT"
          });
        }
      }
    }

    // LC_Requests मधील अर्ज / Issued नोंदी (वर्गानुसार)
    try {
      var lcSh = getLcRequestSheet_(false);
      if (lcSh && lcSh.getLastRow() >= 2) {
        var lcRows = lcSh.getRange(2, 1, lcSh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues();
        for (var li = 0; li < lcRows.length; li++) {
          var lr = lcRows[li];
          var lReg = String(lr[4] || "").trim();
          var lIy = String(lr[7] || "").trim();
          var lTk = String(lr[8] || "").trim();
          var lStatus = String(lr[9] || "").trim();
          var lDate = lr[12] || lr[1] || "";
          var lSer = String(lr[14] || "").trim();
          if (!lReg || !inScope(lIy, lTk)) continue;
          if (!inDateRange(lDate)) continue;
          if (seenLeftReg[lReg.toLowerCase()] && lStatus.toLowerCase() === "issued") continue;
          leftList.push({
            date: dsParseDay_(lDate) || "",
            regNo: lReg,
            rollNo: (regToInfo[lReg.toLowerCase()] || {}).rollNo || "",
            fullName: String(lr[6] || (regToInfo[lReg.toLowerCase()] || {}).name || "").trim(),
            iyatta: lIy,
            tukdi: lTk,
            detail: (lSer ? ("LC क्र.: " + lSer + " • ") : "") + "स्थिती: " + (lStatus || "Pending"),
            status: lStatus || "Pending"
          });
        }
      }
    } catch (eLcRep) {}

    // वर्ग/तुकडी बदल नोंदी (Student_Audit मधून)
    var changes = [];
    var ash = ss.getSheetByName("Student_Audit");
    if (ash && ash.getLastRow() >= 2) {
      var last = ash.getLastRow();
      var take = Math.min(last - 1, 1500);
      var aRows = ash.getRange(last - take + 1, 1, take, AUDIT_HEADERS.length).getValues();
      for (var j = aRows.length - 1; j >= 0; j--) {
        var ar = aRows[j];
        var fld = String(ar[5] || "").trim();
        var act = String(ar[4] || "").trim();
        var isMove = /class|iyatta|इयत्ता|division|tukdi|तुकडी|promot|बढती/i.test(fld + " " + act);
        if (!isMove) continue;
        var aDate = dsParseDay_(ar[0]) || "";
        if (!inDateRange(aDate)) continue;
        var rNo = String(ar[3] || "").trim();
        var info = regToInfo[rNo.toLowerCase()] || { name: "", iyatta: "", tukdi: "", rollNo: "" };
        if (!inScope(info.iyatta, info.tukdi)) continue;
        changes.push({
          date: aDate,
          regNo: rNo,
          rollNo: info.rollNo,
          fullName: info.name,
          iyatta: info.iyatta,
          tukdi: info.tukdi,
          detail: fld + ": " + String(ar[6] || "—") + " → " + String(ar[7] || "—"),
          status: String(ar[1] || "")
        });
      }
    }

    admissions.sort(function(a, b){ return (b.date || "").localeCompare(a.date || ""); });
    changes.sort(function(a, b){ return (b.date || "").localeCompare(a.date || ""); });
    leftList.sort(function(a, b){ return (b.date || "").localeCompare(a.date || ""); });

    return wrap(cb, {
      status: "ok",
      admissions: admissions,
      changes: changes,
      left: leftList,
      classScope: isTeacher ? (scope.iyatta + (scope.tukdi ? (" - " + scope.tukdi) : "")) : (filterClasses.join(",") || "सर्व वर्ग")
    });
  } catch (err) {
    return wrap(cb, {status: "error", message: err.toString()});
  }
}

// ===== V29.01: फक्त इंग्रजी नाव (Col AF / fullNameEng) दुरुस्ती =====
// सुरक्षा नियम: मराठी नाव (Col K / firstName / fullName) बदलण्याचा अधिकार फक्त DEO, Master आणि Super यांनाच आहे!
function doUpdateStudentEngName(d) {
  var rl = normRole_(d.requesterRole);
  if (d._authed && rl !== "super" && rl !== "master" && rl !== "deo" && rl !== "teacher") {
    return {status:"error", code:"forbidden", message:"इंग्रजी नाव दुरुस्तीचा अधिकार नाही."};
  }
  var regNo = String(d.regNo || "").trim();
  var engName = String(d.fullNameEng || "").replace(/\s+/g, " ").trim();
  if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
  if (!engName) return {status:"error", message:"कृपया वैध इंग्रजी नाव टाका."};
  if (!/[A-Za-z]/.test(engName)) {
    return {status:"error", message:"⚠️ येथे फक्त इंग्रजी अक्षरातील नाव (English Full Name) टाकावे."};
  }
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var rowNum = findRowByKey(sh, 3, regNo);
    if (!rowNum) return {status:"error", message:"विद्यार्थी सापडला नाही (" + regNo + ")."};
    var meta = sh.getRange(rowNum, 1, 1, 11).getValues()[0];
    var rIy = String(meta[6] || "").trim();
    var rTk = String(meta[7] || "").trim();
    if (rl === "teacher") {
      var accessErr = assertTeacherStudentClassAccess_(d, regNo, String(meta[3] || ""));
      if (accessErr) {
        return {status:"error", code:"forbidden", message:"आपण फक्त स्वतःच्या वर्गाच्या विद्यार्थ्यांचेच इंग्रजी नाव (Col AF) दुरुस्त करू शकता."};
      }
    }
    var oldEng = String(sh.getRange(rowNum, 32).getValue() || "").trim();
    // फक्त Col AF (32) अपडेट करतो — मराठी नाव (Col K / 11) कधीही बदलले जात नाही!
    sh.getRange(rowNum, 32).setValue(engName);
    patchClassRosterCache_(rIy, rTk, regNo, { fullNameEng: engName });
    var editVer = bumpStudentEditVer_(regNo, String(meta[3] || ""));
    return {
      rowIndex: rowNum,
      mode: "updated",
      ref: regNo,
      extra: { regNo: regNo, fullNameEng: engName, editVer: editVer },
      auditChanges: [{ regNo: regNo, field: "Full Name Eng (AF)", oldVal: oldEng, newVal: engName }],
      message: "✅ इंग्रजी नाव (Col AF) अद्ययावत झाले: " + engName
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

// ===== V29: Live Freshness Check (ऑफिसने वर्गात नवीन बदल केल्याची त्वरित सूचना) =====
function doCheckClassFreshness(p, cb) {
  try {
    var rl = normRole_(p.requesterRole);
    var scope = (rl === "teacher") ? resolveTeacherScope_(p) : {
      iyatta: String(p.iyatta || "").trim(),
      tukdi: String(p.tukdi || "").trim()
    };
    var date = String(p.date || todayStr()).trim();
    return wrap(cb, {
      status: "ok",
      rosterVer: deltaVer_(),
      attVer: (scope.iyatta && date) ? getAttEditVer_(scope.iyatta, scope.tukdi, date) : 0,
      serverTimeMs: Date.now()
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// ===== V30.03: DEO Smart Duplicate Alert (नवीन प्रवेशावेळी — Students sheet च्या अचूक कॉलम्सनुसार) =====
function doCheckStudentDuplicate(p, cb) {
  try {
    var rl = normRole_(p.requesterRole);
    if (p._authed && rl !== "super" && rl !== "master" && rl !== "deo" && rl !== "cert") {
      return wrap(cb, {status:"error", code:"forbidden", message:"अधिकार नाही."});
    }
    var qName = String(p.fullName || "").trim().toLowerCase().replace(/\s+/g, " ");
    var qDob = dsParseDay_(p.dob || "") || String(p.dob || "").trim();
    var qAad = String(p.aadhar || "").replace(/\D/g, "");
    var qPen = String(p.pen || "").trim().toLowerCase();
    var excludeReg = String(p.excludeRegNo || "").trim().toLowerCase();
    if (!qName && !qAad && !qPen) return wrap(cb, {status:"ok", matches: []});
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return wrap(cb, {status:"ok", matches: []});
    var maxCol = Math.min(Math.max(sh.getLastColumn(), 18), 32);
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, maxCol).getValues();
    var matches = [];
    for (var i = 0; i < rows.length && matches.length < 10; i++) {
      var r = rows[i];
      // Exact Students schema (matches Code.gs:5392-5400):
      // r[2]=regNo, r[5]=aadhar(F), r[6]=iyatta(G), r[7]=tukdi(H), r[8]=pen(I), r[10]=fullName(K), r[16]=dob(Q)
      var reg = String(r[2] || "").trim();
      if (!reg || (excludeReg && reg.toLowerCase() === excludeReg)) continue;
      var nm = String(r[10] || "").trim();
      var nmL = nm.toLowerCase().replace(/\s+/g, " ");
      var dob = dsParseDay_(r[16]) || fmt(r[16]) || String(r[16] || "").trim();
      var aad = String(r[5] || "").replace(/\D/g, "");
      var pen = String(r[8] || "").trim().toLowerCase();
      var reasons = [];
      if (qAad.length >= 10 && aad && qAad === aad) reasons.push("आधार क्र. जुळतो");
      if (qPen.length >= 6 && pen && qPen === pen) reasons.push("PEN क्र. जुळतो");
      if (qName.length >= 4 && nmL && (nmL === qName || (nmL.indexOf(qName) !== -1 && qDob && dob === qDob))) {
        reasons.push(qDob && dob === qDob ? "नाव व जन्मदिनांक जुळतो" : "नाव जुळते");
      } else if (qName.length >= 6 && nmL && qDob && dob === qDob && nmL.split(" ")[0] === qName.split(" ")[0]) {
        reasons.push("नाव/जन्मदिनांक संभाव्य जुळणी");
      }
      if (reasons.length) {
        matches.push({
          regNo: reg,
          fullName: nm,
          iyatta: String(r[6] || "").trim(),
          tukdi: String(r[7] || "").trim(),
          dob: dob,
          pen: String(r[8] || "").trim(),
          reason: reasons.join(" • ")
        });
      }
    }
    return wrap(cb, {status:"ok", matches: matches});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// ===== V30.03: Super/Master Live Class Attendance Ticker (AttMarks + readAttendanceDateRows_ + getRosterCached_) =====
function doGetLiveAttTicker(p, cb) {
  try {
    var rl = normRole_(p.requesterRole);
    if (p._authed && rl !== "super" && rl !== "master" && rl !== "cert") {
      return wrap(cb, {status:"error", code:"forbidden", message:"अधिकार फक्त Super / Master / Cert ला आहे."});
    }
    var date = ISO_DATE_RE.test(String(p.date || "").trim()) ? String(p.date).trim() : (dsParseDay_(p.date || "") || todayStr());
    var ss = sgsActiveSs_();

    // 1. Active class totals from cached roster (automatically excludes LEFT students)
    var classTotals = {};
    var roster = getRosterCached_("", "", false).data || [];
    for (var i = 0; i < roster.length; i++) {
      var st = roster[i];
      var iy = String(st.iyatta || "").trim();
      var tk = String(st.tukdi || "").trim();
      if (!iy) continue;
      var k = iy + "|" + tk;
      classTotals[k] = (classTotals[k] || 0) + 1;
    }

    // 2. Teacher map using exact USER_HEADERS: [Username, Password, Role, Label, AssignedClass("8th|अ"), Mobile No.]
    var teacherMap = {};
    var shU = ss.getSheetByName("Users");
    if (shU && shU.getLastRow() >= 2) {
      var ucols = Math.min(6, shU.getMaxColumns());
      var uRows = shU.getRange(2, 1, shU.getLastRow() - 1, ucols).getValues();
      for (var u = 0; u < uRows.length; u++) {
        if (normRole_(uRows[u][2]) !== "teacher") continue;
        var assigned = String(uRows[u][4] || "").split("|");
        if (!assigned[0] || !assigned[0].trim()) continue;
        var uk = assigned[0].trim() + "|" + String(assigned[1] || "").trim();
        teacherMap[uk] = {
          name: String(uRows[u][3] || uRows[u][0] || "").trim(),
          mobile: ucols >= 6 ? phoneDigits_(uRows[u][5]) : ""
        };
      }
    }

    // 3. Marked classes from AttMarks (includes 0-absent saves) + actual absent counts from readAttendanceDateRows_
    var markedMap = {};
    var marks = attMarksRowsForDate_(date);
    if (marks && marks.length) {
      for (var m = 0; m < marks.length; m++) {
        var mr = marks[m];
        var mkKey = String(mr[1] || "").trim() + "|" + String(mr[2] || "").trim();
        markedMap[mkKey] = {
          absent: 0,
          markedBy: String(mr[6] || "").trim(),
          savedAt: String(mr[7] || "").split(",").pop().trim()
        };
      }
    }
    var absCountByClass = {};
    var attRows = readAttendanceDateRows_(date) || [];
    for (var j = 0; j < attRows.length; j++) {
      var ar = attRows[j];
      if (fmt(ar[1]) !== date) continue;
      var ak = String(ar[2] || "").trim() + "|" + String(ar[3] || "").trim();
      absCountByClass[ak] = (absCountByClass[ak] || 0) + 1;
      if (!markedMap[ak]) {
        markedMap[ak] = { absent: 0, markedBy: String(ar[8] || "").trim(), savedAt: "" };
      }
    }
    Object.keys(absCountByClass).forEach(function(ak) {
      if (markedMap[ak]) markedMap[ak].absent = absCountByClass[ak];
    });

    var allKeys = Object.keys(classTotals).sort(function(a, b) {
      var ap = a.split("|"), bp = b.split("|");
      return classSortKey_(ap[0]) - classSortKey_(bp[0]) || (ap[1] < bp[1] ? -1 : (ap[1] > bp[1] ? 1 : 0));
    });
    var items = allKeys.map(function(k) {
      var cp = k.split("|");
      var tot = classTotals[k] || 0;
      var mk = markedMap[k] || null;
      var tm = teacherMap[k] || { name: "", mobile: "" };
      var absCnt = mk ? mk.absent : 0;
      return {
        iyatta: cp[0],
        tukdi: cp[1] || "",
        total: tot,
        marked: !!mk,
        absent: absCnt,
        present: mk ? Math.max(0, tot - absCnt) : 0,
        markedBy: mk ? mk.markedBy : "",
        savedAt: mk ? mk.savedAt : "",
        teacherName: tm.name,
        teacherMobile: tm.mobile
      };
    });
    var doneCnt = items.filter(function(x) { return x.marked; }).length;
    return wrap(cb, {status:"ok", date: date, doneCount: doneCnt, pendingCount: items.length - doneCnt, items: items});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// ===== V30.10: Staff Salary Quick Summary (SALARY_SHEET_ID) =====
function doGetStaffQuickDash(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (p._authed && VALID_ROLES.indexOf(role) === -1) {
      return wrap(cb, {status:"error", code:"forbidden", message:"अवैध भूमिका."});
    }
    var lastSalaryLabel = "";
    try {
      var salSs = sgsOpenById_(SALARY_SHEET_ID);
      var months = readSalaryMonths_(salSs);
      if (months && months.length) {
        lastSalaryLabel = months[0].label || months[0].tabName || "";
      }
    } catch (eSal) {}

    return wrap(cb, {
      status: "ok",
      lastSalaryLabel: lastSalaryLabel || "पगार दाखला तयार"
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// ===== V30.06: Maintenance — Register Number Change Request & Approval (Certificate User -> Master / Super) + Duplicate Check =====
var REGNO_REQ_SHEET = "RegNo_Change_Requests";
var REGNO_REQ_HEADERS = [
  "RequestId", "RequestedAt", "RequestedBy", "RequestedByName",
  "OldRegNo", "NewRegNo", "StudentId", "FullName", "FullNameEng",
  "Iyatta", "Tukdi", "MotherName", "DOB", "Gender", "Aadhar", "PEN", "Contact",
  "Reason", "Status", "ReviewedBy", "ReviewedAt", "ReviewRemark", "CascadeSummary"
];

function getRegNoReqSheet_(createIfMissing) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName(REGNO_REQ_SHEET);
  if (!sh && createIfMissing) {
    sh = getOrCreateSheet(REGNO_REQ_SHEET, REGNO_REQ_HEADERS);
  }
  return sh;
}

function regNoReqRowToObj_(r, rowNum) {
  return {
    rowIndex: rowNum || 0,
    requestId: String(r[0] || "").trim(),
    requestedAt: String(r[1] || "").trim(),
    requestedBy: String(r[2] || "").trim(),
    requestedByName: String(r[3] || "").trim(),
    oldRegNo: String(r[4] || "").trim(),
    newRegNo: String(r[5] || "").trim(),
    studentId: String(r[6] || "").trim(),
    fullName: String(r[7] || "").trim(),
    fullNameEng: String(r[8] || "").trim(),
    iyatta: String(r[9] || "").trim(),
    tukdi: String(r[10] || "").trim(),
    motherName: String(r[11] || "").trim(),
    dob: String(r[12] || "").trim(),
    gender: String(r[13] || "").trim(),
    aadhar: String(r[14] || "").trim(),
    pen: String(r[15] || "").trim(),
    contact: String(r[16] || "").trim(),
    reason: String(r[17] || "").trim(),
    status: String(r[18] || "PENDING").trim().toUpperCase(),
    reviewedBy: String(r[19] || "").trim(),
    reviewedAt: String(r[20] || "").trim(),
    reviewRemark: String(r[21] || "").trim(),
    cascadeSummary: String(r[22] || "").trim()
  };
}

function findRegNoRowCi_(sh, col1Based, target) {
  if (!sh || sh.getLastRow() < 2) return 0;
  var t = String(target || "").trim().replace(/^'+/, "").replace(/\.0+$/, "").toLowerCase();
  if (!t) return 0;
  var vals = sh.getRange(2, col1Based, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || "").trim().replace(/^'+/, "").replace(/\.0+$/, "").toLowerCase() === t) return i + 2;
  }
  return 0;
}
function findRegNoRowsAllCi_(sh, col1Based, target) {
  var rows = [];
  if (!sh || sh.getLastRow() < 2) return rows;
  var t = String(target || "").trim().replace(/^'+/, "").replace(/\.0+$/, "").toLowerCase();
  if (!t) return rows;
  var vals = sh.getRange(2, col1Based, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || "").trim().replace(/^'+/, "").replace(/\.0+$/, "").toLowerCase() === t) rows.push(i + 2);
  }
  return rows;
}

function buildFullStudentObjFromRow_(shStu, rowNum, stMapOpt) {
  if (!shStu || !rowNum || rowNum < 2) return null;
  var maxCol = Math.min(Math.max(shStu.getLastColumn(), 28), 32);
  var r = shStu.getRange(rowNum, 1, 1, maxCol).getValues()[0];
  var stMap = stMapOpt || {};
  if (!stMapOpt) {
    try { stMap = getStudentStatusMap_() || {}; } catch (eSm) { stMap = {}; }
  }
  var rgK = String(r[2] || "").trim().toLowerCase();
  var sInfo = rgK ? stMap[rgK] : null;
  var fmtDate = function(v) {
    try { return dsParseDay_(v) || fmt(v) || String(v || "").trim(); } catch (eD) { return String(v || "").trim(); }
  };
  return {
    _rowIndex: rowNum,
    acYear: String(r[1] || "").trim(),
    regNo: String(r[2] || "").trim(),
    studentId: String(r[3] || "").trim(),
    bookNo: String(r[4] || "").trim(),
    aadhar: String(r[5] || "").trim(),
    iyatta: String(r[6] || "").trim(),
    tukdi: String(r[7] || "").trim(),
    pen: String(r[8] || "").trim(),
    rollNo: String(r[9] || "").trim(),
    fullName: String(r[10] || "").trim(),
    firstName: String(r[10] || "").trim(),
    fullNameEng: r.length > 31 ? String(r[31] || "").trim() : "",
    motherName: String(r[11] || "").trim(),
    gender: String(r[12] || "").trim(),
    religion: String(r[13] || "").trim(),
    caste: String(r[14] || "").trim(),
    subcaste: String(r[15] || "").trim(),
    dob: fmtDate(r[16]),
    dobWords: String(r[17] || "").trim(),
    nationality: String(r[18] || "").trim(),
    motherTongue: String(r[19] || "").trim(),
    birthVillage: String(r[20] || "").trim(),
    prevSchool: String(r[21] || "").trim(),
    admissionDate: fmtDate(r[22]),
    admissionClass: String(r[23] || "").trim(),
    contact: String(r[24] || "").trim(),
    address: String(r[25] || "").trim(),
    photoUrl: String(r[26] || "").trim(),
    whatsappMobile: r.length > 27 ? String(r[27] || "").trim() : "",
    alternateMobile: r.length > 28 ? String(r[28] || "").trim() : "",
    category: r.length > 29 ? String(r[29] || "").trim() : "",
    minority: r.length > 30 ? String(r[30] || "").trim() : "",
    studentStatus: sInfo ? sInfo.status : "ACTIVE",
    status: sInfo ? sInfo.status : "ACTIVE",
    lcSerial: sInfo ? (sInfo.lcSerial || "") : "",
    leftDate: sInfo ? (sInfo.leaveDate || "") : ""
  };
}

function doCheckRegNoDuplicate(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "cert" && role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Certificate User, Master आणि Super Master यांच्यासाठी आहे."});
    }
    var regNo = String(p.regNo || p.newRegNo || "").trim().replace(/\.0+$/, "");
    var excludeOld = String(p.excludeOldRegNo || "").trim().replace(/\.0+$/, "").toLowerCase();
    if (!regNo) {
      return wrap(cb, {status:"error", message:"कृपया तपासण्यासाठी रजिस्टर क्रमांक नोंदवा."});
    }
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    var dupStudent = null;
    if (shStu && shStu.getLastRow() >= 2) {
      var dupRow = findRegNoRowCi_(shStu, 3, regNo);
      if (dupRow) {
        var stuObj = buildFullStudentObjFromRow_(shStu, dupRow);
        var stuRegN = stuObj ? String(stuObj.regNo || "").trim().replace(/\.0+$/, "").toLowerCase() : "";
        if (stuObj && (!excludeOld || stuRegN !== excludeOld)) {
          dupStudent = stuObj;
        }
      }
    }
    var pendingReq = null;
    var shReq = getRegNoReqSheet_(false);
    if (shReq && shReq.getLastRow() >= 2) {
      var rows = shReq.getRange(2, 1, shReq.getLastRow() - 1, REGNO_REQ_HEADERS.length).getValues();
      var targetL = regNo.toLowerCase();
      for (var i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][18] || "").trim().toUpperCase() === "PENDING" &&
            String(rows[i][5] || "").trim().replace(/\.0+$/, "").toLowerCase() === targetL) {
          pendingReq = regNoReqRowToObj_(rows[i], i + 2);
          break;
        }
      }
    }
    var dupSource = dupStudent ? "Students" : "";
    if (!dupStudent) {
      var leftDup = findLeftStudentByRegNo_(ss, regNo, ["REMOVED", "PENDING_APPROVAL"]);
      if (leftDup) {
        var leftKey = normRegKey_(leftDup.regNo);
        if (!excludeOld || leftKey !== excludeOld) {
          var snapObj = {};
          try { snapObj = JSON.parse(leftDup.studentSnapshotJson || "{}"); } catch (eLs) { snapObj = {}; }
          dupSource = "LeftStudents";
          dupStudent = {
            regNo: leftDup.regNo,
            studentId: snapObj.studentId || leftDup.studentId || "",
            fullName: snapObj.fullName || leftDup.fullName || "",
            fullNameEng: snapObj.fullNameEng || "",
            iyatta: snapObj.iyatta || leftDup.iyatta || "",
            tukdi: snapObj.tukdi || leftDup.tukdi || "",
            rollNo: snapObj.rollNo || "",
            gender: snapObj.gender || "",
            motherName: snapObj.motherName || "",
            dob: snapObj.dob || "",
            caste: snapObj.caste || "",
            religion: snapObj.religion || "",
            category: snapObj.category || "",
            aadhar: snapObj.aadhar || "",
            pen: snapObj.pen || "",
            admissionDate: snapObj.admissionDate || "",
            admissionClass: snapObj.admissionClass || "",
            address: snapObj.address || "",
            contact: snapObj.contact || "",
            whatsappMobile: snapObj.whatsappMobile || "",
            alternateMobile: snapObj.alternateMobile || "",
            studentStatus: leftDup.status === "REMOVED" ? "REMOVED" : "PENDING_REMOVAL",
            status: leftDup.status === "REMOVED" ? "REMOVED" : "PENDING_REMOVAL",
            lcSerial: leftDup.lcSerial || "",
            leftDate: leftDup.leaveDate || "",
            acYear: leftDup.acYear || "",
            note: leftDup.status === "REMOVED"
              ? ("नाव कमी विद्यार्थी (LC क्र. " + leftDup.lcSerial + " • शै. वर्ष " + leftDup.acYear + ") — हा रजि. क्र. पुन्हा देता येत नाही")
              : ("नाव कमी विनंती प्रलंबित (LC क्र. " + leftDup.lcSerial + ")")
          };
        }
      }
    }
    return wrap(cb, {
      status: "ok",
      regNo: regNo,
      exists: !!dupStudent,
      duplicateSource: dupSource,
      duplicateStudent: dupStudent,
      pendingRequest: pendingReq
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doGetRegNoChangeRequests(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "cert" && role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Certificate User, Master आणि Super Master यांच्यासाठी आहे."});
    }
    var sh = getRegNoReqSheet_(false);
    var items = [];
    if (sh && sh.getLastRow() >= 2) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, REGNO_REQ_HEADERS.length).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        if (!String(rows[i][0] || "").trim()) continue;
        items.push(regNoReqRowToObj_(rows[i], i + 2));
      }
    }
    var pendingCount = items.filter(function(x) { return x.status === "PENDING"; }).length;
    return wrap(cb, {status:"ok", items: items, pendingCount: pendingCount});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doRequestRegNoChange(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "cert") {
    return {status:"error", code:"forbidden", message:"रजिस्टर क्रमांक बदलाची विनंती फक्त Certificate User (लिपिक) टाकू शकतो."};
  }
  var oldReg = String(d.oldRegNo || "").trim();
  var confirmReg = String(d.confirmRegNo || "").trim();
  var newReg = String(d.newRegNo || "").trim();
  var reason = String(d.reason || "").trim();

  if (!oldReg) return {status:"error", message:"कृपया सध्याचा रजिस्टर क्रमांक नोंदवा."};
  if (!confirmReg) return {status:"error", message:"पुष्टीसाठी सध्याचा रजिस्टर क्रमांक पुन्हा नोंदवा."};
  if (oldReg.toLowerCase() !== confirmReg.toLowerCase()) {
    return {status:"error", message:"दोन्ही वेळा नोंदवलेला सध्याचा रजिस्टर क्रमांक जुळत नाही."};
  }
  if (!newReg) return {status:"error", message:"कृपया नवीन रजिस्टर क्रमांक नोंदवा."};
  if (newReg.toLowerCase() === oldReg.toLowerCase()) {
    return {status:"error", message:"नवीन रजिस्टर क्रमांक हा सध्याच्या क्रमांकापेक्षा वेगळा असावा."};
  }

  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    if (!shStu || shStu.getLastRow() < 2) {
      return {status:"error", message:"Students sheet सापडली नाही."};
    }
    var oldRowNum = findRegNoRowCi_(shStu, 3, oldReg);
    if (!oldRowNum) {
      return {status:"error", message:"रजिस्टर क्रमांक '" + oldReg + "' चा विद्यार्थी सापडला नाही."};
    }
    var dupRowNum = findRegNoRowCi_(shStu, 3, newReg);
    if (dupRowNum) {
      var dupObj = buildFullStudentObjFromRow_(shStu, dupRowNum);
      return {
        status: "error",
        code: "duplicate_reg_no",
        message: "नवीन रजिस्टर क्रमांक '" + newReg + "' आधीच '" + (dupObj && dupObj.fullName ? dupObj.fullName : "दुसऱ्या विद्यार्थ्या") + "' ला देण्यात आलेला आहे! कृपया खालील संपूर्ण माहिती तपासा.",
        duplicateStudent: dupObj
      };
    }

    var shReq = getRegNoReqSheet_(true);
    if (shReq.getLastRow() >= 2) {
      var existRows = shReq.getRange(2, 1, shReq.getLastRow() - 1, REGNO_REQ_HEADERS.length).getValues();
      for (var i = 0; i < existRows.length; i++) {
        var rSt = String(existRows[i][18] || "").trim().toUpperCase();
        if (rSt !== "PENDING") continue;
        if (String(existRows[i][4] || "").trim().toLowerCase() === oldReg.toLowerCase()) {
          return {status:"error", message:"रजिस्टर क्र. '" + oldReg + "' साठी एक विनंती आधीच प्रलंबित (PENDING) आहे."};
        }
        if (String(existRows[i][5] || "").trim().toLowerCase() === newReg.toLowerCase()) {
          var pendObj = regNoReqRowToObj_(existRows[i], i + 2);
          return {
            status: "error",
            code: "pending_new_reg_no",
            message: "नवीन रजिस्टर क्रमांक '" + newReg + "' साठी आधीच '" + (pendObj.fullName || pendObj.oldRegNo) + "' ची विनंती प्रलंबित (PENDING) आहे.",
            pendingRequest: pendObj
          };
        }
      }
    }

    var maxCol = Math.min(Math.max(shStu.getLastColumn(), 28), 32);
    var sr = shStu.getRange(oldRowNum, 1, 1, maxCol).getValues()[0];
    var reqId = "RNC-" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMddHHmmss") + "-" + Math.floor(Math.random() * 900 + 100);
    var reqUser = String(d.requesterUser || "cert").trim();
    var reqName = resolveUserDisplayName_(reqUser);
    var ts = istTimestamp_();
    var dobFmt = dsParseDay_(sr[16]) || fmt(sr[16]) || String(sr[16] || "").trim();
    var newRow = [
      reqId, ts, reqUser, reqName,
      String(sr[2] || oldReg).trim(), newReg,
      String(sr[3] || "").trim(),
      String(sr[10] || "").trim(),
      sr.length > 31 ? String(sr[31] || "").trim() : "",
      String(sr[6] || "").trim(),
      String(sr[7] || "").trim(),
      String(sr[11] || "").trim(),
      dobFmt,
      String(sr[12] || "").trim(),
      String(sr[5] || "").trim(),
      String(sr[8] || "").trim(),
      String(sr[24] || sr[27] || "").trim(),
      reason, "PENDING", "", "", "", ""
    ];
    shReq.appendRow(newRow);
    try {
      fcmNotifyRoles_(
        ["super", "master"],
        sr[6] || "", sr[7] || "",
        "🔄 रजिस्टर क्र. बदल विनंती",
        (sr[10] || "विद्यार्थी") + ": " + oldReg + " → " + newReg + " मंजुरीसाठी प्रलंबित.",
        "sgs_lc_approval",
        "sheetMaint",
        true,
        "rnc_req_" + reqId,
        d.requesterUser || ""
      );
    } catch (eFcmRnc1) {}
    return {
      rowIndex: shReq.getLastRow(),
      mode: "requested",
      ref: reqId,
      message: "रजिस्टर क्र. बदल विनंती (" + oldReg + " → " + newReg + ") Master / Super Master मंजुरीसाठी पाठवली आहे.",
      extra: { request: regNoReqRowToObj_(newRow, shReq.getLastRow()) }
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function getMaintRegCols_(sheetName, hdrs) {
  var headerRegex = /^(reg\s*no\.?|regno|register\s*no\.?|stxt1|रजि\.?\s*क्र\.?|रजिस्टर\s*क्र\.?)$/i;
  var certSheets = { "LC": 1, "Bonafide": 1, "Attendance_Cert": 1 };
  var cols = [];
  for (var c = 0; c < hdrs.length; c++) {
    var h = String(hdrs[c] || "").trim();
    if (headerRegex.test(h)) {
      cols.push(c + 1);
    } else if (certSheets[sheetName] && /^student\s*id$/i.test(h)) {
      cols.push(c + 1);
    }
  }
  return cols;
}

function isMaintCascadeTarget_(nm) {
  var fixedTargets = {
    "Attendance": 1, "Fees": 1, "FeePayments": 1, "EarlyLeave": 1,
    "Scholarship": 1, "Diary": 1, "LC": 1, "Bonafide": 1,
    "Attendance_Cert": 1, "LC_Requests": 1, "StudentStatus": 1, "Student_Status": 1,
    "AbsenceFollowup": 1, "Absence_Followups": 1, "StudentContacts": 1, "Transport": 1
  };
  return !!fixedTargets[nm] || nm.indexOf("Att_") === 0 || nm.indexOf("Fees_") === 0 || nm.indexOf("EL_") === 0;
}

function cascadeRegNoUpdate_(ss, oldReg, newReg) {
  var oldL = String(oldReg || "").trim().toLowerCase();
  var sheets = ss.getSheets();
  var summary = [];
  for (var s = 0; s < sheets.length; s++) {
    var sh = sheets[s];
    var nm = sh.getName();
    if (!isMaintCascadeTarget_(nm) || sh.getLastRow() < 2 || sh.getLastColumn() < 1) continue;
    var lastCol = sh.getLastColumn();
    var hdrs = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    var regCols = getMaintRegCols_(nm, hdrs);
    var sheetChanged = 0;
    for (var rc = 0; rc < regCols.length; rc++) {
      var colIdx = regCols[rc];
      var rng = sh.getRange(2, colIdx, sh.getLastRow() - 1, 1);
      var vals = rng.getValues();
      var dirty = false;
      for (var r = 0; r < vals.length; r++) {
        if (String(vals[r][0] || "").trim().toLowerCase() === oldL) {
          vals[r][0] = newReg;
          dirty = true;
          sheetChanged++;
        }
      }
      if (dirty) rng.setValues(vals);
    }
    if (nm === "LC_Requests" && lastCol >= 1) {
      var pjCol = -1;
      for (var pc = 0; pc < hdrs.length; pc++) {
        if (/payloadjson/i.test(String(hdrs[pc] || "").trim())) { pjCol = pc + 1; break; }
      }
      if (pjCol > 0) {
        var pjRng = sh.getRange(2, pjCol, sh.getLastRow() - 1, 1);
        var pjVals = pjRng.getValues();
        var pjDirty = false;
        for (var pr = 0; pr < pjVals.length; pr++) {
          var raw = String(pjVals[pr][0] || "");
          if (!raw) continue;
          try {
            var obj = JSON.parse(raw);
            var mod = false;
            if (obj.stxt1 && String(obj.stxt1).trim().toLowerCase() === oldL) { obj.stxt1 = newReg; mod = true; }
            if (obj.regNo && String(obj.regNo).trim().toLowerCase() === oldL) { obj.regNo = newReg; mod = true; }
            if (mod) { pjVals[pr][0] = JSON.stringify(obj); pjDirty = true; }
          } catch (ePj) {}
        }
        if (pjDirty) pjRng.setValues(pjVals);
      }
    }
    if (sheetChanged > 0) summary.push(nm + ":" + sheetChanged);
  }
  return summary.join(", ");
}

function doReviewRegNoChange(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"रजिस्टर क्रमांक बदलास मान्यता (Approve/Reject) फक्त Master किंवा Super Master देऊ शकतो."};
  }
  var reqId = String(d.requestId || "").trim();
  var decision = String(d.decision || "").trim().toUpperCase();
  var remark = String(d.remark || "").trim();
  if (decision === "APPROVE") decision = "APPROVED";
  if (decision === "REJECT") decision = "REJECTED";
  if (!reqId || (decision !== "APPROVED" && decision !== "REJECTED")) {
    return {status:"error", message:"वैध RequestId व निर्णय (APPROVED / REJECTED) आवश्यक आहे."};
  }

  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var shReq = getRegNoReqSheet_(false);
    if (!shReq || shReq.getLastRow() < 2) {
      return {status:"error", message:"रजिस्टर क्रमांक बदल विनंती सापडली नाही."};
    }
    var reqRowNum = findRowByKey(shReq, 1, reqId);
    if (!reqRowNum) return {status:"error", message:"विनंती सापडली नाही (" + reqId + ")."};
    var row = shReq.getRange(reqRowNum, 1, 1, REGNO_REQ_HEADERS.length).getValues()[0];
    var curStatus = String(row[18] || "").trim().toUpperCase();
    if (curStatus !== "PENDING") {
      return {status:"error", message:"ही विनंती आधीच प्रक्रिया झालेली आहे (" + curStatus + ")."};
    }

    var revUser = String(d.requesterUser || role).trim();
    var revName = resolveUserDisplayName_(revUser);
    var revTs = istTimestamp_();
    var oldReg = String(row[4] || "").trim();
    var newReg = String(row[5] || "").trim();

    if (decision === "REJECTED") {
      shReq.getRange(reqRowNum, 19, 1, 5).setValues([["REJECTED", revName, revTs, remark, ""]]);
      row[18] = "REJECTED"; row[19] = revName; row[20] = revTs; row[21] = remark; row[22] = "";
      try {
        fcmNotifyRoles_(["cert"], row[9] || "", row[10] || "", "❌ रजिस्टर क्र. बदल नामंजूर", oldReg + " → " + newReg + " (" + revName + ")", "sgs_lc_approval", "sheetMaint", true, "rnc_rev_" + reqId, d.requesterUser || "");
      } catch (eFcmRnc2) {}
      return {
        rowIndex: reqRowNum,
        mode: "rejected",
        ref: reqId,
        message: "विनंती (" + oldReg + " → " + newReg + ") नाकारण्यात आली.",
        extra: { request: regNoReqRowToObj_(row, reqRowNum) }
      };
    }

    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    if (!shStu || shStu.getLastRow() < 2) {
      return {status:"error", message:"Students sheet सापडली नाही."};
    }
    var oldStuRow = findRegNoRowCi_(shStu, 3, oldReg);
    if (!oldStuRow) {
      return {status:"error", message:"जुना रजिस्टर क्र. '" + oldReg + "' Students sheet मध्ये सापडला नाही."};
    }
    var dupStuRow = findRegNoRowCi_(shStu, 3, newReg);
    if (dupStuRow) {
      var dupObjRev = buildFullStudentObjFromRow_(shStu, dupStuRow);
      return {
        status: "error",
        code: "duplicate_reg_no",
        message: "नवीन रजिस्टर क्र. '" + newReg + "' आधीच '" + (dupObjRev && dupObjRev.fullName ? dupObjRev.fullName : "दुसऱ्या विद्यार्थ्या") + "' ला देण्यात आलेला आहे.",
        duplicateStudent: dupObjRev
      };
    }

    shStu.getRange(oldStuRow, 3).setValue(newReg);
    var cascadeSummary = "";
    try { cascadeSummary = cascadeRegNoUpdate_(ss, oldReg, newReg); } catch (eCas) { cascadeSummary = "cascadeErr:" + eCas.message; }
    try { recordStudentDelta_([oldReg, newReg]); } catch (eDlt) {}
    try { markStudentsBulkChange_(); } catch (eBlk) {}
    try { invalidateRosterCache_(); } catch (eRc) {}
    try { invalidateDashCache_(); } catch (eDc) {}
    try {
      auditApply_(d, "changeRegNo", [{reg: newReg, field: "Reg No", old: oldReg, nw: newReg}]);
    } catch (eAud) {}

    shReq.getRange(reqRowNum, 19, 1, 5).setValues([["APPROVED", revName, revTs, remark, cascadeSummary]]);
    row[18] = "APPROVED"; row[19] = revName; row[20] = revTs; row[21] = remark; row[22] = cascadeSummary;
    try {
      fcmNotifyRoles_(["cert"], row[9] || "", row[10] || "", "✅ रजिस्टर क्र. बदल मंजूर", oldReg + " → " + newReg + " (" + revName + ")", "sgs_lc_approval", "sheetMaint", true, "rnc_rev_" + reqId, d.requesterUser || "");
    } catch (eFcmRnc3) {}

    return {
      rowIndex: reqRowNum,
      mode: "approved",
      ref: reqId,
      message: "मंजूर! रजिस्टर क्र. " + oldReg + " → " + newReg + " बदलला गेला" + (cascadeSummary ? " (" + cascadeSummary + ")" : ".") ,
      auditChanges: [{reg: newReg, field: "Reg No", old: oldReg, nw: newReg}],
      extra: { request: regNoReqRowToObj_(row, reqRowNum), cascadeSummary: cascadeSummary }
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// =====================================================================
// ===== V30.07: Complete Sheet Maintenance Suite (11 Features) =====
// =====================================================================
var SNAPSHOT_SHEET = "Sheet_Snapshots";
var SNAPSHOT_HEADERS = ["SnapshotId", "Timestamp", "User", "Operation", "SheetName", "ChangeCount", "Status", "RolledBackAt", "RolledBackBy", "ChangesJson"];
var REQ_ARCHIVE_SHEET = "Requests_Archive";
var REQ_ARCHIVE_HEADERS = ["ArchivedAt", "SourceSheet", "RequestId", "OldStatus", "RegNo", "FullName", "RequestedAt", "ReviewedAt", "RawJson"];
var ORPHAN_ARCHIVE_SHEET = "Orphan_Archive";
var ORPHAN_ARCHIVE_HEADERS = ["ArchivedAt", "ArchivedBy", "SourceSheet", "OrigRow", "RegNo", "RowJson"];

function marathiDigitsToAscii_(s) {
  var map = {"०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9"};
  return String(s || "").replace(/[०-९]/g, function(ch) { return map[ch] || ch; });
}

function asciiDigitsToMarathi_(s) {
  var map = ["०","१","२","३","४","५","६","७","८","९"];
  return String(s || "").replace(/[0-9]/g, function(ch) { return map[parseInt(ch, 10)] || ch; });
}

function cleanTextSpaces_(s) {
  return String(s || "")
    .replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toTitleCaseEng_(s) {
  return cleanTextSpaces_(s).toLowerCase().replace(/\b([a-z])/g, function(_, c) { return c.toUpperCase(); });
}

function normalizeDateToDmy_(v) {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date && !isNaN(v.getTime())) {
    var dd = ("0" + v.getDate()).slice(-2);
    var mm = ("0" + (v.getMonth() + 1)).slice(-2);
    var yy = v.getFullYear();
    return { dmy: dd + "/" + mm + "/" + yy, d: v.getDate(), m: v.getMonth() + 1, y: yy, raw: dd + "/" + mm + "/" + yy, isDateObj: true };
  }
  var raw = marathiDigitsToAscii_(String(v).trim());
  if (!raw) return null;
  var m1 = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(raw);
  if (m1) {
    var y1 = parseInt(m1[1], 10), mo1 = parseInt(m1[2], 10), d1 = parseInt(m1[3], 10);
    if (mo1 >= 1 && mo1 <= 12 && d1 >= 1 && d1 <= 31 && y1 >= 1900 && y1 <= 2100) {
      return { dmy: ("0" + d1).slice(-2) + "/" + ("0" + mo1).slice(-2) + "/" + y1, d: d1, m: mo1, y: y1, raw: raw, isDateObj: false };
    }
  }
  var m2 = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/.exec(raw);
  if (m2) {
    var d2 = parseInt(m2[1], 10), mo2 = parseInt(m2[2], 10), y2 = parseInt(m2[3], 10);
    if (y2 < 100) y2 += (y2 >= 50 ? 1900 : 2000);
    if (mo2 >= 1 && mo2 <= 12 && d2 >= 1 && d2 <= 31 && y2 >= 1900 && y2 <= 2100) {
      return { dmy: ("0" + d2).slice(-2) + "/" + ("0" + mo2).slice(-2) + "/" + y2, d: d2, m: mo2, y: y2, raw: raw, isDateObj: false };
    }
  }
  return null;
}

function dateToMarathiWords_(v) {
  var p = normalizeDateToDmy_(v);
  if (!p) return "";
  var monthsMr = ["", "जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"];
  var numToMr_ = function(n) {
    var words = ["शून्य","एक","दोन","तीन","चार","पाच","सहा","सात","आठ","नऊ","दहा","अकरा","बारा","तेरा","चौदा","पंधरा","सोळा","सतरा","अठरा","एकोणीस","वीस","एकवीस","बावीस","तेवीस","चोवीस","पंचवीस","सव्वीस","सत्तावीस","अठ्ठावीस","एकोणतीस","तीस","एकतीस","बत्तीस","तेहतीस","चौतीस","पस्तीस","छत्तीस","सदतीस","अडतीस","एकोणचाळीस","चाळीस","एक्केचाळीस","बेचाळीस","त्रेचाळीस","चव्वेचाळीस","पंचेचाळीस","सेहेचाळीस","सत्तेचाळीस","अठ्ठेचाळीस","एकोणपन्नास","पन्नास","एक्कावन्न","बावन्न","त्रेपन्न","चोपन्न","पंचावन्न","छप्पन्न","सत्तावन्न","अठ्ठावन्न","एकोणसाठ","साठ","एकसष्ठ","बासष्ठ","त्रेसष्ठ","चौसष्ठ","पासष्ठ","सहासष्ठ","सदुसष्ठ","अडुसष्ठ","एकोणसत्तर","सत्तर","एक्काहत्तर","बाहत्तर","त्र्याहत्तर","चौऱ्याहत्तर","पंच्याहत्तर","शहाहत्तर","सत्याहत्तर","अठ्ठ्याहत्तर","एकोणऐंशी","ऐंशी","एक्क्याऐंशी","ब्याऐंशी","त्र्याऐंशी","चौऱ्याऐंशी","पंच्याऐंशी","शहाऐंशी","सत्याऐंशी","अठ्ठ्याऐंशी","एकोणनव्वद","नव्वद","एक्क्याण्णव","ब्याण्णव","त्र्याण्णव","चौऱ्याण्णव","पंच्याण्णव","शहाण्णव","सत्याण्णव","अठ्ठ्याण्णव","नव्व्याण्णव"];
    if (n >= 0 && n < 100) return words[n];
    if (n >= 1900 && n < 2000) return "एकोणीसशे" + (n % 100 ? " " + words[n % 100] : "");
    if (n >= 2000 && n < 2100) return "दोन हजार" + (n % 100 ? " " + words[n % 100] : "");
    return asciiDigitsToMarathi_(String(n));
  };
  return numToMr_(p.d) + " " + monthsMr[p.m] + " " + numToMr_(p.y);
}

function saveRepairSnapshot_(sheetName, operation, changes, user) {
  try {
    if (!changes || !changes.length) return "";
    var sh = getOrCreateSheet(SNAPSHOT_SHEET, SNAPSHOT_HEADERS);
    var snapId = "SNP-" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMddHHmmss") + "-" + Math.floor(Math.random() * 900 + 100);
    var ts = istTimestamp_();
    var chunk = [];
    var chunkLen = 2;
    var parts = 0;
    var flush = function(arr) {
      parts++;
      var id = parts === 1 ? snapId : (snapId + "-P" + parts);
      sh.appendRow([id, ts, String(user || "master"), String(operation || "repair"), String(sheetName || "Students"), arr.length, "ACTIVE", "", "", JSON.stringify(arr)]);
    };
    for (var i = 0; i < changes.length; i++) {
      var item = changes[i];
      var s = JSON.stringify(item);
      if (chunkLen + s.length > 42000 && chunk.length > 0) {
        flush(chunk);
        chunk = [];
        chunkLen = 2;
      }
      chunk.push(item);
      chunkLen += s.length + 1;
    }
    if (chunk.length > 0) flush(chunk);
    return snapId;
  } catch (e) {
    return "";
  }
}

function countRegNoAcrossSheets_(ss, regNo) {
  var targetL = String(regNo || "").trim().toLowerCase();
  var breakdown = {};
  var total = 0;
  if (!targetL) return { total: 0, breakdown: breakdown };
  var sheets = ss.getSheets();
  for (var s = 0; s < sheets.length; s++) {
    var sh = sheets[s];
    var nm = sh.getName();
    if (!isMaintCascadeTarget_(nm) || sh.getLastRow() < 2 || sh.getLastColumn() < 1) continue;
    var hdrs = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var regCols = getMaintRegCols_(nm, hdrs);
    var cnt = 0;
    for (var rc = 0; rc < regCols.length; rc++) {
      var vals = sh.getRange(2, regCols[rc], sh.getLastRow() - 1, 1).getValues();
      for (var r = 0; r < vals.length; r++) {
        if (String(vals[r][0] || "").trim().toLowerCase() === targetL) cnt++;
      }
    }
    if (cnt > 0) {
      breakdown[nm] = cnt;
      total += cnt;
    }
  }
  return { total: total, breakdown: breakdown };
}

function loadValidRegNoSet_(ss) {
  var set = {};
  var sh = ss.getSheetByName("Students");
  if (sh && sh.getLastRow() >= 2) {
    var vals = sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < vals.length; i++) {
      var v = String(vals[i][0] || "").trim().toLowerCase();
      if (v) set[v] = 1;
    }
  }
  return set;
}

// 1) Reg No Change Impact Preview
function doGetRegNoChangeImpact(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "cert" && role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Certificate User, Master आणि Super Master साठी आहे."});
    }
    var regNo = String(p.regNo || p.oldRegNo || "").trim();
    if (!regNo) return wrap(cb, {status:"error", message:"कृपया रजिस्टर क्रमांक नोंदवा."});
    var ss = sgsActiveSs_();
    var res = countRegNoAcrossSheets_(ss, regNo);
    return wrap(cb, {status:"ok", regNo: regNo, totalRows: res.total, breakdown: res.breakdown});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// 2) Rollback Approved Reg No Change (Master / Super)
function doRollbackRegNoChange(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"रजिस्टर क्रमांक बदल पूर्ववत (Rollback) फक्त Master किंवा Super Master करू शकतो."};
  }
  var reqId = String(d.requestId || "").trim();
  if (!reqId) return {status:"error", message:"RequestId आवश्यक आहे."};
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var shReq = getRegNoReqSheet_(false);
    if (!shReq || shReq.getLastRow() < 2) return {status:"error", message:"विनंती सापडली नाही."};
    var reqRowNum = findRowByKey(shReq, 1, reqId);
    if (!reqRowNum) return {status:"error", message:"विनंती सापडली नाही (" + reqId + ")."};
    var row = shReq.getRange(reqRowNum, 1, 1, REGNO_REQ_HEADERS.length).getValues()[0];
    if (String(row[18] || "").trim().toUpperCase() !== "APPROVED") {
      return {status:"error", message:"फक्त मंजूर (APPROVED) झालेले बदलच पूर्ववत (Rollback) करता येतात."};
    }
    var oldReg = String(row[4] || "").trim();
    var newReg = String(row[5] || "").trim();
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    var newStuRow = findRegNoRowCi_(shStu, 3, newReg);
    if (!newStuRow) return {status:"error", message:"नवीन रजिस्टर क्र. '" + newReg + "' Students sheet मध्ये सापडला नाही."};
    var oldOccupied = findRegNoRowCi_(shStu, 3, oldReg);
    if (oldOccupied) return {status:"error", message:"जुना रजिस्टर क्र. '" + oldReg + "' सध्या दुसऱ्या विद्यार्थ्याला दिलेला आहे — Rollback करता येत नाही."};

    shStu.getRange(newStuRow, 3).setValue(oldReg);
    var rbSummary = "";
    try { rbSummary = cascadeRegNoUpdate_(ss, newReg, oldReg); } catch (eCas) { rbSummary = "err:" + eCas.message; }
    var revUser = String(d.requesterUser || role).trim();
    var revName = resolveUserDisplayName_(revUser);
    var revTs = istTimestamp_();
    var note = String(d.remark || "Rollback: " + newReg + " → " + oldReg).trim();
    shReq.getRange(reqRowNum, 19, 1, 5).setValues([["ROLLED_BACK", revName, revTs, note, rbSummary]]);
    try { recordStudentDelta_([oldReg, newReg]); } catch (eDlt) {}
    try { markStudentsBulkChange_(); } catch (eBlk) {}
    try { auditApply_(d, "rollbackRegNoChange", [{reg: oldReg, field: "Reg No Rollback", old: newReg, nw: oldReg}]); } catch (eAud) {}
    row[18] = "ROLLED_BACK"; row[19] = revName; row[20] = revTs; row[21] = note; row[22] = rbSummary;
    return {
      rowIndex: reqRowNum,
      mode: "rolled_back",
      ref: reqId,
      message: "↩️ बदल पूर्ववत केला: " + newReg + " → " + oldReg + (rbSummary ? " (" + rbSummary + ")" : "."),
      extra: { request: regNoReqRowToObj_(row, reqRowNum), cascadeSummary: rbSummary }
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 3) Orphan Records Audit & Archive Cleanup
function scanOrphanRecordsInternal_(ss) {
  var validSet = loadValidRegNoSet_(ss);
  var sheets = ss.getSheets();
  var breakdown = {};
  var samples = [];
  var total = 0;
  for (var s = 0; s < sheets.length; s++) {
    var sh = sheets[s];
    var nm = sh.getName();
    if (!isMaintCascadeTarget_(nm) || nm === "LC_Requests" || sh.getLastRow() < 2 || sh.getLastColumn() < 1) continue;
    var lastCol = Math.min(sh.getLastColumn(), 12);
    var hdrs = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var regCols = getMaintRegCols_(nm, hdrs);
    if (!regCols.length) continue;
    var col = regCols[0];
    var regVals = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues();
    var sheetOrphans = 0;
    for (var r = 0; r < regVals.length; r++) {
      var rg = String(regVals[r][0] || "").trim();
      if (!rg) continue;
      if (!validSet[rg.toLowerCase()]) {
        sheetOrphans++;
        total++;
        if (samples.length < 100) {
          var rowData = sh.getRange(r + 2, 1, 1, lastCol).getValues()[0];
          var snippet = rowData.slice(0, 5).map(function(x) { return String(x || "").trim(); }).filter(Boolean).join(" | ");
          samples.push({ sheetName: nm, row: r + 2, regNo: rg, snippet: snippet.slice(0, 120) });
        }
      }
    }
    if (sheetOrphans > 0) breakdown[nm] = sheetOrphans;
  }
  return { totalOrphans: total, breakdown: breakdown, samples: samples };
}

function doScanOrphanRecords(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Master किंवा Super Master साठी आहे."});
    }
    var res = scanOrphanRecordsInternal_(sgsActiveSs_());
    return wrap(cb, {status:"ok", totalOrphans: res.totalOrphans, breakdown: res.breakdown, samples: res.samples});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doCleanOrphanRecords(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"अनाथ नोंदी Archive फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var targetSheet = String(d.sheetName || "").trim();
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    if (dryRun) {
      var prev = scanOrphanRecordsInternal_(ss);
      return {rowIndex:0, mode:"dry_run", count:prev.totalOrphans, extra:prev, message:"तपासणी पूर्ण: " + prev.totalOrphans + " अनाथ नोंदी सापडल्या (कोणताही बदल केलेला नाही)."};
    }
    var validSet = loadValidRegNoSet_(ss);
    var shArc = getOrCreateSheet(ORPHAN_ARCHIVE_SHEET, ORPHAN_ARCHIVE_HEADERS);
    var ts = istTimestamp_();
    var user = String(d.requesterUser || role).trim();
    var moved = 0;
    var sheets = ss.getSheets();
    for (var s = 0; s < sheets.length; s++) {
      var sh = sheets[s];
      var nm = sh.getName();
      if (!isMaintCascadeTarget_(nm) || nm === "LC_Requests" || (targetSheet && nm !== targetSheet)) continue;
      if (sh.getLastRow() < 2 || sh.getLastColumn() < 1) continue;
      var hdrs = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var regCols = getMaintRegCols_(nm, hdrs);
      if (!regCols.length) continue;
      var allVals = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
      var toDelete = [];
      for (var r = 0; r < allVals.length; r++) {
        var rg = String(allVals[r][regCols[0] - 1] || "").trim();
        if (rg && !validSet[rg.toLowerCase()]) {
          toDelete.push({ rowIdx: r + 2, regNo: rg, rowVals: allVals[r] });
        }
      }
      if (!toDelete.length) continue;
      var arcRows = toDelete.map(function(x) { return [ts, user, nm, x.rowIdx, x.regNo, JSON.stringify(x.rowVals)]; });
      shArc.getRange(shArc.getLastRow() + 1, 1, arcRows.length, ORPHAN_ARCHIVE_HEADERS.length).setValues(arcRows);
      for (var k = toDelete.length - 1; k >= 0; k--) {
        sh.deleteRow(toDelete[k].rowIdx);
        moved++;
      }
    }
    return {rowIndex:0, mode:"cleaned", count:moved, extra:{moved:moved, archiveSheet:ORPHAN_ARCHIVE_SHEET}, message:"✅ " + moved + " अनाथ नोंदी सुरक्षितपणे '" + ORPHAN_ARCHIVE_SHEET + "' मध्ये हलवल्या."};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 4) Potential Duplicate Students (Same Name + DOB + MotherName) & Safe Merge
function scanPotentialDuplicateStudentsInternal_(ss) {
  var sh = ss.getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) return [];
  var maxCol = Math.min(Math.max(sh.getLastColumn(), 28), 32);
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, maxCol).getValues();
  var groups = {};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var regNo = String(r[2] || "").trim();
    var name = cleanTextSpaces_(r[10] || "").toLowerCase();
    var dobP = normalizeDateToDmy_(r[16]);
    var dob = dobP ? dobP.dmy : String(r[16] || "").trim();
    var mother = cleanTextSpaces_(r[11] || "").toLowerCase();
    if (!regNo || !name || !dob) continue;
    var key = name + "|" + dob + "|" + mother;
    if (!groups[key]) groups[key] = [];
    groups[key].push({
      row: i + 2,
      regNo: regNo,
      studentId: String(r[3] || "").trim(),
      fullName: cleanTextSpaces_(r[10] || ""),
      fullNameEng: r.length > 31 ? cleanTextSpaces_(r[31] || "") : "",
      motherName: cleanTextSpaces_(r[11] || ""),
      dob: dob,
      iyatta: String(r[6] || "").trim(),
      tukdi: String(r[7] || "").trim(),
      aadhar: String(r[5] || "").trim(),
      pen: String(r[8] || "").trim(),
      contact: String(r[24] || (r.length > 27 ? r[27] : "") || "").trim()
    });
  }
  var out = [];
  Object.keys(groups).forEach(function(k) {
    if (groups[k].length >= 2) {
      var distinct = {};
      groups[k].forEach(function(x) { distinct[x.regNo.toLowerCase()] = 1; });
      if (Object.keys(distinct).length >= 2) {
        out.push({ matchKey: k, count: groups[k].length, students: groups[k] });
      }
    }
  });
  return out;
}

function doScanPotentialDuplicateStudents(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Master किंवा Super Master साठी आहे."});
    }
    var ss = sgsActiveSs_();
    var groups = scanPotentialDuplicateStudentsInternal_(ss);
    groups.slice(0, 20).forEach(function(g) {
      g.students.forEach(function(st) {
        st.linkedCount = countRegNoAcrossSheets_(ss, st.regNo).total;
      });
    });
    return wrap(cb, {status:"ok", groupCount: groups.length, groups: groups.slice(0, 40)});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doMergeDuplicateStudents(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"विद्यार्थी विलीनीकरण (Merge) फक्त Master किंवा Super Master करू शकतो."};
  }
  var primaryReg = String(d.primaryRegNo || "").trim();
  var secondaryReg = String(d.secondaryRegNo || "").trim();
  if (!primaryReg || !secondaryReg || primaryReg.toLowerCase() === secondaryReg.toLowerCase()) {
    return {status:"error", message:"कृपया दोन वेगळे रजिस्टर क्रमांक (ठेवायचा व विलीन करायचा) निवडा."};
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 30000); locked = true;
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    if (!shStu || shStu.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var pRow = findRegNoRowCi_(shStu, 3, primaryReg);
    var sRow = findRegNoRowCi_(shStu, 3, secondaryReg);
    if (!pRow) return {status:"error", message:"मुख्य रजिस्टर क्र. '" + primaryReg + "' सापडला नाही."};
    if (!sRow) return {status:"error", message:"दुय्यम रजिस्टर क्र. '" + secondaryReg + "' सापडला नाही."};
    var maxCol = Math.min(Math.max(shStu.getLastColumn(), 28), 32);
    var pVals = shStu.getRange(pRow, 1, 1, maxCol).getValues()[0];
    var sVals = shStu.getRange(sRow, 1, 1, maxCol).getValues()[0];

    var user = String(d.requesterUser || role).trim();
    var filledFields = [];
    for (var c = 3; c < maxCol; c++) {
      var pv = String(pVals[c] || "").trim();
      var sv = String(sVals[c] || "").trim();
      if (!pv && sv && c !== 2) {
        pVals[c] = sVals[c];
        filledFields.push(c + 1);
      }
    }
    if (filledFields.length > 0) {
      shStu.getRange(pRow, 1, 1, maxCol).setValues([pVals]);
    }
    var arcSh = getOrCreateSheet(ORPHAN_ARCHIVE_SHEET, ORPHAN_ARCHIVE_HEADERS);
    arcSh.appendRow([istTimestamp_(), user, "Students_Merged", sRow, secondaryReg, JSON.stringify(sVals)]);
    var cascadeSummary = cascadeRegNoUpdate_(ss, secondaryReg, primaryReg);
    shStu.deleteRow(sRow);
    try { recordStudentDelta_([primaryReg, secondaryReg]); } catch (eDlt) {}
    try { markStudentsBulkChange_(); } catch (eBlk) {}
    try { auditApply_(d, "mergeDuplicateStudents", [{reg: primaryReg, field: "Merge", old: secondaryReg, nw: primaryReg}]); } catch (eAud) {}
    return {
      rowIndex: pRow,
      mode: "merged",
      ref: primaryReg,
      message: "✅ '" + secondaryReg + "' ची सर्व माहिती '" + primaryReg + "' मध्ये सुरक्षितपणे विलीन केली" + (cascadeSummary ? " (" + cascadeSummary + ")" : ".") ,
      extra: { primaryRegNo: primaryReg, secondaryRegNo: secondaryReg, filledCols: filledFields.length, cascadeSummary: cascadeSummary }
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 5) LC vs Active Status Mismatch Audit & Fix
function scanLcStatusMismatchInternal_(ss) {
  var stMap = getStudentStatusMap_(true) || {};
  var voidMap = {};
  try { voidMap = getCertVoidMap_(true) || {}; } catch (eV) { voidMap = {}; }
  var shLc = ss.getSheetByName("LC");
  var lcByReg = {};
  if (shLc && shLc.getLastRow() >= 2) {
    var rows = shLc.getRange(2, 1, shLc.getLastRow() - 1, Math.min(shLc.getLastColumn(), 20)).getValues();
    for (var i = 0; i < rows.length; i++) {
      var serial = String(rows[i][1] || "").trim();
      var reg = String(rows[i][2] || "").trim();
      if (!reg) continue;
      if (serial && voidMap["LC|" + serial]) continue;
      lcByReg[reg.toLowerCase()] = {
        regNo: reg,
        serial: serial,
        fullName: String(rows[i][3] || "").trim(),
        leaveDate: normalizeDateToDmy_(rows[i][14]) ? normalizeDateToDmy_(rows[i][14]).dmy : String(rows[i][14] || "").trim()
      };
    }
  }
  var shStu = ss.getSheetByName("Students");
  var stuByReg = {};
  if (shStu && shStu.getLastRow() >= 2) {
    var sRows = shStu.getRange(2, 1, shStu.getLastRow() - 1, 12).getValues();
    for (var j = 0; j < sRows.length; j++) {
      var rg = String(sRows[j][2] || "").trim();
      if (!rg) continue;
      stuByReg[rg.toLowerCase()] = {
        regNo: rg,
        studentId: String(sRows[j][3] || "").trim(),
        iyatta: String(sRows[j][6] || "").trim(),
        tukdi: String(sRows[j][7] || "").trim(),
        fullName: String(sRows[j][10] || "").trim()
      };
    }
  }
  var items = [];
  Object.keys(lcByReg).forEach(function(k) {
    var st = stMap[k];
    if (!st || st.status !== "LEFT") {
      var stu = stuByReg[k] || {};
      items.push({
        type: "LC_STILL_ACTIVE",
        regNo: lcByReg[k].regNo,
        fullName: stu.fullName || lcByReg[k].fullName,
        iyatta: stu.iyatta || "",
        tukdi: stu.tukdi || "",
        studentId: stu.studentId || "",
        lcSerial: lcByReg[k].serial,
        leaveDate: lcByReg[k].leaveDate,
        currentStatus: st ? st.status : "ACTIVE"
      });
    }
  });
  Object.keys(stMap).forEach(function(k) {
    if (stMap[k].status === "LEFT" && !lcByReg[k]) {
      var stu = stuByReg[k] || {};
      items.push({
        type: "LEFT_WITHOUT_LC",
        regNo: stu.regNo || k,
        fullName: stu.fullName || "",
        iyatta: stu.iyatta || "",
        tukdi: stu.tukdi || "",
        studentId: stu.studentId || "",
        lcSerial: stMap[k].lcSerial || "",
        leaveDate: stMap[k].leaveDate || "",
        currentStatus: "LEFT"
      });
    }
  });
  return items;
}

function doScanLcStatusMismatch(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Master किंवा Super Master साठी आहे."});
    }
    var items = scanLcStatusMismatchInternal_(sgsActiveSs_());
    return wrap(cb, {status:"ok", count: items.length, items: items.slice(0, 150)});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doFixLcStatusMismatch(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"LC-Active दुरुस्ती फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var all = scanLcStatusMismatchInternal_(ss);
    var toFix = all.filter(function(x) { return x.type === "LC_STILL_ACTIVE"; });
    if (dryRun) {
      return {rowIndex:0, mode:"dry_run", count:toFix.length, extra:{items:toFix.slice(0,100), totalMismatch:all.length}, message:"तपासणी पूर्ण: " + toFix.length + " विद्यार्थ्यांचा LC निघाला असूनही ते ACTIVE आहेत."};
    }
    var user = String(d.requesterUser || role).trim();
    var fixed = 0;
    toFix.forEach(function(it) {
      try {
        markStudentStatus_(it.regNo, it.studentId, it.fullName, it.iyatta, it.tukdi, "LEFT", it.lcSerial, it.leaveDate, user);
        fixed++;
      } catch (eMs) {}
    });
    return {rowIndex:0, mode:"fixed", count:fixed, extra:{fixed:fixed}, message:"✅ " + fixed + " विद्यार्थ्यांची स्थिती LC नुसार 'LEFT' अद्ययावत केली."};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 6) Date Format Standardizer (DD/MM/YYYY) with Dry-Run + Rollback Snapshot
function doStandardizeStudentDates(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"तारीख फॉरमॅट दुरुस्ती फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 24).getValues();
    var changes = [];
    var samples = [];
    var dateCols = [{idx: 16, col: 17, label: "DOB"}, {idx: 22, col: 23, label: "AdmissionDate"}];
    for (var i = 0; i < rows.length; i++) {
      var rg = String(rows[i][2] || "").trim();
      for (var dc = 0; dc < dateCols.length; dc++) {
        var cDef = dateCols[dc];
        var raw = rows[i][cDef.idx];
        if (raw === null || raw === undefined || raw === "") continue;
        var parsed = normalizeDateToDmy_(raw);
        if (!parsed) continue;
        var rawStr = (raw instanceof Date) ? "" : String(raw).trim();
        if (rawStr !== parsed.dmy) {
          changes.push({ row: i + 2, col: cDef.col, oldVal: rawStr || parsed.dmy, newVal: parsed.dmy });
          if (samples.length < 40) {
            samples.push({ regNo: rg, field: cDef.label, oldVal: raw instanceof Date ? "[Date] " + parsed.dmy : rawStr, newVal: parsed.dmy });
          }
          if (!dryRun) {
            rows[i][cDef.idx] = "'" + parsed.dmy;
          }
        }
      }
    }
    if (dryRun) {
      return {rowIndex:0, mode:"dry_run", count:changes.length, extra:{changes:changes.length, samples:samples}, message:"तपासणी पूर्ण: " + changes.length + " तारखा DD/MM/YYYY मानक फॉरमॅटमध्ये बदलता येतील."};
    }
    var snapId = saveRepairSnapshot_("Students", "standardizeStudentDates", changes, String(d.requesterUser || role));
    if (changes.length > 0) {
      var dobColVals = rows.map(function(r) { return [r[16]]; });
      var admColVals = rows.map(function(r) { return [r[22]]; });
      sh.getRange(2, 17, rows.length, 1).setValues(dobColVals);
      sh.getRange(2, 23, rows.length, 1).setValues(admColVals);
      try { markStudentsBulkChange_(); } catch (eBlk) {}
    }
    return {rowIndex:0, mode:"fixed", count:changes.length, extra:{fixed:changes.length, snapshotId:snapId, samples:samples.slice(0,20)}, message:"✅ " + changes.length + " तारखा DD/MM/YYYY फॉरमॅटमध्ये सुधारल्या" + (snapId ? " (Rollback ID: " + snapId + ")" : ".")};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 7) Marathi & English Text, Space, Case & Marathi-Digit Cleaner
function doCleanStudentTextFields(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"मजकूर स्वच्छता फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var engMode = String(d.engCase || "upper").toLowerCase() === "title" ? "title" : "upper";
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var maxCol = Math.min(Math.max(sh.getLastColumn(), 28), 32);
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, maxCol).getValues();
    var textCols = [10, 11, 13, 14, 15, 20, 21, 25];
    var numCols = [2, 5, 8, 9, 24, 27, 28];
    var changes = [];
    var samples = [];
    for (var i = 0; i < rows.length; i++) {
      var rg = String(rows[i][2] || "").trim();
      textCols.forEach(function(idx) {
        if (idx >= maxCol) return;
        var orig = String(rows[i][idx] || "");
        if (!orig) return;
        var cleaned = cleanTextSpaces_(orig);
        if (cleaned !== orig) {
          changes.push({ row: i + 2, col: idx + 1, oldVal: orig, newVal: cleaned });
          if (samples.length < 40) samples.push({ regNo: rg, col: idx + 1, oldVal: orig, newVal: cleaned });
          if (!dryRun) rows[i][idx] = cleaned;
        }
      });
      numCols.forEach(function(idx) {
        if (idx >= maxCol) return;
        var orig = String(rows[i][idx] || "");
        if (!/[०-९]/.test(orig) && orig === orig.trim()) return;
        var cleaned = marathiDigitsToAscii_(orig).trim();
        if (cleaned !== orig) {
          changes.push({ row: i + 2, col: idx + 1, oldVal: orig, newVal: cleaned });
          if (samples.length < 40) samples.push({ regNo: rg, col: idx + 1, oldVal: orig, newVal: cleaned });
          if (!dryRun) rows[i][idx] = cleaned;
        }
      });
      if (maxCol > 31) {
        var engOrig = String(rows[i][31] || "");
        if (engOrig) {
          var engClean = engMode === "title" ? toTitleCaseEng_(engOrig) : cleanTextSpaces_(engOrig).toUpperCase();
          if (engClean !== engOrig) {
            changes.push({ row: i + 2, col: 32, oldVal: engOrig, newVal: engClean });
            if (samples.length < 40) samples.push({ regNo: rg, col: 32, oldVal: engOrig, newVal: engClean });
            if (!dryRun) rows[i][31] = engClean;
          }
        }
      }
    }
    if (dryRun) {
      return {rowIndex:0, mode:"dry_run", count:changes.length, extra:{changes:changes.length, samples:samples, engCase:engMode}, message:"तपासणी पूर्ण: " + changes.length + " ठिकाणी स्पेस / केस / मराठी अंक स्वच्छ करता येतील."};
    }
    var snapId = saveRepairSnapshot_("Students", "cleanStudentTextFields", changes, String(d.requesterUser || role));
    if (changes.length > 0) {
      sh.getRange(2, 1, rows.length, maxCol).setValues(rows);
      try { markStudentsBulkChange_(); } catch (eBlk) {}
    }
    return {rowIndex:0, mode:"fixed", count:changes.length, extra:{fixed:changes.length, snapshotId:snapId}, message:"✅ " + changes.length + " नोंदी स्वच्छ केल्या" + (snapId ? " (Rollback ID: " + snapId + ")" : ".")};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 8) DOB Words Auto-Fill
function doAutofillDobWords(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"DOB Words ऑटो-फिल फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var overwrite = String(d.overwriteAll || "0") === "1" || String(d.overwriteAll || "") === "true";
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var sh = ss.getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 18).getValues();
    var changes = [];
    var samples = [];
    for (var i = 0; i < rows.length; i++) {
      var dob = rows[i][16];
      var curWords = String(rows[i][17] || "").trim();
      if (!dob) continue;
      if (curWords && !overwrite) continue;
      var gen = dateToMarathiWords_(dob);
      if (!gen || gen === curWords) continue;
      changes.push({ row: i + 2, col: 18, oldVal: curWords, newVal: gen });
      if (samples.length < 30) {
        samples.push({ regNo: String(rows[i][2] || "").trim(), name: String(rows[i][10] || "").trim(), dob: (normalizeDateToDmy_(dob) || {}).dmy || String(dob), newVal: gen });
      }
      if (!dryRun) rows[i][17] = gen;
    }
    if (dryRun) {
      return {rowIndex:0, mode:"dry_run", count:changes.length, extra:{changes:changes.length, samples:samples}, message:"तपासणी पूर्ण: " + changes.length + " विद्यार्थ्यांच्या जन्मतारखा शब्दांत भरता येतील."};
    }
    var snapId = saveRepairSnapshot_("Students", "autofillDobWords", changes, String(d.requesterUser || role));
    if (changes.length > 0) {
      var colVals = rows.map(function(r) { return [r[17]]; });
      sh.getRange(2, 18, rows.length, 1).setValues(colVals);
      try { markStudentsBulkChange_(); } catch (eBlk) {}
    }
    return {rowIndex:0, mode:"fixed", count:changes.length, extra:{fixed:changes.length, snapshotId:snapId}, message:"✅ " + changes.length + " विद्यार्थ्यांचे DOB Words भरले" + (snapId ? " (Rollback ID: " + snapId + ")" : ".")};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 9) Strict ID & Age Audit
function scanStrictIdAndAgeAuditInternal_(ss) {
  var sh = ss.getSheetByName("Students");
  if (!sh || sh.getLastRow() < 2) return { counts: { aadhar:0, pen:0, studentId:0, age:0 }, items: [] };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 18).getValues();
  var nowYear = new Date().getFullYear();
  var counts = { aadhar: 0, pen: 0, studentId: 0, age: 0 };
  var items = [];
  var add = function(rg, nm, cls, field, val, issue, cat) {
    counts[cat]++;
    if (items.length < 180) items.push({ regNo: rg, fullName: nm, classLabel: cls, field: field, value: val, issue: issue, category: cat });
  };
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rg = String(r[2] || "").trim();
    var nm = String(r[10] || "").trim();
    if (!rg && !nm) continue;
    var cls = (String(r[6] || "").trim() + " " + String(r[7] || "").trim()).trim();
    var sid = String(r[3] || "").trim();
    var aad = marathiDigitsToAscii_(String(r[5] || "").replace(/\s+/g, ""));
    var pen = marathiDigitsToAscii_(String(r[8] || "").replace(/\s+/g, ""));
    if (aad && !/^\d{12}$/.test(aad)) add(rg, nm, cls, "Aadhar", aad, "१२ अंकी नाही", "aadhar");
    if (pen && !/^\d{11}$/.test(pen)) add(rg, nm, cls, "PEN", pen, "११ अंकी नाही", "pen");
    if (sid && (/\s/.test(sid) || sid.length < 6)) add(rg, nm, cls, "Student ID", sid, "अवैध लांबी किंवा स्पेस", "studentId");
    var dp = normalizeDateToDmy_(r[16]);
    if (r[16] && !dp) {
      add(rg, nm, cls, "DOB", String(r[16]), "अवैध तारीख फॉरमॅट", "age");
    } else if (dp) {
      var age = nowYear - dp.y;
      if (dp.y > nowYear) add(rg, nm, cls, "DOB", dp.dmy, "भविष्यातील जन्मतारीख", "age");
      else if (age < 3 || age > 25) add(rg, nm, cls, "DOB", dp.dmy, "अस्वाभाविक वय (" + age + " वर्षे)", "age");
    }
  }
  return { counts: counts, total: counts.aadhar + counts.pen + counts.studentId + counts.age, items: items };
}

function doScanStrictIdAndAgeAudit(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Master किंवा Super Master साठी आहे."});
    }
    var res = scanStrictIdAndAgeAuditInternal_(sgsActiveSs_());
    return wrap(cb, {status:"ok", total: res.total, counts: res.counts, items: res.items});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// 10) Snapshots List & 1-Click Rollback
function doListRepairSnapshots(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Master किंवा Super Master साठी आहे."});
    }
    var sh = sgsActiveSs_().getSheetByName(SNAPSHOT_SHEET);
    var items = [];
    if (sh && sh.getLastRow() >= 2) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
      for (var i = rows.length - 1; i >= 0 && items.length < 40; i--) {
        if (!String(rows[i][0] || "").trim()) continue;
        items.push({
          snapshotId: String(rows[i][0] || "").trim(),
          timestamp: String(rows[i][1] || "").trim(),
          user: String(rows[i][2] || "").trim(),
          operation: String(rows[i][3] || "").trim(),
          sheetName: String(rows[i][4] || "").trim(),
          changeCount: parseInt(rows[i][5] || "0", 10) || 0,
          status: String(rows[i][6] || "ACTIVE").trim().toUpperCase(),
          rolledBackAt: String(rows[i][7] || "").trim(),
          rolledBackBy: String(rows[i][8] || "").trim()
        });
      }
    }
    return wrap(cb, {status:"ok", items: items});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

function doRollbackRepairSnapshot(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"Rollback फक्त Master किंवा Super Master करू शकतो."};
  }
  var snapId = String(d.snapshotId || "").trim();
  if (!snapId) return {status:"error", message:"SnapshotId आवश्यक आहे."};
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var shSnap = ss.getSheetByName(SNAPSHOT_SHEET);
    if (!shSnap || shSnap.getLastRow() < 2) return {status:"error", message:"Snapshot सापडला नाही."};
    var sRow = findRowByKey(shSnap, 1, snapId);
    if (!sRow) return {status:"error", message:"Snapshot सापडला नाही (" + snapId + ")."};
    var meta = shSnap.getRange(sRow, 1, 1, SNAPSHOT_HEADERS.length).getValues()[0];
    if (String(meta[6] || "").trim().toUpperCase() !== "ACTIVE") {
      return {status:"error", message:"हा Snapshot आधीच पूर्ववत (ROLLED_BACK) केलेला आहे."};
    }
    var targetSheetName = String(meta[4] || "Students").trim();
    var shTarget = ss.getSheetByName(targetSheetName);
    if (!shTarget) return {status:"error", message:"शीट '" + targetSheetName + "' सापडली नाही."};
    var changes = JSON.parse(String(meta[9] || "[]"));
    var restored = 0;
    for (var i = changes.length - 1; i >= 0; i--) {
      var ch = changes[i];
      if (!ch || !ch.row || !ch.col) continue;
      if (ch.row <= shTarget.getLastRow() && ch.col <= shTarget.getLastColumn()) {
        shTarget.getRange(ch.row, ch.col).setValue(ch.oldVal !== undefined ? ch.oldVal : "");
        restored++;
      }
    }
    var user = String(d.requesterUser || role).trim();
    shSnap.getRange(sRow, 7, 1, 3).setValues([["ROLLED_BACK", istTimestamp_(), user]]);
    try { markStudentsBulkChange_(); } catch (eBlk) {}
    return {rowIndex:sRow, mode:"rolled_back", ref:snapId, count:restored, message:"↩️ Snapshot '" + snapId + "' पूर्ववत केला (" + restored + " सेल्स परत आणले)."};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 11) Old Requests Archive (> 365 days) & Unused Sheet Formatting Cleanup
function doArchiveOldRequests(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"जुनी विनंती Archive फक्त Master किंवा Super Master करू शकतो."};
  }
  var dryRun = String(d.dryRun || "1") !== "0" && String(d.dryRun || "") !== "false";
  var daysOld = Math.max(30, parseInt(d.daysOld || "365", 10) || 365);
  var cutoffMs = Date.now() - daysOld * 86400000;
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var targets = [
      { name: "LC_Requests", statusIdx: 9, idIdx: 0, regIdx: 4, nameIdx: 6, tsIdx: 1, revTsIdx: 12 },
      { name: REGNO_REQ_SHEET, statusIdx: 18, idIdx: 0, regIdx: 4, nameIdx: 7, tsIdx: 1, revTsIdx: 20 }
    ];
    var parseTsMs = function(v) {
      if (v instanceof Date && !isNaN(v.getTime())) return v.getTime();
      var dp = normalizeDateToDmy_(String(v || "").split(" ")[0]);
      if (dp) return new Date(dp.y, dp.m - 1, dp.d).getTime();
      var t = Date.parse(String(v || ""));
      return isNaN(t) ? 0 : t;
    };
    var count = 0;
    var perSheet = {};
    var shArc = dryRun ? null : getOrCreateSheet(REQ_ARCHIVE_SHEET, REQ_ARCHIVE_HEADERS);
    var arcTs = istTimestamp_();
    targets.forEach(function(tg) {
      var sh = ss.getSheetByName(tg.name);
      if (!sh || sh.getLastRow() < 2) return;
      var cols = sh.getLastColumn();
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
      var delRows = [];
      for (var r = 0; r < rows.length; r++) {
        var st = String(rows[r][tg.statusIdx] || "").trim().toUpperCase();
        if (st !== "APPROVED" && st !== "REJECTED" && st !== "ROLLED_BACK" && st !== "ISSUED") continue;
        var ms = parseTsMs(rows[r][tg.revTsIdx] || rows[r][tg.tsIdx]);
        if (ms > 0 && ms < cutoffMs) {
          delRows.push({ rowIdx: r + 2, vals: rows[r], st: st });
        }
      }
      if (!delRows.length) return;
      perSheet[tg.name] = delRows.length;
      count += delRows.length;
      if (!dryRun) {
        var arcRows = delRows.map(function(x) {
          return [arcTs, tg.name, String(x.vals[tg.idIdx] || ""), x.st, String(x.vals[tg.regIdx] || ""), String(x.vals[tg.nameIdx] || ""), String(x.vals[tg.tsIdx] || ""), String(x.vals[tg.revTsIdx] || ""), JSON.stringify(x.vals)];
        });
        shArc.getRange(shArc.getLastRow() + 1, 1, arcRows.length, REQ_ARCHIVE_HEADERS.length).setValues(arcRows);
        for (var k = delRows.length - 1; k >= 0; k--) sh.deleteRow(delRows[k].rowIdx);
      }
    });
    if (dryRun) {
      return {rowIndex:0, mode:"dry_run", count:count, extra:{perSheet:perSheet, daysOld:daysOld}, message:"तपासणी पूर्ण: " + daysOld + " दिवसांपेक्षा जुन्या " + count + " विनंत्या Archive करता येतील."};
    }
    return {rowIndex:0, mode:"archived", count:count, extra:{perSheet:perSheet, archiveSheet:REQ_ARCHIVE_SHEET}, message:"✅ " + count + " जुन्या विनंत्या '" + REQ_ARCHIVE_SHEET + "' मध्ये हलवल्या."};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doCleanUnusedSheetFormatting(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"फॉरमॅट स्वच्छता फक्त Master किंवा Super Master करू शकतो."};
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var sheets = ss.getSheets();
    var cleaned = 0;
    var details = [];
    for (var s = 0; s < sheets.length; s++) {
      var sh = sheets[s];
      var lastR = Math.max(1, sh.getLastRow());
      var lastC = Math.max(1, sh.getLastColumn());
      var maxR = sh.getMaxRows();
      var maxC = sh.getMaxColumns();
      var did = false;
      if (maxR > lastR + 5) {
        sh.getRange(lastR + 1, 1, maxR - lastR, maxC).clearFormat();
        did = true;
      }
      if (maxC > lastC + 2) {
        sh.getRange(1, lastC + 1, lastR, maxC - lastC).clearFormat();
        did = true;
      }
      if (did) {
        cleaned++;
        details.push(sh.getName());
      }
    }
    return {rowIndex:0, mode:"cleaned", count:cleaned, extra:{sheets:details}, message:"✅ " + cleaned + " शीट्सवरील अनावश्यक रिकामे फॉरमॅटिंग स्वच्छ केले."};
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 12) Monthly Sheet Health Summary (Dashboard Card & PDF)
function doGetMonthlySheetHealthSummary(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "master" && role !== "super" && role !== "cert") {
      return wrap(cb, {status:"error", code:"forbidden", message:"ही सुविधा फक्त Certificate, Master आणि Super Master साठी आहे."});
    }
    var ss = sgsActiveSs_();
    var shStu = ss.getSheetByName("Students");
    var totalStudents = 0, missAadhar = 0, missPen = 0, missPhoto = 0, missContact = 0, missDobWords = 0, missEng = 0;
    if (shStu && shStu.getLastRow() >= 2) {
      var maxCol = Math.min(Math.max(shStu.getLastColumn(), 28), 32);
      var rows = shStu.getRange(2, 1, shStu.getLastRow() - 1, maxCol).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!String(r[2] || "").trim() && !String(r[10] || "").trim()) continue;
        totalStudents++;
        if (!String(r[5] || "").trim()) missAadhar++;
        if (!String(r[8] || "").trim()) missPen++;
        if (!String(r[26] || "").trim()) missPhoto++;
        if (!String(r[24] || "").trim() && !(maxCol > 27 && String(r[27] || "").trim())) missContact++;
        if (!String(r[17] || "").trim()) missDobWords++;
        if (!(maxCol > 31 && String(r[31] || "").trim())) missEng++;
      }
    }
    var orphans = scanOrphanRecordsInternal_(ss);
    var dupGroups = scanPotentialDuplicateStudentsInternal_(ss);
    var lcMismatch = scanLcStatusMismatchInternal_(ss);
    var strictAudit = scanStrictIdAndAgeAuditInternal_(ss);
    var now = new Date();
    var monthLabel = Utilities.formatDate(now, "Asia/Kolkata", "MM/yyyy");
    return wrap(cb, {
      status: "ok",
      generatedAt: istTimestamp_(),
      monthLabel: monthLabel,
      totalStudents: totalStudents,
      incomplete: {
        aadhar: missAadhar,
        pen: missPen,
        photo: missPhoto,
        contact: missContact,
        dobWords: missDobWords,
        fullNameEng: missEng
      },
      orphanCount: orphans.totalOrphans,
      dupStudentGroups: dupGroups.length,
      lcMismatchCount: lcMismatch.length,
      strictIssueTotal: strictAudit.total,
      strictCounts: strictAudit.counts
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// =====================================================================
// ===== V30.11: LC SAME-SERIAL REVISION & LEFT STUDENTS REGISTER ======
// =====================================================================
function normRegKey_(v) {
  return String(v === null || v === undefined ? "" : v).trim().replace(/^'+/, "").replace(/\.0+$/, "").toLowerCase();
}
function sgsAcYearFromDate_(val) {
  var s = String(val || "").trim();
  if (!s) return currentAcYear_();
  var y = 0, m = 0;
  var m1 = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  var m2 = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (m1) { y = parseInt(m1[1], 10); m = parseInt(m1[2], 10); }
  else if (m2) { y = parseInt(m2[3], 10); m = parseInt(m2[2], 10); }
  else {
    var d = new Date(s);
    if (!isNaN(d.getTime())) { y = d.getFullYear(); m = d.getMonth() + 1; }
  }
  if (!y || !m) return currentAcYear_();
  return (m >= 6) ? (y + "-" + String((y + 1) % 100).padStart(2, "0")) : ((y - 1) + "-" + String(y % 100).padStart(2, "0"));
}
function getLeftStudentsSheet_(create) {
  if (create) return getOrCreateSheet("LeftStudents", LEFT_STUDENTS_HEADERS);
  return sgsActiveSs_().getSheetByName("LeftStudents");
}
function getLcRevisionsSheet_(create) {
  if (create) return getOrCreateSheet("LC_Revisions", LC_REVISIONS_HEADERS);
  return sgsActiveSs_().getSheetByName("LC_Revisions");
}
function lcRowToObj_(r, rowIndex) {
  var t = function(i) { return (r && r.length > i && r[i] !== null && r[i] !== undefined) ? String(r[i]).trim() : ""; };
  return {
    rowIndex: rowIndex || 0,
    timestamp: t(0), serial: t(1), stxt1: t(2), regNo: t(2), firstName: t(3), gender: t(4),
    dob: t(5), dobWords: t(6), iyatta: t(7), religion: t(8), caste: t(9),
    nationality: t(10), motherTongue: t(11), admissionDate: t(12), admissionClass: t(13),
    lcLeaveDate: t(14), lcLeaveClass: t(15), classStartDate: t(16), lcNo: t(17),
    lcDate: t(18), conduct: t(19), progress: t(20), stxt75: t(21), stxt76: t(22),
    remarks: t(23), medium: t(24), nextSchool: t(25), lcCount: t(26), feeStatus: t(27),
    stxt60: t(28), stxt61: t(29), stxt62: t(30), stxt63: t(31), stxt67: t(32),
    stxt68: t(33), stxt69: t(34), stxt70: t(35), nationalityType: t(36),
    approvedBy: t(37), approvedRole: t(38), approvedAt: t(39), issuedBy: t(40)
  };
}
function leftStudentRowToObj_(r, rowIndex) {
  var t = function(i) { return (r && r.length > i && r[i] !== null && r[i] !== undefined) ? String(r[i]).trim() : ""; };
  return {
    rowIndex: rowIndex || 0,
    acYear: t(0),
    regNo: t(1),
    studentId: t(2),
    fullName: t(3),
    iyatta: t(4),
    tukdi: t(5),
    lcSerial: t(6),
    leaveDate: t(7),
    reason: t(8),
    nextSchool: t(9),
    feeStatus: t(10),
    status: t(11) || "PENDING_APPROVAL",
    requestedBy: t(12),
    requestedAt: t(13),
    approvedBy: t(14),
    approvedAt: t(15),
    reviewRemark: t(16),
    teacherAckBy: t(17),
    teacherAckAt: t(18),
    teacherRemark: t(19),
    deletedAt: t(20),
    studentSnapshotJson: (r && r.length > 21 && r[21] !== null && r[21] !== undefined) ? String(r[21]) : "{}"
  };
}
function findActiveLcByRegNo_(ss, regNo, acYearOpt) {
  var target = normRegKey_(regNo);
  if (!target) return null;
  var sh = (ss || sgsActiveSs_()).getSheetByName("LC");
  if (!sh || sh.getLastRow() < 2) return null;
  var voidMap = {};
  try { voidMap = getCertVoidMap_(false) || {}; } catch (eVm) { voidMap = {}; }
  var cols = Math.min(Math.max(sh.getLastColumn(), LC_HEADERS.length), LC_HEADERS.length);
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (normRegKey_(r[2]) !== target) continue;
    var ser = String(r[1] || "").trim().replace(/\.0+$/, "");
    if (!ser) continue;
    var vInfo = voidMap["LC|" + ser];
    if (vInfo && vInfo.voided) continue;
    if (acYearOpt) {
      var lcYr = sgsAcYearFromDate_(r[18] || r[14] || r[0]);
      if (lcYr && acYearOpt && lcYr !== acYearOpt) continue;
    }
    return lcRowToObj_(r, i + 2);
  }
  return null;
}
function findLcRowBySerial_(ss, lcSerial) {
  var serKey = normRegKey_(lcSerial);
  if (!serKey) return null;
  var sh = (ss || sgsActiveSs_()).getSheetByName("LC");
  if (!sh || sh.getLastRow() < 2) return null;
  var cols = Math.min(Math.max(sh.getLastColumn(), LC_HEADERS.length), LC_HEADERS.length);
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (normRegKey_(rows[i][1]) === serKey) {
      return { sheet: sh, rowIndex: i + 2, row: rows[i], obj: lcRowToObj_(rows[i], i + 2) };
    }
  }
  return null;
}
function findLeftStudentByRegNo_(ss, regNo, statusesOpt) {
  var target = normRegKey_(regNo);
  if (!target) return null;
  var sh = (ss || sgsActiveSs_()).getSheetByName("LeftStudents");
  if (!sh || sh.getLastRow() < 2) return null;
  var allowed = null;
  if (statusesOpt && statusesOpt.length) {
    allowed = {};
    statusesOpt.forEach(function(st) { allowed[String(st).trim().toUpperCase()] = true; });
  }
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (normRegKey_(rows[i][1]) !== target) continue;
    var st = String(rows[i][11] || "").trim().toUpperCase();
    if (allowed && !allowed[st]) continue;
    return leftStudentRowToObj_(rows[i], i + 2);
  }
  return null;
}
function buildStudentSnapshotFromRow_(rowVals) {
  var s = function(i) { return (rowVals && rowVals.length > i && rowVals[i] !== null && rowVals[i] !== undefined) ? String(rowVals[i]).trim() : ""; };
  return {
    rawRow: rowVals.map(function(v) {
      if (v instanceof Date) return Utilities.formatDate(v, "Asia/Kolkata", "yyyy-MM-dd");
      return v === null || v === undefined ? "" : v;
    }),
    acYear: s(1), regNo: s(2), studentId: s(3), bookNo: s(4), aadhar: s(5),
    iyatta: s(6), tukdi: s(7), pen: s(8), rollNo: s(9), fullName: s(10),
    motherName: s(11), gender: s(12), religion: s(13), caste: s(14), subCaste: s(15),
    dob: s(16), dobWords: s(17), nationality: s(18), motherTongue: s(19), birthPlace: s(20),
    previousSchool: s(21), admissionDate: s(22), admissionClass: s(23), contact: s(24),
    address: s(25), photoUrl: s(26), whatsappMobile: s(27), alternateMobile: s(28),
    category: s(29), minority: s(30), fullNameEng: s(31)
  };
}
function doGetActiveLcForStudent(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "super" && role !== "master" && role !== "cert" && role !== "teacher") {
      return wrap(cb, {status:"error", code:"forbidden", message:"अधिकार नाही."});
    }
    var regNo = String(p.regNo || "").trim();
    var lcSerial = String(p.lcSerial || "").trim();
    var ss = sgsActiveSs_();
    var lc = null;
    if (lcSerial) {
      var found = findLcRowBySerial_(ss, lcSerial);
      if (found) lc = found.obj;
    } else if (regNo) {
      lc = findActiveLcByRegNo_(ss, regNo, p.acYear ? String(p.acYear).trim() : "");
      if (!lc) lc = findActiveLcByRegNo_(ss, regNo, "");
    }
    if (!lc) return wrap(cb, {status:"ok", found:false, lc:null, leftRecord:null});
    var voidMap = {};
    try { voidMap = getCertVoidMap_(false) || {}; } catch (eV) {}
    var vInfo = voidMap["LC|" + String(lc.serial || "").trim().replace(/\.0+$/, "")];
    var leftRec = findLeftStudentByRegNo_(ss, lc.regNo || regNo, ["PENDING_APPROVAL", "REMOVED"]);
    return wrap(cb, {
      status: "ok",
      found: true,
      voided: !!(vInfo && vInfo.voided),
      verifySig: qrVerifySig_("LC", String(lc.serial)),
      lc: lc,
      leftRecord: leftRec
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}
function doGetLcRevisions(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "super" && role !== "master" && role !== "cert") {
      return wrap(cb, {status:"error", code:"forbidden", message:"LC दुरुस्ती इतिहास फक्त Super / Master / Certificate यांनाच पाहता येतो."});
    }
    var serKey = normRegKey_(p.lcSerial || p.serial || "");
    var regKey = normRegKey_(p.regNo || "");
    var sh = getLcRevisionsSheet_(false);
    var items = [];
    if (sh && sh.getLastRow() >= 2) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, LC_REVISIONS_HEADERS.length).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        var r = rows[i];
        if (serKey && normRegKey_(r[1]) !== serKey) continue;
        if (!serKey && regKey && normRegKey_(r[3]) !== regKey) continue;
        items.push({
          timestamp: String(r[0] || ""),
          lcSerial: String(r[1] || ""),
          revisionNo: parseInt(r[2], 10) || 1,
          regNo: String(r[3] || ""),
          fullName: String(r[4] || ""),
          reason: String(r[5] || ""),
          revisedBy: String(r[6] || ""),
          revisedRole: String(r[7] || ""),
          previousSnapshotJson: String(r[8] || "{}"),
          newSnapshotJson: String(r[9] || "{}")
        });
      }
    }
    return wrap(cb, {status:"ok", items:items, total:items.length});
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}
function doReviseLcSameSerial(d) {
  var role = normRole_(d.requesterRole);
  if (d._authed && !isMasterOrClerk_(role)) {
    return {status:"error", code:"forbidden", message:"LC दुरुस्तीसह पुनर्प्रिंट करण्याचा अधिकार फक्त Super / Master / Certificate यांनाच आहे."};
  }
  var lcSerial = String(d.lcSerial || d.serial || "").trim().replace(/\.0+$/, "");
  var reason = String(d.reason || d.revisionReason || "").trim();
  if (!lcSerial) return {status:"error", message:"LC अनुक्रमांक (lcSerial) आवश्यक आहे."};
  if (reason.length < 3) return {status:"error", message:"कृपया दुरुस्तीचे कारण स्पष्ट लिहा (किमान 3 अक्षरे)."};
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var ss = sgsActiveSs_();
    var found = findLcRowBySerial_(ss, lcSerial);
    if (!found) return {status:"error", message:"LC अनुक्रमांक " + lcSerial + " सापडला नाही."};
    var voidMap = {};
    try { voidMap = getCertVoidMap_(false) || {}; } catch (eV) {}
    if (voidMap["LC|" + lcSerial] && voidMap["LC|" + lcSerial].voided) {
      return {status:"error", message:"हा LC (क्र. " + lcSerial + ") रद्द (VOID) करण्यात आला आहे. त्यावर दुरुस्ती करता येत नाही."};
    }
    var oldRow = found.row.slice(0);
    while (oldRow.length < LC_HEADERS.length) oldRow.push("");
    var oldObj = lcRowToObj_(oldRow, found.rowIndex);
    var pick = function(key, fallback) {
      return (d[key] !== undefined && d[key] !== null) ? String(d[key]) : String(fallback || "");
    };
    var revBy = resolveUserDisplayName_(d.requesterUser) || role;
    var ts = istTimestamp_();
    var newRow = [
      oldRow[0] || ts,
      lcSerial,
      oldRow[2] || pick("stxt1", oldObj.stxt1),
      pick("firstName", oldObj.firstName),
      pick("gender", oldObj.gender),
      pick("dob", oldObj.dob),
      pick("dobWords", oldObj.dobWords),
      pick("iyatta", oldObj.iyatta),
      pick("religion", oldObj.religion),
      pick("caste", oldObj.caste),
      pick("nationality", oldObj.nationality),
      pick("motherTongue", oldObj.motherTongue),
      pick("admissionDate", oldObj.admissionDate),
      pick("admissionClass", oldObj.admissionClass),
      pick("lcLeaveDate", oldObj.lcLeaveDate),
      pick("lcLeaveClass", oldObj.lcLeaveClass),
      pick("classStartDate", oldObj.classStartDate),
      lcSerial,
      pick("lcDate", oldObj.lcDate),
      pick("conduct", oldObj.conduct),
      pick("progress", oldObj.progress),
      pick("stxt75", oldObj.stxt75),
      pick("stxt76", oldObj.stxt76),
      pick("remarks", oldObj.remarks),
      pick("medium", oldObj.medium),
      pick("nextSchool", oldObj.nextSchool),
      pick("lcCount", oldObj.lcCount),
      pick("feeStatus", oldObj.feeStatus),
      pick("stxt60", oldObj.stxt60),
      pick("stxt61", oldObj.stxt61),
      pick("stxt62", oldObj.stxt62),
      pick("stxt63", oldObj.stxt63),
      pick("stxt67", oldObj.stxt67),
      pick("stxt68", oldObj.stxt68),
      pick("stxt69", oldObj.stxt69),
      pick("stxt70", oldObj.stxt70),
      pick("nationalityType", oldObj.nationalityType),
      oldRow[37] || revBy,
      oldRow[38] || role,
      oldRow[39] || ts,
      revBy
    ];
    found.sheet.getRange(found.rowIndex, 1, 1, LC_HEADERS.length).setValues([newRow]);
    var newObj = lcRowToObj_(newRow, found.rowIndex);
    var revSh = getLcRevisionsSheet_(true);
    var revNo = 1;
    if (revSh.getLastRow() >= 2) {
      var serVals = revSh.getRange(2, 2, revSh.getLastRow() - 1, 2).getValues();
      for (var i = 0; i < serVals.length; i++) {
        if (normRegKey_(serVals[i][0]) === normRegKey_(lcSerial)) {
          var n = parseInt(serVals[i][1], 10) || 0;
          if (n >= revNo) revNo = n + 1;
        }
      }
    }
    revSh.appendRow([ts, lcSerial, revNo, newObj.regNo, newObj.firstName, reason, revBy, role, JSON.stringify(oldObj), JSON.stringify(newObj)]);
    // Sync LC_Requests PayloadJson if matching issued serial
    try {
      var reqSh = getLcRequestSheet_(false);
      if (reqSh && reqSh.getLastRow() >= 2) {
        var rRows = reqSh.getRange(2, 1, reqSh.getLastRow() - 1, LC_REQUEST_HEADERS.length).getValues();
        for (var j = 0; j < rRows.length; j++) {
          if (normRegKey_(rRows[j][14]) === normRegKey_(lcSerial)) {
            var pObj = {};
            try { pObj = JSON.parse(String(rRows[j][17] || "{}")); } catch (eP) {}
            Object.keys(newObj).forEach(function(k) {
              if (k !== "rowIndex" && k !== "timestamp") pObj[k] = newObj[k];
            });
            pObj.lcNo = lcSerial;
            reqSh.getRange(j + 2, 18).setValue(JSON.stringify(pObj));
            break;
          }
        }
      }
    } catch (eReqS) {}
    // Sync pending LeftStudents row metadata if exists
    try {
      var lsSh = getLeftStudentsSheet_(false);
      if (lsSh && lsSh.getLastRow() >= 2) {
        var lRows = lsSh.getRange(2, 1, lsSh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
        for (var k = 0; k < lRows.length; k++) {
          if (normRegKey_(lRows[k][6]) === normRegKey_(lcSerial) && String(lRows[k][11] || "").trim().toUpperCase() === "PENDING_APPROVAL") {
            lsSh.getRange(k + 2, 4).setValue(newObj.firstName);
            lsSh.getRange(k + 2, 8).setValue(newObj.lcLeaveDate);
            lsSh.getRange(k + 2, 10).setValue(newObj.nextSchool);
            lsSh.getRange(k + 2, 11).setValue(newObj.feeStatus);
            break;
          }
        }
      }
    } catch (eLsS) {}
    return {
      rowIndex: found.rowIndex,
      mode: "revised",
      serial: lcSerial,
      verifySig: qrVerifySig_("LC", lcSerial),
      ref: "LC#" + lcSerial + " rev#" + revNo,
      extra: { revisionNo: revNo, lc: newObj, reason: reason },
      auditChanges: [{ reg: newObj.regNo, field: "LC#" + lcSerial + " Revision " + revNo, old: "मूळ LC", nw: "दुरुस्तीसह अद्ययावत (" + reason + ")" }],
      message: "✅ LC क्र. " + lcSerial + " दुरुस्तीसह अद्ययावत झाला (आवृत्ती #" + revNo + ") — आता तोच LC क्र. ठेवून पुनर्प्रिंट करता येईल."
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}
function doRequestLeftStudent(d) {
  var role = normRole_(d.requesterRole);
  if (d._authed && !isMasterOrClerk_(role)) {
    return {status:"error", code:"forbidden", message:"नाव कमी विनंती फक्त Certificate User / Master / Super Master पाठवू शकतात."};
  }
  var regNo = String(d.regNo || d.stxt1 || "").trim().replace(/\.0+$/, "");
  var lcSerial = String(d.lcSerial || d.serial || "").trim().replace(/\.0+$/, "");
  var reason = String(d.reason || "").trim();
  if (!regNo) return {status:"error", message:"विद्यार्थ्याचा रजिस्टर क्रमांक (Reg No) आवश्यक आहे."};
  if (!lcSerial) return {status:"error", message:"प्रथम विद्यार्थ्याचा LC तयार करा. LC क्रमांकाशिवाय नाव कमी विनंती पाठवता येत नाही."};
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 20000); locked = true;
    var ss = sgsActiveSs_();
    var lcFound = findLcRowBySerial_(ss, lcSerial);
    if (!lcFound) return {status:"error", message:"LC अनुक्रमांक " + lcSerial + " LC शीटमध्ये सापडला नाही."};
    if (normRegKey_(lcFound.obj.regNo) !== normRegKey_(regNo)) {
      return {status:"error", message:"LC क्र. " + lcSerial + " हा रजिस्टर क्रमांक " + regNo + " चा नाही (तो " + lcFound.obj.regNo + " चा आहे)."};
    }
    var voidMap = {};
    try { voidMap = getCertVoidMap_(false) || {}; } catch (eV) {}
    if (voidMap["LC|" + lcSerial] && voidMap["LC|" + lcSerial].voided) {
      return {status:"error", message:"हा LC (क्र. " + lcSerial + ") रद्द (VOID) आहे — यावर नाव कमी विनंती पाठवता येत नाही."};
    }
    var dupLeft = findLeftStudentByRegNo_(ss, regNo, ["PENDING_APPROVAL", "REMOVED"]);
    if (dupLeft) {
      var stMsg = dupLeft.status === "REMOVED"
        ? "हा विद्यार्थी आधीच 'नाव कमी विद्यार्थी' रजिस्टरमध्ये कायम झाला आहे (LC #" + dupLeft.lcSerial + ")."
        : "⏳ या विद्यार्थ्याची 'नाव कमी विनंती' आधीच Master/Super मान्यतेसाठी प्रलंबित आहे (LC #" + dupLeft.lcSerial + ").";
      return {status:"error", code:"duplicate_left", extra:{record:dupLeft}, message:stMsg};
    }
    var stuSh = ss.getSheetByName("Students");
    if (!stuSh || stuSh.getLastRow() < 2) return {status:"error", message:"Students sheet सापडली नाही."};
    var stuRowIdx = findRegNoRowCi_(stuSh, 3, regNo);
    if (!stuRowIdx) return {status:"error", message:"विद्यार्थी (रजि. क्र. " + regNo + ") Students शीटमध्ये सापडला नाही."};
    var maxCol = Math.max(MAIN_HEADERS.length, stuSh.getLastColumn());
    var stuVals = stuSh.getRange(stuRowIdx, 1, 1, Math.min(maxCol, MAIN_HEADERS.length)).getValues()[0];
    while (stuVals.length < MAIN_HEADERS.length) stuVals.push("");
    var snapObj = buildStudentSnapshotFromRow_(stuVals);
    var acYear = String(d.acYear || "").trim() || sgsAcYearFromDate_(lcFound.obj.lcLeaveDate || lcFound.obj.lcDate) || currentAcYear_();
    var reqBy = resolveUserDisplayName_(d.requesterUser) || role;
    var reqAt = istTimestamp_();
    var leaveDate = String(d.leaveDate || lcFound.obj.lcLeaveDate || todayStr()).trim();
    var nextSchool = String(d.nextSchool || lcFound.obj.nextSchool || "").trim();
    var feeStatus = String(d.feeStatus || lcFound.obj.feeStatus || "").trim();
    var finalReason = reason || String(lcFound.obj.remarks || "LC दिल्यामुळे नाव कमी").trim();
    var lsSh = getLeftStudentsSheet_(true);
    var row = [
      acYear, snapObj.regNo, snapObj.studentId, snapObj.fullName, snapObj.iyatta, snapObj.tukdi,
      lcSerial, leaveDate, finalReason, nextSchool, feeStatus, "PENDING_APPROVAL",
      reqBy, reqAt, "", "", "",
      "", "", "", "", JSON.stringify(snapObj)
    ];
    lsSh.appendRow(row);
    var created = leftStudentRowToObj_(row, lsSh.getLastRow());
    try {
      fcmNotifyRoles_(
        ["super", "master"],
        snapObj.iyatta, snapObj.tukdi,
        "🚪 नवीन नाव कमी विनंती (LC #" + lcSerial + ")",
        (snapObj.fullName || "विद्यार्थी") + " (" + (snapObj.iyatta || "") + " " + (snapObj.tukdi || "") + ", रजि. क्र. " + snapObj.regNo + ") मान्यतेसाठी प्रलंबित.",
        "sgs_left_students",
        "leftStudents",
        true,
        "left_req_" + snapObj.regNo + "_" + lcSerial,
        d.requesterUser || ""
      );
    } catch (eFcmLs1) {}
    return {
      rowIndex: lsSh.getLastRow(),
      mode: "created",
      serial: lcSerial,
      ref: "LEFT_REQ:" + regNo + "#LC" + lcSerial,
      extra: { record: created },
      auditChanges: [{ reg: regNo, field: "LeftStudent", old: "ACTIVE", nw: "PENDING_APPROVAL (LC #" + lcSerial + ")" }],
      message: "✅ नाव कमी विनंती पाठवली! आता Master / Super Master यांनी मान्यता दिल्यावर विद्यार्थ्याची नोंद Students मधून सुरक्षितपणे डिलीट होऊन 'नाव कमी विद्यार्थी' रजिस्टरमध्ये कायम होईल."
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}
function doReviewLeftStudent(d) {
  var role = normRole_(d.requesterRole);
  if (!isMasterOrSuper_(role)) {
    return {status:"error", code:"forbidden", message:"नाव कमी विनंती मंजूर / नामंजूर करण्याचा अधिकार फक्त Master किंवा Super Master यांनाच आहे. (Certificate User स्वतः मंजुरी देऊ शकत नाही)"};
  }
  var decision = String(d.decision || d.status || "").trim().toUpperCase();
  if (decision === "APPROVE") decision = "APPROVED";
  if (decision === "REJECT") decision = "REJECTED";
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return {status:"error", message:"वैध निर्णय निवडा: APPROVED किंवा REJECTED."};
  }
  var regNo = String(d.regNo || "").trim().replace(/\.0+$/, "");
  var lcSerial = String(d.lcSerial || "").trim().replace(/\.0+$/, "");
  var reviewRemark = String(d.reviewRemark || d.remark || "").trim();
  if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
  if (decision === "REJECTED" && !reviewRemark) {
    return {status:"error", message:"विनंती नामंजूर करताना शेरा / कारण देणे आवश्यक आहे."};
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var lsSh = getLeftStudentsSheet_(false);
    if (!lsSh || lsSh.getLastRow() < 2) return {status:"error", message:"LeftStudents नोंद सापडली नाही."};
    var rows = lsSh.getRange(2, 1, lsSh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
    var targetRowIdx = 0, targetRow = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (normRegKey_(rows[i][1]) !== normRegKey_(regNo)) continue;
      if (lcSerial && normRegKey_(rows[i][6]) !== normRegKey_(lcSerial)) continue;
      if (String(rows[i][11] || "").trim().toUpperCase() === "PENDING_APPROVAL") {
        targetRowIdx = i + 2;
        targetRow = rows[i].slice(0);
        break;
      }
    }
    if (!targetRowIdx) return {status:"error", message:"या विद्यार्थ्याची प्रलंबित (PENDING_APPROVAL) नाव कमी विनंती सापडली नाही."};
    var appBy = resolveUserDisplayName_(d.requesterUser) || role;
    var ts = istTimestamp_();
    targetRow[14] = appBy;
    targetRow[15] = ts;
    targetRow[16] = reviewRemark;
    if (decision === "REJECTED") {
      targetRow[11] = "REJECTED";
      lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
      var rejObj = leftStudentRowToObj_(targetRow, targetRowIdx);
      try {
        fcmNotifyRoles_(["cert"], rejObj.iyatta, rejObj.tukdi, "❌ नाव कमी विनंती नामंजूर", (rejObj.fullName || "विद्यार्थी") + " (रजि. क्र. " + rejObj.regNo + ") — " + appBy, "sgs_left_students", "leftStudents", true, "left_rej_" + rejObj.regNo, d.requesterUser || "");
      } catch (eFcmLs2) {}
      return {
        rowIndex: targetRowIdx,
        mode: "rejected",
        serial: rejObj.lcSerial,
        ref: "LEFT_REJ:" + regNo,
        extra: { record: rejObj },
        auditChanges: [{ reg: regNo, field: "LeftStudent", old: "PENDING_APPROVAL", nw: "REJECTED (" + reviewRemark + ")" }],
        message: "❌ नाव कमी विनंती नामंजूर केली. विद्यार्थी Students शीटमध्ये सुरक्षित राहील."
      };
    }
    // APPROVED -> Verify snapshot, backup ALL matching rows to SGS_Deleted_Backup, physically DELETE all matching rows from Students, mark REMOVED
    var stuSh = ss.getSheetByName("Students");
    var deletedNow = false;
    var deletedCount = 0;
    var freshSnap = String(targetRow[21] || "{}");
    if (stuSh && stuSh.getLastRow() >= 2) {
      var matchRows = findRegNoRowsAllCi_(stuSh, 3, regNo);
      if (matchRows.length > 0) {
        var maxRead = Math.min(Math.max(stuSh.getLastColumn(), MAIN_HEADERS.length), MAIN_HEADERS.length);
        var backupBatch = [];
        var primaryVals = null;
        var targetSidNorm = normRegKey_(targetRow[2]);
        for (var mr = 0; mr < matchRows.length; mr++) {
          var rowVals = stuSh.getRange(matchRows[mr], 1, 1, maxRead).getValues()[0];
          while (rowVals.length < MAIN_HEADERS.length) rowVals.push("");
          backupBatch.push(rowVals);
          if (!primaryVals || (targetSidNorm && normRegKey_(rowVals[3]) === targetSidNorm)) {
            primaryVals = rowVals;
          }
        }
        var snapObj = buildStudentSnapshotFromRow_(primaryVals);
        freshSnap = JSON.stringify(snapObj);
        targetRow[21] = freshSnap;
        // Write snapshot to LeftStudents FIRST before deleting rows from Students!
        targetRow[11] = "REMOVED";
        targetRow[20] = ts;
        lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
        // Backup ALL matching rows to SGS_Deleted_Backup
        try {
          backupDeleted_("Students", MAIN_HEADERS, backupBatch, d.requesterUser || appBy, "नाव कमी मान्यता (LC #" + targetRow[6] + ")");
        } catch (eBk) {}
        // Delete in reverse index order so row numbers never shift
        for (var dr = matchRows.length - 1; dr >= 0; dr--) {
          stuSh.deleteRow(matchRows[dr]);
          deletedCount++;
        }
        try { SpreadsheetApp.flush(); } catch (eFl1) {}
        deletedNow = deletedCount > 0;
        markStudentsBulkChange_();
      } else {
        targetRow[11] = "REMOVED";
        targetRow[20] = ts;
        lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
      }
    } else {
      targetRow[11] = "REMOVED";
      targetRow[20] = ts;
      lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
    }
    try {
      markStudentStatus_(regNo, String(targetRow[2] || ""), String(targetRow[3] || ""), String(targetRow[4] || ""), String(targetRow[5] || ""), "LEFT", String(targetRow[6] || ""), String(targetRow[7] || todayStr()), appBy);
    } catch (eMs) {}
    var remObj = leftStudentRowToObj_(targetRow, targetRowIdx);
    try {
      fcmNotifyRoles_(
        ["cert", "teacher"],
        remObj.iyatta, remObj.tukdi,
        "✅ नाव कमी नोंद कायम (LC #" + remObj.lcSerial + ")",
        (remObj.fullName || "विद्यार्थी") + " (" + (remObj.iyatta || "") + " " + (remObj.tukdi || "") + ") — कृपया अवगत व्हा.",
        "sgs_left_students",
        "leftStudents",
        true,
        "left_ok_" + remObj.regNo,
        d.requesterUser || ""
      );
    } catch (eFcmLs3) {}
    return {
      rowIndex: targetRowIdx,
      mode: "removed",
      serial: remObj.lcSerial,
      ref: "LEFT_REMOVED:" + regNo + "#LC" + remObj.lcSerial,
      extra: { record: remObj, deletedFromStudents: deletedNow, deletedRowCount: deletedCount },
      auditChanges: [{ reg: regNo, field: "LeftStudent", old: "ACTIVE/PENDING", nw: "REMOVED (LC #" + remObj.lcSerial + ", Students मधून डिलीट: " + deletedCount + " ओळ)" }],
      message: deletedNow
        ? ("✅ मान्यता मिळाली! विद्यार्थ्याची नोंद Students मधून सुरक्षितपणे डिलीट केली (" + deletedCount + " ओळ) आणि 'नाव कमी विद्यार्थी' रजिस्टरमध्ये (LC #" + remObj.lcSerial + ") कायम झाली. वर्गशिक्षकांनाही अवगत होण्यासाठी उपलब्ध आहे.")
        : ("✅ मान्यता मिळाली! 'नाव कमी विद्यार्थी' रजिस्टरमध्ये (LC #" + remObj.lcSerial + ") कायम झाली.")
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}
function doReactivateLeftStudent(d) {
  var role = normRole_(d.requesterRole);
  if (!isMasterOrSuper_(role)) {
    return {status:"error", code:"forbidden", message:"विद्यार्थी पुन्हा प्रवेश (Reactivate) करण्याचा अधिकार फक्त Master किंवा Super Master यांनाच आहे."};
  }
  var regNo = String(d.regNo || "").trim().replace(/^'+/, "").replace(/\.0+$/, "");
  var lcSerial = String(d.lcSerial || "").trim().replace(/\.0+$/, "");
  var regMode = String(d.regMode || "").trim().toLowerCase();
  var reqNewReg = String(d.newRegNo || "").trim().replace(/^'+/, "").replace(/\.0+$/, "");
  var isNewReg = (regMode === "new") || (!!reqNewReg && normRegKey_(reqNewReg) !== normRegKey_(regNo));
  var targetRegNo = isNewReg ? reqNewReg : regNo;
  var remark = String(d.reviewRemark || d.reason || "पुन्हा प्रवेश / Reactivate").trim();
  if (!regNo) return {status:"error", message:"मूळ Reg No आवश्यक आहे."};
  if (isNewReg && !targetRegNo) return {status:"error", message:"कृपया नवीन रजिस्टर क्रमांक (New Reg No) नोंदवा."};
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 25000); locked = true;
    var ss = sgsActiveSs_();
    var lsSh = getLeftStudentsSheet_(false);
    if (!lsSh || lsSh.getLastRow() < 2) return {status:"error", message:"LeftStudents नोंद सापडली नाही."};
    var rows = lsSh.getRange(2, 1, lsSh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
    var targetRowIdx = 0, targetRow = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (normRegKey_(rows[i][1]) !== normRegKey_(regNo)) continue;
      if (lcSerial && normRegKey_(rows[i][6]) !== normRegKey_(lcSerial)) continue;
      if (String(rows[i][11] || "").trim().toUpperCase() === "REMOVED") {
        targetRowIdx = i + 2;
        targetRow = rows[i].slice(0);
        break;
      }
    }
    if (!targetRowIdx) return {status:"error", message:"हा विद्यार्थी REMOVED स्थितीत सापडला नाही."};
    var stuSh = getOrCreateSheet("Students", MAIN_HEADERS);
    var existingRows = findRegNoRowsAllCi_(stuSh, 3, targetRegNo);
    if (existingRows.length > 0) {
      var exRowIdx = existingRows[0];
      var exVals = stuSh.getRange(exRowIdx, 1, 1, Math.min(Math.max(stuSh.getLastColumn(), 12), MAIN_HEADERS.length)).getValues()[0];
      var exName = String(exVals[10] || "").trim() || "—";
      var exCls = (String(exVals[6] || "").trim() + " " + String(exVals[7] || "").trim()).trim() || "—";
      var exSid = String(exVals[3] || "").trim();
      var extraDupNote = existingRows.length > 1 ? (" (एकूण " + existingRows.length + " ओळी)") : "";
      return {
        status: "error",
        code: "reg_exists",
        extra: {
          existingStudent: {
            regNo: targetRegNo,
            studentId: exSid,
            fullName: exName,
            iyatta: String(exVals[6] || "").trim(),
            tukdi: String(exVals[7] || "").trim(),
            rowIndex: exRowIdx,
            duplicateCount: existingRows.length
          }
        },
        message: "रजिस्टर क्रमांक " + targetRegNo + " आधीच Students शीटमध्ये (ओळ क्र. " + exRowIdx + extraDupNote + ": " + exName + ", वर्ग: " + exCls + ") अस्तित्वात आहे! कृपया 'नवीन रजिस्टर क्रमांक द्या' हा पर्याय निवडा किंवा आधी डुप्लिकेट ओळ तपासा."
      };
    }
    var snap = {};
    try { snap = JSON.parse(String(targetRow[21] || "{}")); } catch (eS) { snap = {}; }
    var restoreRow = (snap.rawRow && Array.isArray(snap.rawRow) && snap.rawRow.length >= 11) ? snap.rawRow.slice(0) : null;
    if (!restoreRow) {
      restoreRow = [
        istTimestamp_(), snap.acYear || currentAcYear_(), targetRegNo, snap.studentId || targetRow[2],
        snap.bookNo || "", snap.aadhar || "", snap.iyatta || targetRow[4], snap.tukdi || targetRow[5],
        snap.pen || "", snap.rollNo || "", snap.fullName || targetRow[3], snap.motherName || "",
        snap.gender || "", snap.religion || "", snap.caste || "", snap.subCaste || "",
        snap.dob || "", snap.dobWords || "", snap.nationality || "", snap.motherTongue || "",
        snap.birthPlace || "", snap.previousSchool || "", snap.admissionDate || "", snap.admissionClass || "",
        snap.contact || "", snap.address || "", snap.photoUrl || "", snap.whatsappMobile || "",
        snap.alternateMobile || "", snap.category || "", snap.minority || "", snap.fullNameEng || ""
      ];
    }
    while (restoreRow.length < MAIN_HEADERS.length) restoreRow.push("");
    restoreRow[0] = istTimestamp_();
    if (isNewReg) {
      restoreRow[1] = currentAcYear_();
      restoreRow[2] = targetRegNo;
      if (!restoreRow[3] || normRegKey_(restoreRow[3]) === normRegKey_(regNo)) {
        restoreRow[3] = targetRegNo;
      }
    } else {
      restoreRow[2] = regNo;
    }
    stuSh.appendRow(restoreRow.slice(0, MAIN_HEADERS.length));
    try { SpreadsheetApp.flush(); } catch (eFl2) {}
    markStudentsBulkChange_();
    var appBy = resolveUserDisplayName_(d.requesterUser) || role;
    var ts = istTimestamp_();
    var regNote = isNewReg ? ("[नवीन रजि. क्र.: " + targetRegNo + " ← जुना: " + regNo + "] ") : ("[तोच रजि. क्र.: " + targetRegNo + "] ");
    targetRow[11] = "REACTIVATED";
    targetRow[14] = appBy;
    targetRow[15] = ts;
    targetRow[16] = regNote + remark;
    lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
    try {
      markStudentStatus_(targetRegNo, String(restoreRow[3] || targetRow[2] || ""), String(restoreRow[10] || targetRow[3] || ""), String(restoreRow[6] || targetRow[4] || ""), String(restoreRow[7] || targetRow[5] || ""), "ACTIVE", "", "", appBy);
    } catch (eMs) {}
    var restObj = leftStudentRowToObj_(targetRow, targetRowIdx);
    return {
      rowIndex: targetRowIdx,
      mode: "reactivated",
      serial: String(targetRow[6] || ""),
      ref: "LEFT_REACT:" + regNo + "->" + targetRegNo,
      extra: {
        record: restObj,
        oldRegNo: regNo,
        newRegNo: targetRegNo,
        isNewReg: isNewReg,
        studentName: String(restoreRow[10] || targetRow[3] || ""),
        iyatta: String(restoreRow[6] || targetRow[4] || ""),
        tukdi: String(restoreRow[7] || targetRow[5] || "")
      },
      auditChanges: [{
        reg: targetRegNo,
        field: "LeftStudent",
        old: "REMOVED (रजि. क्र. " + regNo + ")",
        nw: "REACTIVATED (" + (isNewReg ? ("नवीन रजि. क्र. " + targetRegNo) : ("तोच रजि. क्र. " + targetRegNo)) + " — " + remark + ")"
      }],
      message: isNewReg
        ? ("✅ विद्यार्थी पुन्हा प्रवेशित (Restore)! नवीन रजिस्टर क्रमांक " + targetRegNo + " (जुना क्र. " + regNo + ") ने नोंद Students शीटमध्ये सुरक्षितपणे जोडली आहे.")
        : ("✅ विद्यार्थी (तोच रजि. क्र. " + targetRegNo + ") सुरक्षितपणे Students शीटमध्ये पुन्हा प्रवेशित (Restore) केला.")
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}
function doAcknowledgeLeftStudent(d) {
  var role = normRole_(d.requesterRole);
  if (role !== "teacher" && role !== "master" && role !== "super") {
    return {status:"error", code:"forbidden", message:"अवगत (Acknowledge) करण्याची सुविधा फक्त वर्गशिक्षक, Master आणि Super Master यांच्यासाठी आहे."};
  }
  var regNo = String(d.regNo || "").trim().replace(/\.0+$/, "");
  var lcSerial = String(d.lcSerial || "").trim().replace(/\.0+$/, "");
  var remark = String(d.teacherRemark || d.remark || "").trim();
  if (!regNo) return {status:"error", message:"Reg No आवश्यक आहे."};
  var teacherCls = null;
  if (role === "teacher") {
    var tc = scholarClassOf_(d._authed ? (d._tClass || "") : (d._tClass || d.assignedClass || ""));
    if (!tc.iyatta) return {status:"error", message:"तुमच्या User ला वर्ग नेमलेला नाही — Master कडून Users मध्ये वर्ग निश्चित करून घ्या."};
    teacherCls = tc;
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var lsSh = getLeftStudentsSheet_(false);
    if (!lsSh || lsSh.getLastRow() < 2) return {status:"error", message:"LeftStudents नोंद सापडली नाही."};
    var rows = lsSh.getRange(2, 1, lsSh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
    var targetRowIdx = 0, targetRow = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (normRegKey_(rows[i][1]) !== normRegKey_(regNo)) continue;
      if (lcSerial && normRegKey_(rows[i][6]) !== normRegKey_(lcSerial)) continue;
      targetRowIdx = i + 2;
      targetRow = rows[i].slice(0);
      break;
    }
    if (!targetRowIdx) return {status:"error", message:"नाव कमी नोंद सापडली नाही."};
    if (teacherCls) {
      var recIy = String(targetRow[4] || "").trim().toLowerCase();
      var recTk = String(targetRow[5] || "").trim().toLowerCase();
      if (recIy !== String(teacherCls.iyatta || "").trim().toLowerCase() || (teacherCls.tukdi && recTk !== String(teacherCls.tukdi || "").trim().toLowerCase())) {
        return {status:"error", code:"forbidden", message:"तुम्ही फक्त तुमच्या नेमलेल्या वर्गातील (" + teacherCls.iyatta + " " + teacherCls.tukdi + ") नोंदीच पाहिले/अवगत करू शकता."};
      }
    }
    var ackBy = resolveUserDisplayName_(d.requesterUser) || role;
    var ts = istTimestamp_();
    targetRow[17] = ackBy;
    targetRow[18] = ts;
    targetRow[19] = remark;
    lsSh.getRange(targetRowIdx, 1, 1, LEFT_STUDENTS_HEADERS.length).setValues([targetRow]);
    return {
      rowIndex: targetRowIdx,
      mode: "acknowledged",
      serial: String(targetRow[6] || ""),
      ref: "LEFT_ACK:" + regNo,
      extra: { record: leftStudentRowToObj_(targetRow, targetRowIdx) },
      message: "✅ पाहिले / अवगत नोंद जतन झाली" + (remark ? (" (शेरा: " + remark + ")") : ".")
    };
  } catch (err) {
    return {status:"error", message: err.toString()};
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}
function doGetLeftStudents(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (role !== "super" && role !== "master" && role !== "cert" && role !== "teacher") {
      return wrap(cb, {status:"error", code:"forbidden", message:"नाव कमी विद्यार्थी रजिस्टर पाहण्याचा अधिकार Super / Master / Certificate / वर्गशिक्षकांना आहे."});
    }
    var teacherCls = null;
    if (role === "teacher") {
      teacherCls = scholarClassOf_(p._authed ? (p._tClass || "") : (p._tClass || p.assignedClass || ""));
      if (!teacherCls.iyatta) {
        return wrap(cb, {status:"ok", items:[], counts:{total:0,pending:0,removed:0,rejected:0,reactivated:0,teacherUnacked:0}, years:[currentAcYear_()], activeAcYear:currentAcYear_(), teacherClass:"", message:"तुमच्या User ला वर्ग नेमलेला नाही."});
      }
    }
    var fYear = String(p.acYear || "").trim();
    var fStatus = String(p.status || "ALL").trim().toUpperCase();
    var fIyatta = teacherCls ? teacherCls.iyatta : String(p.iyatta || "").trim();
    var fTukdi = teacherCls ? teacherCls.tukdi : String(p.tukdi || "").trim();
    var q = String(p.q || "").trim().toLowerCase();
    var lsSh = getLeftStudentsSheet_(false);
    var items = [];
    var yearSet = {};
    yearSet[currentAcYear_()] = true;
    var counts = { total: 0, pending: 0, removed: 0, rejected: 0, reactivated: 0, teacherUnacked: 0 };
    if (lsSh && lsSh.getLastRow() >= 2) {
      var rows = lsSh.getRange(2, 1, lsSh.getLastRow() - 1, LEFT_STUDENTS_HEADERS.length).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        var rec = leftStudentRowToObj_(rows[i], i + 2);
        if (!rec.regNo && !rec.fullName) continue;
        if (rec.acYear) yearSet[rec.acYear] = true;
        // Strict server-side class isolation for teachers (case-insensitive)
        if (teacherCls) {
          if (String(rec.iyatta || "").trim().toLowerCase() !== String(teacherCls.iyatta || "").trim().toLowerCase()) continue;
          if (teacherCls.tukdi && String(rec.tukdi || "").trim().toLowerCase() !== String(teacherCls.tukdi || "").trim().toLowerCase()) continue;
        }
        if (fYear && fYear !== "ALL" && rec.acYear !== fYear) continue;
        if (fIyatta && String(rec.iyatta || "").trim().toLowerCase() !== String(fIyatta).trim().toLowerCase()) continue;
        if (fTukdi && String(rec.tukdi || "").trim().toLowerCase() !== String(fTukdi).trim().toLowerCase()) continue;
        var stUp = String(rec.status || "").toUpperCase();
        counts.total++;
        if (stUp === "PENDING_APPROVAL") counts.pending++;
        else if (stUp === "REMOVED") {
          counts.removed++;
          if (!rec.teacherAckAt) counts.teacherUnacked++;
        }
        else if (stUp === "REJECTED") counts.rejected++;
        else if (stUp === "REACTIVATED") counts.reactivated++;
        if (fStatus && fStatus !== "ALL" && stUp !== fStatus) continue;
        if (q) {
          var hay = (rec.regNo + " " + rec.studentId + " " + rec.fullName + " " + rec.lcSerial + " " + rec.iyatta + " " + rec.tukdi + " " + rec.nextSchool + " " + rec.reason).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        // Omit full rawRow snapshot JSON for teachers to keep payload lean and clean
        var outItem = Object.assign({}, rec);
        if (role === "teacher") outItem.studentSnapshotJson = "";
        items.push(outItem);
      }
    }
    var years = Object.keys(yearSet).sort().reverse();
    return wrap(cb, {
      status: "ok",
      items: items,
      counts: counts,
      years: years,
      activeAcYear: currentAcYear_(),
      teacherClass: teacherCls ? (teacherCls.iyatta + (teacherCls.tukdi ? ("|" + teacherCls.tukdi) : "")) : ""
    });
  } catch (err) {
    return wrap(cb, {status:"error", message: err.toString()});
  }
}

// =====================================================================
// ===== V30.16 — FCM HTTP v1 PUSH NOTIFICATION ENGINE (ZERO-COST) =====
// =====================================================================
// सर्व खाजगी माहिती (Service Account JSON / private_key) फक्त Apps Script → Project Settings → Script Properties मध्ये ठेवावी.
// Script Properties:
//   FCM_SERVICE_ACCOUNT_JSON  (संपूर्ण Firebase Service Account JSON — शिफारस केलेले)
//   किंवा स्वतंत्र: FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY
//   Web Push साठी (फक्त Public माहिती):
//   FCM_WEB_API_KEY, FCM_WEB_APP_ID, FCM_MESSAGING_SENDER_ID, FCM_VAPID_PUBLIC_KEY
//   पर्यायी: FCM_QUIET_HOURS_DISABLED = "1" (21:00–07:00 शांत तास बंद करण्यासाठी)

var DEVICE_TOKENS_SHEET = "DeviceTokens";
var DEVICE_TOKENS_HEADERS = ["Token", "Username", "Role", "Iyatta", "Tukdi", "Platform", "DeviceInfo", "UpdatedAt", "Active"];
var FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
var FCM_TOKEN_URL = "https://oauth2.googleapis.com/token";
var FCM_DEFAULT_PROJECT_ID = "gen-lang-client-0881980999";
var FCM_DEFAULT_SENDER_ID = "348376500331";
var FCM_DEFAULT_STORAGE_BUCKET = "gen-lang-client-0881980999.firebasestorage.app";

function getDeviceTokensSheet_(create) {
  var ss = sgsActiveSs_();
  var sh = ss.getSheetByName(DEVICE_TOKENS_SHEET);
  if (sh) return sh;
  if (!create) return null;
  sh = ss.insertSheet(DEVICE_TOKENS_SHEET);
  trimNewSheet_(sh, DEVICE_TOKENS_HEADERS.length);
  sh.getRange(1, 1, 1, DEVICE_TOKENS_HEADERS.length).setValues([DEVICE_TOKENS_HEADERS]);
  sh.setFrozenRows(1);
  return sh;
}

function fcmLoadServiceAccount_() {
  var props = PropertiesService.getScriptProperties();
  var rawJson = String(props.getProperty("FCM_SERVICE_ACCOUNT_JSON") || "").trim();
  if (rawJson) {
    try {
      var parsed = JSON.parse(rawJson);
      if (parsed && parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: String(parsed.project_id).trim(),
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n")
        };
      }
    } catch (eJson) {}
  }
  var pid = String(props.getProperty("FCM_PROJECT_ID") || "").trim();
  var email = String(props.getProperty("FCM_CLIENT_EMAIL") || "").trim();
  var pkey = String(props.getProperty("FCM_PRIVATE_KEY") || "").trim().replace(/\\n/g, "\n");
  if (pid && email && pkey) {
    return { projectId: pid, clientEmail: email, privateKey: pkey };
  }
  return null;
}

function fcmB64Url_(input) {
  if (typeof input === "string") {
    return Utilities.base64EncodeWebSafe(input, Utilities.Charset.UTF_8).replace(/=+$/, "");
  }
  return Utilities.base64EncodeWebSafe(input).replace(/=+$/, "");
}

function fcmGetAccessToken_() {
  var sa = fcmLoadServiceAccount_();
  if (!sa) return null;
  var cache = null;
  var cacheKey = "fcm_oauth_tok_" + sa.projectId.slice(0, 24);
  try {
    cache = CacheService.getScriptCache();
    var cached = cache.get(cacheKey);
    if (cached) return { accessToken: cached, projectId: sa.projectId };
  } catch (eC) {}

  var nowSec = Math.floor(Date.now() / 1000);
  var header = { alg: "RS256", typ: "JWT" };
  var claim = {
    iss: sa.clientEmail,
    scope: FCM_SCOPE,
    aud: FCM_TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600
  };
  var signingInput = fcmB64Url_(JSON.stringify(header)) + "." + fcmB64Url_(JSON.stringify(claim));
  var sigBytes = Utilities.computeRsaSha256Signature(signingInput, sa.privateKey);
  var jwt = signingInput + "." + fcmB64Url_(sigBytes);

  var resp = UrlFetchApp.fetch(FCM_TOKEN_URL, {
    method: "post",
    contentType: "application/x-www-form-urlencoded",
    payload: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + encodeURIComponent(jwt),
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode();
  var text = resp.getContentText() || "{}";
  if (code < 200 || code >= 300) {
    return { error: "OAuth HTTP " + code + ": " + text.slice(0, 180) };
  }
  var json = JSON.parse(text);
  if (!json.access_token) return { error: "OAuth token missing" };
  try {
    if (cache) cache.put(cacheKey, String(json.access_token), 3000);
  } catch (ePut) {}
  return { accessToken: String(json.access_token), projectId: sa.projectId };
}

function fcmSanitizeText_(txt, maxLen) {
  var s = String(txt || "").trim();
  // Privacy guard: mask 12-digit Aadhaar or 10-digit mobile numbers if ever passed
  s = s.replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "XXXX-XXXX-XXXX");
  s = s.replace(/\b[6-9]\d{9}\b/g, "XXXXXXXXXX");
  if (maxLen && s.length > maxLen) s = s.slice(0, maxLen - 1) + "…";
  return s;
}

function fcmIsQuietHoursIst_() {
  try {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty("FCM_QUIET_HOURS_DISABLED") === "1") return false;
    var hr = parseInt(Utilities.formatDate(new Date(), "Asia/Kolkata", "H"), 10);
    return hr >= 21 || hr < 7;
  } catch (eQh) {
    return false;
  }
}

function fcmDeactivateTokens_(badTokens) {
  if (!badTokens || !badTokens.length) return;
  try {
    var sh = getDeviceTokensSheet_(false);
    if (!sh || sh.getLastRow() < 2) return;
    var badMap = {};
    for (var i = 0; i < badTokens.length; i++) badMap[String(badTokens[i])] = true;
    var n = sh.getLastRow() - 1;
    var tokVals = sh.getRange(2, 1, n, 1).getValues();
    var actRng = sh.getRange(2, 9, n, 1);
    var actVals = actRng.getValues();
    var dirty = false;
    for (var r = 0; r < n; r++) {
      if (badMap[String(tokVals[r][0] || "").trim()] && String(actVals[r][0]) !== "0") {
        actVals[r][0] = "0";
        dirty = true;
      }
    }
    if (dirty) actRng.setValues(actVals);
  } catch (eDeact) {}
}

function fcmSendToTokens_(tokens, payload) {
  var unique = [];
  var seen = {};
  (tokens || []).forEach(function(t) {
    var s = String(t || "").trim();
    if (s && s.length >= 20 && !seen[s]) { seen[s] = true; unique.push(s); }
  });
  if (!unique.length) return { sent: 0, failed: 0, skipped: "no_tokens" };

  var urgent = payload.urgent !== false;
  if (!urgent && fcmIsQuietHoursIst_()) {
    return { sent: 0, failed: 0, skipped: "quiet_hours" };
  }

  var auth = fcmGetAccessToken_();
  if (!auth) return { sent: 0, failed: 0, skipped: "not_configured" };
  if (auth.error) return { sent: 0, failed: unique.length, error: auth.error };

  var title = fcmSanitizeText_(payload.title || "SGS शाळा सूचना", 90);
  var body = fcmSanitizeText_(payload.body || "", 180);
  var channelId = String(payload.channelId || "sgs_notices").trim();
  var targetPage = String(payload.targetPage || "").trim();
  var tag = String(payload.tag || channelId).trim().slice(0, 64);
  var endpoint = "https://fcm.googleapis.com/v1/projects/" + encodeURIComponent(auth.projectId) + "/messages:send";

  var requests = unique.map(function(tok) {
    var message = {
      message: {
        token: tok,
        notification: { title: title, body: body },
        data: {
          title: title,
          body: body,
          channelId: channelId,
          targetPage: targetPage,
          tag: tag,
          urgent: urgent ? "1" : "0",
          sentAt: String(Date.now())
        },
        android: {
          priority: urgent ? "HIGH" : "NORMAL",
          collapse_key: tag,
          notification: {
            channel_id: channelId,
            tag: tag,
            default_sound: urgent,
            default_vibrate_timings: urgent
          }
        },
        webpush: {
          headers: { Urgency: urgent ? "high" : "normal", TTL: "86400" },
          notification: {
            title: title,
            body: body,
            icon: "./icon-192.png",
            badge: "./icon-192.png",
            tag: tag,
            renotify: urgent
          },
          fcm_options: {
            link: targetPage ? ("./?target=" + encodeURIComponent(targetPage)) : "./"
          }
        }
      }
    };
    return {
      url: endpoint,
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + auth.accessToken },
      payload: JSON.stringify(message),
      muteHttpExceptions: true
    };
  });

  var responses = [];
  if (typeof UrlFetchApp.fetchAll === "function" && requests.length > 1) {
    responses = UrlFetchApp.fetchAll(requests);
  } else {
    responses = requests.map(function(req) { return UrlFetchApp.fetch(req.url, req); });
  }

  var sent = 0, failed = 0, dead = [], lastError = "";
  for (var i = 0; i < responses.length; i++) {
    var res = responses[i];
    var code = res.getResponseCode();
    if (code >= 200 && code < 300) {
      sent++;
    } else {
      failed++;
      var txt = String(res.getContentText() || "");
      if (!lastError) {
        if (txt.indexOf("SENDER_ID_MISMATCH") !== -1) {
          lastError = "SENDER_ID_MISMATCH (Apps Script Service Account व App चा Firebase प्रोजेक्ट वेगळा आहे)";
        } else {
          lastError = "HTTP " + code + ": " + txt.slice(0, 180);
        }
      }
      if (code === 404 || txt.indexOf("UNREGISTERED") !== -1 || (code === 400 && txt.indexOf("registration token") !== -1)) {
        dead.push(unique[i]);
      }
    }
  }
  if (dead.length) fcmDeactivateTokens_(dead);
  var out = { sent: sent, failed: failed, deactivated: dead.length };
  if (lastError) out.error = lastError;
  return out;
}

function fcmNotifyRoles_(roles, iyatta, tukdi, title, body, channelId, targetPage, urgent, tag, excludeUser) {
  try {
    var sh = getDeviceTokensSheet_(false);
    if (!sh || sh.getLastRow() < 2) return { sent: 0, skipped: "no_tokens_sheet" };
    var roleMap = {};
    (roles || []).forEach(function(r) { roleMap[normRole_(r)] = true; });
    var iyL = String(iyatta || "").trim().toLowerCase();
    var tkL = String(tukdi || "").trim().toLowerCase();
    var exU = String(excludeUser || "").trim().toLowerCase();
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
    var targets = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tok = String(r[0] || "").trim();
      var uname = String(r[1] || "").trim().toLowerCase();
      var urole = normRole_(r[2]);
      var uIy = String(r[3] || "").trim().toLowerCase();
      var uTk = String(r[4] || "").trim().toLowerCase();
      var active = String(r[8] || "1").trim();
      if (!tok || active === "0") continue;
      if (!roleMap[urole]) continue;
      if (exU && uname && uname === exU) continue;
      if (urole === "teacher" && iyL) {
        if (!uIy || uIy !== iyL) continue;
        if (tkL && uTk && uTk !== tkL) continue;
      }
      targets.push(tok);
    }
    if (!targets.length) return { sent: 0, skipped: "no_matching_tokens" };
    return fcmSendToTokens_(targets, {
      title: title,
      body: body,
      channelId: channelId,
      targetPage: targetPage,
      urgent: urgent,
      tag: tag
    });
  } catch (err) {
    return { sent: 0, error: String(err) };
  }
}

function doRegisterDeviceToken(d) {
  var role = normRole_(d.requesterRole);
  var user = String(d.requesterUser || "").trim();
  if (d._authed && !user) return { status: "error", code: "auth", message: "लॉगिन आवश्यक आहे." };
  var token = String(d.deviceToken || d.tokenValue || "").trim();
  if (!token || token.length < 20 || token.length > 512) {
    return { status: "error", message: "वैध Notification Token आवश्यक आहे." };
  }
  var platform = String(d.platform || "android").trim().toLowerCase();
  if (platform !== "web" && platform !== "android") platform = "android";
  var deviceInfo = String(d.deviceInfo || "").trim().slice(0, 120);
  // Security: teachers can ONLY register under their authenticated class from _tClass
  var iyatta = "";
  var tukdi = "";
  if (role === "teacher" && d._tClass) {
    var tc = scholarClassOf_(d._tClass);
    iyatta = tc.iyatta || "";
    tukdi = tc.tukdi || "";
  } else if (role !== "teacher") {
    iyatta = String(d.iyatta || "").trim();
    tukdi = String(d.tukdi || "").trim();
  }

  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = getDeviceTokensSheet_(true);
    var rowNum = findRowByKey(sh, 1, token);
    var ts = istTimestamp_();
    var row = [token, user, role, iyatta, tukdi, platform, deviceInfo, ts, "1"];
    if (rowNum) {
      sh.getRange(rowNum, 1, 1, DEVICE_TOKENS_HEADERS.length).setValues([row]);
    } else {
      sh.appendRow(row);
    }
    return {
      status: "ok",
      mode: rowNum ? "updated" : "registered",
      platform: platform,
      message: "Push Notification डिव्हाइस नोंदवले गेले."
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function doUnregisterDeviceToken(d) {
  var user = String(d.requesterUser || "").trim().toLowerCase();
  var role = normRole_(d.requesterRole);
  var token = String(d.deviceToken || d.tokenValue || "").trim();
  if (!token) return { status: "error", message: "Notification Token आवश्यक आहे." };
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = getDeviceTokensSheet_(false);
    if (!sh || sh.getLastRow() < 2) return { status: "ok", mode: "absent" };
    var rowNum = findRowByKey(sh, 1, token);
    if (!rowNum) return { status: "ok", mode: "absent" };
    var rowUser = String(sh.getRange(rowNum, 2).getValue() || "").trim().toLowerCase();
    if (user && rowUser && rowUser !== user && !isMasterOrSuper_(role)) {
      return { status: "error", code: "forbidden", message: "दुसऱ्या युझरचा Token काढण्याचा अधिकार नाही." };
    }
    sh.getRange(rowNum, 8, 1, 2).setValues([[istTimestamp_(), "0"]]);
    return { status: "ok", mode: "deactivated" };
  } catch (err) {
    return { status: "error", message: err.toString() };
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function doGetPushPublicConfig(p, cb) {
  try {
    var props = PropertiesService.getScriptProperties();
    var sa = fcmLoadServiceAccount_();
    var projectId = (sa && sa.projectId) || String(props.getProperty("FCM_PROJECT_ID") || FCM_DEFAULT_PROJECT_ID).trim();
    var senderId = String(props.getProperty("FCM_MESSAGING_SENDER_ID") || FCM_DEFAULT_SENDER_ID).trim();
    var apiKey = String(props.getProperty("FCM_WEB_API_KEY") || "").trim();
    var webAppId = String(props.getProperty("FCM_WEB_APP_ID") || "").trim();
    var vapidPublicKey = String(props.getProperty("FCM_VAPID_PUBLIC_KEY") || "").trim();
    var storageBucket = String(props.getProperty("FCM_STORAGE_BUCKET") || FCM_DEFAULT_STORAGE_BUCKET).trim();
    var authDomain = projectId ? (projectId + ".firebaseapp.com") : "";
    return wrap(cb, {
      status: "ok",
      configured: !!sa,
      webReady: !!(sa && apiKey && webAppId && vapidPublicKey),
      projectId: projectId,
      messagingSenderId: senderId,
      apiKey: apiKey,
      webAppId: webAppId,
      vapidPublicKey: vapidPublicKey,
      authDomain: authDomain,
      storageBucket: storageBucket,
      quietHoursActive: fcmIsQuietHoursIst_()
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doGetPushStatus(p, cb) {
  try {
    var role = normRole_(p.requesterRole);
    if (!isMasterOrSuper_(role)) {
      return wrap(cb, { status: "error", code: "forbidden", message: "Push स्थिती पाहण्याचा अधिकार फक्त Super / Master यांना आहे." });
    }
    var props = PropertiesService.getScriptProperties();
    var sa = fcmLoadServiceAccount_();
    var counts = { total: 0, active: 0, android: 0, web: 0, byRole: {} };
    var sh = getDeviceTokensSheet_(false);
    if (sh && sh.getLastRow() >= 2) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
      rows.forEach(function(r) {
        if (!r[0]) return;
        counts.total++;
        if (String(r[8] || "1") === "0") return;
        counts.active++;
        var plat = String(r[5] || "android").toLowerCase();
        if (plat === "web") counts.web++; else counts.android++;
        var rl = normRole_(r[2]) || "unknown";
        counts.byRole[rl] = (counts.byRole[rl] || 0) + 1;
      });
    }
    return wrap(cb, {
      status: "ok",
      configured: !!sa,
      projectId: (sa && sa.projectId) || String(props.getProperty("FCM_PROJECT_ID") || FCM_DEFAULT_PROJECT_ID),
      hasVapidKey: !!String(props.getProperty("FCM_VAPID_PUBLIC_KEY") || "").trim(),
      hasWebAppId: !!String(props.getProperty("FCM_WEB_APP_ID") || "").trim(),
      hasWebApiKey: !!String(props.getProperty("FCM_WEB_API_KEY") || "").trim(),
      quietHours: props.getProperty("FCM_QUIET_HOURS_DISABLED") === "1" ? "बंद" : "21:00–07:00 IST (सामान्य सूचनांसाठी)",
      quietHoursNow: fcmIsQuietHoursIst_(),
      tokenCounts: counts
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doSendTestPush(d) {
  if (!d) {
    return {
      status: "error",
      code: "invalid_call",
      message: "doSendTestPush(d) हे अ‍ॅप/वेबवरून कॉल करण्यासाठी आहे. Apps Script Editor मधून तपासणीसाठी 'testFcmPushFromEditor' फंक्शन चालवा."
    };
  }
  var role = normRole_(d.requesterRole);
  if (!isMasterOrSuper_(role)) {
    return { status: "error", code: "forbidden", message: "चाचणी Notification पाठवण्याचा अधिकार फक्त Super / Master यांना आहे." };
  }
  var sa = fcmLoadServiceAccount_();
  if (!sa) {
    return {
      status: "error",
      code: "not_configured",
      message: "Apps Script मध्ये FCM_SERVICE_ACCOUNT_JSON सेट केलेले नाही. कृपया Project Settings → Script Properties मध्ये Firebase Service Account JSON जोडा."
    };
  }
  var targetScope = String(d.scope || "self").trim().toLowerCase();
  var sh = getDeviceTokensSheet_(false);
  if (!sh || sh.getLastRow() < 2) {
    return { status: "error", code: "no_tokens", message: "अद्याप एकही डिव्हाइस नोंदवलेले नाही. कृपया Android किंवा Web वर Notification चालू करून पुन्हा प्रयत्न करा." };
  }
  var me = String(d.requesterUser || "").trim().toLowerCase();
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
  var tokens = [];
  rows.forEach(function(r) {
    var tok = String(r[0] || "").trim();
    if (!tok || String(r[8] || "1") === "0") return;
    if (targetScope === "all") tokens.push(tok);
    else if (String(r[1] || "").trim().toLowerCase() === me) tokens.push(tok);
  });
  if (!tokens.length && targetScope === "self") {
    return { status: "error", code: "no_self_token", message: "तुमच्या खात्याचे अद्याप एकही डिव्हाइस नोंदवलेले नाही. कृपया या डिव्हाइसवर Notification परवानगी द्या." };
  }
  var res = fcmSendToTokens_(tokens, {
    title: "🔔 SGS चाचणी Notification (V30.16)",
    body: "अभिनंदन! अ‍ॅप बंद असतानाही सूचना मिळण्याची FCM सेवा यशस्वीरित्या सुरू आहे.",
    channelId: "sgs_lc_approval",
    targetPage: "dashboard",
    urgent: true,
    tag: "sgs_test_" + Date.now()
  });
  if (res.sent > 0) {
    return { status: "ok", extra: res, message: "✅ चाचणी Notification यशस्वीरित्या पाठवले! (यशस्वी: " + res.sent + ", अयशस्वी: " + (res.failed || 0) + ")" };
  }
  return { status: "error", extra: res, message: "Notification पाठवता आले नाही (" + (res.error || res.skipped || "अयशस्वी: " + res.failed) + ")." };
}

/**
 * Apps Script Editor मधून थेट Run करण्यासाठी सुरक्षित चाचणी फंक्शन.
 */
function testFcmPushFromEditor() {
  var sa = fcmLoadServiceAccount_();
  Logger.log("Service Account Project ID: " + (sa ? sa.projectId : "NOT SET"));
  Logger.log("Default Project ID: " + FCM_DEFAULT_PROJECT_ID + " | Sender ID: " + FCM_DEFAULT_SENDER_ID);
  var sh = getDeviceTokensSheet_(false);
  if (sh && sh.getLastRow() >= 2) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
    var activeList = [];
    rows.forEach(function(r, idx) {
      if (String(r[8] || "1") !== "0" && r[0]) {
        activeList.push("#" + (idx + 2) + " | " + (r[5] || "?") + " | " + (r[1] || "?") + " | " + (r[6] || ""));
      }
    });
    Logger.log("Active DeviceTokens (" + activeList.length + "):\n" + activeList.join("\n"));
  } else {
    Logger.log("DeviceTokens sheet empty or missing.");
  }
  var out = doSendTestPush({ requesterRole: "super", requesterUser: "editor_test", scope: "all" });
  Logger.log(JSON.stringify(out, null, 2));
  return out;
}

// =====================================================================
// ===== V30.17: बल्क तुकडी बदल व शिफ्टनिहाय हजेरी रिमाइंडर Push (फक्त Super / Master) =====
// =====================================================================
function mrClassLabelShort_(iyatta) {
  var map = { "5th": "इ. ५ वी", "6th": "इ. ६ वी", "7th": "इ. ७ वी", "8th": "इ. ८ वी", "9th": "इ. ९ वी", "10th": "इ. १० वी" };
  var k = String(iyatta || "").trim();
  return map[k] || k;
}

function doBulkChangeDivision(d) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    var role = normRole_(d.requesterRole);
    if (!isMasterOrSuper_(role)) {
      return {
        status: "error",
        code: "forbidden",
        message: "अनेक विद्यार्थ्यांची तुकडी एकाच वेळी बदलण्याचा अधिकार फक्त Super Master व Master यांनाच आहे."
      };
    }
    var targetTukdi = String(d.targetTukdi || d.tukdi || "").trim();
    if (!targetTukdi) {
      return { status: "error", message: "कृपया नवीन तुकडी निवडा." };
    }
    var expectedIyatta = String(d.expectedIyatta || d.iyatta || "").trim();
    var regList = [];
    if (d.regNos) {
      try {
        var parsed = JSON.parse(String(d.regNos));
        if (Array.isArray(parsed)) regList = parsed;
      } catch (eArr) {
        regList = String(d.regNos).split(",");
      }
    }
    var seenReg = {};
    var cleanRegs = [];
    for (var ri = 0; ri < regList.length; ri++) {
      var rg = String(regList[ri] || "").trim();
      if (!rg) continue;
      var rk = rg.toLowerCase();
      if (seenReg[rk]) continue;
      seenReg[rk] = true;
      cleanRegs.push(rg);
    }
    if (!cleanRegs.length) {
      return { status: "error", message: "कृपया किमान एक विद्यार्थी निवडा." };
    }
    if (cleanRegs.length > 500) {
      return { status: "error", message: "एका वेळेस जास्तीत जास्त ५०० विद्यार्थ्यांची तुकडी बदलता येईल." };
    }

    lockWaitTimed_(lock, 25000); locked = true;
    var sh = sgsActiveSs_().getSheetByName("Students");
    if (!sh || sh.getLastRow() < 2) {
      return { status: "error", message: "Students शीट सापडली नाही किंवा रिकामी आहे." };
    }
    var lastRow = sh.getLastRow();
    var vals = sh.getRange(2, 1, lastRow - 1, 11).getValues();
    var regMap = {};
    for (var i = 0; i < vals.length; i++) {
      var rv = String(vals[i][2] || "").trim();
      if (rv) regMap[rv.toLowerCase()] = { rowIndex: i + 2, data: vals[i] };
    }

    var updatedRegs = [];
    var auditChanges = [];
    var skippedList = [];
    var toWrite = [];

    for (var j = 0; j < cleanRegs.length; j++) {
      var reqReg = cleanRegs[j];
      var hit = regMap[reqReg.toLowerCase()];
      if (!hit) {
        skippedList.push({ regNo: reqReg, reason: "सापडला नाही" });
        continue;
      }
      var curIy = String(hit.data[6] || "").trim();
      var curTk = String(hit.data[7] || "").trim();
      var fName = String(hit.data[10] || "").trim();
      if (expectedIyatta && curIy !== expectedIyatta) {
        skippedList.push({ regNo: reqReg, name: fName, reason: "इयत्ता वेगळी (" + curIy + ")" });
        continue;
      }
      if (curTk === targetTukdi) {
        skippedList.push({ regNo: reqReg, name: fName, reason: "आधीच '" + targetTukdi + "' तुकडीत" });
        continue;
      }
      toWrite.push({ rowIndex: hit.rowIndex, regNo: reqReg, oldIy: curIy, oldTk: curTk, name: fName });
    }

    if (!toWrite.length) {
      return {
        status: "ok",
        mode: "bulk_unchanged",
        count: 0,
        extra: { updatedCount: 0, skippedCount: skippedList.length, skippedList: skippedList, updatedRegNos: [], targetTukdi: targetTukdi },
        message: "कोणत्याही विद्यार्थ्यात बदल करण्याची गरज नव्हती (वगळले: " + skippedList.length + ")."
      };
    }

    // एकाच बॅचमध्ये फक्त Col H (tukdi) सुरक्षितपणे अपडेट करा (इतर डेटा जसाच्या तसा राहतो)
    toWrite.sort(function(a, b) { return a.rowIndex - b.rowIndex; });
    var colH = vals.map(function(row) { return [row[7]]; });
    toWrite.forEach(function(item) {
      colH[item.rowIndex - 2][0] = targetTukdi;
      updatedRegs.push(item.regNo);
      auditChanges.push({ reg: item.regNo, field: "Division", old: item.oldTk, nw: targetTukdi });
    });
    sh.getRange(2, 8, lastRow - 1, 1).setValues(colH);

    recordStudentDelta_(updatedRegs);
    var editVer = 0;
    try { editVer = editVer_(); } catch (eEv) {}

    return {
      rowIndex: 0,
      mode: "bulk_updated",
      count: toWrite.length,
      ref: "BulkDiv:" + targetTukdi + ":" + toWrite.length,
      auditChanges: auditChanges,
      extra: {
        updatedCount: toWrite.length,
        skippedCount: skippedList.length,
        skippedList: skippedList.slice(0, 50),
        updatedRegNos: updatedRegs,
        targetTukdi: targetTukdi,
        expectedIyatta: expectedIyatta,
        editVer: editVer
      },
      message: "✅ " + toWrite.length + " विद्यार्थ्यांची तुकडी '" + targetTukdi + "' मध्ये यशस्वीरित्या बदलली!" +
        (skippedList.length ? " (वगळले: " + skippedList.length + ")" : "")
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  } finally {
    if (locked) try { lock.releaseLock(); } catch (eL) {}
  }
}

function doSendPendingAttendancePush(d) {
  try {
    if (!d) {
      return { status: "error", code: "invalid_call", message: "वैध माहिती आवश्यक आहे." };
    }
    var role = normRole_(d.requesterRole);
    if (!isMasterOrSuper_(role)) {
      return {
        status: "error",
        code: "forbidden",
        message: "हजेरी रिमाइंडर Notification पाठवण्याचा अधिकार फक्त Super Master व Master यांनाच आहे."
      };
    }
    var sa = fcmLoadServiceAccount_();
    if (!sa) {
      return {
        status: "error",
        code: "not_configured",
        message: "Apps Script मध्ये FCM_SERVICE_ACCOUNT_JSON सेट केलेले नाही. कृपया Script Properties मध्ये Firebase Service Account JSON जोडा."
      };
    }
    var date = ISO_DATE_RE.test(String(d.date || "").trim()) ? String(d.date).trim() : todayStr();
    var shiftLabel = String(d.shiftLabel || "").trim();
    var rawClasses = [];
    if (d.classes) {
      try {
        var parsed = JSON.parse(String(d.classes));
        if (Array.isArray(parsed)) rawClasses = parsed;
      } catch (eCls) {
        String(d.classes).split(",").forEach(function(part) {
          var s = String(part || "").trim();
          if (!s) return;
          var sp = s.split("|");
          rawClasses.push({ iyatta: (sp[0] || "").trim(), tukdi: (sp[1] || "").trim() });
        });
      }
    }
    var seenCls = {};
    var classes = [];
    rawClasses.forEach(function(c) {
      var iy = String((c && c.iyatta) || "").trim();
      var tk = String((c && c.tukdi) || "").trim();
      if (!iy) return;
      var k = iy + "|" + tk;
      if (seenCls[k]) return;
      seenCls[k] = true;
      classes.push({ iyatta: iy, tukdi: tk });
    });
    if (!classes.length) {
      return { status: "error", message: "कृपया नोटिफिकेशन पाठवण्यासाठी किमान एक वर्ग निवडा." };
    }
    if (classes.length > 60) {
      return { status: "error", message: "एका वेळेस जास्तीत जास्त ६० वर्ग निवडता येतील." };
    }

    var titleTpl = String(d.title || "").trim() ||
      (shiftLabel ? ("⏰ हजेरी बाकी (" + shiftLabel + ")") : "⏰ आजची हजेरी भरायची बाकी आहे!");
    var msgTpl = String(d.message || "").trim() ||
      "{CLASS} ची {DATE} रोजीची हजेरी अद्याप भरायची बाकी आहे. कृपया लवकरात लवकर अ‍ॅपवर हजेरी नोंदवा. — श्री.गो.से.हायस्कूल, पाचोरा";

    var sentTotal = 0;
    var failedTotal = 0;
    var noTokenCount = 0;
    var classResults = [];
    var nowMs = Date.now();

    classes.forEach(function(c, idx) {
      var clsLabel = (mrClassLabelShort_(c.iyatta) + " " + c.tukdi).trim();
      var body = msgTpl.replace(/\{CLASS\}/g, clsLabel).replace(/\{DATE\}/g, date).replace(/\{SHIFT\}/g, shiftLabel);
      var tag = "att_rem_" + date + "_" + c.iyatta + "_" + (c.tukdi || "all") + "_" + nowMs + "_" + idx;
      var res = fcmNotifyRoles_(
        ["teacher"],
        c.iyatta,
        c.tukdi,
        titleTpl,
        body,
        "sgs_daily_reminder_v2",
        "att",
        true,
        tag,
        ""
      );
      var s = parseInt(res.sent, 10) || 0;
      var f = parseInt(res.failed, 10) || 0;
      sentTotal += s;
      failedTotal += f;
      if (s === 0 && (res.skipped === "no_matching_tokens" || res.skipped === "no_tokens_sheet")) {
        noTokenCount++;
      }
      classResults.push({
        iyatta: c.iyatta,
        tukdi: c.tukdi,
        label: clsLabel,
        sent: s,
        failed: f,
        skipped: res.skipped || "",
        error: res.error || ""
      });
    });

    var msgSummary = "🔔 " + classes.length + " वर्गांसाठी रिमाइंडर पाठवले — यशस्वी डिव्हाइस: " + sentTotal +
      (noTokenCount > 0 ? ", टोकन नोंदणी नाही: " + noTokenCount + " वर्ग" : "") +
      (failedTotal > 0 ? ", अयशस्वी: " + failedTotal : "");

    return {
      status: "ok",
      count: sentTotal,
      ref: "AttPush:" + date + ":" + classes.length,
      extra: {
        date: date,
        shiftLabel: shiftLabel,
        selectedClasses: classes.length,
        sentTotal: sentTotal,
        failedTotal: failedTotal,
        noTokenCount: noTokenCount,
        classResults: classResults
      },
      message: msgSummary
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

// =====================================================================
// ===== बोनाफाईड व उपस्थिती प्रमाणपत्र Push नोटिफिकेशन (चालू/बंद फक्त Super User) =====
// =====================================================================
function parseBoolFlag_(val, defaultVal) {
  if (val === undefined || val === null || val === "") return defaultVal;
  var s = String(val).trim().toLowerCase();
  if (s === "1" || s === "true" || s === "yes" || s === "on") return true;
  if (s === "0" || s === "false" || s === "no" || s === "off") return false;
  return defaultVal;
}

function getCertPushConfigObj_() {
  var props = PropertiesService.getScriptProperties();
  var bfEnabled = props.getProperty("CERT_ISSUE_PUSH_BONAFIDE") !== "0";
  var atEnabled = props.getProperty("CERT_ISSUE_PUSH_ATTENDANCE") !== "0";
  return {
    bonafideEnabled: bfEnabled,
    attendanceEnabled: atEnabled,
    enabled: bfEnabled || atEnabled,
    updatedBy: String(props.getProperty("CERT_ISSUE_PUSH_UPDATED_BY") || "").trim(),
    updatedAt: String(props.getProperty("CERT_ISSUE_PUSH_UPDATED_AT") || "").trim()
  };
}

function doGetCertPushConfig(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    if (!isMasterOrSuper_(role)) {
      return wrap(cb, {
        status: "error",
        code: "forbidden",
        message: "प्रमाणपत्र नोटिफिकेशन सेटिंग पाहण्याचा अधिकार फक्त Super / Master यांना आहे."
      });
    }
    var cfg = getCertPushConfigObj_();
    cfg.status = "ok";
    cfg.canEdit = (role === "super");
    return wrap(cb, cfg);
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doSaveCertPushConfig(d) {
  try {
    if (!d) return { status: "error", message: "वैध माहिती आवश्यक आहे." };
    var role = normRole_(d.requesterRole);
    if (role !== "super") {
      return {
        status: "error",
        code: "forbidden",
        message: "बोनाफाईड व उपस्थिती प्रमाणपत्र नोटिफिकेशन चालू किंवा बंद करण्याचा अधिकार फक्त Super User यांनाच आहे."
      };
    }
    var cur = getCertPushConfigObj_();
    var bfNext = cur.bonafideEnabled;
    var atNext = cur.attendanceEnabled;
    if (d.enabled !== undefined && d.bonafideEnabled === undefined && d.attendanceEnabled === undefined) {
      var allFlag = parseBoolFlag_(d.enabled, true);
      bfNext = allFlag;
      atNext = allFlag;
    } else {
      if (d.bonafideEnabled !== undefined) bfNext = parseBoolFlag_(d.bonafideEnabled, cur.bonafideEnabled);
      if (d.attendanceEnabled !== undefined) atNext = parseBoolFlag_(d.attendanceEnabled, cur.attendanceEnabled);
    }
    var props = PropertiesService.getScriptProperties();
    var who = String(d.requesterUser || "super").trim();
    var when = istTimestamp_();
    props.setProperties({
      "CERT_ISSUE_PUSH_BONAFIDE": bfNext ? "1" : "0",
      "CERT_ISSUE_PUSH_ATTENDANCE": atNext ? "1" : "0",
      "CERT_ISSUE_PUSH_UPDATED_BY": who,
      "CERT_ISSUE_PUSH_UPDATED_AT": when
    });
    return {
      status: "ok",
      mode: "updated",
      ref: "CertPushCfg:BF=" + (bfNext ? "1" : "0") + ",AT=" + (atNext ? "1" : "0"),
      extra: {
        bonafideEnabled: bfNext,
        attendanceEnabled: atNext,
        enabled: bfNext || atNext,
        updatedBy: who,
        updatedAt: when
      },
      message: "✅ प्रमाणपत्र नोटिफिकेशन सेटिंग जतन झाली! (बोनाफाईड: " +
        (bfNext ? "चालू" : "बंद") + " • उपस्थिती प्रमाणपत्र: " + (atNext ? "चालू" : "बंद") + ")"
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function mrClassWithoutPrefix_(iyatta) {
  var map = { "5th": "५ वी", "6th": "६ वी", "7th": "७ वी", "8th": "८ वी", "9th": "९ वी", "10th": "१० वी" };
  var k = String(iyatta || "").trim();
  return map[k] || k;
}

function notifyCertIssued_(certType, d, serial) {
  var cfg = getCertPushConfigObj_();
  var isBf = certType === "BF";
  if (isBf && !cfg.bonafideEnabled) return { sent: 0, skipped: "disabled_by_super" };
  if (!isBf && !cfg.attendanceEnabled) return { sent: 0, skipped: "disabled_by_super" };

  var iyatta = String((d && d.iyatta) || "").trim();
  var tukdi = String((d && d.tukdi) || "").trim();
  var clsMr = mrClassWithoutPrefix_(iyatta) || "—";
  var tkMr = tukdi || "—";
  var studentName = String((d && (d.firstName || d.fullName)) || "").trim() || "विद्यार्थी";

  var title = isBf ? "📄 बोनाफाईड प्रमाणपत्र दिले" : "✅ उपस्थिती प्रमाणपत्र दिले";
  var body = isBf
    ? ("इयत्ता " + clsMr + " तुकडी " + tkMr + " मधील विद्यार्थी " + studentName + " याचे बोनाफाईड आज देण्यात आले आहे.")
    : ("इयत्ता " + clsMr + " तुकडी " + tkMr + " मधील विद्यार्थी " + studentName + " याचे उपस्थिती प्रमाणपत्र आज देण्यात आले आहे.");
  var tag = "cert_" + certType.toLowerCase() + "_" + String(serial || Date.now());

  return fcmNotifyRoles_(
    ["teacher", "master"],
    iyatta,
    tukdi,
    title,
    body,
    "sgs_lc_approval",
    "history",
    true,
    tag,
    ""
  );
}

// ============================================================================
// V31: In-App Update Config, Registered Device Control, School Daily Attendance
// ============================================================================

var DEFAULT_PLAY_STORE_URL_ = "https://play.google.com/store/apps/details?id=com.aistudio.sgsschool.pachora.ochndg";

function tokenHash_(tok) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(tok || ""));
  var hex = "";
  for (var i = 0; i < 8 && i < raw.length; i++) {
    var b = (raw[i] + 256) % 256;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return hex;
}

function getAppUpdateConfigObj_() {
  var props = PropertiesService.getScriptProperties();
  var code = parseInt(props.getProperty("APP_LATEST_VERSION_CODE") || "3100", 10);
  if (isNaN(code) || code < 1) code = 3100;
  var name = String(props.getProperty("APP_LATEST_VERSION_NAME") || SERVER_VERSION || "V31").trim();
  var force = props.getProperty("APP_FORCE_UPDATE") === "1";
  var url = String(props.getProperty("APP_PLAY_STORE_URL") || DEFAULT_PLAY_STORE_URL_).trim() || DEFAULT_PLAY_STORE_URL_;
  var msg = String(props.getProperty("APP_UPDATE_MESSAGE") || "").trim();
  return {
    latestVersionName: name,
    latestVersionCode: code,
    forceUpdate: force,
    playStoreUrl: url,
    updateMessage: msg,
    updatedBy: String(props.getProperty("APP_UPDATE_UPDATED_BY") || "").trim(),
    updatedAt: String(props.getProperty("APP_UPDATE_UPDATED_AT") || "").trim()
  };
}

function doGetAppUpdateConfig(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    var cfg = getAppUpdateConfigObj_();
    cfg.status = "ok";
    cfg.canEdit = (role === "super");
    return wrap(cb, cfg);
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doSaveAppUpdateConfig(d) {
  try {
    if (!d) return { status: "error", message: "वैध माहिती आवश्यक आहे." };
    var role = normRole_(d.requesterRole);
    if (role !== "super") {
      return {
        status: "error",
        code: "forbidden",
        message: "ॲप अपडेट सूचना सेटिंग बदलण्याचा अधिकार फक्त Super User यांना आहे."
      };
    }
    var name = String(d.latestVersionName || "").trim();
    if (!name || name.length > 24) {
      return { status: "error", message: "वैध आवृत्ती नाव टाका (उदा. V32)." };
    }
    var code = parseInt(String(d.latestVersionCode || "").trim(), 10);
    if (isNaN(code) || code < 1) {
      return { status: "error", message: "वैध Version Code टाका (उदा. 3200)." };
    }
    var force = parseBoolFlag_(d.forceUpdate, false);
    var url = String(d.playStoreUrl || DEFAULT_PLAY_STORE_URL_).trim();
    if (url && url.indexOf("https://") !== 0 && url.indexOf("market://") !== 0) {
      return { status: "error", message: "फक्त सुरक्षित https:// किंवा market:// लिंक वापरा." };
    }
    var msg = String(d.updateMessage || "").trim().slice(0, 600);
    var who = String(d.requesterUser || "super").trim();
    var when = istTimestamp_();

    PropertiesService.getScriptProperties().setProperties({
      "APP_LATEST_VERSION_NAME": name,
      "APP_LATEST_VERSION_CODE": String(code),
      "APP_FORCE_UPDATE": force ? "1" : "0",
      "APP_PLAY_STORE_URL": url || DEFAULT_PLAY_STORE_URL_,
      "APP_UPDATE_MESSAGE": msg,
      "APP_UPDATE_UPDATED_BY": who,
      "APP_UPDATE_UPDATED_AT": when
    });

    return {
      status: "ok",
      mode: "updated",
      ref: "AppUpdate:" + name + "(" + code + ")",
      extra: {
        latestVersionName: name,
        latestVersionCode: code,
        forceUpdate: force,
        playStoreUrl: url || DEFAULT_PLAY_STORE_URL_,
        updateMessage: msg,
        updatedBy: who,
        updatedAt: when
      },
      message: "✅ अपडेट सूचना जतन झाली: " + name + " (Code: " + code + (force ? " • सक्तीचे" : "") + ")"
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function doGetRegisteredDevices(p, cb) {
  try {
    var role = normRole_(p && p.requesterRole);
    var user = String((p && p.requesterUser) || "").trim().toLowerCase();
    var showAll = isMasterOrSuper_(role) && String((p && p.scope) || "all").toLowerCase() !== "self";
    var sh = getDeviceTokensSheet_(false);
    var items = [];
    var stats = { total: 0, active: 0, android: 0, web: 0 };

    if (sh && sh.getLastRow() >= 2) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var tok = String(r[0] || "").trim();
        if (!tok) continue;
        var rowUser = String(r[1] || "").trim();
        var rowUserLow = rowUser.toLowerCase();
        if (!showAll && rowUserLow !== user) continue;
        var active = String(r[8] || "1") !== "0";
        var plat = String(r[5] || "android").trim().toLowerCase();
        stats.total++;
        if (active) {
          stats.active++;
          if (plat === "web") stats.web++; else stats.android++;
        }
        var masked = tok.length > 14 ? (tok.slice(0, 6) + "…" + tok.slice(-5)) : tok;
        items.push({
          tokenHash: tokenHash_(tok),
          maskedToken: masked,
          username: rowUser || "—",
          role: normRole_(r[2]) || "staff",
          iyatta: String(r[3] || "").trim(),
          tukdi: String(r[4] || "").trim(),
          platform: plat,
          deviceInfo: String(r[6] || "").trim(),
          updatedAt: String(r[7] || "").trim(),
          active: active
        });
      }
    }
    // Sort active first, then latest updatedAt desc
    items.sort(function(a, b) {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.updatedAt < b.updatedAt ? 1 : (a.updatedAt > b.updatedAt ? -1 : 0);
    });
    return wrap(cb, {
      status: "ok",
      scope: showAll ? "all" : "self",
      stats: stats,
      devices: items
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}

function doRevokeRegisteredDevice(d) {
  if (!d) return { status: "error", message: "वैध माहिती आवश्यक आहे." };
  var role = normRole_(d.requesterRole);
  var user = String(d.requesterUser || "").trim().toLowerCase();
  var targetHash = String(d.tokenHash || "").trim().toLowerCase();
  var rawTok = String(d.deviceToken || "").trim();
  if (!targetHash && !rawTok) {
    return { status: "error", message: "काढण्यासाठी डिव्हाइस निवडणे आवश्यक आहे." };
  }
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lockWaitTimed_(lock, 15000); locked = true;
    var sh = getDeviceTokensSheet_(false);
    if (!sh || sh.getLastRow() < 2) return { status: "error", message: "डिव्हाइस सापडले नाही." };
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, DEVICE_TOKENS_HEADERS.length).getValues();
    var matchRow = -1;
    var matchUser = "";
    var matchInfo = "";
    for (var i = 0; i < rows.length; i++) {
      var tok = String(rows[i][0] || "").trim();
      if (!tok) continue;
      if ((targetHash && tokenHash_(tok) === targetHash) || (rawTok && tok === rawTok)) {
        matchRow = i + 2;
        matchUser = String(rows[i][1] || "").trim();
        matchInfo = String(rows[i][6] || "").trim();
        break;
      }
    }
    if (matchRow < 2) return { status: "error", message: "हे डिव्हाइस आधीच काढले आहे किंवा सापडले नाही." };
    if (matchUser.toLowerCase() !== user && !isMasterOrSuper_(role)) {
      return { status: "error", code: "forbidden", message: "दुसऱ्या वापरकर्त्याचे डिव्हाइस काढण्याचा अधिकार नाही." };
    }
    sh.getRange(matchRow, 8, 1, 2).setValues([[istTimestamp_(), "0"]]);
    return {
      status: "ok",
      mode: "revoked",
      ref: "RevokeDevice:" + matchUser,
      message: "✅ डिव्हाइस निष्क्रिय केले: " + (matchInfo || matchUser)
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  } finally {
    if (locked) try { lock.releaseLock(); } catch (e) {}
  }
}

function genderBucket_(raw) {
  var g = String(raw || "").trim().toLowerCase();
  if (g === "female" || g === "f" || g === "girl" || g === "girls" || g.indexOf("मुलगी") >= 0 || g.indexOf("स्त्री") >= 0) return "girls";
  if (g === "male" || g === "m" || g === "boy" || g === "boys" || g.indexOf("मुलगा") >= 0 || g.indexOf("पुरुष") >= 0) return "boys";
  return "other";
}

function doGetSchoolDailyAttendance(p, cb) {
  try {
    if (!isMasterOrClerk_(p && p.requesterRole)) {
      return wrap(cb, { status: "error", code: "forbidden", message: "संपूर्ण शाळेचा दैनिक हजेरी गोषवारा पाहण्याचा अधिकार Super / Master / लिपिक यांना आहे." });
    }
    var ss = sgsActiveSs_();
    var date = ISO_DATE_RE.test(String((p && p.date) || "").trim()) ? String(p.date).trim() : todayStr();
    var dm = ISO_DATE_RE.exec(date);
    var isSunday = new Date(parseInt(dm[1], 10), parseInt(dm[2], 10) - 1, parseInt(dm[3], 10)).getDay() === 0;

    var stStatusMap = getStudentStatusMap_();
    var classMap = {};
    var regGender = {};
    var sidGender = {};

    var stSh = ss.getSheetByName("Students");
    if (stSh && stSh.getLastRow() > 1) {
      var sRows = stSh.getRange(2, 1, stSh.getLastRow() - 1, MAIN_HEADERS.length).getValues();
      for (var i = 0; i < sRows.length; i++) {
        var r = sRows[i];
        var reg = String(r[2] || "").trim();
        var sid = String(r[3] || "").trim();
        var name = String(r[10] || "").trim();
        if (!reg && !name) continue;
        var rgKey = reg.toLowerCase();
        if (rgKey && stStatusMap[rgKey] && stStatusMap[rgKey].status === "LEFT") continue;
        var iyatta = String(r[6] || "").trim();
        var tukdi = String(r[7] || "").trim();
        if (!iyatta) continue;
        var gb = genderBucket_(r[12]);
        if (rgKey) regGender[rgKey] = gb;
        if (sid) sidGender[sid.toLowerCase()] = gb;

        var key = iyatta + "|" + tukdi;
        if (!classMap[key]) {
          classMap[key] = {
            iyatta: iyatta,
            tukdi: tukdi,
            enrolledGirls: 0, enrolledBoys: 0, enrolledOther: 0, enrolledTotal: 0,
            absentGirls: 0, absentBoys: 0, absentOther: 0, absentTotal: 0,
            marked: false, markedBy: "", markedTime: ""
          };
        }
        var c = classMap[key];
        c.enrolledTotal++;
        if (gb === "girls") c.enrolledGirls++;
        else if (gb === "boys") c.enrolledBoys++;
        else c.enrolledOther++;
      }
    }

    // Detect which classes marked attendance on this date
    var marks = attMarksRowsForDate_(date);
    if (marks !== null) {
      marks.forEach(function(m) {
        var mk = String(m[1] || "").trim() + "|" + String(m[2] || "").trim();
        if (!classMap[mk]) return;
        classMap[mk].marked = true;
        classMap[mk].markedBy = String(m[6] || "").trim();
        classMap[mk].markedTime = String(m[7] || "").split(",").pop().trim();
      });
    }

    // Count unique absent students per class/division for this date
    var seenAbs = {};
    readAttendanceDateRows_(date).forEach(function(r) {
      if (fmt(r[1]) !== date) return;
      var iy = String(r[2] || "").trim();
      var tk = String(r[3] || "").trim();
      var ck = iy + "|" + tk;
      if (!classMap[ck]) return;
      var c = classMap[ck];
      if (!c.marked) {
        c.marked = true;
        c.markedBy = String(r[8] || "").trim();
      }
      var rg = String(r[4] || "").trim().toLowerCase();
      var si = String(r[5] || "").trim().toLowerCase();
      var ukey = ck + "#" + (rg || si || String(r[6] || "").trim().toLowerCase());
      if (seenAbs[ukey]) return;
      seenAbs[ukey] = true;

      var gb = (rg && regGender[rg]) ? regGender[rg] : ((si && sidGender[si]) ? sidGender[si] : "other");
      c.absentTotal++;
      if (gb === "girls") c.absentGirls++;
      else if (gb === "boys") c.absentBoys++;
      else c.absentOther++;
    });

    var classOrder = { "5th": 5, "6th": 6, "7th": 7, "8th": 8, "9th": 9, "10th": 10 };
    var rowsOut = Object.keys(classMap).map(function(k) {
      var c = classMap[k];
      var pGirls = c.marked ? Math.max(0, c.enrolledGirls - c.absentGirls) : 0;
      var pBoys = c.marked ? Math.max(0, c.enrolledBoys - c.absentBoys) : 0;
      var pTotal = c.marked ? Math.max(0, c.enrolledTotal - c.absentTotal) : 0;
      return {
        iyatta: c.iyatta,
        tukdi: c.tukdi,
        marked: c.marked,
        markedBy: c.markedBy,
        markedTime: c.markedTime,
        enrolledGirls: c.enrolledGirls,
        enrolledBoys: c.enrolledBoys,
        enrolledTotal: c.enrolledTotal,
        presentGirls: pGirls,
        presentBoys: pBoys,
        presentTotal: pTotal,
        absentGirls: c.marked ? c.absentGirls : 0,
        absentBoys: c.marked ? c.absentBoys : 0,
        absentTotal: c.marked ? c.absentTotal : 0
      };
    });

    rowsOut.sort(function(a, b) {
      var oa = classOrder[a.iyatta] || 99;
      var ob = classOrder[b.iyatta] || 99;
      if (oa !== ob) return oa - ob;
      if (a.iyatta !== b.iyatta) return a.iyatta < b.iyatta ? -1 : 1;
      return a.tukdi < b.tukdi ? -1 : (a.tukdi > b.tukdi ? 1 : 0);
    });

    var tot = {
      enrolledGirls: 0, enrolledBoys: 0, enrolledTotal: 0,
      presentGirls: 0, presentBoys: 0, presentTotal: 0,
      absentGirls: 0, absentBoys: 0, absentTotal: 0,
      markedClasses: 0, totalClasses: rowsOut.length
    };
    rowsOut.forEach(function(r) {
      tot.enrolledGirls += r.enrolledGirls;
      tot.enrolledBoys += r.enrolledBoys;
      tot.enrolledTotal += r.enrolledTotal;
      if (r.marked) {
        tot.markedClasses++;
        tot.presentGirls += r.presentGirls;
        tot.presentBoys += r.presentBoys;
        tot.presentTotal += r.presentTotal;
        tot.absentGirls += r.absentGirls;
        tot.absentBoys += r.absentBoys;
        tot.absentTotal += r.absentTotal;
      }
    });

    return wrap(cb, {
      status: "ok",
      date: date,
      isSunday: isSunday,
      totals: tot,
      rows: rowsOut
    });
  } catch (err) {
    return wrap(cb, { status: "error", message: err.toString() });
  }
}