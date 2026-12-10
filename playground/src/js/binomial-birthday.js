import { $, clamp, cssColor, fmt } from "./core.js";
import { logComb, logGamma } from "./stats.js";
import { canvasSetup } from "./sim-common.js";

export function initBinomialPoisson() {
  const canvas = $("#bp-canvas");
  if (!canvas) return;
  const status = $("#bp-status");
  const controls = $("#bp-controls");
  const maxN = 10000;
  let runner = 0;

  function poissonPmf(lambda, x) {
    return Math.exp(-lambda + x * Math.log(lambda) - logGamma(x + 1));
  }

  function render() {
    const n = clamp(Math.round(Number($("#bp-n").value) || 20), 1, maxN);
    const p = clamp(Number($("#bp-p").value) || 0.2, 0.001, 0.999);
    const lambda = n * p;
    $("#bp-n").value = n;
    $("#bp-p").value = p;
    const xmax = Math.min(n, Math.max(12, Math.ceil(lambda + 5 * Math.sqrt(Math.max(lambda, 0.001)))));
    const rows = Array.from({ length: xmax + 1 }, (_, x) => ({
      x,
      binom: x <= n ? Math.exp(logComb(n, x) + x * Math.log(p) + (n - x) * Math.log(1 - p)) : 0,
      pois: poissonPmf(lambda, x)
    }));
    draw(rows, lambda, n, p);
    const maxDiff = Math.max(...rows.map((row) => Math.abs(row.binom - row.pois)));
    status.innerHTML = `
      <span><strong>${fmt(lambda, 4)}</strong> lambda = np</span>
      <span><strong>${fmt(maxDiff, 5)}</strong> largest PMF gap</span>
      <span><strong>${fmt(p, 5)}</strong> binomial p</span>
    `;
  }

  function draw(rows, lambda, n, p) {
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const pad = { l: 56, r: 24, t: 34, b: 54 };
    const ymax = Math.max(...rows.flatMap((row) => [row.binom, row.pois])) * 1.18;
    const X = (x) => pad.l + x / Math.max(1, rows.length - 1) * (w - pad.l - pad.r);
    const Y = (y) => h - pad.b - y / ymax * (h - pad.t - pad.b);
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    const barW = Math.max(1, Math.min(6, (w - pad.l - pad.r) / rows.length * 0.55));
    rows.forEach((row) => {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.74;
      ctx.fillRect(X(row.x) - barW / 2, Y(row.binom), barW, h - pad.b - Y(row.binom));
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(X(row.x) - barW / 2, Y(row.binom), barW, h - pad.b - Y(row.binom));
    });
    ctx.strokeStyle = coral;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    rows.forEach((row, i) => i ? ctx.lineTo(X(row.x), Y(row.pois)) : ctx.moveTo(X(row.x), Y(row.pois)));
    ctx.stroke();
    [0, Math.floor((rows.length - 1) / 2), rows.length - 1].forEach((tick) => {
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), X(tick) - 6, h - pad.b + 22);
    });
    [0, ymax / 2, ymax].forEach((tick) => {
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
      ctx.fillText(fmt(tick, 3), 12, y + 4);
    });
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("x", pad.l + (w - pad.l - pad.r) / 2, h - 12);
  }

  $("#bp-reset").addEventListener("click", () => { $("#bp-n").value = 20; $("#bp-p").value = 0.2; render(); });
  $("#bp-step").addEventListener("click", () => { $("#bp-n").value = Math.min(maxN, Math.round(Number($("#bp-n").value) || 10) + 100); render(); });
  $("#bp-decrease-p").addEventListener("click", () => { $("#bp-p").value = Math.max(0.001, (Number($("#bp-p").value) || 0.2) * 0.9).toFixed(4); render(); });
  $("#bp-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(() => {
      const next = Math.min(maxN, Math.round(Number($("#bp-n").value) || 10) + 50);
      $("#bp-n").value = next;
      $("#bp-p").value = Math.max(0.001, (Number($("#bp-p").value) || 0.2) * 0.985).toFixed(4);
      render();
      if (next >= maxN) { clearInterval(runner); runner = 0; }
    }, 140);
  });
  $("#bp-stop").addEventListener("click", () => { if (runner) clearInterval(runner); runner = 0; });
  controls.addEventListener("input", render);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  render();
}

