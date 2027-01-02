#!/usr/bin/env node
/**
 * 官網改版 redesign-20270101：每日同步後整理新版版面並重算篇數。
 * - 專欄書櫃：把 sync-vocus 插在 VOCUS-NEW-CARDS 的舊式卡片改成對應分類書架上的書背，補進 LIB_ITEMS。
 * - 研究書櫃：若 sync-orcid 把 papers/index.html 重寫成舊式卡片列表，依原型原本的中文分類重建書櫃。
 * - Show：若 sync-youtube 寫入舊式 short-card，改成新版輪播卡；《AI 複利進行曲》維持「已上線」。
 * - 共用頁首頁尾：新產生或被重寫的內頁套用新版頁首頁尾。
 * - 篇數：總數與各分類數一律由頁面上的實際項目計算，不寫死。
 * 可單獨執行：node scripts/redesign-refresh.mjs
 */
import fs from "node:fs";
import { HIDDEN_ARTICLES, HIDDEN_REDIRECT_HTML, isHiddenArticle } from "./hidden-articles.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const LABELS = JSON.parse(fs.readFileSync(path.join(__dirname, "redesign-labels.json"), "utf8"));
const ARTICLE_CATS = ["理財與現金流", "心理覺察與決策", "AI 與職涯系統", "經典與身心美學"];
const PAPER_CATS = ["九玄法與決策模型", "AI 系統與隱私", "投資理財與資產配置", "經典文化與身心", "系統模擬與資料基準"];
const PALETTE = [["#1f3d50", "#f1ead9"], ["#7a5a36", "#f6efe0"], ["#2f4a3e", "#f1ead9"], ["#efe6d2", "#1a3547"],
  ["#6b3a3a", "#f6efe0"], ["#3b3a4a", "#f1ead9"], ["#b0863e", "#fffaf0"], ["#d9c9a6", "#1a3547"]];
const REDESIGN_PAGES = new Set(["index.html", "articles/index.html", "papers/index.html", "tools/index.html"]);
const ARTICLE_THUMB_ALIAS = { "jiu-xuan-fa-life-algorithm": "article-jiu-xuan-fa.png" };

let _thumbIndex = null;
function getThumbIndex() {
  if (_thumbIndex) return _thumbIndex;
  const dir = path.join(ROOT, "assets/thumbs");
  const files = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  const extToolByLabel = new Map();
  const extArticleByLabel = new Map();
  for (const f of files) {
    if (!f.endsWith(".svg")) continue;
    const svg = fs.readFileSync(path.join(dir, f), "utf8");
    const m = svg.match(/aria-label="([^"]+)"/);
    if (!m) continue;
    const label = unesc(m[1]).trim();
    if (f.startsWith("ext-")) extToolByLabel.set(label, f);
    else if (f.startsWith("article-ext-")) extArticleByLabel.set(label, f);
  }
  _thumbIndex = { files, extToolByLabel, extArticleByLabel };
  return _thumbIndex;
}

function thumbInfo(file) {
  if (!file) return null;
  const isSvg = file.endsWith(".svg");
  return { src: `/assets/thumbs/${file}`, width: isSvg ? 800 : 1280, height: isSvg ? 500 : 800 };
}

function resolveToolThumb(href, title) {
  const { files, extToolByLabel } = getThumbIndex();
  if (href.startsWith("/tools/")) {
    const slug = href.replace(/^\/tools\/|\/$/g, "");
    for (const cand of [`tool-${slug}.png`, `tool-${slug}.svg`]) {
      if (files.has(cand)) return thumbInfo(cand);
    }
    return null;
  }
  return thumbInfo(extToolByLabel.get(title));
}

function resolveArticleThumb(href, title) {
  const { files, extArticleByLabel } = getThumbIndex();
  if (href.startsWith("/articles/")) {
    const slug = href.replace(/^\/articles\/|\/$/g, "");
    for (const cand of [`article-${slug}.png`, `article-${slug}.svg`, ARTICLE_THUMB_ALIAS[slug]]) {
      if (cand && files.has(cand)) return thumbInfo(cand);
    }
    return null;
  }
  return thumbInfo(extArticleByLabel.get(title));
}

