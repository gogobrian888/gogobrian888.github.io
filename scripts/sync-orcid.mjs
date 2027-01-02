#!/usr/bin/env node
/**
 * Daily ORCID preprint sync for 複利行動家 陳證安
 * ORCID: 0009-0001-7776-8742
 *
 * Generates:
 * - /papers/index.html
 * - /papers/<zenodo-id>/index.html
 * - llms.txt ORCID block
 * - sitemap.xml
 * - homepage Person JSON-LD
 * - platforms/index.html Zenodo paper count (same definition as llms.txt)
 *
 * Only ORCID/Zenodo preprints are published, plus the named 九玄經 pin if needed.
 * Sort order is fixed: #1 九玄法 flagship, #2 九玄經, then remaining preprints.
 */

import fs from "node:fs";
import { HIDDEN_ARTICLES } from "./hidden-articles.mjs";
import { refreshRedesign } from "./redesign-refresh.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ORCID = "0009-0001-7776-8742";
const SITE = "https://gogobrian888.github.io";
const AUTHOR_DISPLAY = "複利行動家 陳證安";
const AUTHOR_SCHOLAR = "Chen, Cheng-An";
const GA_ID = "G-6TL5PXCXC7";
const OG_IMAGE = `${SITE}/assets/og-cover.jpg`;
const FLAGSHIP_CONCEPT_DOI = "10.5281/zenodo.25188906";
const FLAGSHIP_VERSION_DOI = "10.5281/zenodo.25188907";
const USER_AGENT = "gogobrian888-orcid-sync/1.0 (https://gogobrian888.github.io/)";

const CATEGORIES = [
  "投資理財與資產配置",
  "九玄法與決策模型",
  "經典文化與身心",
  "AI 系統與隱私",
  "系統模擬與資料基準",
];

