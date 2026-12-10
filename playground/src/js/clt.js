import { $, $$, clamp, distributions, escapeHtml, fmt, labelHtml, typesetMath } from "./core.js";
import { spec } from "./distribution-model.js";
import { convolveStates, makeCltSourceState, standardizeStateByMoments } from "./clt-model.js";
import { drawCltDistribution } from "./clt-draw.js";

const CLT_RUN_DELAY_MS = 360;
const CLT_FAST_DELAY_MS = 80;
const CLT_RUN_BATCH_SIZE = 1;
const CLT_FAST_BATCH_SIZE = 12;

export function initCltSimulation() {
  const select = $("#clt-distribution");
  if (!select) return;
  const paramsRoot = $("#clt-params");
  const status = $("#clt-status");
  const warning = $("#clt-warning");
  const sourceCanvas = $("#clt-x-canvas");
  const sumCanvas = $("#clt-sum-canvas");
  const zCanvas = $("#clt-z-canvas");
  const sumScroll = $("#clt-sum-scroll");
  const resetButton = $("#clt-reset");
  const addButton = $("#clt-add-term");
  const runButton = $("#clt-run");
  const fastButton = $("#clt-fast");
  const stopButton = $("#clt-stop");
  const paramState = {};
  let sourceState = null;
  let sumState = null;
  let terms = 1;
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
        <input class="clt-param" name="${escapeHtml(p.name)}" type="number"
          value="${escapeHtml(values[p.name])}" min="${escapeHtml(p.min)}" max="${escapeHtml(p.max)}"
          step="${escapeHtml(p.step || 1)}">
      </label>
    `).join("");
    typesetMath(paramsRoot);
  }

  function readParams() {
    const dist = selectedDist();
    const values = defaults(dist);
    $$(".clt-param", paramsRoot).forEach((input) => {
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
      addTerms(batchSize);
      if (timer) timer = window.setTimeout(tick, delayMs);
    };
    tick();
  }

  function resetTheory() {
    const s = currentSpec();
    sourceState = makeCltSourceState(s);
    sumState = sourceState;
    terms = 1;
  }

  function stepTerm() {
    const s = currentSpec();
    if (!finiteMoments(s)) {
      stopRun();
      return false;
    }
    sumState = convolveStates(sumState, sourceState);
    terms += 1;
    return true;
  }

  function addTerm() {
    stepTerm();
    render();
  }

  function addTerms(count) {
    for (let i = 0; i < count; i += 1) {
      const before = terms;
      if (!stepTerm()) break;
      if (terms === before) break;
    }
    render();
  }

  function setSumCanvasWidth(s) {
    const sdSum = Math.sqrt(s.variance * terms);
    const meanSum = terms * s.mean;
    const left = sumState.x0 - 0.5 * sumState.dx;
    const right = sumState.x0 + (sumState.probs.length - 0.5) * sumState.dx;
    const span = Math.max(1, Math.max(right, meanSum + 4.2 * sdSum) - Math.min(left, meanSum - 4.2 * sdSum));
    const base = sumScroll.clientWidth || 760;
    const width = Math.min(7200, Math.max(base, 680 + terms * 12, 560 + span * 18));
    sumCanvas.style.width = `${Math.round(width)}px`;
  }

  function updateButtons(ok) {
    addButton.disabled = !ok || Boolean(timer);
    runButton.disabled = !ok || Boolean(timer);
    fastButton.disabled = !ok || Boolean(timer);
    stopButton.disabled = !timer;
  }

  function updateStatus(dist, s, ok) {
    const sd = Math.sqrt(s.variance);
    status.innerHTML = `
      <span><strong>${escapeHtml(String(terms))}</strong>\\(n\\)</span>
      <span><strong>${escapeHtml(fmt(s.mean, 4))}</strong>\\(\\mu\\)</span>
      <span><strong>${escapeHtml(fmt(sd, 4))}</strong>\\(\\sigma\\)</span>
      <span><strong>${escapeHtml(ok ? fmt(terms * s.mean, 4) : "undefined")}</strong>\\(n\\mu\\)</span>
      <span><strong>${escapeHtml(ok ? fmt(sd * Math.sqrt(terms), 4) : "undefined")}</strong>\\(\\sigma\\sqrt n\\)</span>
    `;
    typesetMath(status);
  }

  function render() {
    const dist = selectedDist();
    const s = currentSpec();
    const ok = finiteMoments(s) && sourceState && sumState;
    const sd = Math.sqrt(s.variance);
    drawCltDistribution(sourceCanvas, sourceState, { mean: s.mean, sd, meanLabel: "\u03bc", sdLabel: "\u03c3", xLabel: "x" });
    updateStatus(dist, s, ok);
    updateButtons(ok);
    if (!ok) {
      warning.hidden = false;
      warning.textContent = "This parameter choice does not give a finite positive variance, so the CLT standardization cannot be drawn.";
      return;
    }
    warning.hidden = true;
    const meanSum = terms * s.mean;
    const sdSum = sd * Math.sqrt(terms);
    setSumCanvasWidth(s);
    drawCltDistribution(sumCanvas, sumState, { mean: meanSum, sd: sdSum, meanLabel: "n\u03bc", sdLabel: "\u03c3\u221an", xLabel: "S_n" });
    drawCltDistribution(zCanvas, standardizeStateByMoments(sumState), {
      mean: 0,
      sd: 1,
      meanLabel: "0",
      sdLabel: "1",
      normal: true,
      xRange: [-4.2, 4.2],
      xLabel: "z"
    });
  }

  select.addEventListener("change", () => {
    stopRun();
    renderParamControls();
    resetTheory();
    render();
  });
  paramsRoot.addEventListener("input", () => {
    stopRun();
    resetTheory();
    render();
  });
  resetButton.addEventListener("click", () => {
    stopRun();
    resetTheory();
    render();
  });
  addButton.addEventListener("click", addTerm);
  runButton.addEventListener("click", () => {
    startRun(CLT_RUN_BATCH_SIZE, CLT_RUN_DELAY_MS);
  });
  fastButton.addEventListener("click", () => {
    startRun(CLT_FAST_BATCH_SIZE, CLT_FAST_DELAY_MS);
  });
  stopButton.addEventListener("click", stopRun);
  window.addEventListener("resize", render);
  document.addEventListener("lab-theme-change", render);
  renderParamControls();
  resetTheory();
  render();
}