function applyHomeThumbs(h) {
  for (const kind of ["tools", "articles"]) {
    const s = h.indexOf(`<section class="shelf-sec" id="${kind}">`);
    if (s < 0) continue;
    const e = h.indexOf("</section>", s);
    if (e < 0) continue;
    const sec = h.slice(s, e);
    const updated = sec.replace(/<a class="card" href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (full, href, attrs, body) => {
      const title = text((body.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1]);
      const thumb = kind === "tools" ? resolveToolThumb(href, title) : resolveArticleThumb(href, title);
      if (!thumb) return full;
      const newBody = body.replace(
        /<div class="cover(?: has-thumb)?">([\s\S]*?)<\/div>(\s*<div class="card-body">)/,
        (m, inner, tail) => {
          const cat = text((inner.match(/<span class="cat">([\s\S]*?)<\/span>/) || [])[1]);
          const idx = text((inner.match(/<span class="idx(?: light)?">([\s\S]*?)<\/span>/) || [])[1]);
          return `<div class="cover has-thumb"><img src="${esc(thumb.src)}" alt="${esc(title)} 預覽縮圖" width="${thumb.width}" height="${thumb.height}" loading="lazy" decoding="async"><div class="cover-meta"><span class="cat">${esc(cat)}</span><span class="idx">${esc(idx)}</span></div></div>${tail}`;
        }
      );
      return `<a class="card" href="${href}"${attrs}>${newBody}</a>`;
    });
    h = h.slice(0, s) + updated + h.slice(e);
  }
  return h;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) => String(s ?? "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const text = (s) => unesc(String(s ?? "").replace(/<[^>]+>/g, "")).trim();
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
function write(p, s) {
  const full = path.join(ROOT, p);
  if (!fs.existsSync(full) || fs.readFileSync(full, "utf8") !== s) fs.writeFileSync(full, s, "utf8");
}
const log = (...a) => console.log("[redesign-refresh]", ...a);

function headerHtml(cur) {
  const items = [["/", "首頁"], ["/articles/", "專欄文章"], ["/papers/", "典藏研究"], ["/tools/", "AI 小工具"], ["/automation/", "自動化中心"], ["/guitar/", "吉他教學"], ["/#show", "Shorts"], ["/contact/", "合作邀約"]];
  const nav = items.map(([h, t]) => `<a href="${h}"${h === "/contact/" ? ' class="nav-cta"' : ""}${h === cur ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  return `<header class="site-head"><div class="wrap">\n    <a class="brand" href="/">複利行動家 陳證安</a>\n    <button class="menu-btn" type="button" aria-label="開啟選單" aria-expanded="false" aria-controls="nav">☰</button>\n    <nav class="nav" id="nav">${nav}</nav>\n  </div></header>`;
}
const FOOTER = `<footer class="site-foot"><div class="wrap">
    <div>
      <h2>有合作想法，歡迎來聊聊</h2>
      <p style="margin:0 0 14px;color:#c9d0d4">演講、教學、研究與內容合作，請來信。</p>
      <a class="mail" href="mailto:gogobrian888@gmail.com">gogobrian888@gmail.com</a>
      <div class="sign" style="color:#e9e1d0;margin-top:26px">複利行動家 陳證安</div>
    </div>
    <div class="links">
      <a href="https://vocus.cc/user/69d24dc5fd89780001a0ad01">方格子《AI 複利進行曲》</a>
      <a href="https://www.youtube.com/@%E4%B8%80%E8%B5%B7%E5%BD%88%E5%90%89%E4%BB%96">YouTube《一起彈吉他》</a>
      <a href="https://orcid.org/0009-0001-7776-8742">ORCID</a>
      <a href="https://github.com/gogobrian888">GitHub</a>
      <a href="/about/">關於我</a>
      <a href="/platforms/">我的所有平台</a>
      <a href="/automation/">自動化中心</a>
    </div>
    <div class="fine"><span>本站理財相關內容僅供教育與自我檢視參考，不構成投資、保險或稅務建議。</span><span>© 2027 複利行動家 陳證安 <span hidden aria-hidden="true" style="display:none">｜ <a href="/sitemap.xml">sitemap.xml</a> ｜ <a href="/llms.txt">llms.txt</a> ｜ <a href="/llms-full.txt">llms-full.txt</a></span></span></div>
  </div></footer>`;

function sectionOf(rel) {
  if (rel.startsWith("articles/")) return "/articles/";
  if (rel.startsWith("papers/")) return "/papers/";
  if (rel.startsWith("tools/")) return "/tools/";
  if (rel.startsWith("automation/")) return "/automation/";
  if (rel === "about/index.html") return "/about/";
  if (rel === "guitar/index.html") return "/guitar/";
  return null;
}

function applyChrome(rel) {
  if (REDESIGN_PAGES.has(rel) || rel.startsWith("private/")) return false;
  let t = read(rel);
  const before = t;
  const cur = sectionOf(rel);
  t = t.replace(/<header class="site-header">[\s\S]*?<\/header>/, () => headerHtml(cur));
  t = t.replace(/<div class="migrate-bar">[\s\S]*?<\/nav>\s*<\/div>/, () => headerHtml(cur));
  if (!t.includes('class="site-head"')) return false;
  if (/<footer class="site-footer">/.test(t)) t = t.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, () => FOOTER);
  t = t.replace(/<body([^>]*)>/, (m, attrs) => {
    if (/rd-chrome/.test(attrs)) return m;
    if (/class="/.test(attrs)) return `<body${attrs.replace(/class="/, 'class="rd-chrome ')}>`;
    return `<body class="rd-chrome"${attrs}>`;
  });
  if (!t.includes("/assets/redesign.css")) t = t.replace("</head>", '  <link rel="stylesheet" href="/assets/redesign.css" />\n</head>');
  if (!t.includes("/assets/redesign.js")) t = t.replace("</body>", '  <script src="/assets/redesign.js"></script>\n</body>');
  if (t !== before) { write(rel, t); return true; }
  return false;
}

function allIndexPages(dir = "") {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allIndexPages(rel));
    else if (e.name === "index.html") out.push(rel);
  }
  return out;
}