function log(...args) {
  console.log("[sync-orcid]", ...args);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function decodeEntities(value) {
  const named = {
    nbsp: " ",
    mdash: "—",
    ndash: "–",
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    pi: "π",
    gamma: "γ",
    lambda: "λ",
    alpha: "α",
    beta: "β",
    Delta: "Δ",
    delta: "δ",
    rarr: "→",
    larr: "←",
    harr: "↔",
    times: "×",
    minus: "−",
    plusmn: "±",
    asymp: "≈",
    le: "≤",
    ge: "≥",
    ne: "≠",
    infin: "∞",
    hellip: "…",
    middot: "·",
    isin: "∈",
    cap: "∩",
    cup: "∪",
    bull: "•",
    deg: "°",
    sup2: "²",
    sup3: "³",
    rho: "ρ",
    sigma: "σ",
    mu: "μ",
    tau: "τ",
    omega: "ω",
    Omega: "Ω",
    part: "∂",
    radic: "√",
    prop: "∝",
  };
  let current = String(value ?? "");
  for (let i = 0; i < 3; i += 1) {
    const next = current
      .replace(/&([a-zA-Z0-9]+);/g, (all, name) => named[name] ?? all)
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
    if (next === current) break;
    current = next;
  }
  return current;
}

function stripHtml(value) {
  return decodeEntities(String(value ?? "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function cleanPaperMetaDescription(raw, fallback) {
  let text = stripHtml(raw || "");
  text = text
    .replace(/^(中文摘要|摘要)\s*[（(]?\s*Abstract\s*[)）]?\s*[:：]?\s*/i, "")
    .replace(/^(中文摘要|摘要)\s*[:：]\s*/i, "")
    .replace(/^English Abstract\s*[:：]?\s*/i, "")
    .replace(/^【(?:研究架構|研究性質揭露|研究動機|摘要)】\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) text = fallback;
  const hasCjk = /[\u4e00-\u9fff]/.test(text);
  const maxLen = hasCjk ? 120 : 155;
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen);
  const punctIdx = Math.max(
    slice.lastIndexOf("。"),
    slice.lastIndexOf("；"),
    slice.lastIndexOf(". "),
    slice.lastIndexOf("，"),
    slice.lastIndexOf(", ")
  );
  if (punctIdx >= Math.floor(maxLen * 0.55)) {
    const head = slice.slice(0, punctIdx + (slice[punctIdx] === "。" ? 1 : 0)).trim();
    return head.endsWith("。") ? head : `${head}…`;
  }
  const spaceIdx = !hasCjk ? slice.lastIndexOf(" ") : -1;
  const cut = spaceIdx >= Math.floor(maxLen * 0.6) ? slice.slice(0, spaceIdx) : slice;
  return `${cut.trim()}…`;
}

function formatPaperSeoTitle(rawTitle) {
  const clean = stripHtml(rawTitle || "").replace(/_/g, " ");
  const hasCjk = /[\u4e00-\u9fff]/.test(clean);
  const maxLen = hasCjk ? 34 : 56;
  let shortTitle = clean;
  if (clean.length > maxLen) {
    const slice = clean.slice(0, maxLen);
    if (hasCjk) {
      const cutIdx = Math.max(slice.lastIndexOf("："), slice.lastIndexOf(":"), slice.lastIndexOf("、"), slice.lastIndexOf("，"));
      shortTitle = (cutIdx >= 18 ? slice.slice(0, cutIdx) : slice).trim() + "…";
    } else {
      const spaceIdx = slice.lastIndexOf(" ");
      shortTitle = (spaceIdx >= 30 ? slice.slice(0, spaceIdx) : slice).trim() + "…";
    }
  }
  return `${shortTitle}｜研究發表典藏｜${AUTHOR_DISPLAY}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, accept = "application/json") {
  const res = await fetch(url, {
    headers: {
      Accept: accept,
      "User-Agent": USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`${url} -> ${res.status}`);
  }
  return res.json();
}

async function fetchJsonSafe(url, accept) {
  try {
    return await fetchJson(url, accept);
  } catch (err) {
    log("fallback:", err.message);
    return null;
  }
}

function doiList(externalIds) {
  return (externalIds?.["external-id"] || []).filter((item) => item["external-id-type"] === "doi");
}

const WORK_TYPES = [
  "論文與預印本",
  "研究簡報與海報",
  "公開資料集",
  "開源研究工具",
];

function zenodoIdFromDoi(doi) {
  const match = String(doi || "").match(/zenodo\.(\d+)/i);
  return match ? match[1] : null;
}

function slugFromDoi(doi) {
  const z = zenodoIdFromDoi(doi);
  if (z) return z;
  const ssrn = String(doi || "").match(/ssrn\.(\d+)/i);
  if (ssrn) return `ssrn-${ssrn[1]}`;
  return String(doi || "")
    .replace(/^https?:\/\/doi\.org\//i, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function publisherFromDoi(doi) {
  const lower = String(doi || "").toLowerCase();
  if (lower.includes("zenodo.")) return "Zenodo";
  if (lower.includes("ssrn.")) return "SSRN";
  return "ORCID";
}

function classifyWorkType(orcidType, zenodoType) {
  const o = String(orcidType || "").toLowerCase();
  const z = `${zenodoType?.type || ""} ${zenodoType?.subtype || ""} ${zenodoType?.title || ""}`.toLowerCase();
  const combined = `${o} ${z}`;
  if (/software/.test(combined)) {
    return { group: "開源研究工具", badge: "Software", schemaType: "SoftwareSourceCode", bibType: "software" };
  }
  if (/data-set|dataset/.test(combined)) {
    return { group: "公開資料集", badge: "Dataset", schemaType: "Dataset", bibType: "dataset" };
  }
  if (/poster/.test(combined)) {
    return { group: "研究簡報與海報", badge: "Poster", schemaType: "CreativeWork", bibType: "misc" };
  }
  if (/presentation/.test(combined)) {
    return { group: "研究簡報與海報", badge: "Presentation", schemaType: "PresentationDigitalDocument", bibType: "misc" };
  }
  if (/working-paper|working paper/.test(combined)) {
    return { group: "論文與預印本", badge: "Working Paper", schemaType: "ScholarlyArticle", bibType: "article" };
  }
  return { group: "論文與預印本", badge: "Preprint", schemaType: "ScholarlyArticle", bibType: "article" };
}

function categorize(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (/zero-trust|de-identification|privacy|隱私|去識別|multilingual llm|cross-lingual legal|prompt constraint|lexical drift|local ai|vram|on-premises|dual-machine|do ai systems dream|sleep-like replay|ai-dream-replay|bilingual cognitive routing|bcrp|雙語認知路由|edge llm/.test(text)) {
    return "AI 系統與隱私";
  }
  if (/九玄|jiu-xuan|jxf-|關注點分離|多系統傳統決策架構|非對稱全息共振|洛書九宮全息|單向門 vs\. 雙向門|從練心到煉心|三軸優化微積分|音樂 bpm 聽覺調頻/.test(text)) {
    return "九玄法與決策模型";
  }
  if (/etf|0050|0056|portfolio|dollar-cost|take-profit|定期定額|再平衡|扣款日|出場|資產|投資|報酬|decumulation|現金流|lucky day|fire 實戰|微 fire|coast fire|財務自由|personal finance actuarial|longevity|mortgage/.test(text)) {
    return "投資理財與資產配置";
  }
  if (/visual chart deception|statistical fallacies|simpson|base-rate|sequential peeking|電動車充電站|充電樁|超時佔位費|離散事件模擬|ev dc fast-charging|tandem production line|kingman|conwip|mechanism design|goodhart|creator economy|algorithmic traffic|computational musicology|guitar biomechanics/.test(text)) {
    return "系統模擬與資料基準";
  }
  return "經典文化與身心";
}

function isFlagship(paper) {
  return (
    paper.conceptDoi === FLAGSHIP_CONCEPT_DOI ||
    paper.doi === FLAGSHIP_VERSION_DOI ||
    paper.doi === FLAGSHIP_CONCEPT_DOI ||
    /Formalizing the Jiu-Xuan-Fa Framework/i.test(paper.title)
  );
}

function isJiuxuanjing(paper) {
  return /九玄經/.test(paper.title || "");
}

function pinRank(paper) {
  if (isFlagship(paper)) return 0;
  if (isJiuxuanjing(paper)) return 1;
  return 2;
}

function formatDate(paper) {
  if (paper.publicationDate) return paper.publicationDate;
  const year = paper.year || "2026";
  const month = String(paper.month || "01").padStart(2, "0");
  const day = String(paper.day || "01").padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function scholarDate(iso) {
  return String(iso || "").replaceAll("-", "/");
}

function apaCitation(paper) {
  const year = (paper.publicationDate || paper.year || "2026").slice(0, 4);
  const pub = paper.publisher || "Zenodo";
  return `${AUTHOR_SCHOLAR} (${year}). ${paper.title}. ${pub}. https://doi.org/${paper.doi}`;
}

function bibtexCitation(paper) {
  const year = (paper.publicationDate || paper.year || "2026").slice(0, 4);
  const key = `chen${year}${String(paper.zenodoId).replace(/[^a-zA-Z0-9]/g, "")}`;
  const title = paper.title.replaceAll("{", "\\{").replaceAll("}", "\\}");
  const bibType = paper.bibType || "article";
  const pub = paper.publisher || "Zenodo";
  return `@${bibType}{${key},
  title={${title}},
  author={${AUTHOR_SCHOLAR}},
  year={${year}},
  publisher={${pub}},
  doi={${paper.doi}},
  url={https://doi.org/${paper.doi}}
}`;
}

function chrome(current) {
  const item = (href, label, key) =>
    `<a href="${href}"${current === key ? ' aria-current="page"' : ""}>${label}</a>`;
  return `
  <a class="skip" href="#main">跳至主要內容</a>
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="/">
        <strong>複利行動家 陳證安</strong>
      </a>
      <nav class="site-nav" id="site-nav">
        ${item("/", "首頁", "home")}
        ${item("/tools/", "AI 實用工具", "tools")}
        ${item("/automation/", "自動化中心", "automation")}
        ${item("/articles/", "專欄文章", "articles")}
        ${item("/papers/", "研究發表", "papers")}
        ${item("/about/", "關於我", "about")}
        ${item("/contact/", "合作邀約", "contact")}
      </nav>
    </div>
  </header>`;
}

function footer() {
  return `
  <footer class="site-footer">
    <div class="site-footer-inner footer-clean">
      <div>© 2027 ${AUTHOR_DISPLAY} <span hidden aria-hidden="true" style="display:none">｜ <a href="/sitemap.xml">sitemap.xml</a> ｜ <a href="/llms.txt">llms.txt</a> ｜ <a href="/llms-full.txt">llms-full.txt</a></span></div>
      <div class="footer-links">
        <a href="/about/">關於我</a>
        <a href="/platforms/">我的所有平台</a>
        <a href="/contact/">合作邀約</a>
        <a href="https://orcid.org/0009-0001-7776-8742" target="_blank" rel="noopener">ORCID</a>
      </div>
    </div>
  </footer>
  <script src="/assets/site.js"></script>`;
}

function headCommon({ title, description, canonical, extra = "" }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', '${GA_ID}');
</script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="author" content="${escapeHtml(AUTHOR_DISPLAY)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:image" content="${OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${OG_IMAGE}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/site.css" />
  ${extra}
</head>`;
}

async function resolveZenodo(dois) {
  const ids = [...new Set(dois.map(zenodoIdFromDoi).filter(Boolean))].sort(
    (a, b) => Number(b) - Number(a)
  );
  for (const id of ids) {
    let rec = await fetchJsonSafe(`https://zenodo.org/api/records/${id}`);
    if (!rec) {
      await sleep(700);
      rec = await fetchJsonSafe(`https://zenodo.org/api/records/${id}`);
    }
    if (rec) return rec;
  }
  return null;
}

async function collectWorks() {
  const data = await fetchJson(`https://pub.orcid.org/v3.0/${ORCID}/works`);
  const groups = data.group || [];
  const included = [];
  const excluded = [];

  for (const group of groups) {
    const summaries = group["work-summary"] || [];
    const primary = summaries[0];
    if (!primary) continue;

    const title = primary.title?.title?.value || "Untitled Work";
    const orcidType = primary.type || summaries.find((s) => s.type)?.type || "";
    const putCode = primary["put-code"];
    const year = primary["publication-date"]?.year?.value || "";
    const month = primary["publication-date"]?.month?.value || "";
    const day = primary["publication-date"]?.day?.value || "";

    const dois = new Set();
    for (const summary of summaries) {
      for (const item of doiList(summary["external-ids"])) {
        if (item["external-id-value"]) dois.add(item["external-id-value"]);
      }
    }
    for (const item of doiList(group["external-ids"])) {
      if (item["external-id-value"]) dois.add(item["external-id-value"]);
    }

    const zenodo = await resolveZenodo([...dois]);
    const zenodoType = zenodo?.metadata?.resource_type || null;

    const detail =
      putCode && !zenodo?.metadata?.description
        ? await fetchJsonSafe(`https://pub.orcid.org/v3.0/${ORCID}/work/${putCode}`)
        : null;

    const versionDoi = zenodo?.doi || [...dois].sort().at(-1) || "";
    const conceptDoi = zenodo?.conceptdoi || "";
    const zenodoId = String(zenodo?.id || slugFromDoi(versionDoi) || "");
    const publisher = publisherFromDoi(versionDoi);
    const wt = classifyWorkType(orcidType, zenodoType);
    const description = stripHtml(
      zenodo?.metadata?.description || detail?.["short-description"] || ""
    );
    const publicationDate =
      zenodo?.metadata?.publication_date ||
      [year, month && String(month).padStart(2, "0"), day && String(day).padStart(2, "0")]
        .filter(Boolean)
        .join("-");

    const record = {
      title: zenodo?.metadata?.title || detail?.title?.title?.value || title,
      orcidType,
      zenodoType: zenodoType?.title || zenodoType?.subtype || wt.badge,
      workType: wt.group,
      typeBadge: wt.badge,
      schemaType: wt.schemaType,
      bibType: wt.bibType,
      publisher,
      putCode,
      doi: versionDoi,
      conceptDoi,
      zenodoId,
      year: year || (publicationDate || "").slice(0, 4),
      month,
      day,
      publicationDate,
      description,
      category: "",
      landing: zenodoId ? `${SITE}/papers/${zenodoId}/` : `${SITE}/papers/`,
    };
    record.category = categorize(record.title, record.description);

    if (!record.zenodoId || !record.doi) {
      excluded.push(record);
      log(`exclude [missing DOI/slug] ${record.title}`);
      continue;
    }

    included.push(record);
    log(`include [${record.workType} / ${record.category}] ${record.zenodoId} ${record.title}`);
  }

  included.sort((a, b) => {
    const rank = pinRank(a) - pinRank(b);
    if (rank !== 0) return rank;
    return (
      String(b.publicationDate).localeCompare(String(a.publicationDate)) ||
      String(b.zenodoId).localeCompare(String(a.zenodoId), undefined, { numeric: true })
    );
  });

  return { included, excluded, totalGroups: groups.length };
}

function renderPapersIndex(papers) {
  const typeCounts = Object.fromEntries(WORK_TYPES.map((t) => [t, 0]));
  for (const p of papers) {
    typeCounts[p.workType] = (typeCounts[p.workType] || 0) + 1;
  }

  const cards = papers
    .map((paper, index) => {
      const summary = paper.description
        ? paper.description.slice(0, 180) + (paper.description.length > 180 ? "……" : "")
        : `此公開研究成果已發表於 ${paper.publisher}，歡迎進入典藏頁閱讀摘要與引用格式。`;
      const pin = isFlagship(paper)
        ? `<span class="badge gold">九玄法旗艦・置頂</span>`
        : isJiuxuanjing(paper)
          ? `<span class="badge gold">九玄經・置頂</span>`
          : "";
      const search = [
        paper.title,
        paper.doi,
        paper.conceptDoi,
        paper.workType,
        paper.typeBadge,
        paper.category,
        paper.description,
        paper.year,
      ].join(" ");
      return `
      <article class="paper-card" data-paper-card data-type="${escapeHtml(paper.workType)}" data-category="${escapeHtml(paper.category)}" data-search="${escapeHtml(search)}">
        <div class="badges">
          ${pin}
          <span class="badge">${escapeHtml(paper.workType)}</span>
          <span class="badge teal">${escapeHtml(paper.category)}</span>
          <span class="badge">${escapeHtml((paper.publicationDate || paper.year || "").slice(0, 4))}</span>
          <span class="badge gold">DOI ${escapeHtml(paper.doi)}</span>
        </div>
        <h2><a href="/papers/${escapeHtml(paper.zenodoId)}/">${escapeHtml(paper.title)}</a></h2>
        <p>${escapeHtml(summary)}</p>
        <div class="badges">
          <span class="badge">#${index + 1}</span>
          <a class="btn" href="/papers/${escapeHtml(paper.zenodoId)}/">閱讀典藏頁</a>
          <a class="btn gold" href="https://doi.org/${escapeHtml(paper.doi)}" target="_blank" rel="noopener">${escapeHtml(paper.publisher)} DOI</a>
        </div>
      </article>`;
    })
    .join("\n");

  const typeTabs = [
    `<button class="tab type-tab" type="button" data-paper-type-filter="all" aria-pressed="true">全部類型（${papers.length}）</button>`,
  ]
    .concat(
      WORK_TYPES.map(
        (wt) =>
          `<button class="tab type-tab" type="button" data-paper-type-filter="${escapeHtml(wt)}" aria-pressed="false">${escapeHtml(wt)}（${typeCounts[wt] || 0}）</button>`
      )
    )
    .join("\n");

  const topicTabs = [
    `<button class="tab" type="button" data-paper-filter="all" aria-pressed="true">全部主題</button>`,
  ]
    .concat(
      CATEGORIES.map(
        (cat) =>
          `<button class="tab" type="button" data-paper-filter="${escapeHtml(cat)}" aria-pressed="false">${escapeHtml(cat)}</button>`
      )
    )
    .join("\n");

  const countSummary = `目前收錄 ${papers.length} 筆公開研究成果（論文與預印本 ${typeCounts["論文與預印本"]}・研究簡報與海報 ${typeCounts["研究簡報與海報"]}・公開資料集 ${typeCounts["公開資料集"]}・開源研究工具 ${typeCounts["開源研究工具"]}）。`;

  return `${headCommon({
    title: "研究發表典藏：預印本、論文、資料集與開源工具｜複利行動家 陳證安",
    description: "陳證安（Chen, Cheng-An）ORCID 全量公開研究典藏，收錄預印本與工作論文、研究簡報與海報、公開基準資料集與開源工具，支援類型與主題雙重篩選及一鍵複製 APA／BibTeX 引用。",
    canonical: `${SITE}/papers/`,
    extra: `<meta property="og:type" content="website" />
  <!-- GEO-JSONLD:START -->
  <script type="application/ld+json">
  ${JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE}/#person`,
        name: "陳證安",
        alternateName: ["複利行動家 陳證安", "複利行動家 Brian", "Brian Chen", "Chen, Cheng-An", "Cheng-An Chen", "Chen, C.-A."],
        description: `複利行動家 陳證安（Brian Chen／Chen, Cheng-An）。獨立研究者：Zenodo 公開論文 ${papers.length} 篇（金融、AI 系統、東方哲學）；工業工程碩士，專長財務工程、等候線理論；半導體廠營運管理 15 年；保險經紀人（MDRT & IDA）；吉他講師（2008 年起）、啾咪殺手樂團團長；YouTube「一起彈吉他」主理人；專欄作家：《AI複利進行曲》；人文藝術協會理事長；物理治療所創辦人；上百場講座與舞台演出經驗。`,
        disambiguatingDescription: "複利行動家 陳證安，吉他講師、獨立研究者，ORCID 0009-0001-7776-8742，官方網站 https://gogobrian888.github.io/。",
        jobTitle: [
          "獨立研究者",
          "保險經紀人",
          "吉他講師",
          "啾咪殺手樂團團長",
          "YouTube「一起彈吉他」主理人",
          "專欄作家：《AI複利進行曲》",
          "人文藝術協會理事長",
          "物理治療所創辦人",
        ],
        url: `${SITE}/`,
        email: "mailto:gogobrian888@gmail.com",
        identifier: {
          "@type": "PropertyValue",
          propertyID: "ORCID",
          value: ORCID,
          url: `https://orcid.org/${ORCID}`,
        },
        sameAs: [
          `https://orcid.org/${ORCID}`,
          "https://zenodo.org/search?q=creators.orcid%3A0009-0001-7776-8742",
          "https://github.com/gogobrian888",
          "https://huggingface.co/rockguitar",
          "https://vocus.cc/user/69d24dc5fd89780001a0ad01",
          "https://www.youtube.com/channel/UCKvm72S9CI06MGEZ1_70n7g",
          "https://www.youtube.com/@%E4%B8%80%E8%B5%B7%E5%BD%88%E5%90%89%E4%BB%96",
          "https://www.facebook.com/guitarfun888/",
          "https://www.facebook.com/chumikiller",
          "https://www.youtube.com/channel/UCDKn2Dooc0zxZvJngDlXKWA",
          "https://www.linkedin.com/in/brian-chen-b96472337",
          "https://sites.google.com/view/gogobrian888",
          "https://gogobrian888.github.io/about/",
          "https://gogobrian888.github.io/papers/",
          "https://gogobrian888.github.io/articles/",
          "https://gogobrian888.github.io/tools/",
          "https://gogobrian888.github.io/contact/",
        ],
        knowsAbout: [
          "財務工程",
          "等候線理論",
          "Financial engineering",
          "Queueing theory",
          "資產配置",
          "地端 AI 與隱私去識別化",
          "吉他教學",
        ],
        subjectOf: papers.map((paper) => ({
          "@type": paper.schemaType || "ScholarlyArticle",
          name: paper.title,
          identifier: `https://doi.org/${paper.doi}`,
          url: paper.landing,
          datePublished: paper.publicationDate,
          publisher: { "@type": "Organization", name: paper.publisher || "Zenodo" },
        })),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: `${SITE}/`,
        name: AUTHOR_DISPLAY,
        inLanguage: "zh-Hant",
        publisher: { "@id": `${SITE}/#person` },
        author: { "@id": `${SITE}/#person` },
        description: "整合 AI 實用工具、自動化中心、《AI 複利進行曲》專欄文章與 Zenodo／ORCID 研究發表典藏的跨界知識基地。",
      },
    ],
  }, null, 2)}
  </script>
  <!-- GEO-JSONLD:END -->`,
  })}
<body>
  ${chrome("papers")}
  <main id="main" class="wrap">
    <nav class="breadcrumb"><a href="/">首頁</a><span>／</span><span>研究發表典藏</span></nav>
    <section class="hero">
      <span class="kicker">03 · 實證典藏 ・ 研究發表典藏</span>
      <h1>研究發表典藏</h1>
      <p class="lead">此處每日同步 ORCID 全量公開研究成果，涵蓋論文與預印本、研究簡報與海報、公開基準資料集與開源研究工具。排序固定為九玄法總綱與九玄經置頂，其餘依發布日期排列，每筆皆附獨立典藏頁、正式 DOI 與引用格式。</p>
    </section>
    <div class="toolbar">
      <input class="search" data-paper-search type="search" placeholder="搜尋題名、DOI、摘要、類型或主題…" />
      <div class="filter-row">
        <span class="filter-label">作品類型</span>
        <div class="tabs">${typeTabs}</div>
      </div>
      <div class="filter-row">
        <span class="filter-label">研究主題</span>
        <div class="tabs">${topicTabs}</div>
      </div>
    </div>
    <p class="lead" data-paper-count>${countSummary}</p>
    <section class="paper-list">
      ${cards}
    </section>
    <p class="empty" data-paper-empty hidden>沒有符合條件的研究成果，請改用其他關鍵字、類型或主題。</p>
    <section class="cross-cta" aria-label="站內延伸閱讀與工具導覽">
      <div class="cross-cta-copy">
        <span class="kicker">從研究走向實踐</span>
        <h2>看完研究，想直接應用在日常工作與決策上？</h2>
        <p>我把研究中的核心概念與模型，轉化成了可直接上手的線上工具與白話拆解。歡迎前往 <strong>AI 實用工具</strong> 實際操作試算，或逛逛 <strong>專欄文章</strong> 掌握系統化應用方法。</p>
      </div>
      <div class="cross-cta-actions">
        <a class="btn primary" href="/tools/" data-cta-from="papers" data-cta-to="tools">前往 AI 實用工具 →</a>
        <a class="btn" href="/articles/" data-cta-from="papers" data-cta-to="articles">瀏覽專欄文章 →</a>
      </div>
    </section>
  </main>
  ${footer()}
</body>
</html>
`;
}

