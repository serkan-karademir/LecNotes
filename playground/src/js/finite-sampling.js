import { $, clamp, cssColor, fmt } from "./core.js";
import { canvasSetup, simpleTable } from "./sim-common.js";

export function initFiniteSampling() {
  const canvas = $("#finite-canvas");
  if (!canvas) return;
  const status = $("#finite-status");
  const output = $("#finite-output");
  const controls = $("#finite-controls");
  let rows = [];

  function sample() {
    const N = clamp(Math.round(Number($("#finite-N").value) || 100), 5, 500);
    const n = clamp(Math.round(Number($("#finite-n").value) || 12), 1, Math.min(N, 100));
    $("#finite-N").value = N;
    $("#finite-n").value = n;
    rows = Array.from({ length: N }, (_, i) => ({ item: `x${i + 1}`, index: i + 1, u: Math.random() }))
      .sort((a, b) => b.u - a.u)
      .map((row, i) => ({ ...row, rank: i + 1, selected: i < n }));
    draw();
  }

  function draw() {
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const selected = rows.filter((row) => row.selected);
    const N = rows.length || 1;
    const pad = { l: 58, r: 24, t: 34, b: 58 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    [0, 0.5, 1].forEach((tick) => {
      const y = h - pad.b - tick * plotH;
      ctx.strokeStyle = line;
      ctx.globalAlpha = tick === 0 ? 1 : 0.38;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(fmt(tick, 1), 18, y + 4);
    });
    const barGap = N > 160 ? 0 : 1;
    const barW = Math.max(1, plotW / N - barGap);
    rows.sort((a, b) => a.index - b.index).forEach((row) => {
      const x = pad.l + (row.index - 1) / N * plotW;
      const barH = Math.max(1, row.u * plotH);
      ctx.fillStyle = row.selected ? coral : accent;
      ctx.globalAlpha = row.selected ? 0.96 : 0.72;
      ctx.fillRect(x, h - pad.b - barH, barW, barH);
      ctx.globalAlpha = 1;
    });
    [1, Math.ceil(N / 2), N].forEach((tick) => {
      const x = pad.l + (tick - 1) / Math.max(1, N - 1) * plotW;
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), x - 8, h - pad.b + 22);
    });
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("population index", pad.l + plotW / 2 - 44, h - 14);
    ctx.save();
    ctx.translate(16, pad.t + plotH / 2 + 42);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("random value", 0, 0);
    ctx.restore();
    const n = selected.length;
    status.innerHTML = "";
    output.innerHTML = simpleTable(
      ["Sample order", "Population item", "RAND", "Rank"],
      selected.slice(0, 24).map((row) => [String(row.rank), row.item, fmt(row.u, 5), String(row.rank)])
    );
  }

  $("#finite-resample").addEventListener("click", sample);
  controls.addEventListener("input", sample);
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);
  sample();
}
