import { $, $$, cssColor, escapeHtml, fmt } from "./core.js";
import { canvasSetup } from "./sim-common.js";
import { initRegressionOutputs } from "./regression-calculations.js";
import { initRegressionDiagnostics } from "./regression-diagnostics.js";
import { initRegressionDataView } from "./regression-data-view.js";
import { initRegressionModelBuilder } from "./regression-model.js";
import { initRegressionOlsLine } from "./regression-ols-line.js";

const defaultColumns = [
  { key: "c", label: "c" },
  { key: "x_1", label: "x_1" },
  { key: "x_2", label: "x_2" },
  { key: "y", label: "y" }
];

export function initRegressionBasics() {
  const payload = window.PG_REGRESSION_BASICS || {};
  const rows = Array.isArray(payload) ? payload : payload.rows || [];
  const columns = payload.columns || defaultColumns;
  const modelColumns = payload.modelColumns || columns.filter((col) => col.key !== payload.defaultDependent);
  const plotColumns = columns.filter((col) => col.numeric !== false);
  const fixedDependent = payload.fixedDependent === true;
  const dependentKey = fixedDependent ? payload.defaultDependent || "y" : "";
  const dependentLabel = dependentKey ? columnLatex(columns, dependentKey) : "";
  const canvas = $("#regression-scatter");
  const xSelect = $("#regression-x-axis");
  const ySelect = $("#regression-y-axis");
  if (!canvas || !xSelect || !ySelect) return;
  initRegressionTabs(() => render());
  initRegressionDataView(rows, columns);
  renderOptions(xSelect, plotColumns, payload.defaultX || plotColumns[0]?.key);
  renderOptions(ySelect, plotColumns, payload.defaultY || payload.defaultDependent || plotColumns[0]?.key);
  initRegressionOutputs(rows, dependentKey, dependentLabel);
  initRegressionDiagnostics(rows, dependentKey, dependentLabel);
  initRegressionModelBuilder(rows, modelColumns, {
    dependentKey,
    dependentOptions: payload.dependentOptions || [],
    fixedDependent,
    allColumns: payload.columns || columns
  });
  initRegressionOlsLine(rows, columns, modelColumns, { dependentKey, dependentLabel });
  function render() {
    if (canvas.closest("[hidden]")) return;
    drawScatter(canvas, rows, xSelect.value, ySelect.value, plotColumns);
  }
  xSelect.addEventListener("input", render);
  ySelect.addEventListener("input", render);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  render();
}

function initRegressionTabs(onShowData) {
  const tabs = $$("[data-reg-tab]");
  const panels = $$("[data-reg-panel]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.regTab;
      tabs.forEach((item) => item.classList.toggle("is-active", item === tab));
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.regPanel !== target;
      });
      document.dispatchEvent(new CustomEvent("regression-tab-change", { detail: { tab: target } }));
      if (target === "data") onShowData();
    });
  });
}

function renderOptions(select, columns, selected) {
  select.innerHTML = columns.map((col) => `<option value="${col.key}"${col.key === selected ? " selected" : ""}>${escapeHtml(col.label)}</option>`).join("");
}

function columnLatex(columns, key) {
  return columns.find((col) => col.key === key)?.latex || key;
}

function drawScatter(canvas, rows, xKey, yKey, columns) {
  const { ctx, w, h } = canvasSetup(canvas, 430);
  const line = cssColor("--line", "#bac8d5");
  const accent = cssColor("--accent", "#008c8c");
  const muted = cssColor("--muted", "#5c6b77");
  const pad = { l: 62, r: 24, t: 28, b: 58 };
  const points = rows.map((row) => ({ x: Number(row[xKey]), y: Number(row[yKey]) })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const xScale = scale(points.map((point) => point.x));
  const yScale = scale(points.map((point) => point.y));
  const X = (value) => pad.l + (value - xScale.min) / (xScale.max - xScale.min) * (w - pad.l - pad.r);
  const Y = (value) => h - pad.b - (value - yScale.min) / (yScale.max - yScale.min) * (h - pad.t - pad.b);
  axes(ctx, w, h, pad, xScale, yScale, xKey, yKey, line, muted, columns);
  points.forEach((point) => {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(X(point.x), Y(point.y), 3.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function scale(values) {
  if (!values.length) return { min: 0, max: 1 };
  let min = Math.min(...values), max = Math.max(...values);
  if (Math.abs(max - min) < 1e-9) {
    min -= 0.5;
    max += 0.5;
  }
  const pad = (max - min) * 0.08;
  return { min: min - pad, max: max + pad };
}

function axes(ctx, w, h, pad, xScale, yScale, xKey, yKey, line, muted, columns) {
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t);
  ctx.lineTo(pad.l, h - pad.b);
  ctx.lineTo(w - pad.r, h - pad.b);
  ctx.stroke();
  for (let i = 0; i <= 2; i += 1) {
    const t = i / 2;
    const x = pad.l + t * (w - pad.l - pad.r);
    const y = h - pad.b - t * (h - pad.t - pad.b);
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText(fmt(xScale.min + t * (xScale.max - xScale.min), 2), x - 12, h - pad.b + 22);
    ctx.fillText(fmt(yScale.min + t * (yScale.max - yScale.min), 2), 16, y + 4);
  }
  ctx.fillText(label(xKey, columns), pad.l + (w - pad.l - pad.r) / 2 - 8, h - 14);
  ctx.save();
  ctx.translate(16, pad.t + (h - pad.t - pad.b) / 2 + 10);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(label(yKey, columns), 0, 0);
  ctx.restore();
}

function label(key, columns) {
  return columns.find((col) => col.key === key)?.label || key.replace("_", "");
}