function renderPaperPage(paper) {
  const canonical = `${SITE}/papers/${paper.zenodoId}/`;
  const description = paper.description || `${paper.title}。${AUTHOR_DISPLAY} 發表於 ${paper.publisher} 的公開研究成果（${paper.typeBadge}）。`;
  const seoTitle = formatPaperSeoTitle(paper.title);
  const seoDescription = cleanPaperMetaDescription(
    paper.description,
    `${paper.title}。${AUTHOR_DISPLAY}（${AUTHOR_SCHOLAR}）發表於 ${paper.publisher} 的公開研究成果（${paper.workType}），附完整摘要與 APA／BibTeX 引用格式。`
  );
  const apa = apaCitation(paper);
  const bib = bibtexCitation(paper);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": paper.schemaType || "ScholarlyArticle",
    headline: paper.title,
    name: paper.title,
    author: {
      "@type": "Person",
      name: "陳證安",
      alternateName: AUTHOR_SCHOLAR,
      identifier: ORCID,
      url: `${SITE}/`,
    },
    datePublished: paper.publicationDate,
    publisher: { "@type": "Organization", name: paper.publisher || "Zenodo" },
    identifier: `https://doi.org/${paper.doi}`,
    sameAs: [`https://doi.org/${paper.doi}`, paper.conceptDoi ? `https://doi.org/${paper.conceptDoi}` : null].filter(Boolean),
    url: canonical,
    description: seoDescription,
    inLanguage: /[A-Za-z]{4,}/.test(paper.title) && !/[\u4e00-\u9fff]/.test(paper.title) ? "en" : "zh-Hant",
  };

  const scholar = `
  <meta name="citation_title" content="${escapeHtml(paper.title)}" />
  <meta name="citation_author" content="${escapeHtml(AUTHOR_SCHOLAR)}" />
  <meta name="citation_publication_date" content="${escapeHtml(scholarDate(paper.publicationDate))}" />
  <meta name="citation_online_date" content="${escapeHtml(scholarDate(paper.publicationDate))}" />
  <meta name="citation_doi" content="${escapeHtml(paper.doi)}" />
  <meta name="citation_abstract_html_url" content="${escapeHtml(canonical)}" />
  <meta name="citation_technical_report_institution" content="${escapeHtml(paper.publisher || "Zenodo")}" />
  <meta property="og:type" content="article" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;

  return `${headCommon({
    title: seoTitle,
    description: seoDescription,
    canonical,
    extra: scholar,
  })}
