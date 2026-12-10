import { clamp, fmt } from "./core.js";

export function drawChart(canvas, points, s, mode, samples, fixed) {
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 900, h = canvas.clientHeight || 420;
  canvas.width = w * ratio; canvas.height = h * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const pad = { l: 54, r: 18, t: 22, b: 42 };
  let xs = points.map((p) => p.x);
  let ys = points.map((p) => p.y).filter(Number.isFinite);
  if (mode === "simulate" && samples.length) {
    xs = xs.concat(samples);
  }
  let xmin = fixed.x ? fixed.xmin : Math.min(...xs);
  let xmax = fixed.x ? fixed.xmax : Math.max(...xs);
  let ymin = fixed.y ? fixed.ymin : 0;
  let ymax = fixed.y ? fixed.ymax : Math.max(...ys, 1e-6) * 1.12;
  if (xmax <= xmin) xmax = xmin + 1;
  if (ymax <= ymin) ymax = ymin + 1;
  const X = (x) => pad.l + (x - xmin) / (xmax - xmin) * (w - pad.l - pad.r);
  const Y = (y) => h - pad.b - (y - ymin) / (ymax - ymin) * (h - pad.t - pad.b);
  ctx.strokeStyle = "#bac8d5"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, h - pad.b); ctx.lineTo(w - pad.r, h - pad.b); ctx.stroke();
  ctx.fillStyle = "#5c6b77"; ctx.font = "12px Segoe UI, sans-serif";
  for (let i = 0; i <= 4; i += 1) {
    const yv = ymin + (ymax - ymin) * i / 4;
    const yy = Y(yv);
    ctx.strokeStyle = "#e0e7ed"; ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(w - pad.r, yy); ctx.stroke();
    ctx.fillText(fmt(yv, 3), 8, yy + 4);
  }
  for (let i = 0; i <= 5; i += 1) {
    const xv = xmin + (xmax - xmin) * i / 5;
    ctx.fillText(fmt(xv, 2), X(xv) - 10, h - 16);
  }
  ctx.fillStyle = "#5c6b77";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.fillText("x", pad.l + (w - pad.l - pad.r) / 2, h - 4);
  if (mode === "simulate" && samples.length) {
    const bins = s.discrete ? points.map((p) => p.x) : Array.from({ length: 28 }, (_, i) => xmin + (xmax - xmin) * i / 27);
    const counts = new Array(s.discrete ? bins.length : bins.length - 1).fill(0);
    samples.forEach((v) => {
      if (s.discrete) {
        const idx = bins.indexOf(Math.round(v));
        if (idx >= 0) counts[idx] += 1;
      } else {
        const idx = Math.max(0, Math.min(bins.length - 2, Math.floor((v - xmin) / (xmax - xmin) * (bins.length - 1))));
        counts[idx] += 1;
      }
    });
    const binWidth = s.discrete ? 1 : (xmax - xmin) / Math.max(1, bins.length - 1);
    ctx.fillStyle = "rgba(0, 140, 140, 0.56)";
    counts.forEach((c, i) => {
      const x0 = s.discrete ? X(bins[i]) : X(bins[i] + binWidth / 2);
      const barW = s.discrete ? Math.min(34, Math.max(8, (w - pad.l - pad.r) / Math.max(1, bins.length) * 0.48)) : Math.max(3, (w - pad.l - pad.r) / (bins.length - 1));
      const heightValue = samples.length ? (s.discrete ? c / samples.length : c / (samples.length * binWidth)) : 0;
      const barTop = Y(heightValue);
      ctx.fillRect(x0 - barW / 2, barTop, barW, h - pad.b - barTop);
    });
  }
  if (mode !== "visualize") {
    ctx.strokeStyle = mode === "simulate" ? "#c7664a" : "#008c8c";
    ctx.fillStyle = mode === "simulate" ? "rgba(199,102,74,0.14)" : "rgba(0,140,140,0.18)";
    ctx.lineWidth = 2.2;
    if (s.discrete && mode !== "cdf" && mode !== "survival") {
      points.forEach((p) => {
        const bw = Math.min(34, Math.max(8, (w - pad.l - pad.r) / Math.max(1, points.length) * 0.48));
        ctx.fillStyle = mode === "simulate" ? "rgba(199,102,74,0.22)" : "rgba(0,140,140,0.68)";
        ctx.strokeStyle = mode === "simulate" ? "#c7664a" : "#008c8c";
        ctx.fillRect(X(p.x) - bw / 2, Y(p.y), bw, h - pad.b - Y(p.y));
        ctx.strokeRect(X(p.x) - bw / 2, Y(p.y), bw, h - pad.b - Y(p.y));
      });
    } else {
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y)));
      ctx.stroke();
    }
  }
  if (mode === "visualize") {
    const value = samples.length ? samples[samples.length - 1] : s.sample();
    ctx.fillStyle = "#172027";
    ctx.font = "700 18px Segoe UI, sans-serif";
    ctx.fillText(`One generated value: ${fmt(value, 4)}`, pad.l, pad.t + 28);
    ctx.fillStyle = "#008c8c";
    const xx = X(clamp(value, xmin, xmax));
    ctx.beginPath(); ctx.arc(xx, h * 0.55, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#008c8c"; ctx.beginPath(); ctx.moveTo(xx, pad.t + 48); ctx.lineTo(xx, h - pad.b); ctx.stroke();
  }
}