export function initBirthdayParadox() {
  const canvas = $("#birthday-canvas");
  if (!canvas) return;
  const status = $("#birthday-status");
  const counts = Array.from({ length: 12 }, () => Array(31).fill(0));
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let people = 0;
  let firstMatchAt = null;
  let runner = 0;

  function exactMatchProbability(n) {
    if (n > 365) return 1;
    let noMatch = 1;
    for (let i = 0; i < n; i += 1) {
      noMatch *= (365 - i) / 365;
    }
    return 1 - noMatch;
  }

  function stop() {
    if (runner) clearInterval(runner);
    runner = 0;
  }

  function reset() {
    stop();
    counts.forEach((month) => month.fill(0));
    people = 0;
    firstMatchAt = null;
    draw();
  }

  function addPerson() {
    const dayOfYear = Math.floor(Math.random() * 365);
    let remaining = dayOfYear;
    let month = 0;
    while (remaining >= daysInMonth[month]) {
      remaining -= daysInMonth[month];
      month += 1;
    }
    const matched = counts[month][remaining] > 0;
    counts[month][remaining] += 1;
    people += 1;
    if (matched && firstMatchAt === null) firstMatchAt = people;
    draw();
    return matched;
  }

  function draw() {
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const coral = cssColor("--coral", "#c7664a");
    const pad = { l: 58, r: 20, t: 32, b: 34 };
    const cellW = (w - pad.l - pad.r) / 31;
    const cellH = (h - pad.t - pad.b) / 12;
    const maxCount = Math.max(1, ...counts.flat());
    const sharedDates = counts.flat().filter((count) => count > 1).length;
    for (let m = 0; m < 12; m += 1) {
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(names[m], 12, pad.t + m * cellH + cellH * 0.65);
      for (let d = 0; d < 31; d += 1) {
        const x = pad.l + d * cellW;
        const y = pad.t + m * cellH;
        if (d >= daysInMonth[m]) {
          ctx.fillStyle = "rgba(92,107,119,0.08)";
        } else {
          const alpha = 0.08 + 0.72 * counts[m][d] / maxCount;
          ctx.fillStyle = `rgba(199,102,74,${alpha})`;
        }
        ctx.fillRect(x, y, Math.max(1, cellW - 1), Math.max(1, cellH - 1));
        if (counts[m][d] > 1) {
          ctx.strokeStyle = coral;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, Math.max(1, cellW - 3), Math.max(1, cellH - 3));
        }
        if (counts[m][d] > 0) {
          ctx.fillStyle = counts[m][d] > maxCount * 0.45 ? "#ffffff" : ink;
          ctx.font = "10px Segoe UI, sans-serif";
          ctx.fillText(String(counts[m][d]), x + cellW * 0.36, y + cellH * 0.64);
        }
      }
    }
    for (let day = 1; day <= 31; day += 1) {
      ctx.fillStyle = muted;
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(day), pad.l + (day - 0.5) * cellW, h - 12);
    }
    ctx.textAlign = "left";
    status.innerHTML = `
      <span><strong>${people}</strong> people</span>
      <span><strong>${sharedDates}</strong> shared dates</span>
      <span><strong>${firstMatchAt ?? "-"}</strong> first match</span>
      <span><strong>${fmt(exactMatchProbability(people), 4)}</strong> exact match probability</span>
    `;
  }

  $("#birthday-reset").addEventListener("click", reset);
  $("#birthday-one").addEventListener("click", addPerson);
  $("#birthday-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(() => {
      const matched = addPerson();
      if (matched || people >= 365) stop();
    }, 140);
  });
  $("#birthday-stop").addEventListener("click", stop);
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);
  reset();
}
