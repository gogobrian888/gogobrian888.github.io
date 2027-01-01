// 暫時下架的專欄；恢復時移除此處設定並從備份還原原頁。
export const HIDDEN_ARTICLES = new Set(["mind-body-capital"]);

export function isHiddenArticle({ slug = "", href = "", title = "" } = {}) {
  for (const id of HIDDEN_ARTICLES) {
    if (slug === id) return true;
    const parts = String(href || "").split(/[?#]/)[0].split("/");
    if (parts.includes(id)) return true;
  }
  return /身心(?:資本)?複利方程式/.test(String(title || ""));
}

export const HIDDEN_REDIRECT_HTML = [
  '<!DOCTYPE html>',
  '<html lang="zh-Hant">',
  '<head>',
  '  <meta charset="utf-8" />',
  '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
  '  <meta name="robots" content="noindex, nofollow" />',
  '  <meta http-equiv="refresh" content="0; url=/articles/" />',
  '  <link rel="canonical" href="https://gogobrian888.github.io/articles/" />',
  '  <title>此頁面暫時下架｜複利行動家 陳證安</title>',
  '</head>',
  '<body>',
  '  <p>此頁面暫時下架，請前往<a href="/articles/">專欄文章</a>。</p>',
  '</body>',
  '</html>',
  ''
].join("\n");
