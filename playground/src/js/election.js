import { $, clamp, cssColor, fmt } from "./core.js";
import { normalInv } from "./stats.js";
import { canvasSetup } from "./sim-common.js";

export function initElectionDisclosure() {
  const canvas = $("#election-canvas");
  if (!canvas) return;
  const status = $("#election-status");
  const controls = $("#election-controls");
  let voters = [];
  let disclosed = 0;
  let runner = 0;

  function settings() {
    const N = clamp(Math.round(Number($("#election-N").value) || 1000), 100, 5000);
    const p = clamp(Number($("#election-p").value) || 0.4, 0.01, 0.99);
    const alpha = clamp(Number($("#election-alpha").value) || 0.05, 0.001, 0.2);
    const batch = clamp(Math.round(Number($("#election-batch").value) || 100), 10, N);
    $("#election-N").value = N;
    $("#election-p").value = p;
    $("#election-alpha").value = alpha;
    $("#election-batch").value = batch;
    return { N, p, alpha, batch };
  }

  function reset() {
    if (runner) clearInterval(runner);
    runner = 0;
    const { N, p } = settings();
    voters = Array.from({ length: N }, () => Math.random() < p ? 1 : 0);
    disclosed = 0;
    draw();
  }

  function discloseOne() {
    const { N, batch } = settings();
    disclosed = Math.min(N, disclosed + batch);
    draw();
  }

  function rowsForDisclosure() {
    const { N, alpha, batch } = settings();
    const z = normalInv(1 - alpha / 2);
    const rows = [];
    for (let n = batch; n <= disclosed; n += batch) {
      const slice = voters.slice(0, n);
      const phat = slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);
      const fpc = Math.sqrt(Math.max(0, (N - n) / Math.max(1, N - 1)));
      const se = Math.sqrt(phat * (1 - phat) / n) * fpc;
      rows.push({ n, phat, lo: Math.max(0, phat - z * se), hi: Math.min(1, phat + z * se) });
    }
    return rows;
  }

  function draw() {
    const { N, p, alpha, batch } = settings();
    const rows = rowsForDisclosure();
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const pad = { l: 56, r: 24, t: 34, b: 54 };
    const X = (n) => pad.l + n / N * (w - pad.l - pad.r);
    const Y = (v) => h - pad.b - v * (h - pad.t - pad.b);
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    [0, 0.25, 0.5, 0.75, 1].forEach((tick) => {
      const y = Y(tick);
      ctx.strokeStyle = line;
      ctx.globalAlpha = tick === 0 ? 1 : 0.28;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(fmt(tick, 2), 14, y + 4);
    });
    [0, Math.round(N / 2), N].forEach((tick) => {
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), X(tick) - 8, h - pad.b + 22);
    });
    rows.forEach((row) => {
      const x = X(row.n);
      ctx.strokeStyle = "rgba(199,102,74,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, Y(row.lo));
      ctx.lineTo(x, Y(row.hi));
      ctx.stroke();
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    rows.forEach((row, i) => i ? ctx.lineTo(X(row.n), Y(row.phat)) : ctx.moveTo(X(row.n), Y(row.phat)));
    ctx.stroke();
    ctx.strokeStyle = coral;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(pad.l, Y(0.5));
    ctx.lineTo(w - pad.r, Y(0.5));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ink;
    ctx.font = "800 14px Segoe UI, sans-serif";
    ctx.fillText("Disclosed sample proportion with finite-population confidence interval", pad.l, 22);
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("disclosed voters", pad.l + (w - pad.l - pad.r) / 2 - 38, h - 12);
    const final = rows[rows.length - 1];
    const se0 = final ? Math.sqrt(0.5 * 0.5 * Math.max(0, (N - final.n) / Math.max(1, N - 1)) / final.n) : NaN;
    const zScore = final && se0 > 0 ? (final.phat - 0.5) / se0 : NaN;
    status.innerHTML = `
      <span><strong>${disclosed}</strong> disclosed voters</span>
      <span><strong>${final ? fmt(final.phat, 4) : 0}</strong> p-hat</span>
      <span><strong>${final ? `[${fmt(final.lo, 3)}, ${fmt(final.hi, 3)}]` : "[]"}</strong> CI</span>
      <span><strong>${Number.isFinite(zScore) ? fmt(zScore, 3) : "complete"}</strong> z score vs 0.5</span>
    `;
  }

  $("#election-reset").addEventListener("click", reset);
  $("#election-one").addEventListener("click", discloseOne);
  $("#election-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(() => {
      discloseOne();
      if (disclosed >= settings().N) { clearInterval(runner); runner = 0; }
    }, 360);
  });
  $("#election-stop").addEventListener("click", () => { if (runner) clearInterval(runner); runner = 0; });
  controls.addEventListener("input", reset);
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);
  reset();
}
