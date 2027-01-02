/**
 * 官網工具 email 解鎖 — 接收名單並寫入 Google 試算表
 * 試算表：官網名單_email解鎖（5. 營運報告/官網名單）
 * https://docs.google.com/spreadsheets/d/1a7jH2oZOD8UMTd2oTFC6QyZgxduDOlK_nyuFhyxRCsA/edit
 *
 * 前端 assets/email-gate.js 以 POST（Content-Type: text/plain）送出 JSON：
 *   { timestamp, email, tool, page, consent, consent_version }
 * 只新增一列，不寄任何信。
 */
var SHEET_ID = '1a7jH2oZOD8UMTd2oTFC6QyZgxduDOlK_nyuFhyxRCsA';
var SHEET_NAME = ''; // 空白 = 第一個工作表
var ALLOWED_ORIGINS = ['https://gogobrian888.github.io'];
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var MAX_LEN = 300;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '';
    var data = {};
    try { data = JSON.parse(raw); } catch (err) {
      // 也接受表單格式
      data = (e && e.parameter) ? e.parameter : {};
    }
    var email = String(data.email || '').trim().toLowerCase();
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return out_({ ok: false, error: 'invalid email' });
    }
    var consent = data.consent === true || data.consent === 'true' || data.consent === 'on';
    if (!consent) {
      return out_({ ok: false, error: 'no consent' });
    }
    lock.waitLock(10000);
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var sh = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
    if (sh.getLastRow() === 0) {
      sh.appendRow(['時間', 'email', '工具名稱', '頁面網址', '同意', '同意版本', '收到時間(伺服器)']);
    }
    sh.appendRow([
      clean_(data.timestamp),
      clean_(email),
      clean_(data.tool),
      clean_(data.page),
      '是',
      clean_(data.consent_version),
      new Date()
    ]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// 用瀏覽器打開網址時顯示狀態，方便確認部署成功
function doGet() {
  return out_({ ok: true, service: 'gogobrian888 email gate', time: new Date().toISOString() });
}

// 防止有人在 email 欄塞入試算表公式（=、+、-、@ 開頭）
function clean_(v) {
  var s = String(v == null ? '' : v).slice(0, MAX_LEN);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
