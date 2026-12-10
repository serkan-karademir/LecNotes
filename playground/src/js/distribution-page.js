import { $, $$, distributions, fmt, labelHtml, typesetMath } from "./core.js";
import { drawChart } from "./charts.js";
import { makePoints, sanitize, spec } from "./distribution-model.js";

export function initDistribution() {
  const slug = document.body.dataset.distribution;
  const dist = distributions.find((item) => item.slug === slug);
  if (!dist) return;
  let params = Object.fromEntries(dist.parameters.map((p) => [p.name, p.value]));
  let mode = "density";
  let samples = [];
  let runner = null;
  let renderPending = false;
  const canvas = $("#plot-canvas");
  const controls = $("#parameter-controls");
  const tableBody = $("#value-table tbody");
  const metric = $("#metric-strip");
  const probOutput = $("#probability-result");
  const fixed = { x: false, y: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1 };
  let axisTouched = false;

  controls.innerHTML = dist.parameters.map((p) => `
    <div class="param-row" data-param="${p.name}">
      <label><span>${labelHtml(p.label)}</span><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" data-range="${p.name}"></label>
      <input type="number" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" data-number="${p.name}">
    </div>
  `).join("");
  typesetMath(controls);

  function updateFromInput(name, value) {
    params[name] = Number(value);
    params = sanitize(slug, params);
    $$(`[data-range="${name}"], [data-number="${name}"]`).forEach((input) => { input.value = params[name]; });
    samples = [];
    scheduleRender();
  }

  controls.addEventListener("input", (event) => {
    const name = event.target.dataset.range || event.target.dataset.number;
    if (name) updateFromInput(name, event.target.value);
  });

  $$(".modebar button").forEach((button) => {
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      $$(".modebar button").forEach((b) => b.classList.toggle("is-active", b === button));
      scheduleRender();
    });
  });

  function step(count = 1) {
    const s = spec(slug, params);
    for (let i = 0; i < count; i += 1) samples.push(s.sample());
    if (samples.length > 4000) samples = samples.slice(-4000);
    mode = mode === "density" ? "simulate" : mode;
    $$(".modebar button").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
    scheduleRender();
  }

  $("#step-sim").addEventListener("click", () => step(1));
  $("#fast-sim").addEventListener("click", () => step(250));
  $("#reset-sim").addEventListener("click", () => { samples = []; scheduleRender(); });
  $("#run-sim").addEventListener("click", () => {
    if (runner) { clearInterval(runner); runner = null; $("#run-sim").textContent = "Run"; return; }
    $("#run-sim").textContent = "Pause";
    runner = setInterval(() => step(8), 180);
  });

  function setAxisDefaults(s, points) {
    if (axisTouched) return;
    const xs = points.map((p) => p.x).filter(Number.isFinite);
    const ys = points.map((p) => p.y).filter(Number.isFinite);
    const rawMin = Math.min(...xs);
    const rawMax = Math.max(...xs);
    const padX = s.discrete ? 0.5 : Math.max((rawMax - rawMin) * 0.04, 0.5);
    fixed.xmin = rawMin - padX;
    fixed.xmax = rawMax + padX;
    fixed.ymin = 0;
    fixed.ymax = Math.max(...ys, 1e-6) * 1.18;
    $("#fixed-x").checked = false;
    $("#fixed-y").checked = false;
    $("#xmin").value = fmt(fixed.xmin, s.discrete ? 1 : 3);
    $("#xmax").value = fmt(fixed.xmax, s.discrete ? 1 : 3);
    $("#ymin").value = fmt(fixed.ymin, 3);
    $("#ymax").value = fmt(fixed.ymax, 3);
  }

  $$(".axis-grid input").forEach((input) => input.addEventListener("input", () => {
    axisTouched = true;
    fixed.x = $("#fixed-x").checked; fixed.y = $("#fixed-y").checked;
    fixed.xmin = Number($("#xmin").value); fixed.xmax = Number($("#xmax").value);
    fixed.ymin = Number($("#ymin").value); fixed.ymax = Number($("#ymax").value);
    scheduleRender();
  }));

  $$(".prob-grid input").forEach((input) => input.addEventListener("input", scheduleRender));

  function scheduleRender() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => {
      renderPending = false;
      render();
    });
  }

  function render() {
    const s = spec(slug, params);
    const points = makePoints(s, mode);
    setAxisDefaults(s, points);
    metric.innerHTML = `
      <span><strong>${fmt(s.mean, 5)}</strong> E(X)</span>
      <span><strong>${fmt(s.variance, 5)}</strong> Var(X)</span>
      <span><strong>${samples.length}</strong> Simulation draws</span>
    `;
    drawChart(canvas, points, s, mode, samples, fixed);
    tableBody.innerHTML = points.slice(0, 22).map((p) => `
      <tr><td>${fmt(p.x, s.discrete ? 0 : 3)}</td><td>${fmt(p.f, 5)}</td><td>${fmt(p.F, 5)}</td><td>${fmt(p.S, 5)}</td><td>${fmt(p.h, 5)}</td></tr>
    `).join("");
    const lo = Number($("#prob-lower").value);
    const hi = Number($("#prob-upper").value);
    if (Number.isFinite(lo) && Number.isFinite(hi)) {
      const a = Math.min(lo, hi), b = Math.max(lo, hi);
      const probability = s.discrete ? s.cdf(Math.floor(b)) - s.cdf(Math.ceil(a) - 1) : s.cdf(b) - s.cdf(a);
      probOutput.textContent = `P(${fmt(a, 3)} <= X <= ${fmt(b, 3)}) = ${fmt(probability, 6)}`;
    }
  }

  $("#prob-lower").value = dist.slug.includes("uniform") ? spec(slug, params).min : Math.floor(spec(slug, params).mean);
  $("#prob-upper").value = dist.slug.includes("uniform") ? spec(slug, params).max : Math.ceil(spec(slug, params).mean + Math.sqrt(spec(slug, params).variance || 1));
  render();
}
