import { $, clamp, cssColor, fmt } from "./core.js";
import { canvasSetup } from "./sim-common.js";

export function initGermanTank() {
  const canvas = $("#tank-canvas");
  if (!canvas) return;
  const repCanvas = $("#tank-rep-canvas");
  const diffCanvas = $("#tank-diff-canvas");
  const status = $("#tank-status");
  const controls = $("#tank-controls");
  let sample = [];
  let estimates = [];
  let runner = 0;

  function drawSample(N, k) {
    const keys = Array.from({ length: N }, (_, i) => ({ value: i + 1, u: Math.random() }));
    return keys.sort((a, b) => b.u - a.u).slice(0, k).map((row) => row.value);
  }

  function estimate(sample) {
    const m = Math.max(...sample);
    return Math.ceil(m + m / sample.length - 1);
  }

  function settings() {
    const N = clamp(Math.round(Number($("#tank-N").value) || 1000), 20, 10000);
    const k = clamp(Math.round(Number($("#tank-k").value) || 40), 1, Math.min(N, 500));
    const limit = clamp(Math.round(Number($("#tank-trials").value) || 400), 1, 3000);
    $("#tank-N").value = N;
    $("#tank-k").value = k;
    $("#tank-trials").value = limit;
    return { N, k, limit };
  }

  function trial() {
    const { N, k, limit } = settings();
    if (estimates.length >= limit) return;
    sample = drawSample(N, k).sort((a, b) => a - b);
    estimates.push(estimate(sample));
    draw(N);
  }

  function reset() {
    if (runner) clearInterval(runner);
    runner = 0;
    estimates = [];
    const { N } = settings();
    sample = [];
    draw(N);
  }

  function drawCurrent() {
    draw(settings().N);
  }

  function draw(N) {
    const single = sample.length ? estimate(sample) : NaN;
    const avg = estimates.length ? estimates.reduce((a, b) => a + b, 0) / estimates.length : NaN;
    const runningDiffs = [];
    let diffTotal = 0;
    estimates.forEach((value, i) => {
      diffTotal += value - N;
      runningDiffs.push(diffTotal / (i + 1));
    });
    const avgDiff = runningDiffs.length ? runningDiffs[runningDiffs.length - 1] : NaN;
    status.innerHTML = `
      <span><strong>${sample.length ? Math.max(...sample) : 0}</strong> observed maximum</span>
      <span><strong>${Number.isFinite(single) ? single : 0}</strong> latest estimate</span>
      <span><strong>${estimates.length}</strong> replications</span>
      <span><strong>${Number.isFinite(avg) ? fmt(avg, 2) : 0}</strong> mean estimate</span>
      <span><strong>${Number.isFinite(avgDiff) ? fmt(avgDiff, 2) : 0}</strong> mean error</span>
    `;
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const ink = cssColor("--ink", "#172027");
    const muted = cssColor("--muted", "#5c6b77");
    const pad = { l: 62, r: 28, t: 36, b: 60 };
    const xmax = 2 * N - 1;
    const ymax = N;
    const sampleSet = new Set(sample);
    const X = (value) => pad.l + (value - 1) / Math.max(1, xmax - 1) * (w - pad.l - pad.r);
    const Y = (value) => h - pad.b - value / ymax * (h - pad.t - pad.b);
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    [1, N, xmax].filter((v, i, a) => a.indexOf(v) === i).forEach((tick) => {
      const x = X(tick);
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), x - 10, h - pad.b + 22);
    });
    [0, Math.ceil(N / 2), N].forEach((tick) => {
      const y = Y(tick);
      ctx.strokeStyle = line;
      ctx.globalAlpha = tick === 0 ? 1 : 0.35;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), 18, y + 4);
    });
    const step = Math.max(1, Math.ceil(N / Math.max(1, w - pad.l - pad.r)));
    for (let plate = 1; plate <= N; plate += step) {
      const x = X(plate);
      const y = Y(plate);
      ctx.strokeStyle = sampleSet.has(plate) ? coral : accent;
      ctx.lineWidth = sampleSet.has(plate) ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, h - pad.b);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    sample.forEach((plate) => {
      const x = X(plate);
      ctx.strokeStyle = coral;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, h - pad.b);
      ctx.lineTo(x, Y(plate));
      ctx.stroke();
    });
    ctx.strokeStyle = "#d83f31";
    ctx.lineWidth = 3;
    if (Number.isFinite(single)) {
      const trueX = X(single);
      ctx.beginPath();
      ctx.moveTo(trueX, 36);
      ctx.lineTo(trueX, h - 48);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.font = "800 14px Segoe UI, sans-serif";
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("plate number / estimator scale", pad.l + (w - pad.l - pad.r) / 2 - 64, h - 14);
    ctx.save();
    ctx.translate(14, pad.t + (h - pad.t - pad.b) / 2 + 30);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("plate number", 0, 0);
    ctx.restore();

    if (!repCanvas) return;
    const setup = canvasSetup(repCanvas, 430);
    const rctx = setup.ctx, rw = setup.w, rh = setup.h;
    const rpad = { l: 62, r: 28, t: 36, b: 60 };
    const repMax = Math.max(N * 2 - 1, ...estimates, N);
    const RX = (i) => rpad.l + i / Math.max(1, estimates.length - 1) * (rw - rpad.l - rpad.r);
    const RY = (value) => rh - rpad.b - value / repMax * (rh - rpad.t - rpad.b);
    rctx.strokeStyle = line;
    rctx.beginPath();
    rctx.moveTo(rpad.l, rpad.t);
    rctx.lineTo(rpad.l, rh - rpad.b);
    rctx.lineTo(rw - rpad.r, rh - rpad.b);
    rctx.stroke();
    [1, Math.max(1, Math.ceil(estimates.length / 2)), Math.max(1, estimates.length)].filter((v, i, a) => a.indexOf(v) === i).forEach((tick) => {
      const x = RX(tick - 1);
      rctx.fillStyle = muted;
      rctx.font = "12px Segoe UI, sans-serif";
      rctx.fillText(String(tick), x - 10, rh - rpad.b + 22);
    });
    [1, N, repMax].filter((v, i, a) => a.indexOf(v) === i).forEach((tick) => {
      const y = RY(tick);
      rctx.strokeStyle = line;
      rctx.globalAlpha = tick === N ? 1 : 0.35;
      rctx.beginPath();
      rctx.moveTo(rpad.l, y);
      rctx.lineTo(rw - rpad.r, y);
      rctx.stroke();
      rctx.globalAlpha = 1;
      rctx.fillStyle = muted;
      rctx.font = "12px Segoe UI, sans-serif";
      rctx.fillText(String(tick), 18, y + 4);
    });
    rctx.strokeStyle = "#d83f31";
    rctx.lineWidth = 2.5;
    rctx.beginPath();
    rctx.moveTo(rpad.l, RY(N));
    rctx.lineTo(rw - rpad.r, RY(N));
    rctx.stroke();
    rctx.strokeStyle = accent;
    rctx.lineWidth = 1.8;
    rctx.beginPath();
    estimates.forEach((value, i) => {
      const x = RX(i);
      const y = RY(clamp(value, 1, repMax));
      if (i) rctx.lineTo(x, y); else rctx.moveTo(x, y);
    });
    rctx.stroke();
    rctx.fillStyle = ink;
    rctx.font = "800 14px Segoe UI, sans-serif";
    rctx.fillText("Estimate by replication", rpad.l, 22);
    rctx.fillStyle = muted;
    rctx.font = "12px Segoe UI, sans-serif";
    rctx.fillText("replication", rpad.l + (rw - rpad.l - rpad.r) / 2 - 26, rh - 14);
    rctx.save();
    rctx.translate(14, rpad.t + (rh - rpad.t - rpad.b) / 2 + 24);
    rctx.rotate(-Math.PI / 2);
    rctx.fillText("estimated N", 0, 0);
    rctx.restore();

    if (!diffCanvas) return;
    const diffSetup = canvasSetup(diffCanvas, 430);
    const dctx = diffSetup.ctx, dw = diffSetup.w, dh = diffSetup.h;
    const dpad = { l: 70, r: 28, t: 36, b: 60 };
    const maxAbsDiff = Math.max(1, ...runningDiffs.map((value) => Math.abs(value)));
    const diffMax = Math.ceil(maxAbsDiff * 1.15);
    const DX = (i) => dpad.l + i / Math.max(1, runningDiffs.length - 1) * (dw - dpad.l - dpad.r);
    const DY = (value) => dpad.t + (diffMax - value) / (2 * diffMax) * (dh - dpad.t - dpad.b);
    dctx.strokeStyle = line;
    dctx.beginPath();
    dctx.moveTo(dpad.l, dpad.t);
    dctx.lineTo(dpad.l, dh - dpad.b);
    dctx.lineTo(dw - dpad.r, dh - dpad.b);
    dctx.stroke();
    [1, Math.max(1, Math.ceil(runningDiffs.length / 2)), Math.max(1, runningDiffs.length)].filter((v, i, a) => a.indexOf(v) === i).forEach((tick) => {
      const x = DX(tick - 1);
      dctx.fillStyle = muted;
      dctx.font = "12px Segoe UI, sans-serif";
      dctx.fillText(String(tick), x - 10, dh - dpad.b + 22);
    });
    [-diffMax, 0, diffMax].forEach((tick) => {
      const y = DY(tick);
      dctx.strokeStyle = tick === 0 ? "#d83f31" : line;
      dctx.globalAlpha = tick === 0 ? 1 : 0.35;
      dctx.beginPath();
      dctx.moveTo(dpad.l, y);
      dctx.lineTo(dw - dpad.r, y);
      dctx.stroke();
      dctx.globalAlpha = 1;
      dctx.fillStyle = muted;
      dctx.font = "12px Segoe UI, sans-serif";
      dctx.fillText(fmt(tick, 0), 18, y + 4);
    });
    dctx.strokeStyle = accent;
    dctx.lineWidth = 1.8;
    dctx.beginPath();
    runningDiffs.forEach((value, i) => {
      const x = DX(i);
      const y = DY(value);
      if (i) dctx.lineTo(x, y); else dctx.moveTo(x, y);
    });
    dctx.stroke();
    dctx.fillStyle = ink;
    dctx.font = "800 14px Segoe UI, sans-serif";
    dctx.fillText("Running mean error", dpad.l, 22);
    dctx.fillStyle = muted;
    dctx.font = "12px Segoe UI, sans-serif";
    dctx.fillText("replication", dpad.l + (dw - dpad.l - dpad.r) / 2 - 26, dh - 14);
    dctx.save();
    dctx.translate(14, dpad.t + (dh - dpad.t - dpad.b) / 2 + 56);
    dctx.rotate(-Math.PI / 2);
    dctx.fillText("average estimate - true N", 0, 0);
    dctx.restore();
  }

  $("#tank-reset").addEventListener("click", reset);
  $("#tank-one").addEventListener("click", trial);
  $("#tank-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(() => {
      const { limit } = settings();
      if (estimates.length >= limit) {
        clearInterval(runner);
        runner = 0;
        return;
      }
      trial();
    }, 180);
  });
  $("#tank-stop").addEventListener("click", () => {
    if (runner) clearInterval(runner);
    runner = 0;
  });
  controls.addEventListener("input", reset);
  window.addEventListener("resize", drawCurrent);
  document.addEventListener("lab-theme-change", drawCurrent);
  reset();
}
