import { $, fmt, readValues, typesetMath } from "./core.js";
import { chiCdf, chiInv, fDistCdf, fInv, normalCdf, normalInv, tCdf, tInv } from "./stats.js";
import { resultHtml } from "./inference-ui.js";

export function initLookupCalculator() {
  const controls = $("#lookup-controls");
  const result = $("#lookup-result");
  const powerControls = $("#power-controls");
  const powerResult = $("#power-result");
  if (!controls || !result) return;
  function renderLookup() {
    const v = readValues(controls);
    const dist = controls.querySelector("[name=dist]").value;
    let q, cdf;
    if (dist === "normal") { q = normalInv(v.p); cdf = normalCdf(v.x); }
    if (dist === "t") { q = tInv(v.p, v.df1); cdf = tCdf(v.x, v.df1); }
    if (dist === "chisq") { q = chiInv(v.p, v.df1); cdf = chiCdf(v.x, v.df1); }
    if (dist === "f") { q = fInv(v.p, v.df1, v.df2); cdf = fDistCdf(v.x, v.df1, v.df2); }
    result.innerHTML = resultHtml({ main: `Quantile = ${fmt(q, 6)}`, items: [{label:"F(x)",value:fmt(cdf,6)},{label:"Right tail",value:fmt(1-cdf,6)},{label:"p",value:fmt(v.p,6)}] });
    typesetMath(result);
  }
  function renderPower() {
    if (!powerControls || !powerResult) return;
    const v = readValues(powerControls);
    const se = Math.sqrt(v.sigma2 / v.n);
    let power;
    if (v.alt === "greater") {
      const cutoff = v.mu0 + normalInv(1 - v.alpha) * se;
      power = 1 - normalCdf((cutoff - v.mu1) / se);
    } else if (v.alt === "less") {
      const cutoff = v.mu0 + normalInv(v.alpha) * se;
      power = normalCdf((cutoff - v.mu1) / se);
    } else {
      const upper = v.mu0 + normalInv(1 - v.alpha / 2) * se;
      const lower = v.mu0 - normalInv(1 - v.alpha / 2) * se;
      power = normalCdf((lower - v.mu1) / se) + 1 - normalCdf((upper - v.mu1) / se);
    }
    powerResult.innerHTML = resultHtml({ main: `Power = ${fmt(power, 6)}`, items: [{label:"standard error",value:fmt(se,6)},{label:"beta",value:fmt(1-power,6)}] });
    typesetMath(powerResult);
  }
  controls.addEventListener("input", renderLookup);
  powerControls?.addEventListener("input", renderPower);
  renderLookup();
  renderPower();
}
