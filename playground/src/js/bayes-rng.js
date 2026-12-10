import { $, cssColor, fmt } from "./core.js";
import { canvasSetup, simpleTable } from "./sim-common.js";

export function initBayesSimulation() {
  const canvas = $("#bayes-canvas");
  if (!canvas) return;
  const status = $("#bayes-status");
  const counts = { RR: 0, WW: 0, RW: 0, R: 0, W: 0, RR_R: 0, RW_R: 0 };
  let total = 0;
  let runner = 0;

  function oneDraw() {
    const cards = ["RR", "WW", "RW"];
    const card = cards[Math.floor(Math.random() * cards.length)];
    const front = card === "RR" ? "R" : card === "WW" ? "W" : (Math.random() < 0.5 ? "R" : "W");
    counts[card] += 1;
    counts[front] += 1;
    if (card === "RR" && front === "R") counts.RR_R += 1;
    if (card === "RW" && front === "R") counts.RW_R += 1;
    total += 1;
  }

  function simulate(n) {
    for (let i = 0; i < n; i += 1) oneDraw();
    draw();
  }

  function reset() {
    if (runner) clearInterval(runner);
    runner = 0;
    Object.keys(counts).forEach((key) => { counts[key] = 0; });
    total = 0;
    draw();
  }

  function draw() {
    const { ctx, w, h } = canvasSetup(canvas, 260);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const gold = cssColor("--gold", "#b8892e");
    const ink = cssColor("--ink", "#172027");
    const muted = cssColor("--muted", "#5c6b77");
    function roundRect(x, y, ww, hh, radius) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + ww - radius, y);
      ctx.quadraticCurveTo(x + ww, y, x + ww, y + radius);
      ctx.lineTo(x + ww, y + hh - radius);
      ctx.quadraticCurveTo(x + ww, y + hh, x + ww - radius, y + hh);
      ctx.lineTo(x + radius, y + hh);
      ctx.quadraticCurveTo(x, y + hh, x, y + hh - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
    function drawFace(letter, x, y) {
      ctx.fillStyle = letter === "R" ? "#d83f31" : "#ffffff";
      ctx.strokeStyle = "#101820";
      ctx.lineWidth = 2;
      roundRect(x, y, 54, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = letter === "R" ? "#ffffff" : "#101820";
      ctx.font = "900 26px Segoe UI, sans-serif";
      ctx.fillText(letter, x + 17, y + 32);
    }
    [["RR", accent], ["RW", coral], ["WW", gold]].forEach(([card, color], i) => {
      const y = 46 + i * 122;
      const x = 70;
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      roundRect(x - 16, y - 16, 156, 88, 12);
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.stroke();
      drawFace(card[0], x, y);
      drawFace(card[1], x + 66, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 140, y + 24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.font = "800 13px Segoe UI, sans-serif";
      ctx.fillText(`${counts[card]} draws`, x + 166, y + 29);
    });
    const frontR = Math.max(1, counts.R);
    const posterior = counts.R ? counts.RR_R / frontR : 0;
    ctx.fillStyle = accent;
    ctx.fillRect(w * 0.66, h - 72 - posterior * 260, 70, posterior * 260);
    ctx.strokeStyle = accent;
    ctx.strokeRect(w * 0.66, h - 332, 70, 260);
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h - 72 - (2 / 3) * 260);
    ctx.lineTo(w * 0.80, h - 72 - (2 / 3) * 260);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = "800 15px Segoe UI, sans-serif";
    ctx.fillText("Estimated P(RR | front face is R)", w * 0.48, 40);
    ctx.font = "900 30px Segoe UI, sans-serif";
    ctx.fillText(fmt(posterior, 4), w * 0.68, h - 350);
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("exact value: 2/3", w * 0.66, h - 34);
    status.innerHTML = `
      <span><strong>${total}</strong> replications</span>
      <span><strong>${counts.R}</strong> front R</span>
      <span><strong>${fmt(posterior, 4)}</strong> posterior</span>
    `;
  }

  $("#bayes-one").addEventListener("click", () => simulate(1));
  $("#bayes-start").addEventListener("click", () => {
    if (runner) return;
    runner = setInterval(() => simulate(6), 160);
  });
  $("#bayes-stop").addEventListener("click", () => {
    if (runner) clearInterval(runner);
    runner = 0;
  });
  $("#bayes-reset").addEventListener("click", reset);
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);
  reset();
}

