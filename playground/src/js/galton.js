import { $, clamp, cssColor, fmt } from "./core.js";

export function initGaltonBoard() {
  const canvas = $("#galton-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const status = $("#galton-status");
  const startButton = $("#galton-start");
  const resetButton = $("#galton-reset");
  const stepButton = $("#galton-step");
  const finishButton = $("#galton-finish");
  const controls = $("#galton-controls");
  let rows = 30;
  let total = 300;
  let p = 0.5;
  let rate = 18;
  let counts = [];
  let active = [];
  let spawned = 0;
  let completed = 0;
  let running = false;
  let raf = 0;
  let lastTime = 0;
  let spawnCarry = 0;

  function readSettings() {
    rows = clamp(Math.round(Number($("#galton-rows").value) || 30), 4, 30);
    total = clamp(Math.round(Number($("#galton-balls").value) || 300), 1, 5000);
    p = clamp(Number($("#galton-prob").value) || 0.5, 0.01, 0.99);
    rate = clamp(Number($("#galton-rate").value) || 18, 1, 90);
    $("#galton-rows").value = rows;
    $("#galton-balls").value = total;
    $("#galton-prob").value = p;
    $("#galton-rate").value = rate;
  }

  function reset() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
    lastTime = 0;
    spawnCarry = 0;
    active = [];
    spawned = 0;
    completed = 0;
    readSettings();
    counts = new Array(rows + 1).fill(0);
    startButton.textContent = "Start";
    updateStatus();
    draw();
  }

  function makeBall() {
    const decisions = [];
    let bin = 0;
    for (let i = 0; i < rows; i += 1) {
      const right = Math.random() < p ? 1 : 0;
      decisions.push(right);
      bin += right;
    }
    return {
      decisions,
      bin,
      progress: 0,
      color: Math.random() < 0.5 ? cssColor("--accent", "#008c8c") : cssColor("--coral", "#c7664a")
    };
  }

  function spawn(count) {
    for (let i = 0; i < count && spawned < total && active.length < 90; i += 1) {
      active.push(makeBall());
      spawned += 1;
    }
  }

  function laneAt(ball, level) {
    let lane = 0;
    for (let i = 0; i < level; i += 1) lane += ball.decisions[i] || 0;
    return lane;
  }

  function updateStatus() {
    const expected = rows * p;
    const variance = rows * p * (1 - p);
    status.innerHTML = `
      <span><strong>${completed}</strong> balls landed</span>
      <span><strong>${fmt(expected, 3)}</strong> expected bin</span>
      <span><strong>${fmt(variance, 3)}</strong> variance</span>
    `;
  }

  function draw() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 860;
    const h = canvas.clientHeight || 560;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const ink = cssColor("--ink", "#172027");
    const muted = cssColor("--muted", "#5c6b77");
    const line = cssColor("--line", "#bac8d5");
    const surface = cssColor("--surface", "#ffffff");
    const accent = cssColor("--accent", "#008c8c");
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, w, h);

    const top = 36;
    const binBase = h - 36;
    const binTop = h - 152;
    const rowGap = (binTop - top) / (rows + 1);
    const gap = Math.min((w - 72) / Math.max(rows + 1, 5), 42);
    const center = w / 2;
    const xAt = (lane, level) => center + (lane - level / 2) * gap;
    const yAt = (level) => top + level * rowGap;

    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(30, binBase);
    ctx.lineTo(w - 30, binBase);
    ctx.stroke();

    const maxCount = Math.max(1, total / Math.sqrt(2 * Math.PI * rows * p * (1 - p)));
    const binWidth = Math.max(8, Math.min(34, (w - 76) / (rows + 1) * 0.72));
    counts.forEach((count, bin) => {
      const x = xAt(bin, rows);
      const barH = count ? Math.max(1, count / maxCount * 96) : 0;
      ctx.fillStyle = accent;
      ctx.fillRect(x - binWidth / 2, binBase - barH, binWidth, barH);
      ctx.strokeStyle = line;
      ctx.strokeRect(x - binWidth / 2, binTop, binWidth, binBase - binTop);
      ctx.fillStyle = muted;
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(bin), x, binBase + 16);
      ctx.textAlign = "left";
    });

    ctx.fillStyle = line;
    for (let level = 0; level < rows; level += 1) {
      for (let lane = 0; lane <= level; lane += 1) {
        ctx.beginPath();
        ctx.arc(xAt(lane, level), yAt(level), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    active.forEach((ball) => {
      const level = Math.min(rows - 1, Math.floor(ball.progress));
      const frac = Math.min(1, ball.progress - level);
      const startLane = laneAt(ball, level);
      const endLane = laneAt(ball, level + 1);
      const startX = xAt(startLane, level);
      const startY = yAt(level);
      const endX = level >= rows - 1 ? xAt(ball.bin, rows) : xAt(endLane, level + 1);
      const endY = level >= rows - 1 ? binTop - 12 : yAt(level + 1);
      const wobble = Math.sin(frac * Math.PI) * (ball.decisions[level] ? 6 : -6);
      const x = startX + (endX - startX) * frac + wobble;
      const y = startY + (endY - startY) * frac;
      ctx.fillStyle = ball.color;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(50, now - lastTime);
    lastTime = now;
    if (running && spawned < total) {
      spawnCarry += dt * rate / 1000;
      const count = Math.floor(spawnCarry);
      if (count > 0) {
        spawn(Math.min(count, 90 - active.length));
        spawnCarry -= count;
      }
    }
    const rowDuration = 150;
    active.forEach((ball) => { ball.progress += dt / rowDuration; });
    const stillActive = [];
    active.forEach((ball) => {
      if (ball.progress >= rows) {
        counts[ball.bin] += 1;
        completed += 1;
      } else {
        stillActive.push(ball);
      }
    });
    active = stillActive;
    updateStatus();
    draw();
    if ((running && spawned < total) || active.length) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
      running = false;
      lastTime = 0;
      startButton.textContent = "Start";
    }
  }

  function ensureAnimation() {
    if (!raf) raf = requestAnimationFrame(tick);
  }

  startButton.addEventListener("click", () => {
    running = !running;
    startButton.textContent = running ? "Pause" : "Start";
    ensureAnimation();
  });
  resetButton.addEventListener("click", reset);
  stepButton.addEventListener("click", () => {
    if (spawned >= total) return;
    spawn(1);
    ensureAnimation();
  });
  finishButton.addEventListener("click", () => {
    while (completed < total) {
      const ball = makeBall();
      counts[ball.bin] += 1;
      completed += 1;
      spawned += 1;
    }
    spawned = total;
    active = [];
    running = false;
    startButton.textContent = "Start";
    updateStatus();
    draw();
  });
  controls.addEventListener("input", reset);
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);
  reset();
}