function spineCols(label) {
  const units = [...label].reduce((a, c) => a + (c.codePointAt(0) < 0x2e80 ? 0.55 : 1), 0);
  return Math.max(1, Math.ceil(units / 8.2 - 1e-9));
}
function bookHtml(i, label, full, group, kind) {
  const [bc, bt] = PALETTE[i % PALETTE.length];
  const cols = spineCols(label);
  const bw = 26 + cols * 19;
  const bh = 214 + (i * 11) % 22;
  const fs = cols === 1 ? 15 : 13.5;
  return `<button class="book" type="button" data-kind="${kind}" data-i="${i}" data-group="${esc(group)}" aria-pressed="false" style="--bc:${bc};--bt:${bt};--bw:${bw}px;--bh:${bh}px;--fs:${fs}px" aria-label="${esc(full)}" title="${esc(full)}"><span class="spine"><span>${esc(label)}</span></span></button>`;
}
function libItems(html) {
  const m = html.match(/window\.LIB_ITEMS=(\[.*?\]);<\/script>/s);
  return m ? JSON.parse(m[1]) : null;
}
function setLibItems(html, items) {
  return html.replace(/window\.LIB_ITEMS=\[.*?\];<\/script>/s, () => `window.LIB_ITEMS=${JSON.stringify(items)};</script>`);
}

function paperLabel(pid, title, desc) {
  if (/[\u4e00-\u9fff]/.test(title)) {
    let lab = title.replace(/\s*[（(][^）)]*[）)]\s*$/, "").replace(/_/g, "：").trim();
    if (lab.length > 16 && lab.includes("：")) lab = lab.split("：")[0];
    if (lab.length > 16) lab = lab.slice(0, 15) + "…";
    return lab;
  }
  if (LABELS[pid]) return LABELS[pid];
  const d = String(desc || "");
  if (/[\u4e00-\u9fff]/.test(d.slice(0, 40))) {
    const zh = d.match(/[\u4e00-\u9fff][^，。；：,.;:！？\n]*/);
    if (zh) {
      const s = zh[0].replace(/^(本文|本研究)/, "").trim();
      if (s.length >= 2) return s.length > 10 ? s.slice(0, 10) : s;
    }
  }
  const t = title.replace(/[:：].*$/, "").trim();
  return t.length > 22 ? t.slice(0, 21) + "…" : t;
}

