import { $, typesetMath } from "./core.js";

export function initTableEnlarge() {
  const modal = ensureModal();
  const root = $("main.shell") || document.body;
  scanTables(root);
  new MutationObserver((mutations) => {
    if (mutations.some((item) => item.addedNodes.length)) scanTables(root);
  }).observe(root, { childList: true, subtree: true });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-table-enlarge]");
    if (!button) return;
    const card = button.closest(".table-card");
    const table = card?.querySelector(".table-wrap table, table");
    if (table) openModal(modal, table, tableTitle(card));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal(modal);
  });
}

function scanTables(root) {
  root.querySelectorAll(".table-card").forEach((card) => {
    if (card.dataset.tableEnlargeReady === "true") return;
    if (!card.querySelector(".table-wrap table, table")) return;
    const head = card.querySelector(".plot-card__head");
    if (!head) return;
    if (!head.querySelector("[data-table-enlarge]")) head.appendChild(enlargeButton());
    card.dataset.tableEnlargeReady = "true";
  });
}

function enlargeButton() {
  const button = document.createElement("button");
  button.className = "table-enlarge-button";
  button.type = "button";
  button.dataset.tableEnlarge = "true";
  button.setAttribute("aria-label", "Enlarge data");
  button.title = "Enlarge data";
  button.innerHTML = `
    <span class="table-enlarge-button__icon" aria-hidden="true">
      <span>&#8598;</span><span>&#8599;</span><span>&#8601;</span><span>&#8600;</span>
    </span>
  `;
  return button;
}

function ensureModal() {
  const existing = $("#table-enlarge-modal");
  if (existing) return existing;
  const modal = document.createElement("div");
  modal.className = "table-enlarge-modal";
  modal.id = "table-enlarge-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="table-enlarge-modal__panel" role="dialog" aria-modal="true" aria-labelledby="table-enlarge-title">
      <div class="table-enlarge-modal__head">
        <h2 id="table-enlarge-title">Data</h2>
        <button class="table-enlarge-modal__close" type="button" aria-label="Close data">&times;</button>
      </div>
      <div class="table-enlarge-modal__body" id="table-enlarge-content"></div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal(modal);
  });
  modal.querySelector(".table-enlarge-modal__close").addEventListener("click", () => closeModal(modal));
  return modal;
}

function openModal(modal, table, title) {
  $("#table-enlarge-title").textContent = title;
  const content = $("#table-enlarge-content");
  content.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "table-wrap table-enlarge-wrap";
  wrap.appendChild(table.cloneNode(true));
  content.appendChild(wrap);
  modal.hidden = false;
  document.body.classList.add("has-table-enlarge-modal");
  typesetMath(content);
  modal.querySelector(".table-enlarge-modal__close").focus();
}

function closeModal(modal) {
  modal.hidden = true;
  document.body.classList.remove("has-table-enlarge-modal");
}

function tableTitle(card) {
  return card.querySelector(".plot-card__head h2, h2, h3")?.textContent.trim() || "Data";
}
