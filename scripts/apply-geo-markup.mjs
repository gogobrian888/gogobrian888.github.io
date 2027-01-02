#!/usr/bin/env node
/**
 * Apply GEO markup: entity JSON-LD, tool WebApplication + FAQ, canonicals.
 * Safe to re-run. Does not change tool interactivity or article body copy.
 */

import fs from "node:fs";
import { HIDDEN_ARTICLES } from "./hidden-articles.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://gogobrian888.github.io";
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;

const SAME_AS = [
  "https://orcid.org/0009-0001-7776-8742",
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
];

const TOOLS = {
  "cashflow-gap": {
    name: "財務現金流與缺口分析系統",
    headline: "財務現金流與缺口分析系統｜AI 實用工具｜複利行動家 陳證安",
    description: "免費線上盤點家庭收支、儲蓄率、緊急預備金與長期退休現金流路徑，快速檢視各階段資金缺口與壓力測試結果。",
    faqs: [
      {
        q: "這個工具在算什麼？",
        a: "財務現金流與缺口分析系統用來盤點收支、儲蓄率、緊急預備金、債務負擔與退休現金流路徑，協助提早看見人生各階段可能出現的資金缺口。",
      },
      {
        q: "退休目標資產怎麼估？",
        a: "工具先以夫妻開銷與其他支出，依通膨假設推估退休當年年支出，再乘以 25 倍，對應每年提取約 4% 的水庫容量。此為教學假設，不是績效承諾。",
      },
      {
        q: "為什麼壓力測試要用購屋生子後的開銷？",
        a: "頁面說明壓力測試統一以購屋且生子後的預估未來最高開銷，對照目前收入，用來檢視儲蓄率、預備金與還款負擔是否留下缺口。",
      },
      {
        q: "試算結果可以當成投資建議嗎？",
        a: "不可以。本頁僅供教育與自我檢視，結果建立在使用者輸入與簡化假設之上，不構成投資、保險或稅務建議。",
      },
    ],
  },
  "wealth-ladder": {
    name: "財富階梯",
    headline: "財富階梯｜AI 實用工具｜複利行動家 陳證安",
    description: "免費線上財務盤點與財富六階梯定位工具，結合帳面淨資產、扣除自住房體感現金流、0.01% 消費法則與抓漏情境推演。",
    faqs: [
      {
        q: "財富六階梯怎麼分？",
        a: "工具依家庭總淨資產定位六個階梯，每一階的淨資產約為上一階的 10 倍，並同時提醒帳面階級與扣除自住房後的體感現金流階級可能不同。",
      },
      {
        q: "0.01% 法則是什麼？",
        a: "頁面引用《財富階梯》黃金法則：若單筆消費低於淨資產的 0.01%（萬分之一，即 1 萬元資產對應 1 元新台幣），對長期財富影響有限。",
      },
      {
        q: "台灣家庭淨資產中位數落在哪一階？",
        a: "工具註記台灣家庭淨資產中位數約 894 萬元，位於第 3 階（約 310 萬至 3,100 萬元）。",
      },
      {
        q: "這個工具會給出投資標的嗎？",
        a: "不會。它用於財務盤點、階梯定位、抓漏診斷與情境推演，僅供教育參考，不構成投資建議。",
      },
    ],
  },
  "jiu-xuan-fa": {
    name: "九玄法決策系統",
    headline: "九玄法決策系統｜AI 實用工具｜複利行動家 陳證安",
    description: "《九玄法》全息決策與身心平衡線上系統，結合四維度決策架構、定力係數與資源缺口檢視，協助你在高壓情境下理性校準下一步。",
    faqs: [
      {
        q: "九玄法決策系統在做什麼？",
        a: "這是快速決策、深入追問與身心平衡調整的全息實作工具。系統刻意不設命中率評分，只留存決策結構與資源缺口，把思考主權留在使用者手上。",
      },
      {
        q: "核心公式是什麼？",
        a: "頁面寫出非對稱公式 R(t, d) = C精氣神(t) × [W玄能(t) + W玄策(t, d) + W玄心(d)] − P剋戰化忌(t, d) / C精氣神(t)。身心定力 C 的範圍為 0.20 至 1.20。",
      },
      {
        q: "為什麼說定力翻倍，抗壓上限會增加更多？",
        a: "頁面以定律一說明：令 R = 0 可得到 Pmax = C² · W。定力 C 翻倍時，能承受的外在阻力上限會變成 4 倍。",
      },
      {
        q: "排盤結果可以取代專業判斷嗎？",
        a: "不可以。本工具用於結構化自我檢視與決策整理，重大決定仍應結合現實資訊與專業意見。",
      },
    ],
  },
  "qimen-tianji": {
    name: "奇門遁甲・天機問事決策系統",
    headline: "奇門遁甲・天機問事決策系統｜AI 實用工具｜複利行動家 陳證安",
    description: "免費線上時家轉盤奇門遁甲排盤系統，支援茅山法、拆補法等五種定局與真太陽時校正，完整標示八門九星八神與 AI 結構化問事輸出。",
    faqs: [
      {
        q: "這個系統採用哪一種奇門？",
        a: "系統採用時家轉盤奇門，並提供拆補法、太陽角度法、茅山法、陰盤奇門與置閏法五種定局方式。預設為茅山道人法。",
      },
      {
        q: "節氣與真太陽時如何計算？",
        a: "頁面說明採用 Jean Meeus《Astronomical Algorithms》太陽視黃經，並含力學時修正，用來精算 24 節氣、72 元分界與立春換年時刻，也可依經度與均時差開啟真太陽時。",
      },
      {
        q: "盤面資料會上傳到伺服器嗎？",
        a: "頁面說明本系統於瀏覽器本機運作，問事內容與平面圖不經過第三方伺服器。跨裝置可透過全站設定包或分享網址手動移轉。",
      },
      {
        q: "問事結果可以當成最終決策嗎？",
        a: "不可以。奇門遁甲與 AI 工具都是輔助思考的結構化框架，重大決策仍應結合現實資訊與專業意見。",
      },
    ],
  },
  "food-oracle": {
    name: "食卜算一下，百大名店指路去",
    headline: "食卜算一下，百大名店指路去｜AI 實用工具｜複利行動家 陳證安",
    description: "不知道今天吃什麼？用免費食卜抽籤系統從桃竹百大名店快速決定餐點，附同卦象替換、兩間備選與地圖一鍵導航。",
    faqs: [
      {
        q: "食卜算一下在做什麼？",
        a: "當你選擇困難時，這個工具以食卜抽籤，從桃竹地區百大名店中找出下一步去處，並提供備選店家。",
      },
      {
        q: "抽出的店家可以更換嗎？",
        a: "可以。頁面說明若抽出的店家今天剛好吃過，可改抽同卦象好店，或改選下方兩間備選名店，並連往地圖導航。",
      },
      {
        q: "百大名單是固定的嗎？",
        a: "工具提供動態百大榜與每週升降級機制，候選池會依篩選條件顯示符合的名店數量。",
      },
      {
        q: "抽籤結果代表餐廳評價已被核定嗎？",
        a: "不代表。這是協助做選擇的互動工具，實際營業狀況、口味與交通仍請以現場與店家公開資訊為準。",
      },
    ],
  },
  "fire-calculator": {
    name: "FIRE 財務自由計算機",
    headline: "FIRE 財務自由計算機｜AI 實用工具｜複利行動家 陳證安",
    description: "免費線上 FIRE 財務自由試算工具，輸入每月生活費、現有資產、儲蓄與提領率，即時對照標準 FIRE、微 FIRE 與 Coast FIRE 目標與年期。",
    faqs: [
      {
        q: "標準 FIRE 目標資產怎麼算？",
        a: "標準 FIRE 目標資產等於每月生活費乘以 12，再除以所選提領率。提領率 4% 對應年支出 25 倍；3.5% 約 28.6 倍；3% 約 33.3 倍。",
      },
      {
        q: "微 FIRE 和標準 FIRE 差在哪裡？",
        a: "標準 FIRE 以目前每月生活費計算完整門檻。微 FIRE 會先扣除每月副業或半退休收入，再計算剩餘生活費對應的資產門檻，因此目標通常較低，屬於過渡路徑。",
      },
      {
        q: "年化報酬假設是績效承諾嗎？",
        a: "不是。頁面寫明年化報酬只是情境假設，市場有波動，過去經驗不代表未來結果。試算也未計入通膨、稅負與市場大幅回檔。",
      },
      {
        q: "達標後每月可支領多少？",
        a: "工具把達標後每月可支領金額對應為你輸入的每月生活費，方便用新台幣絕對金額理解門檻。實際可支領金額仍取決於資產波動與提領紀律。",
      },
    ],
  },
  "asymmetric-recovery": {
    name: "資產修復非對稱理論（虧損回本試算）",
    headline: "資產修復非對稱理論：虧損回本試算｜AI 實用工具｜複利行動家 陳證安",
    description: "免費線上虧損回本計算機，輸入本金、回撤幅度與年化修復報酬，即時算出虧損後回到原水位所需漲幅、金額差距與復原年期。",
    faqs: [
      {
        q: "為什麼虧 50% 需要再漲 100% 才能回本？",
        a: "下跌與回本並不對稱。若本金 100 萬元虧損 50%，會剩下 50 萬元；要回到原本 100 萬元，必須再賺回 50 萬元，等於從剩餘本金上漲 100%。",
      },
      {
        q: "回本所需漲幅怎麼算？",
        a: "若回撤幅度為 d，回本所需漲幅為 d / (1 − d)。例如虧 10% 需再漲約 11.1%，虧 20% 需再漲 25%，虧 50% 需再漲 100%。",
      },
      {
        q: "回本年期如何推估？",
        a: "工具以使用者輸入的年化修復報酬假設，用複利年期公式推估回到原水位所需時間。此報酬是情境假設，不是績效承諾。",
      },
      {
        q: "為什麼要對照較淺的回撤？",
        a: "同一筆本金在較深與較淺回撤下，剩餘資產、需賺回金額與回本年期差距很大。少虧一點，往往比事後追求更高漲幅更靠近回本。",
      },
    ],
  },
  "wealth-transfer": {
    name: "傳承模擬系統（大繼承時代試算）",
    headline: "傳承模擬系統：遺產稅與分年贈與試算｜AI 實用工具｜複利行動家 陳證安",
    description: "預設採用民國 116 年（2027）最新遺產稅與贈與稅免稅額，免費線上試算遺產稅、現金流動性缺口與分年贈與節稅對照。",
    faqs: [
      {
        q: "2027 年（民國 116 年）遺產稅與贈與稅法定免稅額是多少？",
        a: "本工具預設採用財政部 2026 年 12 月 1 日公告之民國 116 年標準：遺產稅法定免稅額 1,492 萬元，每位贈與人每年贈與稅法定免稅額 273 萬元。實際核定以主管機關為準。",
      },
      {
        q: "為什麼要把公告現值與市價分開填？",
        a: "遺產稅土地房屋通常以公告土地現值與房屋評定標準價格計算，未必等於市價。市價欄只用來對照資產規模，不直接作為稅基。",
      },
      {
        q: "現金流動性缺口是什麼？",
        a: "即使帳面資產很高，若可立即動用現金少於預估遺產稅，就會出現現金流動性缺口。工具把這個缺口換成新台幣金額，方便先討論變現順序。",
      },
      {
        q: "分年贈與試算可以取代正式申報嗎？",
        a: "不可以。工具只對照分年贈與後的剩餘遺產稅與累計贈與稅，且未自動併計死亡前 2 年內贈與繼承人的財產。正式申報仍以國稅局核定為準。",
      },
    ],
  },
  "local-ai-roi": {
    name: "地端 AI 雙機配置 ROI 與損益平衡互動計算機",
    headline: "地端 AI 雙機配置 ROI 與損益平衡計算機｜AI 實用工具｜複利行動家 陳證安",
    description: "以 2026 真實硬體定價、台電累進電價與外包行情校準，即時試算 128GB 工作站＋64GB 筆電的回本月數、稼動率敏感度與 3 年累計淨損益。",
    faqs: [
      {
        q: "為什麼只算「硬體總價 ÷ 雲端月費」會低估地端 AI 的投資報酬？",
        a: "單算聊天訂閱月費是消費者帳本，純對話輕度使用需約 273.8 個月（22.8 年）才能回本；若改採生產設備帳本，還原筆電剛需扣除、3 年二手殘值與自動化產出對外包與 API 的替代價值，標準自動化產出約 7.2 至 11.8 個月即可回本。",
      },
      {
        q: "自動化管線稼動率多重要？",
        a: "依據真實 Apple M5 Max 雙機（NT$370,300）校準模擬，稼動率跌至 20% 時嚴格口徑回本需 36.6 個月，恰落在 3 年折舊線上緣；因此會不會虧，關鍵在稼動率而非單純硬體發票價格。",
      },
      {
        q: "電費與硬體價格的預設值是怎麼來的？",
        a: "預設參數採 2026 年 12 月 28 日查證之公開市場數據：Mac Studio M5 Max 128GB（NT$186,400）、MacBook Pro 16 吋 M5 Max 64GB（NT$183,900），電費依台電 2025-10-01 生效之住宅累進級距邊際函數實算（8h/日約 NT$185/月、24h/日約 NT$531/月）。",
      },
      {
        q: "試算結果可以作為採購或投資保證嗎？",
        a: "不可以。本工具為參數化情境模擬，僅供採購前財務預演與教育參考；硬體價格、雲端 API 費率與外包行情會隨時間變動，請依個人實際產出節奏調整參數。",
      },
    ],
  },
};