function refreshArticles() {
  let h = read("articles/index.html");
  const originalItems = libItems(h);
  if (originalItems && originalItems.some((it) => isHiddenArticle(it))) {
    const mapping = new Map();
    const kept = [];
    for (const it of originalItems) {
      if (isHiddenArticle(it)) continue;
      mapping.set(Number(it.i), kept.length);
      kept.push({ ...it, i: kept.length });
    }
    h = h.replace(/<button class="book"[^>]*>[\s\S]*?<\/button>/g, (book) => {
      const m = book.match(/data-i="(\d+)"/);
      if (!m || !mapping.has(Number(m[1]))) return "";
      return book.replace(/data-i="\d+"/, 'data-i="' + mapping.get(Number(m[1])) + '"');
    });
    h = setLibItems(h, kept);
  }
  if (!h.includes('class="bookcase"')) { log("articles/index.html 不是書櫃版面，略過"); return null; }
  const items = libItems(h) || [];
  const known = new Set(items.map((it) => it.href));
  const marker = "<!-- VOCUS-NEW-CARDS -->";
  const at = h.indexOf(marker);
  const layoutAt = h.indexOf('<div class="lib-layout">', at);
  let pending = [];
  if (at >= 0 && layoutAt > at) {
    const zone = h.slice(at + marker.length, layoutAt);
    for (const m of zone.matchAll(/<a class="layer-card[^"]*" href="(\/articles\/[^"]+)"([^>]*)>([\s\S]*?)<\/a>/g)) {
      const cat = (m[2].match(/data-category="([^"]+)"/) || [])[1] || "";
      const body = m[3];
      pending.push({ href: m[1], cat: unesc(cat), title: text((body.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1]), desc: text((body.match(/<p>([\s\S]*?)<\/p>/) || [])[1]) });
    }
    if (/layer-card/.test(zone)) h = h.slice(0, at + marker.length) + "\n  " + h.slice(layoutAt);
  }
  let added = 0;
  for (const a of pending) {
    if (isHiddenArticle(a)) continue;
    if (known.has(a.href)) continue;
    const cat = ARTICLE_CATS.includes(a.cat) ? a.cat : "心理覺察與決策";
    const i = items.length;
    const shelfMark = `<!-- VOCUS-SHELF:${cat} -->`;
    const sm = h.indexOf(shelfMark);
    if (sm < 0) continue;
    const end = h.indexOf("</div>", sm);
    const label = a.title.length <= 22 ? a.title : a.title.slice(0, 21) + "…";
    h = h.slice(0, end) + bookHtml(i, label, a.title, cat, "articles") + h.slice(end);
    items.push({ title: a.title, cat, type: "專欄文章", desc: a.desc, href: a.href, cta: "閱讀文章", i });
    known.add(a.href);
    added++;
  }
  for (const it of items) {
    const thumb = resolveArticleThumb(it.href || "", it.title || "");
    if (thumb) it.thumb = thumb.src;
    else delete it.thumb;
  }
  h = setLibItems(h, items);
  const counts = {};
  for (const c of ARTICLE_CATS) counts[c] = 0;
  for (const m of h.matchAll(/<button class="book"[^>]*data-group="([^"]+)"/g)) counts[unesc(m[1])] = (counts[unesc(m[1])] || 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  h = h.replace(/(<span data-count-total="articles">)[^<]*/, `$1共 ${total} 篇`);
  h = h.replace(/(<button class="chip" type="button" data-filter="([^"]+)"[^>]*>[^<]*<span class="chip-cnt">)\d+/g, (m, pre, f) => pre + (f === "*" ? total : counts[unesc(f)] ?? 0));
  h = h.replace(/<div class="shelf" data-group="([^"]+)">(<div class="shelf-label">(?:(?!<\/div>).)*<span class="cnt">)\d+ 篇/gs, (m, g, pre) => `<div class="shelf" data-group="${g}">${pre}${counts[unesc(g)] ?? 0} 篇`);
  write("articles/index.html", h);
  if (added) log(`專欄書櫃新增 ${added} 本`);
  return { total, counts };
}

