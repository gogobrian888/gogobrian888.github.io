/*!
 * email-gate.js — 官網工具「填 email 解鎖完整結果」第一版（email-gate-20270102）
 *
 * 用法（任何工具頁）：
 *   1. <head> 加 <link rel="stylesheet" href="/assets/email-gate.css" />
 *   2. 在摘要結果後面放 <div data-email-gate data-tool="工具名稱"></div>
 *   3. 要鎖住的完整結果區塊加上 data-gate-locked（可多個）
 *   4. </body> 前加 <script src="/assets/email-gate.js" defer></script>
 *
 * 行為：
 *   - 預設（沒有 JS、搜尋引擎與 AI 爬蟲）看得到完整內容；只有 JS 執行後才鎖住。
 *   - 填寫格式正確的 email 並勾選同意後解鎖；解鎖狀態記在 localStorage（同一瀏覽器下次直接顯示完整結果）。
 *   - 送出時把 {timestamp, email, tool, page, consent} POST 到 ENDPOINT_URL（Google Apps Script 網頁應用程式）。
 *   - ENDPOINT_URL 空白或送出失敗，照樣解鎖；失敗的那筆存在本機佇列，下次開頁或解鎖時再補送。
 *   - 不會寄任何東西給填寫的人。
 */
(function () {
  "use strict";

  // ===== 設定 =====
  // Google Apps Script 網頁應用程式網址（部署後貼上，格式 https://script.google.com/macros/s/XXXX/exec）
  var ENDPOINT_URL = "";
  var STORAGE_KEY = "ggb_email_gate_unlocked_v1"; // 全站共用：解鎖一個工具，其他工具也解鎖
  var QUEUE_KEY = "ggb_email_gate_queue_v1";
  var POST_TIMEOUT_MS = 8000;

  var EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

  function lsGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) { /* 無痕模式等情況：略過 */ }
  }
  function isUnlocked() {
    return lsGet(STORAGE_KEY) !== null;
  }
  function readQueue() {
    try { var q = JSON.parse(lsGet(QUEUE_KEY) || "[]"); return Array.isArray(q) ? q : []; } catch (e) { return []; }
  }
  function writeQueue(q) { lsSet(QUEUE_KEY, JSON.stringify(q.slice(-50))); }

  function post(payload) {
    if (!ENDPOINT_URL) return Promise.resolve(false);
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, POST_TIMEOUT_MS);
    // text/plain 屬於「簡單請求」，不會觸發 CORS 預檢；no-cors 讓瀏覽器照送，回應讀不到（opaque），只要沒有網路錯誤就當作已送出。
    return fetch(ENDPOINT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function () {
      clearTimeout(timer);
      return true;
    }).catch(function () {
      clearTimeout(timer);
      return false;
    });
  }

  function sendOrQueue(payload) {
    return post(payload).then(function (ok) {
      if (!ok) {
        var q = readQueue();
        q.push(payload);
        writeQueue(q);
      }
      return ok;
    });
  }

  function flushQueue() {
    if (!ENDPOINT_URL) return;
    var q = readQueue();
    if (!q.length) return;
    writeQueue([]);
    var remaining = [];
    var chain = Promise.resolve();
    q.forEach(function (p) {
      chain = chain.then(function () {
        return post(p).then(function (ok) { if (!ok) remaining.push(p); });
      });
    });
    chain.then(function () { if (remaining.length) writeQueue(readQueue().concat(remaining)); });
  }

  function track(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); } catch (e) {}
  }

  var NOTICE_HTML =
    '<details class="eg-notice">' +
      '<summary>個人資料蒐集說明（依個人資料保護法告知）</summary>' +
      '<ul>' +
        '<li><strong>蒐集者：</strong>複利行動家 陳證安。</li>' +
        '<li><strong>蒐集項目：</strong>你填寫的 email、填寫時間、使用的工具名稱與頁面網址。</li>' +
        '<li><strong>使用目的：</strong>了解工具使用者、日後可能提供更新資訊。不會販售或提供給第三方。</li>' +
        '<li><strong>利用期間、地區與方式：</strong>自你填寫之日起保存 3 年，期滿刪除；存放在蒐集者的 Google 雲端硬碟試算表，只由蒐集者本人查閱。</li>' +
        '<li><strong>你的權利：</strong>你可以要求查詢、閱覽、製給複製本、補充或更正、停止蒐集處理利用或刪除你的 email。來信 <a href="mailto:gogobrian888@gmail.com">gogobrian888@gmail.com</a> 即可，確認後會處理。</li>' +
        '<li><strong>不提供的影響：</strong>你可以不填 email，仍可免費看到摘要結果；填寫後不會寄任何東西給你。</li>' +
      '</ul>' +
    '</details>';

  function buildGate(mount) {
    var tool = mount.getAttribute("data-tool") || document.title;
    var uid = "eg-" + Math.random().toString(36).slice(2, 8);
    var box = document.createElement("section");
    box.className = "eg-card";
    box.setAttribute("aria-labelledby", uid + "-title");
    box.innerHTML =
      '<p class="eg-kicker">完整結果</p>' +
      '<h2 id="' + uid + '-title">填 email，免費解鎖完整結果</h2>' +
      '<p class="eg-lead" data-eg-lead></p>' +
      '<form class="eg-form" novalidate>' +
        '<div class="eg-row">' +
          '<label class="eg-label" for="' + uid + '-email">Email</label>' +
          '<input class="eg-input" id="' + uid + '-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" required aria-describedby="' + uid + '-msg" />' +
          '<button class="eg-btn" type="submit">解鎖完整結果</button>' +
        '</div>' +
        '<label class="eg-consent"><input type="checkbox" name="consent" required /> <span>我已閱讀並同意下方的個人資料蒐集說明，同意提供 email。</span></label>' +
        '<p class="eg-msg" id="' + uid + '-msg" role="alert" aria-live="polite"></p>' +
      '</form>' +
      NOTICE_HTML +
      '<p class="eg-foot">填寫後不會寄信給你，也不會訂閱任何電子報。</p>';
    var lead = mount.getAttribute("data-lead");
    box.querySelector("[data-eg-lead]").textContent = lead || "上面是摘要結果。填寫 email 並勾選同意，就能看到完整的說明、圖表與對照。";
    mount.appendChild(box);

    var form = box.querySelector("form");
    var emailInput = box.querySelector(".eg-input");
    var consent = box.querySelector('input[name="consent"]');
    var msg = box.querySelector(".eg-msg");
    var btn = box.querySelector(".eg-btn");

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = (emailInput.value || "").trim();
      msg.textContent = "";
      emailInput.removeAttribute("aria-invalid");
      if (!email) { msg.textContent = "請填寫 email。"; emailInput.setAttribute("aria-invalid", "true"); emailInput.focus(); return; }
      if (email.length > 254 || !EMAIL_RE.test(email)) { msg.textContent = "email 格式看起來不對，請再確認一次，例如 name@example.com。"; emailInput.setAttribute("aria-invalid", "true"); emailInput.focus(); return; }
      if (!consent.checked) { msg.textContent = "請先勾選同意個人資料蒐集說明。"; consent.focus(); return; }

      btn.disabled = true;
      btn.textContent = "解鎖中…";
      var payload = {
        timestamp: new Date().toISOString(),
        email: email,
        tool: tool,
        page: location.origin + location.pathname,
        consent: true,
        consent_version: "2027-01-02"
      };
      // 不論送出成功或失敗都解鎖
      sendOrQueue(payload).then(function (ok) {
        lsSet(STORAGE_KEY, JSON.stringify({ at: payload.timestamp, tool: tool }));
        unlockAll(true);
        track("email_gate_unlock", { tool_name: tool, stored: ok ? "sent" : "queued" });
      });
    });
    track("email_gate_view", { tool_name: tool });
    return box;
  }

  function lockedEls() {
    return Array.prototype.slice.call(document.querySelectorAll("[data-gate-locked]"));
  }

  function unlockAll(scroll) {
    document.documentElement.classList.remove("eg-locked");
    lockedEls().forEach(function (el) {
      el.classList.remove("eg-is-locked");
      el.removeAttribute("aria-hidden");
    });
    document.querySelectorAll("[data-email-gate]").forEach(function (mount) {
      mount.innerHTML = "";
      var done = document.createElement("p");
      done.className = "eg-unlocked";
      done.setAttribute("role", "status");
      done.textContent = "完整結果已解鎖。";
      mount.appendChild(done);
    });
    if (scroll) {
      var first = lockedEls()[0];
      if (first && first.scrollIntoView) first.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function init() {
    var mounts = document.querySelectorAll("[data-email-gate]");
    if (!mounts.length) return;
    if (isUnlocked()) { unlockAll(false); flushQueue(); return; }
    document.documentElement.classList.add("eg-locked");
    lockedEls().forEach(function (el) {
      el.classList.add("eg-is-locked");
      el.setAttribute("aria-hidden", "true");
    });
    Array.prototype.forEach.call(mounts, buildGate);
    flushQueue();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