function log(...args) {
  console.log("[apply-geo-markup]", ...args);
}

function walkHtml(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "private") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, files);
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

function liveUrlFor(file) {
  const rel = path.relative(ROOT, file).replaceAll("\\", "/");
  if (rel === "index.html") return `${SITE}/`;
  if (rel.endsWith("/index.html")) return `${SITE}/${rel.slice(0, -"index.html".length)}`;
  return `${SITE}/${rel}`;
}

function entityGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: "陳證安",
        alternateName: ["複利行動家 陳證安", "複利行動家 Brian", "Brian Chen", "Chen, Cheng-An", "Cheng-An Chen", "Chen, C.-A."],
        description: "複利行動家 陳證安（Brian Chen／Chen, Cheng-An）。獨立研究者：Zenodo 公開論文 119 篇（金融、AI 系統、東方哲學）；工業工程碩士，專長財務工程、等候線理論；半導體廠營運管理 15 年；保險經紀人（MDRT & IDA）；吉他講師（2008 年起）、啾咪殺手樂團團長；YouTube「一起彈吉他」主理人；專欄作家：《AI複利進行曲》；人文藝術協會理事長；物理治療所創辦人；上百場講座與舞台演出經驗。",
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
          value: "0009-0001-7776-8742",
          url: "https://orcid.org/0009-0001-7776-8742",
        },
        sameAs: SAME_AS,
        knowsAbout: [
          "財務工程",
          "等候線理論",
          "Financial engineering",
          "Queueing theory",
          "資產配置",
          "地端 AI 與隱私去識別化",
          "吉他教學",
        ],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE}/`,
        name: "複利行動家 陳證安",
        inLanguage: "zh-Hant",
        publisher: { "@id": PERSON_ID },
        author: { "@id": PERSON_ID },
        description: "整合 AI 實用工具、自動化中心、《AI 複利進行曲》專欄文章與 Zenodo 研究發表典藏的跨界知識基地。",
      },
    ],
  };
}

function jsonLdScript(data) {
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n  </script>`;
}

