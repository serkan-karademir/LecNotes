import { $, cssColor, escapeHtml, fmt, typesetMath } from "./core.js";
import { tCdf } from "./stats.js";
import { canvasSetup } from "./sim-common.js";
import { computeRegressionModel } from "./regression-math.js";

let diagnosticLatestModel = null, diagnosticLatestTerms = [];
let diagnosticDependent = "", diagnosticDependentLabel = "", diagnosticDependentExpr = "";
let diagnosticSummaryTarget = null, diagnosticYhatChart = null, diagnosticEChart = null;

export function initRegressionDiagnostics(rows, dependentKey = "", dependentLabel = dependentKey) {
  diagnosticSummaryTarget = $("#regression-diagnostic-summary");
  diagnosticYhatChart = $("#regression-yhat-chart");
  diagnosticEChart = $("#regression-e-chart");
  if (!diagnosticSummaryTarget || !diagnosticYhatChart || !diagnosticEChart) return;
  diagnosticDependent = dependentKey || "";
  diagnosticDependentLabel = dependentLabel || "";
  diagnosticDependentExpr = "";
  diagnosticLatestModel = diagnosticDependent ? computeRegressionModel(rows, [], diagnosticDependent, diagnosticDependentLabel) : null;
  renderDiagnosticsPanel();
  document.addEventListener("regression-model-change", (event) => {
    diagnosticLatestTerms = event.detail?.terms || [];
    updateDiagnosticsModel(rows);
  });
  document.addEventListener("regression-dependent-change", (event) => {
    diagnosticDependent = Object.hasOwn(event.detail || {}, "key") ? event.detail.key || "" : diagnosticDependent;
    diagnosticDependentLabel = Object.hasOwn(event.detail || {}, "label") ? event.detail.label || "" : diagnosticDependentLabel;
    diagnosticDependentExpr = Object.hasOwn(event.detail || {}, "expr") ? event.detail.expr || "" : diagnosticDependentExpr;
    updateDiagnosticsModel(rows);
  });
  document.addEventListener("regression-tab-change", (event) => {
    if (event.detail?.tab === "diagnostics") renderDiagnosticsPanel();
  });
  window.addEventListener("resize", renderDiagnosticCharts);
  document.addEventListener("lab-theme-change", renderDiagnosticCharts);
}

function updateDiagnosticsModel(rows) {
  if (!diagnosticDependent && !diagnosticDependentExpr) {
    diagnosticLatestModel = null;
    renderDiagnosticsPanel();
    return;
  }
  diagnosticLatestModel = computeRegressionModel(rows, diagnosticLatestTerms, diagnosticDependent, diagnosticDependentLabel, diagnosticDependentExpr);
  renderDiagnosticsPanel();
}

function renderDiagnosticsPanel() {
  if (!diagnosticDependent && !diagnosticDependentExpr) {
    diagnosticSummaryTarget.innerHTML = diagnosticTable([["Choose a dependent variable to compute this section."]]);
    clearDiagnosticChart(diagnosticYhatChart);
    clearDiagnosticChart(diagnosticEChart);
    return;
  }
  if (!diagnosticLatestModel || diagnosticLatestModel.status !== "ok") {
    const message = diagnosticLatestModel?.message || "Add model terms to compute this section.";
    diagnosticSummaryTarget.innerHTML = diagnosticTable([[message]]);
    clearDiagnosticChart(diagnosticYhatChart);
    clearDiagnosticChart(diagnosticEChart);
    return;
  }
  diagnosticSummaryTarget.innerHTML = summaryHtml(diagnosticLatestModel);
  typesetMath(diagnosticSummaryTarget);
  renderDiagnosticCharts();
}

function summaryHtml(model) {
  return `<div class="regression-summary-stack">${coefficientTable(model)}${fitStatsTable(model)}${anovaTable(model)}</div>`;
}