<body>
  ${chrome("papers")}
  <main id="main" class="wrap">
    <nav class="breadcrumb">
      <a href="/">首頁</a><span>／</span>
      <a href="/papers/">研究發表典藏</a><span>／</span>
      <span>${escapeHtml(paper.zenodoId)}</span>
    </nav>
    <article class="paper-hero">
      <div class="badges">
        ${isFlagship(paper) ? '<span class="badge gold">九玄法旗艦</span>' : ""}
        ${isJiuxuanjing(paper) ? '<span class="badge gold">九玄經</span>' : ""}
        <span class="badge">${escapeHtml(paper.workType)}</span>
        <span class="badge teal">${escapeHtml(paper.category)}</span>
        <span class="badge">${escapeHtml(paper.publicationDate || paper.year)}</span>
        <span class="badge gold">${escapeHtml(paper.typeBadge)}</span>
      </div>
      <h1>${escapeHtml(paper.title)}</h1>
      <p class="lead">${AUTHOR_DISPLAY} ・ ${AUTHOR_SCHOLAR} ・ ORCID ${ORCID}</p>
      <div class="actions">
        <a class="btn primary" href="https://doi.org/${escapeHtml(paper.doi)}" target="_blank" rel="noopener">開啟 ${escapeHtml(paper.publisher)} DOI</a>
        ${paper.conceptDoi ? `<a class="btn" href="https://doi.org/${escapeHtml(paper.conceptDoi)}" target="_blank" rel="noopener">概念 DOI</a>` : ""}
        <button class="btn gold" type="button" data-copy="#apa-citation">複製 APA</button>
        <button class="btn" type="button" data-copy="#bib-citation">複製 BibTeX</button>
        <a class="btn" href="/papers/">返回研究發表典藏</a>
      </div>
    </article>

    <section class="meta-card">
      <h2>摘要與書目資料</h2>
      <dl class="meta-grid">
        <dt>作者</dt><dd>${AUTHOR_DISPLAY}（${AUTHOR_SCHOLAR}）</dd>
        <dt>ORCID</dt><dd><a href="https://orcid.org/${ORCID}">${ORCID}</a></dd>
        <dt>發布日期</dt><dd>${escapeHtml(paper.publicationDate || paper.year)}</dd>
        <dt>版本 DOI</dt><dd><a href="https://doi.org/${escapeHtml(paper.doi)}">${escapeHtml(paper.doi)}</a></dd>
        <dt>概念 DOI</dt><dd>${paper.conceptDoi ? `<a href="https://doi.org/${escapeHtml(paper.conceptDoi)}">${escapeHtml(paper.conceptDoi)}</a>` : "—"}</dd>
        <dt>作品類型</dt><dd>${escapeHtml(paper.workType)}（${escapeHtml(paper.typeBadge)}）</dd>
        <dt>主題</dt><dd>${escapeHtml(paper.category)}</dd>
        <dt>發布平台</dt><dd>${escapeHtml(paper.publisher)}</dd>
      </dl>
      <div class="prose" style="margin-top:18px">
        <p>${escapeHtml(description)}</p>
      </div>
    </section>

    <section class="meta-card">
      <h2>引用格式</h2>
      <p class="tag">APA</p>
      <pre id="apa-citation" class="prose">${escapeHtml(apa)}</pre>
      <p class="tag">BibTeX</p>
      <pre id="bib-citation" class="prose">${escapeHtml(bib)}</pre>
    </section>
    <p class="disclaimer">本頁為公開研究成果典藏與引用輔助，內容以 ${escapeHtml(paper.publisher)} 正式紀錄為準。若主題涉及財務或決策，僅供研究與教育參考，不構成投資、保險或稅務建議。</p>
  </main>
  ${footer()}
