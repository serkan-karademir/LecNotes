import { normalPdf } from "./stats.js";

export function drawAnalysisVisual(ctx, w, h, type, p) {
  if (type === "ci") {
    ctx.fillStyle = "rgba(0, 140, 140, 0.18)";
    ctx.fillRect(w * 0.28, 20, w * 0.44, h - 42);
    normalCurve(ctx, w, h, p.accent);
    return true;
  }
  if (type === "ht") {
    const critical = 1.4;
    ctx.fillStyle = "rgba(199, 102, 74, 0.32)";
    fillNormalTail(ctx, w, h, critical, 3.2, 0, 1);
    normalCurve(ctx, w, h, p.accent);
    const criticalPixel = normalX(w, critical);
    ctx.strokeStyle = "#8a96a1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(criticalPixel, 18);
    ctx.lineTo(criticalPixel, h - 22);
    ctx.stroke();
    return true;
  }
  if (type === "lookup") {
    const blueMu = -0.72, redMu = 0.92, sigma = 0.78, critical = 0.34;
    fillShiftedArea(ctx, w, h, redMu, sigma, -3.2, critical, "rgba(199,102,74,0.34)");
    fillShiftedArea(ctx, w, h, blueMu, sigma, critical, 3.2, "rgba(0,140,140,0.28)");
    shiftedCurve(ctx, w, h, blueMu, sigma, p.accent);
    shiftedCurve(ctx, w, h, redMu, sigma, p.coral);
    ctx.strokeStyle = "#2d3338";
    ctx.strokeStyle = "#8a96a1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(normalX(w, critical), 18);
    ctx.lineTo(normalX(w, critical), h - 22);
    ctx.stroke();
    return true;
  }
  if (type === "regression-basics") {
    regressionVisual(ctx, w, h, p);
    return true;
  }
  if (type === "tables") {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        ctx.fillStyle = r === 0 || c === 0 ? "rgba(0, 140, 140, 0.18)" : "transparent";
        ctx.fillRect(24 + c * 34, 18 + r * 18, 34, 18);
        ctx.strokeStyle = p.line;
        ctx.strokeRect(24 + c * 34, 18 + r * 18, 34, 18);
      }
    }
    return true;
  }
  return false;
}

function normalCurve(ctx, w, h, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 120; i += 1) {
    const x = -3.2 + 6.4 * i / 120;
    const px = 20 + (w - 40) * i / 120;
    const py = h - 22 - normalPdf(x) * 150;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
}

function normalX(w, x) {
  return 20 + (w - 40) * (x + 3.2) / 6.4;
}

function fillNormalTail(ctx, w, h, from, to, mu, sigma) {
  const base = h - 22;
  const xToPixel = (x) => normalX(w, x);
  ctx.beginPath();
  ctx.moveTo(xToPixel(from), base);
  for (let i = 0; i <= 80; i += 1) {
    const x = from + (to - from) * i / 80;
    ctx.lineTo(xToPixel(x), base - normalPdf(x, mu, sigma) * 150);
  }
  ctx.lineTo(xToPixel(to), base);
  ctx.closePath();
  ctx.fill();
}

function shiftedCurve(ctx, w, h, mu, sigma, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 120; i += 1) {
    const x = -3.2 + 6.4 * i / 120;
    const px = normalX(w, x);
    const py = h - 22 - normalPdf(x, mu, sigma) * 118;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
}

function fillShiftedArea(ctx, w, h, mu, sigma, from, to, color) {
  const base = h - 22;
  const xToPixel = (x) => normalX(w, x);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(xToPixel(from), base);
  for (let i = 0; i <= 80; i += 1) {
    const x = from + (to - from) * i / 80;
    ctx.lineTo(xToPixel(x), base - normalPdf(x, mu, sigma) * 118);
  }
  ctx.lineTo(xToPixel(to), base);
  ctx.closePath();
  ctx.fill();
}

function regressionVisual(ctx, w, h, p) {
  const left = 24, right = w - 24, top = 18, bottom = h - 24;
  const X = (x) => left + x * (right - left);
  const Y = (y) => bottom - y * (bottom - top);
  const points = [
    [0.08, 0.18], [0.14, 0.72], [0.21, 0.34], [0.29, 0.48], [0.36, 0.25],
    [0.42, 0.68], [0.51, 0.39], [0.57, 0.84], [0.64, 0.55], [0.72, 0.31],
    [0.80, 0.64], [0.89, 0.45]
  ];
  ctx.fillStyle = p.accent;
  points.forEach(([x, y]) => {
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(X(x), Y(y), 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.strokeStyle = p.coral;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(X(0.05), Y(0.28));
  ctx.lineTo(X(0.94), Y(0.58));
  ctx.stroke();
}