function papersFromOldIndex(h) {
  const out = [];
  for (const m of h.matchAll(/<article class="paper-card"(.*?)>([\s\S]*?)<\/article>/g)) {
    const attrs = m[1], body = m[2];
    const href = (body.match(/<h2><a href="([^"]+)"/) || [])[1];
    if (!href) continue;
    const pid = href.replace(/\/$/, "").split("/").pop();
    const doi = (body.match(/href="https:\/\/doi\.org\/([^"]+)"/) || [])[1] || "";
    out.push({ pid, href, cat: unesc((attrs.match(/data-category="([^"]+)"/) || [])[1] || ""), type: unesc((attrs.match(/data-type="([^"]+)"/) || [])[1] || ""),
      title: text((body.match(/<h2><a href="[^"]+">([\s\S]*?)<\/a>/) || [])[1]), desc: text((body.match(/<p>([\s\S]*?)<\/p>/) || [])[1]), doi, pub: pid.includes("ssrn") ? "SSRN" : "Zenodo" });
  }
  return out;
}

function rebuildPapers(oldHtml) {
  const papers = papersFromOldIndex(oldHtml);
  if (!papers.length) throw new Error("papers/index.html 舊版列表解析不到任何研究");
  const unknown = papers.filter((p) => !PAPER_CATS.includes(p.cat));
  if (unknown.length) log("研究分類不在原型分類內，暫列其他研究：", unknown.map((p) => `${p.pid}:${p.cat}`).join(", "));
  const cats = PAPER_CATS.concat(unknown.length ? ["其他研究"] : []);
  const catOf = (p) => (PAPER_CATS.includes(p.cat) ? p.cat : "其他研究");
  const headEnd = oldHtml.indexOf("</head>");
  let head = oldHtml.slice(0, headEnd);
  if (!head.includes("/assets/redesign.css")) head = head.replace('<link rel="stylesheet" href="/assets/site.css" />', '<link rel="stylesheet" href="/assets/site.css" />\n  <link rel="stylesheet" href="/assets/redesign.css" />');
  head += "</head>\n";
  const total = papers.length;
  const chips = `<button class="chip" type="button" data-filter="*" aria-pressed="true">全部<span class="chip-cnt">${total}</span></button>` +
    cats.map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}<span class="chip-cnt">${papers.filter((p) => catOf(p) === c).length}</span></button>`).join("");
  const shelves = [], items = [];
  let idx = 0, n = 0;
  for (const c of cats) {
    const group = papers.filter((p) => catOf(p) === c);
    if (!group.length) continue;
    n++;
    const books = group.map((p) => {
      const label = paperLabel(p.pid, p.title, p.desc);
      const b = bookHtml(idx, label, p.title, c, "papers");
      items.push({ title: p.title, label, cat: c, series: c, type: p.type, topic: p.cat, desc: p.desc, href: p.href, doi: p.doi ? `https://doi.org/${p.doi}` : "", pub: p.pub, cta: "閱讀典藏頁", i: idx });
      idx++;
      return b;
    }).join("");
    shelves.push(`<div class="shelf" data-group="${esc(c)}"><div class="shelf-label"><span>${String(n).padStart(2, "0")}</span><span>${esc(c)}</span><span class="cnt">${group.length} 筆</span></div>\n<div class="books">${books}</div><div class="ledge"></div></div>`);
  }
  return `${head}<body class="rd">
  <a class="skip" href="#main">跳至主要內容</a>
  ${headerHtml("/papers/")}
  <main id="main">
<section class="page-hero"><div class="hero-wm" aria-hidden="true">研</div><div class="wrap"><div class="hero-copy">
  <div class="kicker"><span>LIBRARY · 研究書櫃</span><span class="no"><span data-count-total="papers">共 ${total} 筆</span></span></div>
  <h1>典藏研究</h1><p>Zenodo 與 SSRN 公開研究依主題分層上架；抽出一冊，就能看到摘要、類型與 DOI，再進入典藏頁。</p>
</div></div></section>
<div class="wrap">
  <div class="lib-tabs" role="group" aria-label="主題篩選">${chips}</div>
  <div class="lib-layout">
    <div class="bookcase">${shelves.join("")}</div>
    <aside class="reader" id="reader" aria-live="polite"></aside>
  </div>
</div>
<script>window.LIB_KIND="papers";window.LIB_ITEMS=${JSON.stringify(items)};</script>
  </main>
  ${FOOTER}
  <script src="/assets/site.js"></script>
  <script src="/assets/redesign.js"></script>
</body>
</html>
`;
}

