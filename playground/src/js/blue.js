import { $, clamp, escapeHtml, fmt } from "./core.js";
import { blueFit, blueMetrics, drawBluePlot } from "./blue-draw.js";

export function initBlueSimulation() {
  const canvas = $("#blue-canvas");
  if (!canvas) return;
  const table = $("#blue-data-table");
  const metrics = $("#blue-metrics");
  const controls = $("#blue-line-controls");
  const squaresButton = $("#blue-toggle-squares");
  let data = [];
  let ols = { intercept: 0, slope: 0 };
  let current = { intercept: 0, slope: 0 };
  let showSquares = true;

  function readN() {
    const value = clamp(Math.round(Number($("#blue-n").value) || 0), 0, 1000);
    $("#blue-n").value = value;
    return value;
  }

  function randomData(n) {
    const trend = (Math.random() - 0.5) * 0.7;
    const center = 0.5 + (Math.random() - 0.5) * 0.16;
    return Array.from({ length: n }, (_, index) => {
      const x = Math.random();
      const noise = (Math.random() + Math.random() + Math.random() - 1.5) * 0.34;
      const shock = Math.random() < 0.16 ? (Math.random() - 0.5) * 0.52 : 0;
      const y = clamp(center + trend * (x - 0.5) + noise + shock, 0, 1);
      return { index: index + 1, x, y };
    }).sort((a, b) => a.x - b.x).map((row, index) => ({ ...row, index: index + 1 }));
  }

  function syncInputs(model) {
    current = { intercept: model.intercept, slope: model.slope };
    $("#blue-intercept").value = fmt(current.intercept, 4);
    $("#blue-intercept-range").value = clamp(current.intercept, -1, 2);
    $("#blue-slope").value = fmt(current.slope, 4);
    $("#blue-slope-range").value = clamp(current.slope, -2, 3);
  }

  function generate() {
    data = randomData(readN());
    ols = blueFit(data);
    syncInputs(ols);
    render();
  }

  function updateFromInputs(event) {
    const id = event.target.id;
    if (id === "blue-intercept-range") $("#blue-intercept").value = event.target.value;
    if (id === "blue-intercept") $("#blue-intercept-range").value = bounded(event.target.value, -1, 2, current.intercept);
    if (id === "blue-slope-range") $("#blue-slope").value = event.target.value;
    if (id === "blue-slope") $("#blue-slope-range").value = bounded(event.target.value, -2, 3, current.slope);
    current = {
      intercept: bounded($("#blue-intercept").value, -1, 2, current.intercept),
      slope: bounded($("#blue-slope").value, -2, 3, current.slope)
    };
    render();
  }

  function render() {
    drawBluePlot(canvas, data, ols, current, showSquares);
    const fit = blueMetrics(data, current);
    metrics.innerHTML = `
      <span><strong>${escapeHtml(formatMetric(fit.mse))}</strong>MSE</span>
      <span><strong>${escapeHtml(formatMetric(fit.rmse))}</strong>RMSE</span>
      <span><strong>${escapeHtml(formatMetric(fit.r2))}</strong><em class="blue-metric-label">R<sup>2</sup></em></span>
      <span><strong>${escapeHtml(formatMetric(fit.sse))}</strong>Sum of square areas</span>
    `;
    updateSquaresButton();
    renderTable();
  }

  function updateSquaresButton() {
    squaresButton.textContent = showSquares ? "Hide squares" : "Show squares";
    squaresButton.setAttribute("aria-pressed", String(showSquares));
  }

  function renderTable() {
    if (!data.length) {
      table.innerHTML = '<div class="empty">No generated observations.</div>';
      return;
    }
    const rows = data.map((row) => `
      <tr>
        <td>${row.index}</td>
        <td>${fmt(row.x, 5)}</td>
        <td>${fmt(row.y, 5)}</td>
      </tr>
    `).join("");
    table.innerHTML = `
      <div class="table-wrap blue-table-wrap">
        <table>
          <thead><tr><th>#</th><th>x</th><th>y</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  $("#blue-generate").addEventListener("click", generate);
  squaresButton.addEventListener("click", () => {
    showSquares = !showSquares;
    render();
  });
  $("#blue-reset-line").addEventListener("click", () => { syncInputs(ols); render(); });
  controls.addEventListener("input", updateFromInputs);
  controls.addEventListener("change", () => { syncInputs(current); render(); });
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  generate();
}

function bounded(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? clamp(number, min, max) : fallback;
}

function formatMetric(value) {
  return Number.isFinite(value) ? value.toFixed(3) : "undefined";
}
