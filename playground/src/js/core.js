export const distributions = window.PG_DISTRIBUTIONS || [];
export const workbook = window.PG_WORKBOOK || {};
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
export const fmt = (value, digits = 4) => Number.isFinite(value) ? value.toFixed(digits).replace(/\.?0+$/, "") : "undefined";
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

export function cssColor(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

const pendingMathRoots = new Set();
let mathFlushTimer = 0;
let mathFlushAttempts = 0;

const labelLatex = {
  "lambda": "\\lambda",
  "mu": "\\mu",
  "sigma^2": "\\sigma^2",
  "nu": "\\nu",
  "nu1": "\\nu_1",
  "nu2": "\\nu_2",
  "alpha": "\\alpha",
  "mu_0": "\\mu_0",
  "true mu": "\\text{true }\\mu",
  "sigma squared": "\\sigma^2",
  "sample variance": "s^2",
  "sigma_0 squared": "\\sigma_0^2",
  "sigma_x squared": "\\sigma_x^2",
  "sigma_y squared": "\\sigma_y^2",
  "s_x squared": "s_x^2",
  "s_y squared": "s_y^2",
  "n_x": "n_x",
  "n_y": "n_y",
  "mu_x": "\\mu_x",
  "mu_y": "\\mu_y",
  "x-bar": "\\bar{x}",
  "y-bar": "\\bar{y}",
  "p-hat": "\\hat{p}",
  "p-hat x": "\\hat{p}_x",
  "p-hat y": "\\hat{p}_y",
  "p_0": "p_0",
  "n": "n",
  "r": "r",
  "p": "p",
  "a": "a",
  "b": "b",
  "c": "c",
  "N": "N",
  "M": "M",
  "K": "K",
  "df / numerator df": "\\text{df / numerator df}",
  "denominator df": "\\text{denominator df}",
  "Cumulative probability": "\\text{Cumulative probability}",
  "x value": "x",
  "true N": "N",
  "sample size k": "k"
};

export function labelHtml(label) {
  return labelLatex[label] ? `\\(${labelLatex[label]}\\)` : escapeHtml(label);
}

export function typesetMath(root = document.body) {
  pendingMathRoots.add(root || document.body);
  flushTypesetMath();
}

function flushTypesetMath() {
  if (!pendingMathRoots.size) return;
  if (window.MathJax && window.MathJax.typesetPromise) {
    const roots = Array.from(pendingMathRoots);
    pendingMathRoots.clear();
    window.MathJax.typesetPromise(roots).catch(() => {});
    return;
  }
  if (mathFlushTimer || mathFlushAttempts > 80) return;
  mathFlushAttempts += 1;
  mathFlushTimer = window.setTimeout(() => {
    mathFlushTimer = 0;
    flushTypesetMath();
  }, 100);
}

window.addEventListener("load", flushTypesetMath);

export function readValues(root) {
  const values = {};
  $$('input, select', root).forEach((input) => {
    values[input.name] = input.tagName === 'SELECT' ? input.value : Number(input.value);
  });
  return values;
}