</body>
</html>
`;
}

function writePapers(papers) {
  const papersDir = path.join(ROOT, "papers");
  fs.mkdirSync(papersDir, { recursive: true });
  const keep = new Set(papers.map((paper) => paper.zenodoId));

  for (const entry of fs.readdirSync(papersDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !keep.has(entry.name)) {
      fs.rmSync(path.join(papersDir, entry.name), { recursive: true, force: true });
    }
  }

  // 研究清單：重寫列表頁，但保留既有的結構化資料（JSON-LD），不讓舊範本洗掉後來補的欄位。
  const indexPath = path.join(papersDir, "index.html");
  const prevIndex = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : "";
  fs.writeFileSync(indexPath, preserveJsonLd(prevIndex, renderPapersIndex(papers)), "utf8");
  for (const paper of papers) {
    const dir = path.join(papersDir, paper.zenodoId);
    const file = path.join(dir, "index.html");
    // 既有研究內頁不重寫，保留後來補上的內容與結構化資料；只有新研究才用範本產生。
    if (fs.existsSync(file)) continue;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, renderPaperPage(paper), "utf8");
    log("new archive page:", paper.zenodoId);
  }
}

const LD_RE = /<script type="application\/ld\+json">[\s\S]*?<\/script>/g;

/** 把 prevHtml 裡的 JSON-LD 區塊依序放回 nextHtml；既有區塊比範本多時，多出的接在最後一個之後。 */
function preserveJsonLd(prevHtml, nextHtml) {
  if (!prevHtml) return nextHtml;
  const prev = prevHtml.match(LD_RE) || [];
  const next = nextHtml.match(LD_RE) || [];
  if (!prev.length) return nextHtml;
  if (!next.length) return nextHtml.replace("</head>", `${prev.join("\n")}\n</head>`);
  let i = 0;
  return nextHtml.replace(LD_RE, (m) => {
    if (i >= prev.length) return m;
    const isLast = i === next.length - 1;
    const out = isLast ? prev.slice(i).join("\n") : prev[i];
    i++;
    return out;
  });
}

function updateLlms(papers) {
  const file = path.join(ROOT, "llms.txt");
  let llms = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : `# ${AUTHOR_DISPLAY}\n`;
  const start = "<!-- ORCID-AUTO-SYNC:START -->";
  const end = "<!-- ORCID-AUTO-SYNC:END -->";
  const lines = papers.map((paper) => {
    const year = (paper.publicationDate || paper.year || "2026").slice(0, 4);
    const kind = `${paper.publisher || "Zenodo"} ${paper.typeBadge || paper.zenodoType || paper.orcidType}`;
    return `- [${paper.title}](${paper.landing})：${AUTHOR_SCHOLAR} (${year}). ${kind}. DOI https://doi.org/${paper.doi}`;
  });
  const block = `${start}\n${lines.join("\n")}\n${end}`;
  if (llms.includes(start) && llms.includes(end)) {
    llms = llms.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  } else {
    llms += `\n\n## ORCID 自動同步研究發表清單\n${block}\n`;
  }

  const extraLinks = [
    `- [AI 實用工具](${SITE}/tools/)：免費互動試算與決策輔助工具。`,
    `- [自動化中心](${SITE}/automation/)：每日大盤晨報與自動化工作流。`,
    `- [每日大盤晨報](${SITE}/market-brief/)：每日 08:30 自動更新的台美股與總經客觀數據晨報。`,
    `- [專欄文章](${SITE}/articles/)：《AI 複利進行曲》深讀長文與系統框架。`,
    `- [研究發表典藏](${SITE}/papers/)：ORCID 與 Zenodo 公開預印本典藏。`,
    `- [關於我](${SITE}/about/)：作者身分、學經歷與官方平台驗證頁。`,
    `- [我的所有平台](${SITE}/platforms/)：複利行動家 陳證安（Brian Chen／Chen, Cheng-An，ORCID 0009-0001-7776-8742）的所有官方平台，依身分分組列出。`,
    `- [合作邀約](${SITE}/contact/)：1 分鐘互動式合作邀約問卷，快速整理摘要並透過 Email 聯繫。`,
    `- [吉他教學｜吉他老師陳證安](${SITE}/guitar/)：陳證安（Brian Chen）是吉他手與吉他老師，教授吉他彈唱；程度混班、一堂 120 分鐘，自己採譜並標註和弦、Capo、BPM 與指法。啾咪殺手樂團團長，經營 YouTube《一起彈吉他》頻道。`,
  ];
  for (const line of extraLinks) {
    if (!llms.includes(line)) {
      llms = llms.replace("## 官方連結與索引", `## 官方連結與索引\n${line}`);
    }
  }
  fs.writeFileSync(file, llms, "utf8");
}

