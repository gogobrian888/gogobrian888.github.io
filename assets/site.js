(function () {
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      const target = document.querySelector(btn.getAttribute("data-copy"));
      if (!target) return;
      const text = target.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        const original = btn.textContent;
        btn.textContent = "已複製";
        setTimeout(function () { btn.textContent = original; }, 1600);
      } catch (err) {
        window.prompt("請手動複製以下內容", text);
      }
    });
  });

  document.querySelectorAll("[data-cta-from][data-cta-to]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (typeof window.gtag === "function") {
        window.gtag("event", "cta_cross_nav", {
          source_section: link.getAttribute("data-cta-from") || "",
          target_section: link.getAttribute("data-cta-to") || "",
          link_text: (link.textContent || "").trim(),
          page_path: window.location.pathname,
        });
      }
    });
  });

  const search = document.querySelector("[data-paper-search]");
  const typeTabs = document.querySelectorAll("[data-paper-type-filter]");
  const tabs = document.querySelectorAll("[data-paper-filter]");
  const cards = document.querySelectorAll("[data-paper-card]");
  const empty = document.querySelector("[data-paper-empty]");
  if (!cards.length) return;

  let activeType = "all";
  let active = "all";
  function apply() {
    const q = (search && search.value || "").trim().toLowerCase();
    let shown = 0;
    cards.forEach(function (card) {
      const hay = (card.getAttribute("data-search") || "").toLowerCase();
      const cat = card.getAttribute("data-category") || "";
      const wtype = card.getAttribute("data-type") || "";
      const matchType = activeType === "all" || wtype === activeType;
      const matchCat = active === "all" || cat === active;
      const matchQ = !q || hay.includes(q);
      const visible = matchType && matchCat && matchQ;
      card.hidden = !visible;
      if (visible) shown += 1;
    });
    if (empty) empty.hidden = shown !== 0;
    const count = document.querySelector("[data-paper-count]");
    if (count) count.textContent = "目前顯示 " + shown + " 筆公開研究成果。";
  }
  if (search) search.addEventListener("input", apply);
  typeTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activeType = tab.getAttribute("data-paper-type-filter") || "all";
      typeTabs.forEach(function (other) {
        other.setAttribute("aria-pressed", other === tab ? "true" : "false");
      });
      apply();
    });
  });
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      active = tab.getAttribute("data-paper-filter") || "all";
      tabs.forEach(function (other) {
        other.setAttribute("aria-pressed", other === tab ? "true" : "false");
      });
      apply();
    });
  });
})();