function coefficientTable(model) {
  const rows = model.labels.map((label, index) => `<tr><td>${variableHtml(label)}</td><td>${fixed(model.b[index])}</td><td>${fixed(model.seb[index])}</td><td>${fixed(model.tb[index])}</td><td>${fixed(tProb(model.tb[index], model.df))}</td></tr>`).join("");
  return `<table class="regression-summary-table"><thead><tr><th>Variable</th><th>Coefficient</th><th>Std. Error</th><th>t-Statistic</th><th>Prob.</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function fitStatsTable(model) {
  const stats = fitStats(model);
  const rows = [
    ["R-squared", stats.r2, "Mean dependent var", stats.ybar],
    ["Adjusted R-squared", stats.adjustedR2, "S.D. dependent var", stats.ySd],
    ["S.E. of regression", stats.seRegression, "Akaike info criterion", stats.aic],
    ["Sum squared resid", model.sse, "Schwarz criterion", stats.schwarz],
    ["Log likelihood", stats.logLikelihood, "Hannan-Quinn criter.", stats.hannanQuinn],
    ["F-statistic", model.f, "Durbin-Watson stat", stats.durbinWatson],
  ];
  return `<table class="regression-summary-table regression-stat-pairs"><tbody>${rows.map((row) => `<tr>${row.map((cell, index) => `<td>${index % 2 ? fixed(cell) : escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function anovaTable(model) {
  const stats = fitStats(model);
  const rows = [
    ["Regression", stats.explained, stats.modelDf, stats.modelDf ? stats.explained / stats.modelDf : ""],
    ["Residuals", model.sse, model.df, model.sigmasqhat],
    ["Total", stats.tss, model.y.length - 1, ""],
  ];
  const body = rows.map((row) => `<tr>${row.map((cell, index) => `<td>${index ? fixed(cell) : escapeHtml(cell)}</td>`).join("")}</tr>`).join("");
  return `<table class="regression-summary-table"><thead><tr><th>ANOVA</th><th>SSE</th><th>DOF</th><th>SSE/DOF</th></tr></thead><tbody>${body}</tbody></table>`;
}

function fitStats(model) {
  const n = model.y.length, k = model.terms.length;
  const ybar = model.y.reduce((sum, value) => sum + value, 0) / n;
  const tss = model.y.reduce((sum, value) => sum + (value - ybar) ** 2, 0);
  const modelDf = Math.max(k - (model.labels.some(isInterceptLabel) ? 1 : 0), 0);
  const logLikelihood = model.sse > 0 ? -0.5 * n * (Math.log(2 * Math.PI) + 1 + Math.log(model.sse / n)) : Infinity;
  const dwNumerator = model.e.slice(1).reduce((sum, value, index) => sum + (value - model.e[index]) ** 2, 0);
  return {
    ybar,
    tss,
    modelDf,
    explained: tss - model.sse,
    r2: model.r2,
    adjustedR2: model.df > 0 && tss > 0 ? 1 - (1 - model.r2) * (n - 1) / model.df : NaN,
    ySd: Math.sqrt(tss / Math.max(n - 1, 1)),
    seRegression: Math.sqrt(model.sigmasqhat),
    logLikelihood,
    aic: (-2 * logLikelihood + 2 * k) / n,
    schwarz: (-2 * logLikelihood + k * Math.log(n)) / n,
    hannanQuinn: (-2 * logLikelihood + 2 * k * Math.log(Math.log(n))) / n,
    durbinWatson: model.sse > 0 ? dwNumerator / model.sse : NaN,
  };
}

function frequencyBins(values, count) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = (max - min || 1) / (count - 1);
  const edges = Array.from({ length: count }, (_, index) => min + index * step);
  const counts = edges.map((edge, index) => values.filter((value) => value <= edge && (index === 0 || value > edges[index - 1])).length);
  const more = values.filter((value) => value > edges[edges.length - 1]).length;
  return { edges, counts, more };
}

function diagnosticTable(rows) {
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${diagnosticCellHtml(cell)}</td>`).join("")}</tr>`).join("");
  return `<div class="table-wrap regression-workbook-wrap"><table><tbody>${body}</tbody></table></div>`;
}

function diagnosticCellHtml(value) {
  if (value === null || value === undefined) return "";
  if (Number.isFinite(value)) return escapeHtml(fmt(value, 4));
  return escapeHtml(value);
}

function renderDiagnosticCharts() {
  if (!diagnosticLatestModel || diagnosticLatestModel.status !== "ok") {
    clearDiagnosticChart(diagnosticYhatChart);
    clearDiagnosticChart(diagnosticEChart);
    return;
  }
  drawHistogram(diagnosticYhatChart, frequencyBins(diagnosticLatestModel.yhat, 12));
  drawHistogram(diagnosticEChart, frequencyBins(diagnosticLatestModel.e, 12));
}

function drawHistogram(canvas, bins) {
  if (!canvas || canvas.closest("[hidden]")) return;
  const { ctx, w, h } = canvasSetup(canvas, 320);
  const line = cssColor("--line", "#bac8d5");
  const grid = cssColor("--line-soft", "#e0e7ed");
  const muted = cssColor("--muted", "#5c6b77");
  const accent = cssColor("--accent", "#008c8c");
  const pad = { l: 54, r: 18, t: 22, b: 78 };
  const labels = bins.edges.concat("More");
  const counts = bins.counts.concat(bins.more);
  const maxCount = Math.max(...counts, 1) * 1.12;
  const X = (index) => pad.l + index / (counts.length - 1) * (w - pad.l - pad.r);
  const Y = (value) => h - pad.b - value / maxCount * (h - pad.t - pad.b);
  ctx.strokeStyle = line; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, h - pad.b); ctx.lineTo(w - pad.r, h - pad.b); ctx.stroke();
  ctx.fillStyle = muted; ctx.font = "12px Segoe UI, sans-serif";
  for (let i = 0; i <= 4; i += 1) {
    const value = maxCount * i / 4;
    const y = Y(value);
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    ctx.fillText(fmt(value, 0), 14, y + 4);
  }
  const barW = (w - pad.l - pad.r) / counts.length;
  counts.forEach((count, index) => {
    const x = pad.l + index * barW + barW / 2;
    const top = Y(count);
    ctx.fillStyle = "rgba(0, 140, 140, 0.56)";
    ctx.fillRect(x - barW * 0.38, top, Math.max(4, barW * 0.76), h - pad.b - top);
    ctx.strokeStyle = accent;
    ctx.strokeRect(x - barW * 0.38, top, Math.max(4, barW * 0.76), h - pad.b - top);
  });
  labels.forEach((item, index) => {
    const label = index === labels.length - 1 ? labels[index] : fmt(labels[index], 2);
    ctx.fillStyle = muted;
    ctx.save();
    ctx.translate(X(index) + 4, h - 18);
    ctx.rotate(-Math.PI / 3);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });
  ctx.fillText("Frequency", pad.l, pad.t - 6);
}

function clearDiagnosticChart(canvas) {
  if (!canvas) return;
  const { ctx, w, h } = canvasSetup(canvas, 320);
  ctx.clearRect(0, 0, w, h);
}

function tProb(value, df) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, 2 * (1 - tCdf(Math.abs(value), df)))) : NaN;
}

function fixed(value) {
  return Number.isFinite(value) ? value.toFixed(4) : "";
}

function variableHtml(label) {
  return isInterceptLabel(label) ? "Constant" : `\\(${escapeHtml(label)}\\)`;
}

function isInterceptLabel(label) {
  return ["c", "1", "constant"].includes(normalizeInterceptLabel(label));
}

function normalizeInterceptLabel(label) {
  return String(label || "").trim().replace(/^\\mathrm\{constant\}$/, "constant");
}