function refreshPapers() {
  let h = read("papers/index.html");
  if (!h.includes('class="bookcase"') && h.includes('class="paper-card"')) {
    h = rebuildPapers(h);
    log("研究書櫃已由舊式列表重建");
  }
  if (!h.includes('class="bookcase"')) { log("papers/index.html 不是書櫃版面，略過"); return null; }
  const counts = {};
  for (const m of h.matchAll(/<button class="book"[^>]*data-group="([^"]+)"/g)) counts[unesc(m[1])] = (counts[unesc(m[1])] || 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  h = h.replace(/(<span data-count-total="papers">)[^<]*/, `$1共 ${total} 筆`);
  h = h.replace(/(<button class="chip" type="button" data-filter="([^"]+)"[^>]*>[^<]*<span class="chip-cnt">)\d+/g, (m, pre, f) => pre + (f === "*" ? total : counts[unesc(f)] ?? 0));
  h = h.replace(/<div class="shelf" data-group="([^"]+)">(<div class="shelf-label">(?:(?!<\/div>).)*<span class="cnt">)\d+ 筆/gs, (m, g, pre) => `<div class="shelf" data-group="${g}">${pre}${counts[unesc(g)] ?? 0} 筆`);
  write("papers/index.html", h);
  return { total, counts };
}

function refreshTools() {
  let h = read("tools/index.html");
  const groups = [...h.matchAll(/<section class="wall-group">[\s\S]*?<\/section>/g)];
  const counts = groups.map((g) => (g[0].match(/<a class="tool[ "]/g) || []).length);
  const total = counts.reduce((a, b) => a + b, 0);
  let k = 0;
  h = h.replace(/(<section class="wall-group">[\s\S]*?<span class="cnt">)\d+( 套)/g, (m, pre, suf) => pre + counts[k++] + suf);
  h = h.replace(/(<span data-count-total="tools">)[^<]*/, `$1共 ${total} 套`);
  write("tools/index.html", h);
  return { total };
}

