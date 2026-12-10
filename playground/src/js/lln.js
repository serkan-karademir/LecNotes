import { $, $$, clamp, cssColor, distributions, escapeHtml, fmt, labelHtml, typesetMath } from "./core.js";
import { spec } from "./distribution-model.js";
import { makeCltSourceState } from "./clt-model.js";
import { drawCltDistribution } from "./clt-draw.js";

const LLN_RUN_DELAY_MS = 360;
const LLN_FAST_DELAY_MS = 60;
const LLN_RUN_BATCH_SIZE = 1;
const LLN_FAST_BATCH_SIZE = 75;

function setupLlnCanvas(canvas, minHeight = 270) {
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

function llnPalette() {
  return {
    muted: cssColor("--muted", "#5c6b77"),
    line: cssColor("--line", "#bac8d5"),
    accent: cssColor("--accent", "#008c8c"),
    coral: "rgba(211, 63, 49, 0.78)",
    purple: "rgba(151, 63, 166, 0.78)"
  };
}

function drawAxisLabels(ctx, w, h, f, colors, xMax, yMin, yMax) {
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
  [yMin, (yMin + yMax) / 2, yMax].forEach((value) => {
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

  const xTicks = Array.from(new Set([1, Math.max(1, Math.round(xMax / 2)), xMax]));
  ctx.textBaseline = "alphabetic";
  xTicks.forEach((value) => {
    const x = f.X(value);
    ctx.strokeStyle = colors.line;
    ctx.beginPath();
    ctx.moveTo(x, f.base);
    ctx.lineTo(x, f.base + 4);
    ctx.stroke();
    ctx.fillStyle = colors.muted;
    ctx.textAlign = value === xMax ? "right" : value === 1 ? "left" : "center";
    ctx.fillText(String(value), x, h - 16);
  });

  ctx.font = "650 12px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("n", (f.pad.l + w - f.pad.r) / 2, h - 8);
  ctx.save();
  ctx.translate(13, (f.pad.t + f.base) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("running mean", 0, 0);
  ctx.restore();
}

function drawRunningMean(canvas, means, mu, sd) {
  const { ctx, w, h } = setupLlnCanvas(canvas);
  const colors = llnPalette();
  if (!Number.isFinite(mu)) return;

  const pad = { l: 56, r: 22, t: 24, b: 46 };
  const xMax = Math.max(20, means.length || 1);
  const values = means.length ? [...means, mu] : [mu - Math.max(1, sd || 1), mu, mu + Math.max(1, sd || 1)];
  let yMin = Math.min(...values);
  let yMax = Math.max(...values);
  const spread = Math.max(0.5, (yMax - yMin) * 0.14);
  yMin -= spread;
  yMax += spread;
  const f = {
    pad,
    base: h - pad.b,
    X: (x) => pad.l + ((x - 1) / Math.max(1, xMax - 1)) * (w - pad.l - pad.r),
    Y: (y) => h - pad.b - ((y - yMin) / Math.max(1e-9, yMax - yMin)) * (h - pad.t - pad.b)
  };

  drawAxisLabels(ctx, w, h, f, colors, xMax, yMin, yMax);

  const muY = f.Y(mu);
  ctx.strokeStyle = colors.purple;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(f.pad.l, muY);
  ctx.lineTo(w - f.pad.r, muY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = colors.purple;
  ctx.font = "650 13px Inter, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`\u03bc = ${fmt(mu, 3)}`, f.pad.l + 8, muY - 7);

  if (!means.length) return;
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  means.forEach((value, index) => {
    const x = f.X(index + 1);
    const y = f.Y(value);
    index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();

  const latestX = f.X(means.length);
  const latestY = f.Y(means[means.length - 1]);
  ctx.fillStyle = colors.coral;
  ctx.beginPath();
  ctx.arc(latestX, latestY, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function initLlnSimulation() {
  const select = $("#lln-distribution");
  if (!select) return;
  const paramsRoot = $("#lln-params");
  const status = $("#lln-status");
  const warning = $("#lln-warning");
  const sourceCanvas = $("#lln-x-canvas");
  const meanCanvas = $("#lln-mean-canvas");
  const resetButton = $("#lln-reset");
  const drawButton = $("#lln-draw");
  const runButton = $("#lln-run");
  const fastButton = $("#lln-fast");
  const stopButton = $("#lln-stop");
  const paramState = {};
  let sourceState = null;
  let draws = [];
  let runningMeans = [];
  let runningTotal = 0;
  let timer = 0;

  const choices = distributions.filter((dist) => dist.parameters?.length);
  select.innerHTML = choices.map((dist) => `<option value="${escapeHtml(dist.slug)}">${escapeHtml(dist.title)}</option>`).join("");
  select.value = "exponential";

  function selectedDist() {
    return choices.find((dist) => dist.slug === select.value) || choices[0];
  }

  function defaults(dist) {
    const existing = paramState[dist.slug] || {};
    paramState[dist.slug] = Object.fromEntries(dist.parameters.map((p) => [p.name, existing[p.name] ?? p.value]));
    return paramState[dist.slug];
  }

  function renderParamControls() {
    const dist = selectedDist();
    const values = defaults(dist);
    paramsRoot.innerHTML = dist.parameters.map((p) => `
      <label>${labelHtml(p.label || p.name)}
        <input class="lln-param" name="${escapeHtml(p.name)}" type="number"
          value="${escapeHtml(values[p.name])}" min="${escapeHtml(p.min)}" max="${escapeHtml(p.max)}"
          step="${escapeHtml(p.step || 1)}">
      </label>
    `).join("");
    typesetMath(paramsRoot);
  }

  function readParams() {
    const dist = selectedDist();
    const values = defaults(dist);
    $$(".lln-param", paramsRoot).forEach((input) => {
      const p = dist.parameters.find((entry) => entry.name === input.name);
      const raw = Number(input.value);
      const min = Number(p?.min ?? -Infinity);
      const max = Number(p?.max ?? Infinity);
      const next = p?.integer ? Math.round(raw) : raw;
      values[input.name] = Number.isFinite(next) ? clamp(next, min, max) : (p?.value ?? 0);
      input.value = values[input.name];
    });
    return values;
  }

  function currentSpec() {
    return spec(selectedDist().slug, readParams());
  }

  function finiteMoments(s) {
    return Number.isFinite(s.mean) && Number.isFinite(s.variance) && s.variance > 0;
  }

  function stopRun() {
    if (!timer) return;
    window.clearTimeout(timer);
    timer = 0;
    render();
  }

  function startRun(batchSize, delayMs) {
    if (timer) return;
    timer = -1;
    const tick = () => {
      drawBatch(batchSize);
      if (timer) timer = window.setTimeout(tick, delayMs);
    };
    tick();
  }

  function resetSimulation() {
    const s = currentSpec();
    sourceState = finiteMoments(s) ? makeCltSourceState(s) : null;
    draws = [];
    runningMeans = [];
    runningTotal = 0;
  }

  function drawOnce(s) {
    const x = s.sample();
    if (!Number.isFinite(x)) return false;
    runningTotal += x;
    draws.push(x);
    runningMeans.push(runningTotal / draws.length);
    return true;
  }

  function drawBatch(count) {
    const s = currentSpec();
    if (!finiteMoments(s)) {
      stopRun();
      render();
      return;
    }
    for (let i = 0; i < count; i += 1) {
      if (!drawOnce(s)) break;
    }
    render();
  }

  function updateButtons(ok) {
    drawButton.disabled = !ok || Boolean(timer);
    runButton.disabled = !ok || Boolean(timer);
    fastButton.disabled = !ok || Boolean(timer);
    stopButton.disabled = !timer;
  }

  function updateStatus(dist, s, ok) {
    const latest = draws.length ? fmt(draws[draws.length - 1], 4) : "-";
    const xbar = runningMeans.length ? fmt(runningMeans[runningMeans.length - 1], 4) : "-";
    status.innerHTML = `
      <span><strong>${escapeHtml(String(draws.length))}</strong>\\(n\\)</span>
      <span><strong>${escapeHtml(fmt(s.mean, 4))}</strong>\\(\\mu\\)</span>
      <span><strong>${escapeHtml(latest)}</strong>latest \\(X_i\\)</span>
      <span><strong>${escapeHtml(xbar)}</strong>\\(\\overline X_n\\)</span>
    `;
    typesetMath(status);
    if (!ok) {
      warning.hidden = false;
      warning.textContent = "This parameter choice does not give a finite positive variance, so the LLN path cannot be drawn.";
    } else {
      warning.hidden = true;
    }
  }

  function render() {
    const dist = selectedDist();
    const s = currentSpec();
    const ok = finiteMoments(s) && sourceState;
    const sd = Math.sqrt(s.variance);
    if (sourceState) {
      drawCltDistribution(sourceCanvas, sourceState, {
        mean: s.mean,
        meanLabel: "\u03bc",
        meanOnly: true,
        samples: draws,
        xLabel: "x"
      });
    } else {
      setupLlnCanvas(sourceCanvas);
    }
    drawRunningMean(meanCanvas, runningMeans, s.mean, sd);
    updateStatus(dist, s, ok);
    updateButtons(ok);
  }

  select.addEventListener("change", () => {
    stopRun();
    renderParamControls();
    resetSimulation();
    render();
  });
  paramsRoot.addEventListener("input", () => {
    stopRun();
    resetSimulation();
    render();
  });
  resetButton.addEventListener("click", () => {
    stopRun();
    resetSimulation();
    render();
  });
  drawButton.addEventListener("click", () => drawBatch(1));
  runButton.addEventListener("click", () => {
    startRun(LLN_RUN_BATCH_SIZE, LLN_RUN_DELAY_MS);
  });
  fastButton.addEventListener("click", () => {
    startRun(LLN_FAST_BATCH_SIZE, LLN_FAST_DELAY_MS);
  });
  stopButton.addEventListener("click", stopRun);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  renderParamControls();
  resetSimulation();
  render();
}
