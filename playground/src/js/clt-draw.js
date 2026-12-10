import { cssColor, fmt } from "./core.js";
import { normalPdf } from "./stats.js";

function setup(canvas, minHeight = 270) {
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 920;
  const h = Math.max(canvas.clientHeight || minHeight, minHeight);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = cssColor("--surface", "#fff");
  ctx.fillRect(0, 0, w, h);
  return { ctx, w, h };
}

function palette() {
  return {
    muted: cssColor("--muted", "#5c6b77"),
    line: cssColor("--line", "#bac8d5"),
    accent: cssColor("--accent", "#008c8c"),
    coral: "rgba(199, 102, 74, 0.72)",
    purple: "rgba(151, 63, 166, 0.72)"
  };
}

function frame(ctx, w, h, xMin, xMax, yMax) {
  const pad = { l: 56, r: 22, t: 24, b: 46 };
  const X = (x) => pad.l + (x - xMin) / (xMax - xMin || 1) * (w - pad.l - pad.r);
  const Y = (y) => h - pad.b - y / (yMax || 1) * (h - pad.t - pad.b);
  return { pad, X, Y, base: h - pad.b };
}

function drawAxes(ctx, w, h, f, colors, xMin, xMax, yMax, labels = {}) {
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(f.pad.l, f.pad.t);
  ctx.lineTo(f.pad.l, f.base);
  ctx.lineTo(w - f.pad.r, f.base);
  ctx.stroke();
  ctx.fillStyle = colors.muted;
  ctx.font = "12px Inter, sans-serif";
  ctx.textBaseline = "middle";
  [0, yMax / 2, yMax].forEach((value) => {
    const y = f.Y(value);
    ctx.strokeStyle = colors.line;
    ctx.beginPath();
    ctx.moveTo(f.pad.l - 4, y);
    ctx.lineTo(f.pad.l, y);
    ctx.stroke();
    ctx.fillStyle = colors.muted;
    ctx.textAlign = "right";
    ctx.fillText(fmt(value, 3), f.pad.l - 8, y);
  });
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(fmt(xMin, 3), f.pad.l, h - 16);
  ctx.textAlign = "right";
  ctx.fillText(fmt(xMax, 3), w - f.pad.r, h - 16);
  ctx.font = "650 12px Inter, sans-serif";
  if (labels.x) {
    ctx.textAlign = "center";
    ctx.fillText(labels.x, (f.pad.l + w - f.pad.r) / 2, h - 8);
  }
  if (labels.y) {
    ctx.save();
    ctx.translate(13, (f.pad.t + f.base) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText(labels.y, 0, 0);
    ctx.restore();
  }
}

function axisRange(state, mean, sd) {
  const min = state.x0 - 0.5 * state.dx;
  const max = state.x0 + (state.probs.length - 0.5) * state.dx;
  if (!Number.isFinite(sd) || sd <= 0) return [min, max];
  return [Math.min(min, mean - 4.2 * sd), Math.max(max, mean + 4.2 * sd)];
}

function ordinates(state) {
  return state.probs.map((p) => state.discrete ? p : p / state.dx);
}

function drawBars(ctx, f, state, ys, colors) {
  const width = Math.max(2, Math.abs(f.X(state.x0 + state.dx) - f.X(state.x0)) * 0.8);
  ctx.fillStyle = "rgba(0, 140, 140, 0.55)";
  ys.forEach((y, i) => {
    const x = state.x0 + i * state.dx;
    ctx.fillRect(f.X(x) - width / 2, f.Y(y), width, f.base - f.Y(y));
  });
}

function drawCurve(ctx, f, state, ys, colors) {
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ys.forEach((y, i) => {
    const x = state.x0 + i * state.dx;
    i ? ctx.lineTo(f.X(x), f.Y(y)) : ctx.moveTo(f.X(x), f.Y(y));
  });
  ctx.stroke();
}

function drawArrow(ctx, x1, x2, y, label, colors) {
  const dir = x2 >= x1 ? 1 : -1;
  ctx.strokeStyle = colors.coral;
  ctx.fillStyle = colors.coral;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y);
  ctx.lineTo(x2 - dir * 6, y - 3.5);
  ctx.lineTo(x2 - dir * 6, y + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.font = "650 12px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, (x1 + x2) / 2, y - 7);
}

function drawSampleMarkers(ctx, f, samples, colors) {
  if (!samples?.length) return;
  const yTop = f.pad.t + 7;
  const yBottom = f.base;
  samples.slice(-40).forEach((x, index, arr) => {
    if (!Number.isFinite(x)) return;
    const alpha = 0.22 + 0.5 * ((index + 1) / arr.length);
    const px = f.X(x);
    ctx.strokeStyle = `rgba(211, 63, 49, ${alpha})`;
    ctx.lineWidth = index === arr.length - 1 ? 1.7 : 1.05;
    ctx.beginPath();
    ctx.moveTo(px, yTop);
    ctx.lineTo(px, yBottom);
    ctx.stroke();
  });
}

function drawMarkers(ctx, f, mean, sd, colors, meanLabel, sdLabel, opts = {}) {
  if (!Number.isFinite(mean)) return;
  const yTop = f.pad.t + 7;
  const yBottom = f.base;
  const m = f.X(mean);
  ctx.strokeStyle = colors.purple;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(m, yTop);
  ctx.lineTo(m, yBottom);
  ctx.stroke();
  ctx.fillStyle = colors.purple;
  ctx.font = "650 13px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(meanLabel, m, yTop - 4);
  if (opts.meanOnly || !Number.isFinite(sd) || sd <= 0) return;
  ctx.setLineDash([3, 5]);
  [mean - sd, mean + sd].forEach((x) => {
    const px = f.X(x);
    ctx.strokeStyle = colors.coral;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(px, yTop + 17);
    ctx.lineTo(px, yBottom);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  const y = f.pad.t + 62;
  drawArrow(ctx, m - 8, f.X(mean - sd) + 8, y, sdLabel, colors);
  drawArrow(ctx, m + 8, f.X(mean + sd) - 8, y, sdLabel, colors);
}

function drawNormal(ctx, f, xMin, xMax, colors) {
  ctx.strokeStyle = "rgba(199, 102, 74, 0.82)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= 180; i += 1) {
    const x = xMin + (xMax - xMin) * i / 180;
    const y = normalPdf(x);
    i ? ctx.lineTo(f.X(x), f.Y(y)) : ctx.moveTo(f.X(x), f.Y(y));
  }
  ctx.stroke();
}

export function drawCltDistribution(canvas, state, opts) {
  const { ctx, w, h } = setup(canvas);
  const colors = palette();
  if (!state?.probs?.length) return;
  const [xMin, xMax] = opts.xRange || axisRange(state, opts.mean, opts.sd);
  const ys = ordinates(state);
  const yMax = Math.max(...ys, opts.normal ? normalPdf(0) : 0.001) * 1.24;
  const f = frame(ctx, w, h, xMin, xMax, yMax);
  drawAxes(ctx, w, h, f, colors, xMin, xMax, yMax, {
    x: opts.xLabel ?? "x",
    y: opts.yLabel ?? (state.discrete ? "probability" : "density")
  });
  if (state.discrete || state.probs.length < 90) drawBars(ctx, f, state, ys, colors);
  else drawCurve(ctx, f, state, ys, colors);
  drawSampleMarkers(ctx, f, opts.samples, colors);
  if (opts.normal) drawNormal(ctx, f, xMin, xMax, colors);
  if (opts.markers !== false) drawMarkers(ctx, f, opts.mean, opts.sd, colors, opts.meanLabel, opts.sdLabel, opts);
}