function shortCard(url, thumb, title, date, tag) {
  const id = url.replace(/\/$/, "").split("/").pop();
  return `        <a class="card short" href="${esc(url)}" target="_blank" rel="noopener" aria-label="前往 YouTube 觀看《${esc(title)}》">
          <div class="cover short-cover"><img src="${esc(thumb)}" alt="${esc(title)} — ${esc(tag)} YouTube Shorts" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg'"><span class="play" aria-hidden="true">▶</span></div>
          <div class="card-body"><div class="tags"><span class="tag">《${esc(tag)}》</span></div>
          <h3>${esc(title)}</h3><p>${esc(date)} · Shorts</p><span class="go">前往觀看 →</span></div></a>`;
}
function convertShortBlock(h, name, tag) {
  const s = `<!-- ${name}:START -->`, e = `<!-- ${name}:END -->`;
  const a = h.indexOf(s), b = h.indexOf(e);
  if (a < 0 || b < 0) return h;
  const blk = h.slice(a + s.length, b);
  if (!blk.includes('class="short-card"')) return h;
  const cards = [];
  for (const m of blk.matchAll(/<a class="short-card" href="([^"]+)"[\s\S]*?<img src="([^"]+)"[\s\S]*?<h3 class="short-title">([\s\S]*?)<\/h3>[\s\S]*?<span class="short-date">([\s\S]*?)<\/span>/g)) {
    cards.push(shortCard(unesc(m[1]), unesc(m[2]), text(m[3]), text(m[4]), tag));
  }
  if (!cards.length) return h;
  return h.slice(0, a + s.length) + "\n" + cards.join("\n") + "\n        " + h.slice(b);
}
// 首頁區塊順序（Brian 2027-01-01 定）：AI 小工具 → 專欄文章 → 典藏研究 → Show；索引列同順序，編號跟著排。
const HOME_ORDER = [["tools", "AI 小工具"], ["articles", "專欄文章"], ["papers", "典藏研究"], ["show", "Shorts"]];
function enforceHomeOrder(h) {
  const secs = {};
  const spans = [];
  for (const [k] of HOME_ORDER) {
    const s = h.indexOf(`<section class="shelf-sec" id="${k}">`);
    if (s < 0) return h;
    const e = h.indexOf("</section>", s) + "</section>".length;
    secs[k] = h.slice(s, e);
    spans.push([s, e]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const first = spans[0][0], last = spans[spans.length - 1][1];
  const between = h.slice(first, last);
  const currentOrder = [...HOME_ORDER].map(([k]) => k).sort((a, b) => h.indexOf(`<section class="shelf-sec" id="${a}">`) - h.indexOf(`<section class="shelf-sec" id="${b}">`));
  const expected = currentOrder.map((k) => secs[k]).join("\n");
  if (between.trim() === expected.trim()) h = h.slice(0, first) + HOME_ORDER.map(([k]) => secs[k]).join("\n") + h.slice(last);
  HOME_ORDER.forEach(([k, label], i) => {
    h = h.replace(new RegExp(`<div class="lbl">\\d\\d / ${label}</div>`), `<div class="lbl">${String(i + 1).padStart(2, "0")} / ${label}</div>`);
  });
  const a = h.indexOf('<nav class="index-strip"');
  const b = a < 0 ? -1 : h.indexOf("</nav>", a);
  if (a >= 0 && b > a) {
    const links = {};
    for (const m of h.slice(a, b).matchAll(/<a href="#(\w+)"><span class="n">\d\d<\/span>([\s\S]*?)<\/a>/g)) links[m[1]] = m[2];
    if (HOME_ORDER.every(([k]) => links[k] !== undefined)) {
      const strip = '<nav class="index-strip" aria-label="內容索引"><div class="wrap">\n' + HOME_ORDER.map(([k], i) => `  <a href="#${k}"><span class="n">${String(i + 1).padStart(2, "0")}</span>${links[k]}</a>`).join("\n") + "\n</div>";
      h = h.slice(0, a) + strip + h.slice(b);
    }
  }
  return h;
}

function refreshHome(articles, papers, tools) {
  let h = read("index.html");
  h = enforceHomeOrder(h);
  let removedHidden = false;
  for (const slug of HIDDEN_ARTICLES) {
    const prefix = '<a class="card" href="/articles/' + slug + '/">';
    let start = h.indexOf(prefix);
    while (start >= 0) {
      const end = h.indexOf("</a>", start);
      if (end < 0) break;
      h = h.slice(0, start) + h.slice(end + 4);
      removedHidden = true;
      start = h.indexOf(prefix);
    }
  }
  if (removedHidden) {
    const start = h.indexOf('id="c-articles"');
    const end = start < 0 ? -1 : h.indexOf("</section>", start);
    if (start >= 0 && end > start) {
      let n = 0;
      const section = h.slice(start, end).replace(/(<span class="idx(?: light)?">)\d+(<\/span>)/g,
        (m, pre, post) => pre + String(++n).padStart(2, "0") + post);
      h = h.slice(0, start) + section + h.slice(end);
    }
  }
  h = applyHomeThumbs(h);
  h = convertShortBlock(h, "YT-SHORTS-GUITAR-GRID", "一起彈吉他");
  h = convertShortBlock(h, "YT-SHORTS-AI-GRID", "AI 複利進行曲");
  const block = (name) => { const a = h.indexOf(`<!-- ${name}:START -->`), b = h.indexOf(`<!-- ${name}:END -->`); return a < 0 || b < 0 ? "" : h.slice(a, b); };
  const show = (block("YT-SHORTS-GUITAR-GRID").match(/<a class="card short"/g) || []).length + (block("YT-SHORTS-AI-GRID").match(/<a class="card short"/g) || []).length;
  const set = (key, val) => { h = h.replace(new RegExp(`(<span class="total" data-count="${key}">)[^<]*`), `$1${val}`); };
  if (articles) set("articles", `${articles.total} 篇`);
  if (papers) set("papers", `${papers.total} 筆`);
  if (tools) set("tools", `${tools.total} 套`);
  set("show", `${show} 則`);
  const strip = [["#articles", articles && `${articles.total} 篇`], ["#papers", papers && `${papers.total} 筆`], ["#tools", tools && `${tools.total} 套`], ["#show", `${show} 則`]];
  for (const [href, val] of strip) {
    if (!val) continue;
    h = h.replace(new RegExp(`(<a href="${href}"><span class="n">\\d+</span><span class="t">[^<]*</span><span class="c">)[^<]*`), `$1${val}`);
  }
  write("index.html", h);
  return { show };
}

/** 書背補上 data-href（點書直接開頁）與 title（完整標題）。 */
function attachBookLinks(page) {
  let h = read(page);
  const items = libItems(h);
  if (!items) return;
  const by = new Map(items.map((it) => [Number(it.i), it]));
  h = h.replace(/<button class="book"[^>]*>/g, (tag) => {
    const m = tag.match(/data-i="(\d+)"/);
    const it = m && by.get(Number(m[1]));
    if (!it) return tag;
    let t = tag;
    if (!/\stitle="/.test(t)) t = t.slice(0, -1) + ` title="${esc(it.title)}">`;
    if (!/\sdata-href="/.test(t)) t = t.slice(0, -1) + ` data-href="${esc(it.href)}">`;
    return t;
  });
  write(page, h);
}

/** 全站文字規則：拿掉頁首方塊標誌、Show 改 Shorts、移除頁尾免責的簡化假設句。 */
function enforceTextRules() {
  for (const rel of allIndexPages()) {
    let t = read(rel);
    const o = t;
    t = t.replace(/<span class="mark">複<\/span>/g, "");
    t = t.replace(/(href="\/?#show"[^>]*>)Show</g, "$1Shorts<");
    t = t.replace(/<span class="t">Show<\/span>/g, '<span class="t">Shorts</span>');
    t = t.replace(/(<div class="lbl">\d\d \/ )Show(<\/div><h2>)Show</g, "$1Shorts$2Shorts<");
    t = t.replace(/建立在簡化假設之上，/g, "");
    t = t.replace(/看工具牆 →/g, "更多小工具 →");
    if (t !== o) write(rel, t);
  }
}

export function refreshRedesign() {
  for (const slug of HIDDEN_ARTICLES) {
    fs.mkdirSync(path.join(ROOT, "articles", slug), { recursive: true });
    write("articles/" + slug + "/index.html", HIDDEN_REDIRECT_HTML);
  }
  let chrome = 0;
  for (const rel of allIndexPages()) if (applyChrome(rel)) chrome++;
  const articles = refreshArticles();
  const papers = refreshPapers();
  const tools = refreshTools();
  const show = refreshHome(articles, papers, tools);
  attachBookLinks("articles/index.html");
  attachBookLinks("papers/index.html");
  enforceTextRules();
  log(`頁首頁尾更新 ${chrome} 頁；專欄 ${articles?.total ?? "-"} 篇 ${JSON.stringify(articles?.counts ?? {})}；研究 ${papers?.total ?? "-"} 筆 ${JSON.stringify(papers?.counts ?? {})}；工具 ${tools?.total ?? "-"} 套；Show ${show.show} 則`);
  return { articles, papers, tools, show };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) refreshRedesign();