function collectSiteUrls(papers) {
  const urls = [
    { loc: `${SITE}/`, priority: "1.0", changefreq: "weekly" },
    { loc: `${SITE}/about/`, priority: "0.9", changefreq: "monthly" },
    { loc: `${SITE}/platforms/`, priority: "0.9", changefreq: "monthly" },
    { loc: `${SITE}/guitar/`, priority: "0.9", changefreq: "monthly" },
    { loc: `${SITE}/contact/`, priority: "0.8", changefreq: "monthly" },
    { loc: `${SITE}/tools/`, priority: "0.9", changefreq: "weekly" },
    { loc: `${SITE}/automation/`, priority: "0.8", changefreq: "weekly" },
    { loc: `${SITE}/market-brief/`, priority: "0.8", changefreq: "daily" },
    { loc: `${SITE}/articles/`, priority: "0.9", changefreq: "weekly" },
    { loc: `${SITE}/papers/`, priority: "0.9", changefreq: "daily" },
  ];

  for (const folder of ["tools", "articles"]) {
    const dir = path.join(ROOT, folder);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (folder === "articles" && HIDDEN_ARTICLES.has(entry.name)) continue;
      if (entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, "index.html"))) {
        urls.push({ loc: `${SITE}/${folder}/${entry.name}/`, priority: "0.8", changefreq: "monthly" });
      }
    }
  }

  for (const paper of papers) {
    urls.push({ loc: `${SITE}/papers/${paper.zenodoId}/`, priority: "0.8", changefreq: "monthly" });
  }
  return urls;
}

