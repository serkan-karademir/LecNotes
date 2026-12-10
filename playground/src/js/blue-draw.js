import { clamp, cssColor, fmt } from "./core.js";
import { canvasSetup } from "./sim-common.js";

export function blueFit(data) {
  if (!data.length) return { intercept: 0, slope: 0 };
  const xbar = data.reduce((sum, row) => sum + row.x, 0) / data.length;
  const ybar = data.reduce((sum, row) => sum + row.y, 0) / data.length;
  let sxx = 0, sxy = 0;
  data.forEach((row) => {
    sxx += (row.x - xbar) ** 2;
    sxy += (row.x - xbar) * (row.y - ybar);
  });
  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  return { intercept: ybar - slope * xbar, slope };
}

export function blueMetrics(data, model) {
  if (!data.length) return { mse: NaN, rmse: NaN, r2: NaN, sse: NaN };
  const ybar = data.reduce((sum, row) => sum + row.y, 0) / data.length;
  let sse = 0, sst = 0;
  data.forEach((row) => {
    const residual = row.y - bluePredict(model, row.x);
    sse += residual ** 2;
    sst += (row.y - ybar) ** 2;
  });
  const mse = sse / data.length;
  const r2 = sst > 1e-12 ? 1 - sse / sst : (sse < 1e-12 ? 1 : NaN);
  return { mse, rmse: Math.sqrt(mse), r2, sse };
}

export function bluePredict(model, x) {
  return model.intercept + model.slope * x;
}

export function drawBluePlot(canvas, data, ols, current, showSquares = true) {
  const { ctx, w, h } = canvasSetup(canvas, 430);
  const line = cssColor("--line", "#bac8d5");
  const accent = cssColor("--accent", "#008c8c");
  const coral = cssColor("--coral", "#c7664a");
  const muted = cssColor("--muted", "#5c6b77");
  const pad = { l: 58, r: 28, t: 34, b: 58 };
  const plot = { left: pad.l, right: w - pad.r, top: pad.t, bottom: h - pad.b };
  const X = (x) => pad.l + clamp(x, 0, 1) * (w - pad.l - pad.r);
  const Y = (y) => h - pad.b - y * (h - pad.t - pad.b);
  blueAxes(ctx, w, h, pad, line, muted);
  if (showSquares) blueResidualSquares(ctx, data, current, X, Y, plot);
  data.forEach((row) => {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(X(row.x), Y(row.y), data.length > 900 ? 1.3 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
  blueLine(ctx, X, Y, ols, accent, 3);
  const moved = Math.abs(ols.intercept - current.intercept) + Math.abs(ols.slope - current.slope) > 0.0005;
  if (moved) blueLine(ctx, X, Y, current, coral, 2.4);
}

function blueAxes(ctx, w, h, pad, line, muted) {
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t);
  ctx.lineTo(pad.l, h - pad.b);
  ctx.lineTo(w - pad.r, h - pad.b);
  ctx.stroke();
  [0, 0.5, 1].forEach((tick) => {
    const x = pad.l + tick * (w - pad.l - pad.r);
    const y = h - pad.b - tick * (h - pad.t - pad.b);
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText(fmt(tick, 1), x - 7, h - pad.b + 22);
    ctx.fillText(fmt(tick, 1), 20, y + 4);
    if (tick > 0) {
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  ctx.fillStyle = muted;
  ctx.fillText("x", pad.l + (w - pad.l - pad.r) / 2, h - 14);
  ctx.save();
  ctx.translate(16, pad.t + (h - pad.t - pad.b) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("y", 0, 0);
  ctx.restore();
}

function blueResidualSquares(ctx, data, model, X, Y, plot) {
  const every = Math.max(1, Math.ceil(data.length / 120));
  const visible = data.length > 160 ? data.filter((_, i) => i % every === 0) : data;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.right - plot.left, plot.bottom - plot.top);
  ctx.clip();
  ctx.fillStyle = "rgba(199,102,74,0.18)";
  ctx.strokeStyle = "rgba(199,102,74,0.26)";
  visible.forEach((row) => {
    const px = X(row.x), py = Y(row.y), ly = Y(bluePredict(model, row.x));
    const side = Math.abs(py - ly);
    if (side < 1.5) return;
    const left = px + side <= plot.right ? px : px - side;
    const top = Math.min(py, ly);
    ctx.fillRect(left, top, side, side);
    ctx.strokeRect(left, top, side, side);
  });
  ctx.restore();
}

function blueLine(ctx, X, Y, model, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(bluePredict(model, 0)));
  ctx.lineTo(X(1), Y(bluePredict(model, 1)));
  ctx.stroke();
}
