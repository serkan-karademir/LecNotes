import { drawSpecialSimulationVisual } from "./tool-visuals-special.js";

export function drawSimulationVisual(ctx, w, h, type, p) {
  if (drawSpecialSimulationVisual(ctx, w, h, type, p)) return true;
  if (type === "lln") return drawLlnThumbnail(ctx, w, h, p);
  if (type === "clt") return drawCltThumbnail(ctx, w, h, p);
  if (type === "blue") return drawBlueThumbnail(ctx, w, h, p);
  if (type === "galton") return drawGalton(ctx, w, p);
  if (type === "finite-sampling") return drawFiniteSampling(ctx, w, h, p);
  if (type === "random-numbers") return drawRandomNumbers(ctx, w, h, p);
  if (type === "binomial-poisson") return drawBinomialPoisson(ctx, h, p);
  if (type === "election-disclosure") return drawElection(ctx, w, p);
  return false;
}

function drawLlnThumbnail(ctx, w, h, p) {
  const left = 22;
  const right = w - 22;
  const top = 18;
  const bottom = h - 22;
  const muY = top + (bottom - top) * 0.45;

  ctx.strokeStyle = "rgba(151, 63, 166, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(left, muY);
  ctx.lineTo(right, muY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 72; i += 1) {
    const t = i / 72;
    const x = left + t * (right - left);
    const decay = 1 - t;
    const y = muY + Math.sin(t * 18) * decay * 32 + Math.cos(t * 7) * decay * 14;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = p.coral;
  [0.09, 0.18, 0.31, 0.44].forEach((t, index) => {
    const x = left + t * (right - left);
    const y = top + (((index * 23 + 11) % 58) / 58) * (bottom - top);
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  });
  return true;
}

function drawCltThumbnail(ctx, w, h, p) {
  const left = 24;
  const mid = w * 0.48;
  const right = w - 24;
  const base = h - 26;

  ctx.fillStyle = "rgba(0, 140, 140, 0.22)";
  [24, 44, 30, 58, 38].forEach((bar, index) => {
    const x = left + index * 18;
    ctx.fillRect(x, base - bar, 12, bar);
  });

  ctx.strokeStyle = p.muted;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(mid - 28, h / 2);
  ctx.lineTo(mid + 18, h / 2);
  ctx.moveTo(mid + 18, h / 2);
  ctx.lineTo(mid + 8, h / 2 - 8);
  ctx.moveTo(mid + 18, h / 2);
  ctx.lineTo(mid + 8, h / 2 + 8);
  ctx.stroke();

  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 120; i += 1) {
    const t = i / 120;
    const x = mid + 44 + t * (right - mid - 48);
    const z = (t - 0.5) / 0.18;
    const y = base - 68 * Math.exp(-0.5 * z * z);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  return true;
}

function drawBlueThumbnail(ctx, w, h, p) {
  const points = [
    [0.07, 0.36], [0.11, 0.72], [0.16, 0.51], [0.19, 0.18], [0.24, 0.62],
    [0.29, 0.78], [0.33, 0.33], [0.37, 0.58], [0.41, 0.22], [0.47, 0.49],
    [0.51, 0.69], [0.56, 0.41], [0.60, 0.15], [0.64, 0.55], [0.69, 0.29],
    [0.73, 0.73], [0.78, 0.45], [0.82, 0.19], [0.87, 0.64], [0.91, 0.38]
  ];
  const left = 22, right = w - 20, top = 18, bottom = h - 24;
  const X = (x) => left + x * (right - left);
  const Y = (y) => top + y * (bottom - top);
  const lineY = (x) => 0.60 - 0.22 * x;
  points.forEach(([x, y]) => {
    const px = X(x), py = Y(y), ly = Y(lineY(x));
    const side = Math.max(9, Math.min(24, Math.abs(py - ly) * 1.25));
    const leftSquare = py >= ly ? px : px - side;
    const topSquare = Math.min(py, ly);
    ctx.fillStyle = "rgba(199,102,74,0.30)";
    ctx.strokeStyle = "rgba(199,102,74,0.40)";
    ctx.fillRect(py >= ly ? px : px - side, Math.min(py, ly), side, side);
    ctx.strokeRect(leftSquare, topSquare, side, side);
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = p.coral;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(X(0.04), Y(lineY(0.04)));
  ctx.lineTo(X(0.96), Y(lineY(0.96)));
  ctx.stroke();
  return true;
}

function drawGalton(ctx, w, p) {
  const cx = w / 2, top = 18, gap = Math.min(24, (w - 52) / 7);
  ctx.fillStyle = p.line;
  for (let r = 0; r < 6; r += 1) {
    for (let k = 0; k <= r; k += 1) {
      ctx.beginPath();
      ctx.arc(cx + (k - r / 2) * gap, top + r * 14, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = p.coral;
  ctx.beginPath();
  ctx.arc(cx + gap * 0.8, top + 38, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawFiniteSampling(ctx, w, h, p) {
  for (let i = 0; i < 18; i += 1) {
    const x = 22 + i * ((w - 44) / 17);
    const y = 28 + ((i * 37) % 52);
    ctx.fillStyle = i % 5 === 0 ? p.coral : p.line;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, h - 28);
  ctx.lineTo(w - 28, 28);
  ctx.stroke();
}

function drawRandomNumbers(ctx, w, h, p) {
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 34; i += 1) {
    const x = 20 + i * ((w - 42) / 33);
    const y = h - 24 - (((i * 29 + 17) % 37) / 37) * 70;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = p.gold;
  for (let i = 0; i < 12; i += 1) ctx.fillRect(24 + i * 22, 22 + ((i * 7) % 34), 8, 8);
}

function drawBinomialPoisson(ctx, h, p) {
  const bars = [6, 18, 38, 58, 62, 48, 30, 15, 7];
  ctx.fillStyle = "rgba(0, 140, 140, 0.26)";
  bars.forEach((bar, i) => ctx.fillRect(30 + i * 20, h - 22 - bar, 12, bar));
  ctx.strokeStyle = p.coral;
  ctx.lineWidth = 2;
  ctx.beginPath();
  bars.forEach((bar, i) => {
    const x = 36 + i * 20, y = h - 24 - (bar + (i % 2 ? -3 : 4));
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  });
  ctx.stroke();
}

function drawElection(ctx, w, p) {
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  [34, 46, 42, 50, 58, 52, 56, 60].forEach((y, i) => {
    const x = 26 + i * 26;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  });
  ctx.stroke();
  ctx.strokeStyle = p.coral;
  ctx.beginPath();
  ctx.moveTo(24, 62);
  ctx.lineTo(w - 24, 62);
  ctx.stroke();
}