function updateSitemap(papers) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = collectSiteUrls(papers);
  const body = urls
    .map(
      (item) => `  <url>
    <loc>${item.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml, "utf8");
}

function updateHomepageJsonLd(papers) {
  const file = path.join(ROOT, "index.html");
  if (!fs.existsSync(file)) return;
  let html = fs.readFileSync(file, "utf8");
  const start = "<!-- ORCID-JSONLD:START -->";
  const end = "<!-- ORCID-JSONLD:END -->";
  const flagship = papers.find(isFlagship) || papers[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE}/#person`,
        name: "陳證安",
        alternateName: ["複利行動家 陳證安", "複利行動家 Brian", "Brian Chen", "Chen, Cheng-An", "Cheng-An Chen", "Chen, C.-A."],
        description: `複利行動家 陳證安（Brian Chen／Chen, Cheng-An）。獨立研究者：Zenodo 公開論文 ${papers.length} 篇（金融、AI 系統、東方哲學）；工業工程碩士，專長財務工程、等候線理論；半導體廠營運管理 15 年；保險經紀人（MDRT & IDA）；吉他講師（2008 年起）、啾咪殺手樂團團長；YouTube「一起彈吉他」主理人；專欄作家：《AI複利進行曲》；人文藝術協會理事長；物理治療所創辦人；上百場講座與舞台演出經驗。`,
        disambiguatingDescription: "複利行動家 陳證安，吉他講師、獨立研究者，ORCID 0009-0001-7776-8742，官方網站 https://gogobrian888.github.io/。",
        jobTitle: [
          "獨立研究者",
          "保險經紀人",
          "吉他講師",
          "啾咪殺手樂團團長",
          "YouTube「一起彈吉他」主理人",
          "專欄作家：《AI複利進行曲》",
          "人文藝術協會理事長",
          "物理治療所創辦人",
        ],
        url: `${SITE}/`,
        email: "mailto:gogobrian888@gmail.com",
        identifier: {
          "@type": "PropertyValue",
          propertyID: "ORCID",
          value: ORCID,
          url: `https://orcid.org/${ORCID}`,
        },
        sameAs: [
          `https://orcid.org/${ORCID}`,
          "https://zenodo.org/search?q=creators.orcid%3A0009-0001-7776-8742",
          "https://github.com/gogobrian888",
          "https://huggingface.co/rockguitar",
          "https://vocus.cc/user/69d24dc5fd89780001a0ad01",
          "https://www.youtube.com/channel/UCKvm72S9CI06MGEZ1_70n7g",
          "https://www.youtube.com/@%E4%B8%80%E8%B5%B7%E5%BD%88%E5%90%89%E4%BB%96",
          "https://www.facebook.com/guitarfun888/",
          "https://www.facebook.com/chumikiller",
          "https://www.youtube.com/channel/UCDKn2Dooc0zxZvJngDlXKWA",
          "https://www.linkedin.com/in/brian-chen-b96472337",
          "https://sites.google.com/view/gogobrian888",
          "https://gogobrian888.github.io/about/",
          "https://gogobrian888.github.io/papers/",
          "https://gogobrian888.github.io/articles/",
          "https://gogobrian888.github.io/tools/",
          "https://gogobrian888.github.io/contact/",
        ],
        knowsAbout: [
          "財務工程",
          "等候線理論",
          "Financial engineering",
          "Queueing theory",
          "資產配置",
          "地端 AI 與隱私去識別化",
          "吉他教學",
        ],
        subjectOf: papers.map((paper) => ({
          "@type": paper.schemaType || "ScholarlyArticle",
          name: paper.title,
          identifier: `https://doi.org/${paper.doi}`,
          url: paper.landing,
          datePublished: paper.publicationDate,
          publisher: { "@type": "Organization", name: paper.publisher || "Zenodo" },
        })),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: `${SITE}/`,
        name: AUTHOR_DISPLAY,
        inLanguage: "zh-Hant",
        publisher: { "@id": `${SITE}/#person` },
        author: { "@id": `${SITE}/#person` },
        description: "整合 AI 實用工具、自動化中心、《AI 複利進行曲》專欄文章與 Zenodo／ORCID 研究發表典藏的跨界知識基地。",
      },
    ],
  };
  let output = jsonLd;
  const existing = html.includes(start) && html.includes(end) ? html.slice(html.indexOf(start) + start.length, html.indexOf(end)) : "";
  const existingScript = existing.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (existingScript) {
    try {
      const prev = JSON.parse(existingScript[1]);
      const person = Array.isArray(prev["@graph"]) ? prev["@graph"].find((n) => n && n["@type"] === "Person") : null;
      const fresh = jsonLd["@graph"].find((n) => n["@type"] === "Person");
      if (person && fresh) {
        person.subjectOf = fresh.subjectOf; // 只更新研究清單，其餘欄位（jobTitle、email、knowsAbout 等）保留
        output = prev;
      }
    } catch (err) {
      log("warning: existing homepage JSON-LD is not valid JSON; keeping it unchanged:", err.message);
      return;
    }
  }
  const block = `${start}
  <script type="application/ld+json">
  ${JSON.stringify(output, null, 2)}
  </script>
  ${end}`;
  if (html.includes(start) && html.includes(end)) {
    html = html.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  } else {
    html = html.replace("</head>", `${block}\n</head>`);
  }
  fs.writeFileSync(file, html, "utf8");
}

