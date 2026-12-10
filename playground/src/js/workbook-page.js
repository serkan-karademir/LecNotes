import { $, workbook } from "./core.js";

export function initWorkbook() {
  const target = $("#workbook-root");
  if (!target) return;
  const filter = document.body.dataset.workbookFilter || "all";
  const categories = workbook.categories || {};
  const cards = [];
  Object.entries(categories).forEach(([category, sheets]) => {
    if (filter !== "all" && !category.toLowerCase().includes(filter)) return;
    cards.push(`<section class="section-head"><div><p class="eyebrow">Workbook</p><h2>${category}</h2></div></section>`);
    cards.push('<div class="workbook-grid">');
    sheets.forEach((sheet) => {
      cards.push(`<article class="workbook-card">
        <h3>${sheet.name}</h3>
        <p class="sheet-meta">${sheet.rows} rows x ${sheet.cols} columns</p>
        <ul>${(sheet.preview || []).map((item) => `<li>${item}</li>`).join("")}</ul>
      </article>`);
    });
    cards.push("</div>");
  });
  target.innerHTML = cards.join("") || '<div class="empty">No workbook sheets matched this section.</div>';
}