function faqHtml(faqs) {
  const items = faqs
    .map(
      (item) => `      <details class="geo-faq-item">
        <summary>${item.q}</summary>
        <p>${item.a}</p>
      </details>`
    )
    .join("\n");
  return `<!-- GEO-FAQ:START -->
    <section class="geo-faq wrap" id="faq">
      <h2>常見問題</h2>
${items}
    </section>
    <!-- GEO-FAQ:END -->`;
}

function faqJsonLd(url, faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

function webAppJsonLd(slug, tool) {
  const url = `${SITE}/tools/${slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: tool.name,
    headline: tool.headline,
    description: tool.description,
    url,
    inLanguage: "zh-Hant",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    author: { "@id": PERSON_ID },
    creator: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

function ensureCanonical(html, canonical) {
  const tag = `<link rel="canonical" href="${canonical}" />`;
  if (/<link[^>]+rel=["']canonical["'][^>]*>/i.test(html)) {
    return html.replace(/<link[^>]+rel=["']canonical["'][^>]*>/i, tag);
  }
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (open) => `${open}\n  ${tag}`);
  }
  return html;
}

function upsertMarkedBlock(html, start, end, block) {
  if (html.includes(start) && html.includes(end)) {
    return html.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  }
  return null;
}

function insertBeforeHeadClose(html, block) {
  if (html.includes("</head>")) return html.replace("</head>", `${block}\n</head>`);
  return html;
}

function applyHubJsonLd(html) {
  const graph = entityGraph();
  const existing = html.match(/<!-- GEO-JSONLD:START -->([\s\S]*?)<!-- GEO-JSONLD:END -->/);
  if (existing) {
    try {
      const raw = existing[1].replace(/<script[^>]*>/, "").replace(/<\/script>/, "").trim();
      const parsed = JSON.parse(raw);
      const papers = parsed.subjectOf || parsed["@graph"]?.find((node) => node["@type"] === "Person")?.subjectOf;
      if (papers) graph["@graph"][0].subjectOf = papers;
    } catch {
      // Keep the entity graph even if the previous block cannot be parsed.
    }
  }
  const block = `<!-- GEO-JSONLD:START -->
  ${jsonLdScript(graph)}
  <!-- GEO-JSONLD:END -->`;
  const replaced = upsertMarkedBlock(html, "<!-- GEO-JSONLD:START -->", "<!-- GEO-JSONLD:END -->", block);
  if (replaced) return replaced;
  return insertBeforeHeadClose(html, `  ${block}`);
}

function applyHomepageJsonLd(html) {
  const graph = entityGraph();
  const existing = html.match(/<!-- ORCID-JSONLD:START -->([\s\S]*?)<!-- ORCID-JSONLD:END -->/);
  if (existing) {
    try {
      const raw = existing[1].replace(/<script[^>]*>/, "").replace(/<\/script>/, "").trim();
      const parsed = JSON.parse(raw);
      const papers = parsed.subjectOf || parsed["@graph"]?.find((node) => node["@type"] === "Person")?.subjectOf;
      if (papers) graph["@graph"][0].subjectOf = papers;
    } catch {
      // Keep the entity graph even if the previous block cannot be parsed.
    }
  }
  const block = `<!-- ORCID-JSONLD:START -->
  ${jsonLdScript(graph)}
  <!-- ORCID-JSONLD:END -->`;
  const replaced = upsertMarkedBlock(html, "<!-- ORCID-JSONLD:START -->", "<!-- ORCID-JSONLD:END -->", block);
  if (replaced) return replaced;
  return insertBeforeHeadClose(html, `  ${block}`);
}

function replaceFirstJsonLd(html, replacement) {
  if (/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i.test(html)) {
    return html.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i, replacement);
  }
  return insertBeforeHeadClose(html, `  ${replacement}`);
}

function applyToolPage(html, slug) {
  const tool = TOOLS[slug];
  const url = `${SITE}/tools/${slug}/`;
  const markup = `<!-- GEO-TOOL-JSONLD:START -->
  ${jsonLdScript(webAppJsonLd(slug, tool))}
  ${jsonLdScript(faqJsonLd(url, tool.faqs))}
  <!-- GEO-TOOL-JSONLD:END -->`;

  let next = html;
  const replaced = upsertMarkedBlock(next, "<!-- GEO-TOOL-JSONLD:START -->", "<!-- GEO-TOOL-JSONLD:END -->", markup);
  next = replaced || replaceFirstJsonLd(next, markup);

  const faq = faqHtml(tool.faqs);
  const faqReplaced = upsertMarkedBlock(next, "<!-- GEO-FAQ:START -->", "<!-- GEO-FAQ:END -->", faq);
  if (faqReplaced) {
    next = faqReplaced;
  } else if (next.includes('<p class="disclaimer">')) {
    next = next.replace('<p class="disclaimer">', `${faq}\n      <p class="disclaimer">`);
  } else if (next.includes('<footer class="site-footer">')) {
    next = next.replace('<footer class="site-footer">', `${faq}\n  <footer class="site-footer">`);
  } else {
    next = next.replace("</body>", `${faq}\n</body>`);
  }
  return next;
}

function ensureFooterLlms(html) {
  if (html.includes("/llms-full.txt") || !html.includes("/llms.txt")) return html;
  return html.replaceAll(
    '<a href="/llms.txt">llms.txt</a>',
    '<a href="/llms.txt">llms.txt</a> ｜ <a href="/llms-full.txt">llms-full.txt</a>'
  );
}

function main() {
  const htmlFiles = walkHtml(ROOT);
  for (const file of htmlFiles) {
    const hiddenRel = path.relative(ROOT, file).split(path.sep).join("/");
    if ([...HIDDEN_ARTICLES].some((slug) => hiddenRel === "articles/" + slug + "/index.html")) continue;
    const rel = path.relative(ROOT, file).replaceAll("\\", "/");
    let html = fs.readFileSync(file, "utf8");
    html = ensureCanonical(html, liveUrlFor(file));

    if (rel === "index.html") html = applyHomepageJsonLd(html);
    if (rel === "tools/index.html" || rel === "articles/index.html" || rel === "papers/index.html") {
      html = applyHubJsonLd(html);
    }

    const toolMatch = rel.match(/^tools\/([^/]+)\/index\.html$/);
    if (toolMatch && TOOLS[toolMatch[1]]) {
      html = applyToolPage(html, toolMatch[1]);
    }

    html = ensureFooterLlms(html);
    fs.writeFileSync(file, html, "utf8");
  }
  log(`updated ${htmlFiles.length} HTML files`);
}

main();