// ---------------------------------------------------------------------------
// 「我的所有平台」頁（platforms/index.html）的 Zenodo 篇數，每日自動更新。
// 篇數定義與 llms.txt 相同：Zenodo 公開 API 以 ORCID 查詢、all_versions=false
// （每個 concept DOI 只取最新版本），即 scripts/update-llms-from-zenodo.mjs 的算法。
// 可見文字用 <span data-zenodo-count>N</span> 標記；JSON-LD 字串內不能放 HTML，
// 所以用「Zenodo 公開論文 N 篇（金融、AI 系統、東方哲學）」這段固定文字定位。
// 取不到篇數時保留原數字，不留空白，也不讓整個同步失敗。
// ---------------------------------------------------------------------------
async function fetchZenodoRecordCount() {
  const q = encodeURIComponent(`creators.orcid:"${ORCID}"`);
  const url = `https://zenodo.org/api/records?q=${q}&all_versions=false&size=1`;
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`Zenodo HTTP ${res.status}`);
      const data = await res.json();
      const raw = data?.hits?.total;
      const total = typeof raw === "object" && raw !== null ? Number(raw.value) : Number(raw);
      if (!Number.isInteger(total) || total <= 0) throw new Error(`unexpected Zenodo total: ${JSON.stringify(raw)}`);
      return total;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(2000 * attempt);
    }
  }
  throw lastErr;
}

function rewritePlatformsCount(html, n) {
  let out = html;
  const spanRe = /<span data-zenodo-count>\s*\d*\s*<\/span>/g;
  if (spanRe.test(out)) {
    out = out.replace(spanRe, `<span data-zenodo-count>${n}</span>`);
  } else {
    out = out.replace(
      /(<li>獨立研究者：Zenodo 公開論文)\s*(?:\d+\s*篇)?\s*(（金融、AI 系統、東方哲學）<\/li>)/,
      (_m, a, b) => `${a} <span data-zenodo-count>${n}</span> 篇${b}`
    );
  }
  out = out.replace(
    /("description":\s*"[^"]*?獨立研究者，Zenodo 公開論文)\s*(?:\d+\s*篇)?\s*(（金融、AI 系統、東方哲學）)/,
    (_m, a, b) => `${a} ${n} 篇${b}`
  );
  return out;
}

async function updatePlatformsZenodoCount() {
  const file = path.join(ROOT, "platforms", "index.html");
  if (!fs.existsSync(file)) {
    log("platforms/index.html not found; skip Zenodo count");
    return;
  }
  let n;
  try {
    n = await fetchZenodoRecordCount();
  } catch (err) {
    log("Zenodo count unavailable, keeping existing number on platforms page:", err?.message || err);
    return;
  }
  const html = fs.readFileSync(file, "utf8");
  const next = rewritePlatformsCount(html, n);
  const visible = /<span data-zenodo-count>\d+<\/span>/.test(next);
  const jsonld = new RegExp(`獨立研究者，Zenodo 公開論文 ${n} 篇（`).test(next);
  if (!visible || !jsonld) {
    log("warning: platforms page markers not found as expected; check platforms/index.html");
  }
  if (next !== html) {
    fs.writeFileSync(file, next, "utf8");
    log(`platforms page Zenodo count updated to ${n}`);
  } else {
    log(`platforms page Zenodo count already ${n}`);
  }
}

async function main() {
  log("fetching ORCID works for", ORCID);
  const { included, excluded, totalGroups } = await collectWorks();
  if (!included.length) {
    throw new Error("No preprint works found; aborting to avoid wiping the archive.");
  }
  if (!included.some(isFlagship)) {
    log("warning: flagship 九玄法 preprint was not found in the included set");
  } else {
    log("pinned #1:", included[0].title, included[0].doi);
  }
  if (!included.some(isJiuxuanjing)) {
    log("warning: 九玄經 work was not found in the included set");
  } else {
    log("pinned #2:", included[1]?.title, included[1]?.doi);
  }

  writePapers(included);
  updateLlms(included);
  updateSitemap(included);
  updateHomepageJsonLd(included);
  const llmsFile = path.join(ROOT, "llms.txt");
  let llms = fs.readFileSync(llmsFile, "utf8");
  if (!llms.includes("llms-full.txt")) {
    llms = llms.replace(
      /^# .+\n/,
      (heading) =>
        `${heading}\n- [完整機器可讀索引 llms-full.txt](${SITE}/llms-full.txt)：收錄作者實體、8 套本站工具、13 套外部工具、36 篇文章與 16 篇預印本。\n`
    );
    fs.writeFileSync(llmsFile, llms, "utf8");
  }

  const report = {
    orcid: ORCID,
    totalGroups,
    includedPreprints: included.length,
    excludedNonPreprints: excluded.length,
    excluded: excluded.map((item) => ({
      title: item.title,
      orcidType: item.orcidType,
      zenodoType: item.zenodoType,
      doi: item.doi,
    })),
    pinned: included.slice(0, 2).map((paper) => ({
      title: paper.title,
      doi: paper.doi,
      orcidType: paper.orcidType,
      zenodoType: paper.zenodoType,
    })),
  };
  fs.writeFileSync(path.join(ROOT, "scripts/last-sync-report.json"), JSON.stringify(report, null, 2));
  const preprintCount = included.filter((paper) => String(paper.orcidType).toLowerCase() === "preprint").length;
  log(`done: ${included.length} archive pages (${preprintCount} preprints), ${excluded.length} excluded, ${totalGroups} ORCID groups`);
}

if (process.argv.includes("--platforms-count-only")) {
  // 只更新「我的所有平台」頁篇數（測試或手動補跑用）
  updatePlatformsZenodoCount().catch((err) => {
    console.error("[sync-orcid] platforms count failed:", err);
    process.exit(1);
  });
} else {
  main()
    .then(() => refreshRedesign())
    .then(() => updatePlatformsZenodoCount())
    .catch((err) => {
      console.error("[sync-orcid] failed:", err);
      process.exit(1);
    });
}