export function initRandomNumbers() {
  const canvas = $("#rng-canvas");
  if (!canvas) return;
  const status = $("#rng-status");
  const output = $("#rng-output");
  const controls = $("#rng-controls");

  function lcg(a, c, m, seed, count) {
    const rows = [];
    let x = seed;
    for (let i = 0; i < count; i += 1) {
      x = ((a * x + c) % m + m) % m;
      rows.push({ n: i + 1, x, u: x / m });
    }
    return rows;
  }

  function render() {
    const a = Math.round(Number($("#rng-a").value) || 6);
    const c = Math.round(Number($("#rng-c").value) || 23);
    const m = Math.max(2, Math.round(Number($("#rng-m").value) || 37));
    const seed = Math.round(Number($("#rng-seed").value) || 66);
    const count = m + 1;
    const rows = lcg(a, c, m, seed, count);
    draw(rows, m);
    output.innerHTML = simpleTable(
      ["n", "LCG x_n", "LCG u_n"],
      rows.map((row) => [String(row.n), String(row.x), fmt(row.u, 5)])
    );
    const seen = new Map();
    let period = "";
    rows.forEach((row) => {
      if (period === "" && seen.has(row.x)) period = String(row.n - seen.get(row.x));
      seen.set(row.x, row.n);
    });
    status.innerHTML = `
      <span><strong>${a}x+${c} mod ${m}</strong> LCG rule</span>
      <span><strong>${period || "not repeated"}</strong> observed period</span>
      <span><strong>${m}</strong> possible states</span>
    `;
  }

  function draw(rows, m) {
    const { ctx, w, h } = canvasSetup(canvas, 430);
    const line = cssColor("--line", "#bac8d5");
    const accent = cssColor("--accent", "#008c8c");
    const coral = cssColor("--coral", "#c7664a");
    const muted = cssColor("--muted", "#5c6b77");
    const ink = cssColor("--ink", "#172027");
    const pad = { l: 42, r: 24, t: 34, b: 44 };
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, h - pad.b);
    ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    const X = (i, n) => pad.l + i / Math.max(1, n - 1) * (w - pad.l - pad.r);
    const Y = (u) => h - pad.b - u * (h - pad.t - pad.b);
    [0, 0.5, 1].forEach((tick) => {
      const y = Y(tick);
      ctx.strokeStyle = line;
      ctx.globalAlpha = tick === 0 ? 1 : 0.38;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(fmt(tick, 1), 12, y + 4);
    });
    [1, Math.ceil(rows.length / 2), rows.length].forEach((tick) => {
      const x = X(tick - 1, rows.length);
      ctx.fillStyle = muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(String(tick), x - 8, h - pad.b + 22);
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    rows.forEach((row, i) => i ? ctx.lineTo(X(i, rows.length), Y(row.u)) : ctx.moveTo(X(i, rows.length), Y(row.u)));
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = "800 14px Segoe UI, sans-serif";
    ctx.fillText("LCG sequence", 24, 22);
    ctx.fillStyle = muted;
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText("iteration", pad.l + (w - pad.l - pad.r) / 2 - 20, h - 12);
    ctx.save();
    ctx.translate(14, pad.t + (h - pad.t - pad.b) / 2 + 44);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("normalized value", 0, 0);
    ctx.restore();

  }

  $("#rng-generate").addEventListener("click", render);
  controls.addEventListener("input", render);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  render();
}
