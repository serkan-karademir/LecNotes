import { $, escapeHtml, fmt, typesetMath } from "./core.js";
import { computeRegressionModel, regressionBlocks } from "./regression-math.js";

const outputSpecs = [
  ["X", "\\(X\\)"],
  ["XtX", "\\(X'X\\)"],
  ["invXtX", "\\(\\operatorname{inv}(X'X)\\)"],
  ["Xty", "\\(X'y\\)"],
  ["b", "b"],
  ["covb", "cov(b)"],
  ["seb", "se(b)"],
  ["tb", "t(b)"],
  ["yhat", "\\(\\hat{y}\\)"],
  ["sigma", "\\(\\hat{\\sigma}^2\\)"],
];

let activeKey = "X";
let latestBlocks = [];
let latestTerms = [];
let latestDependent = "";
let latestDependentLabel = "";
let latestDependentExpr = "";
let blockTarget = null;
let buttonTarget = null;

export function initRegressionOutputs(rows, dependentKey = "", dependentLabel = dependentKey) {
  blockTarget = $("#regression-model-blocks");
  buttonTarget = $("#regression-output-buttons");
  if (!blockTarget || !buttonTarget) return;
  latestDependent = dependentKey || "";
  latestDependentLabel = dependentLabel || "";
  latestDependentExpr = "";
  renderButtons();
  updateOutputs(rows);
  document.addEventListener("regression-model-change", (event) => {
    latestTerms = event.detail?.terms || [];
    updateOutputs(rows);
  });
  document.addEventListener("regression-dependent-change", (event) => {
    latestDependent = Object.hasOwn(event.detail || {}, "key") ? event.detail.key || "" : latestDependent;
    latestDependentLabel = Object.hasOwn(event.detail || {}, "label") ? event.detail.label || "" : latestDependentLabel;
    latestDependentExpr = Object.hasOwn(event.detail || {}, "expr") ? event.detail.expr || "" : latestDependentExpr;
    updateOutputs(rows);
  });
}

function updateOutputs(rows) {
  if (!latestDependent && !latestDependentExpr) {
    latestBlocks = [];
    renderWaitingBlock();
    return;
  }
  const model = computeRegressionModel(rows, latestTerms, latestDependent, latestDependentLabel, latestDependentExpr);
  latestBlocks = regressionBlocks(model);
  renderActiveBlock();
}

function renderButtons() {
  buttonTarget.innerHTML = outputSpecs.map(([key, label]) => `
    <button class="ghost-button${key === activeKey ? " is-active" : ""}" type="button" data-reg-output="${key}">${escapeHtml(label)}</button>
  `).join("");
  buttonTarget.querySelectorAll("[data-reg-output]").forEach((button) => {
    button.addEventListener("click", () => {
      activeKey = button.dataset.regOutput;
      renderButtons();
      renderActiveBlock();
    });
  });
  typesetMath(buttonTarget);
}

function renderActiveBlock() {
  const block = latestBlocks.find((item) => item.key === activeKey) || latestBlocks[0];
  if (!block) return renderWaitingBlock();
  blockTarget.innerHTML = `
    <article class="table-card regression-block${isWide(block.matrix) ? " is-wide" : ""}">
      <div class="plot-card__head"><h2>${escapeHtml(block.title)}</h2></div>
      ${matrixTable(block.matrix)}
    </article>
  `;
  typesetMath(blockTarget);
}

function renderWaitingBlock() {
  blockTarget.innerHTML = `
    <article class="table-card regression-block">
      <div class="table-wrap regression-workbook-wrap">
        <table><tbody><tr><td>Choose a dependent variable before reading model outputs.</td></tr></tbody></table>
      </div>
    </article>
  `;
}

function isWide(matrix) {
  return (matrix || []).some((row) => row.length > 8);
}

function matrixTable(matrix) {
  const rows = (matrix || []).map((row) => `
    <tr>${row.map((cell) => `<td>${cellHtml(cell)}</td>`).join("")}</tr>
  `).join("");
  return `
    <div class="table-wrap regression-workbook-wrap">
      <table><tbody>${rows}</tbody></table>
    </div>
  `;
}

function cellHtml(value) {
  if (value === null || value === undefined) return "";
  if (Number.isFinite(value)) return escapeHtml(numberText(value));
  return escapeHtml(value);
}

function numberText(value) {
  const abs = Math.abs(value);
  if (abs > 0 && (abs < 0.0001 || abs >= 10000)) return value.toExponential(4);
  return fmt(value, 6);
}
