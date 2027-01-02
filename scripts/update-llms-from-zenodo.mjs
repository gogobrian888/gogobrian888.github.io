#!/usr/bin/env node
/**
 * Regenerate the research lists in llms.txt and llms-full.txt from the public Zenodo API.
 *
 * Source: https://zenodo.org/api/records?q=creators.orcid:"0009-0001-7776-8742"&all_versions=false
 * (latest version of each record; unauthenticated page size is limited to 25, so results are paged).
 *
 * Updates (idempotent, marker based):
 * - llms.txt: the count in the llms-full.txt link line, and the block between
 *   <!-- ORCID-AUTO-SYNC:START --> and <!-- ORCID-AUTO-SYNC:END -->
 * - llms.txt and llms-full.txt: a block between <!-- ZENODO-AUTO:START --> and <!-- ZENODO-AUTO:END -->
 *   listing every Zenodo record with title, Chinese title when the record has one, DOI, concept DOI,
 *   type, date, and the site archive page when it exists.
 * - llms.txt and llms-full.txt: a block between <!-- QA-PAGES:START --> and <!-- QA-PAGES:END -->
 *   listing the question-and-answer pages under /qa/ when that folder exists.
 * - sitemap.xml: adds /qa/ URLs that are missing.
 *
 * Usage: node scripts/update-llms-from-zenodo.mjs [--from-file saved.json]
 * Run it after scripts/sync-orcid.mjs and scripts/build-llms-full.mjs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ORCID = "0009-0001-7776-8742";
const SITE = "https://gogobrian888.github.io";
const AUTHOR = "Chen, Cheng-An";
const UA = "gogobrian888-llms-sync/1.0 (https://gogobrian888.github.io/)";
const PAGE_SIZE = 25;

const Z_START = "<!-- ZENODO-AUTO:START -->";
const Z_END = "<!-- ZENODO-AUTO:END -->";
const Q_START = "<!-- QA-PAGES:START -->";
const Q_END = "<!-- QA-PAGES:END -->";
const O_START = "<!-- ORCID-AUTO-SYNC:START -->";
const O_END = "<!-- ORCID-AUTO-SYNC:END -->";

const TYPE_ZH = {
  preprint: "預印本",
  workingpaper: "工作論文",
  report: "研究報告",
  conferencepaper: "會議論文",
  article: "期刊文章",
  deliverable: "研究報告",
  other: "論文",
};

function log(...a) {
  console.log("[update-llms-from-zenodo]", ...a);
}

function hasCJK(s) {
  return /[\u4e00-\u9fff]/.test(s || "");
}

function oneLine(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (res.ok) return res.json();
    if (attempt === 4) throw new Error(`Zenodo HTTP ${res.status} for ${url}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

async function fetchAllRecords() {
  const fileArg = process.argv.indexOf("--from-file");
  if (fileArg !== -1) {
    const data = JSON.parse(fs.readFileSync(process.argv[fileArg + 1], "utf8"));
    return Array.isArray(data) ? data : data.hits.hits;
  }
  const all = [];
  let total = Infinity;
  for (let page = 1; all.length < total; page++) {
    const q = encodeURIComponent(`creators.orcid:"${ORCID}"`);
    const url = `https://zenodo.org/api/records?q=${q}&all_versions=false&size=${PAGE_SIZE}&page=${page}&sort=newest`;
    const data = await fetchJson(url);
    total = data.hits.total;
    const hits = data.hits.hits || [];
    all.push(...hits);
    if (hits.length < PAGE_SIZE) break;
    await new Promise((r) => setTimeout(r, 1200));
  }
  const byId = new Map();
  for (const h of all) byId.set(String(h.id), h);
  if (byId.size !== total) log(`warning: Zenodo reports ${total} records, fetched ${byId.size} unique`);
  return [...byId.values()];
}

function typeLabel(m) {
  const rt = m.resource_type || {};
  const t = rt.type || "";
  if (t === "publication") return TYPE_ZH[rt.subtype] || "論文";
  return { dataset: "資料集", software: "軟體", presentation: "簡報", image: "圖表", poster: "海報" }[t] || rt.title || t;
}

function normalize(records) {
  const items = records.map((h) => {
    const m = h.metadata || {};
    const id = String(h.id);
    const title = oneLine(m.title);
    return {
      id,
      doi: h.doi || m.doi,
      conceptDoi: h.conceptdoi,
      title,
      date: m.publication_date || "",
      type: typeLabel(m),
      language: m.language || "",
      related: m.related_identifiers || [],
      zhTitle: "",
      archive: fs.existsSync(path.join(ROOT, "papers", id, "index.html")) ? `${SITE}/papers/${id}/` : "",
    };
  });
  const byDoi = new Map(items.map((x) => [x.doi, x]));
  for (const x of items) {
    if (hasCJK(x.title)) {
      x.zhTitle = x.title;
      continue;
    }
    // English record whose identical Chinese edition is a separate Zenodo record.
    for (const r of x.related) {
      if (r.relation !== "isIdenticalTo") continue;
      const other = byDoi.get(r.identifier);
      if (other && hasCJK(other.title)) x.zhTitle = other.title;
    }
  }
  // Chinese editions point back to their English record.
  for (const x of items) {
    if (!hasCJK(x.title)) continue;
    for (const r of x.related) {
      if (r.relation !== "isIdenticalTo") continue;
      const other = byDoi.get(r.identifier);
      if (other && !other.zhTitle) other.zhTitle = x.title;
    }
  }
  items.sort((a, b) => (b.date || "").localeCompare(a.date || "") || Number(b.id) - Number(a.id));
  return items;
}

function siteArchiveIds() {
  const dir = path.join(ROOT, "papers");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, "index.html")));
}

function qaPages() {
  const dir = path.join(ROOT, "qa");
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const n of fs.readdirSync(dir).sort()) {
    const f = path.join(dir, n, "index.html");
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, "utf8");
    const q = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || n;
    const doi = (html.match(/name="citation_doi" content="([^"]+)"/) || [])[1] || "";
    out.push({ slug: n, url: `${SITE}/qa/${n}/`, question: oneLine(q.replace(/<[^>]+>/g, "")), doi });
  }
  return out;
}

function zenodoBlock(items, archiveIds, qa) {
  const today = new Date().toISOString().slice(0, 10);
  const zh = items.filter((x) => x.zhTitle).length;
  const onSite = items.filter((x) => x.archive).length;
  const extra = archiveIds.filter((id) => !items.some((x) => x.id === id));
  const lines = [];
  lines.push(Z_START);
  lines.push(`## Zenodo 公開研究成果完整清單（自動更新）`);
  lines.push("");
  lines.push(`- 作者：陳證安（${AUTHOR}），ORCID https://orcid.org/${ORCID}`);
  lines.push(`- Zenodo 紀錄數（每個 concept DOI 取最新版本）：${items.length} 筆`);
  lines.push(`- 其中標題含中文，或另有中文版紀錄的：${zh} 筆`);
  lines.push(`- 本站已有典藏頁的 Zenodo 紀錄：${onSite} 筆；本站典藏頁總數：${archiveIds.length} 頁${extra.length ? `（其中 ${extra.length} 頁不是 Zenodo 紀錄：${extra.join("、")}）` : ""}`);
  if (qa.length) lines.push(`- 研究問答頁：${qa.length} 頁（見下方「研究問答」）`);
  lines.push(`- 資料來源：Zenodo 公開 API，依 ORCID ${ORCID} 查詢；本清單產生日期 ${today}`);
  lines.push("");
  items.forEach((x, i) => {
    const year = (x.date || "").slice(0, 4);
    let line = `${i + 1}. ${x.title}`;
    if (x.zhTitle && x.zhTitle !== x.title) line += `｜中文標題：${x.zhTitle}`;
    line += `。DOI https://doi.org/${x.doi}`;
    if (x.conceptDoi) line += `；概念 DOI https://doi.org/${x.conceptDoi}`;
    line += `。${AUTHOR} (${year}). ${x.type}${x.date ? `，${x.date}` : ""}.`;
    if (x.archive) line += ` 本站典藏頁：${x.archive}`;
    lines.push(line);
  });
  lines.push(Z_END);
  return lines.join("\n");
}

function qaBlock(qa) {
  if (!qa.length) return "";
  const lines = [Q_START, "## 研究問答（每個問題一頁，附 DOI 與數字出處）", ""];
  lines.push(`- [研究問答總覽](${SITE}/qa/)：${qa.length} 個研究問題與直接答案。`);
  for (const p of qa) lines.push(`- [${p.question}](${p.url})${p.doi ? `：DOI https://doi.org/${p.doi}` : ""}`);
  lines.push(Q_END);
  return lines.join("\n");
}

function upsertBlock(text, start, end, block, beforeHeading) {
  if (!block) return text;
  if (text.includes(start) && text.includes(end)) {
    return text.replace(new RegExp(`${escapeRe(start)}[\\s\\S]*?${escapeRe(end)}`), () => block);
  }
  if (beforeHeading && text.includes(beforeHeading)) {
    return text.replace(beforeHeading, () => `${block}\n\n${beforeHeading}`);
  }
  return `${text.trimEnd()}\n\n${block}\n`;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function orcidListBlock(items, archiveIds) {
  const lines = [O_START];
  for (const x of items) {
    const year = (x.date || "2026").slice(0, 4);
    const link = x.archive || `https://doi.org/${x.doi}`;
    let zh = "";
    if (x.zhTitle && x.zhTitle !== x.title) zh = `｜中文標題：${x.zhTitle}`;
    lines.push(`- [${x.title}](${link})${zh}：${AUTHOR} (${year}). Zenodo ${x.type}. DOI https://doi.org/${x.doi}`);
  }
  for (const id of archiveIds.filter((id) => !items.some((x) => x.id === id))) {
    lines.push(`- [本站典藏頁 ${id}](${SITE}/papers/${id}/)：非 Zenodo 紀錄的典藏頁，內容以該頁所載來源為準。`);
  }
  lines.push(O_END);
  return lines.join("\n");
}

function updateCountLine(text, items, archiveIds, qa) {
  const re = /(完整機器可讀索引 llms-full\.txt\]\([^)]*\)：收錄作者實體、關於我頁、[^\n]*?)(\d+)(\s*筆公開研究成果。)/;
  text = text.replace(/(筆公開研究成果。)(?:另有 \d+ 頁研究問答。)+/, "$1");
  const m = text.match(re);
  if (!m) return text;
  let line = `${m[1]}${items.length}${m[3]}`;
  const full = text.match(re)[0];
  let replacement = line;
  if (qa.length) replacement += `另有 ${qa.length} 頁研究問答。`;
  return text.replace(full, () => replacement);
}

function updateSitemap(qa) {
  const file = path.join(ROOT, "sitemap.xml");
  if (!fs.existsSync(file) || !qa.length) return 0;
  let xml = fs.readFileSync(file, "utf8");
  const today = new Date().toISOString().slice(0, 10);
  let added = 0;
  const urls = [`${SITE}/qa/`, ...qa.map((p) => p.url)];
  for (const u of urls) {
    if (xml.includes(`<loc>${u}</loc>`)) continue;
    const entry = `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
    xml = xml.replace("</urlset>", () => `${entry}</urlset>`);
    added++;
  }
  fs.writeFileSync(file, xml, "utf8");
  return added;
}

async function main() {
  const records = await fetchAllRecords();
  const items = normalize(records);
  const archiveIds = siteArchiveIds();
  const qa = qaPages();
  const zb = zenodoBlock(items, archiveIds, qa);
  const qb = qaBlock(qa);

  const llmsFile = path.join(ROOT, "llms.txt");
  let llms = fs.readFileSync(llmsFile, "utf8");
  if (llms.includes(O_START) && llms.includes(O_END)) {
    llms = llms.replace(new RegExp(`${escapeRe(O_START)}[\\s\\S]*?${escapeRe(O_END)}`), () => orcidListBlock(items, archiveIds));
  }
  llms = upsertBlock(llms, Z_START, Z_END, zb, "## 使用與引用限制");
  llms = upsertBlock(llms, Q_START, Q_END, qb, Z_START);
  llms = updateCountLine(llms, items, archiveIds, qa);
  fs.writeFileSync(llmsFile, llms, "utf8");

  const fullFile = path.join(ROOT, "llms-full.txt");
  let full = fs.readFileSync(fullFile, "utf8");
  full = upsertBlock(full, Z_START, Z_END, zb, "## 使用與引用限制");
  full = upsertBlock(full, Q_START, Q_END, qb, Z_START);
  fs.writeFileSync(fullFile, full, "utf8");

  const added = updateSitemap(qa);
  log(`Zenodo records: ${items.length}; with Chinese title: ${items.filter((x) => x.zhTitle).length}; on-site archive pages: ${archiveIds.length}; Q&A pages: ${qa.length}; sitemap URLs added: ${added}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
