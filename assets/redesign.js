/* 官網改版 redesign-20270101：輪播箭頭、手機選單、書櫃抽出、工具牆篩選 */
(() => {
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.querySelectorAll('.arrow').forEach(b => {
    b.addEventListener('click', () => {
      const t = document.getElementById(b.dataset.target);
      if (!t) return;
      const card = t.querySelector('.card');
      const step = card ? (card.getBoundingClientRect().width + 22) * 2 : t.clientWidth * 0.8;
      t.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
    });
  });
  const refresh = () => {
    document.querySelectorAll('.track').forEach(t => {
      document.querySelectorAll('.arrow[data-target="' + t.id + '"]').forEach(a => {
        const dir = Number(a.dataset.dir);
        a.disabled = dir < 0 ? t.scrollLeft <= 2 : t.scrollLeft + t.clientWidth >= t.scrollWidth - 2;
      });
    });
  };
  document.querySelectorAll('.track').forEach(t => t.addEventListener('scroll', refresh, { passive: true }));
  window.addEventListener('resize', refresh);
  refresh();

  const items = window.LIB_ITEMS;
  const reader = document.getElementById('reader');
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function showItem(i) {
    const it = items[i];
    if (!it || !reader) return;
    document.querySelectorAll('.book').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.i) === i ? 'true' : 'false'));
    const isPapers = window.LIB_KIND === 'papers';
    const doi = it.doi
      ? '<a class="doi-link" href="' + esc(it.doi) + '" target="_blank" rel="noopener">' + esc(it.pub || 'DOI') + ' DOI ' + esc(it.doi.replace('https://doi.org/', '')) + ' ↗</a>'
      : '';
    const hasThumb = !isPapers && Boolean(it.thumb);
    const thumbHtml = hasThumb
      ? '<img class="rimg" src="' + esc(it.thumb) + '" alt="' + esc(it.title) + ' 預覽縮圖" width="1280" height="800" loading="lazy" decoding="async">'
      : '';
    reader.innerHTML =
      thumbHtml +
      '<div class="rcover' + (isPapers ? '' : ' paper') + (hasThumb ? ' has-thumb' : '') + '"><span class="cat">' + esc(it.cat) + '</span>' +
      (isPapers && it.label ? '<span class="rlabel">' + esc(it.label) + '</span>' : '') +
      '<h3>' + esc(it.title) + '</h3></div>' +
      '<div class="rbody"><div class="meta"><span class="tag">' + esc(it.type) + '</span>' +
      (it.topic ? '<span class="tag">' + esc(it.topic) + '</span>' : '') + '</div>' +
      '<p class="sum">' + esc(it.desc) + '</p>' +
      '<div class="ractions"><a class="btn primary" href="' + esc(it.href) + '">' + esc(it.cta) + ' →</a>' + doi + '</div></div>';
  }
  if (items && reader) {
    document.querySelectorAll('.book').forEach(b => {
      b.addEventListener('click', () => {
        // 點書直接進入文章或研究頁；滑過時仍在旁邊顯示摘要
        const it = items[Number(b.dataset.i)];
        const href = b.dataset.href || (it && it.href);
        if (href) window.location.href = href; else showItem(Number(b.dataset.i));
      });
      b.addEventListener('mouseenter', () => { if (window.matchMedia('(hover:hover)').matches) showItem(Number(b.dataset.i)); });
      b.addEventListener('focus', () => showItem(Number(b.dataset.i)));
    });
    showItem(0);
    document.querySelectorAll('.chip[data-filter]').forEach(c => c.addEventListener('click', () => {
      document.querySelectorAll('.chip[data-filter]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      c.setAttribute('aria-pressed', 'true');
      const f = c.dataset.filter;
      document.querySelectorAll('.shelf').forEach(s => { s.style.display = (f === '*' || s.dataset.group === f) ? '' : 'none'; });
      if (f !== '*') {
        const firstBook = document.querySelector('.shelf[data-group="' + f + '"] .book');
        if (firstBook) showItem(Number(firstBook.dataset.i));
      }
    }));
  }

  document.querySelectorAll('.chip[data-wall]').forEach(c => c.addEventListener('click', () => {
    document.querySelectorAll('.chip[data-wall]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    c.setAttribute('aria-pressed', 'true');
    const f = c.dataset.wall;
    document.querySelectorAll('.tool').forEach(t => {
      const cat = t.querySelector('.cat').textContent.trim();
      t.style.display = (f === '*' || cat === f) ? '' : 'none';
    });
    document.querySelectorAll('.wall-group').forEach(g => {
      const any = [...g.querySelectorAll('.tool')].some(t => t.style.display !== 'none');
      g.style.display = any ? '' : 'none';
    });
  }));
})();
