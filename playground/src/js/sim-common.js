import { cssColor, escapeHtml } from "./core.js";

export function canvasSetup(canvas, minHeight = 420) {
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 860;
  const h = Math.max(canvas.clientHeight || minHeight, minHeight);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = cssColor("--surface", "#ffffff");
  ctx.fillRect(0, 0, w, h);
  return { ctx, w, h };
}

export function simpleTable(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
