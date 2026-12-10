import { $, cssColor, escapeHtml, fmt, typesetMath } from "./core.js";
import { canvasSetup } from "./sim-common.js";
import { computeRegressionModel } from "./regression-math.js";

export function initRegressionOlsLine(rows, columns, modelColumns, config = {}) {
  const canvas = $("#regression-ols-canvas");
  const select = $("#regression-ols-x-axis");
  const message = $("#regression-ols-message");
  const summary = $("#regression-ols-summary");
  const holdControls = $("#regression-ols-hold-controls");
  if (!canvas || !select || !message) return;
  let dependentKey = config.dependentKey || "";
  let dependentLabel = config.dependentLabel || dependentKey;
  let dependentExpr = "";
  let dependentVars = dependentKey ? [dependentKey] : [];
  let modelTerms = [];
  let independentTerms = [];
  const dummyChoices = new Map();
  renderOptions();
  draw();
  select.addEventListener("input", draw);
  holdControls?.addEventListener("input", (event) => {
    const control = event.target?.closest?.("[data-ols-dummy-term]");
    if (!control) return;
    dummyChoices.set(Number(control.dataset.olsDummyTerm), Number(control.value));
    draw();
  });
  document.addEventListener("regression-model-change", (event) => {
    modelTerms = event.detail?.terms || [];
    independentTerms = modelTerms.map((term, index) => ({ ...term, termIndex: index })).filter((term) => !olsLineIsInterceptTerm(term));
    renderOptions();
    draw();
  });
  document.addEventListener("regression-dependent-change", (event) => {
    const detail = event.detail || {};
    dependentKey = Object.hasOwn(detail, "key") ? detail.key || "" : dependentKey;
    dependentLabel = Object.hasOwn(detail, "label") ? detail.label || "" : dependentLabel;
    dependentExpr = Object.hasOwn(detail, "expr") ? detail.expr || "" : dependentExpr;
    dependentVars = Array.isArray(detail.vars) ? detail.vars : dependentKey ? [dependentKey] : [];
    renderOptions();
    draw();
  });
  document.addEventListener("regression-tab-change", (event) => {
    if (event.detail?.tab === "ols") draw();
  });
  window.addEventListener("resize", draw);
  document.addEventListener("lab-theme-change", draw);

  function renderOptions() {
    const current = select.value;
    const options = olsLineIndependentOptions(independentTerms);
    select.innerHTML = options.map((option) => `<option value="${escapeHtml(option.id)}">${escapeHtml(option.textLabel)}</option>`).join("");
    select.disabled = options.length === 0;
    if (options.some((option) => option.id === current)) select.value = current;
  }

  function draw() {
    if (canvas.closest("[hidden]")) return;
    const xOption = olsLineIndependentOptions(independentTerms).find((option) => option.id === select.value);
    const yText = dependentExpr && dependentKey === "__dependent_expression__" ? olsLineTextLabel(dependentLabel) : textLabelFor(dependentKey);
    const yLatex = dependentExpr && dependentKey === "__dependent_expression__" ? dependentLabel : latexLabelFor(dependentKey);
    if (!dependentKey && !dependentExpr) {
      setMessage("Choose a dependent variable and model terms to draw the OLS results.");
      clearSummary();
      renderHoldControls();
      olsLineClearCanvas(canvas);
      return;
    }
    if (!summary) {
      drawSimpleOlsLine(xOption, yText);
      return;
    }
    if (!modelTerms.length) {
      setMessage("Add model terms on the Model tab to draw the OLS results.");
      clearSummary();
      renderHoldControls();
      olsLineClearCanvas(canvas);
      return;
    }
    const model = computeRegressionModel(rows, modelTerms, dependentKey, yLatex, dependentExpr);
    if (!model || model.status !== "ok") {
      setMessage(model?.message || "The model cannot be estimated.");
      clearSummary();
      renderHoldControls();
      olsLineClearCanvas(canvas);
      return;
    }
    renderSummary(model, yLatex);
    renderHoldControls(model, xOption);
    if (!xOption) {
      setMessage("Add an independent variable on the Model tab to draw the OLS line.");
      olsLineClearCanvas(canvas);
      return;
    }
    const points = model.X.map((values, index) => ({
      x: values[xOption.termIndex],
      y: model.y[index]
    })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length < 2) {
      setMessage("There are not enough complete observations for this pair.");
      olsLineClearCanvas(canvas);
      return;
    }
    const fit = olsLineSelectedFit(model, xOption.termIndex, dummyChoices);
    if (!fit) {
      setMessage("The selected independent variable has no estimated coefficient.");
      olsLineClearCanvas(canvas);
      return;
    }
    setMessage("");
    olsLineDrawPlot(canvas, points, fit, xOption.textLabel, yText);
  }

  function drawSimpleOlsLine(xOption, yText) {
    if (!xOption) {
      setMessage("Add an independent variable on the Model tab to draw the OLS line.");
      olsLineClearCanvas(canvas);
      return;
    }
    const points = rows.map((row) => ({
      x: olsLineEvalExpression(row, xOption.expr),
      y: dependentExpr ? olsLineEvalExpression(row, dependentExpr) : olsLineNum(row[dependentKey])
    })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length < 2) {
      setMessage("There are not enough complete observations for this pair.");
      olsLineClearCanvas(canvas);
      return;
    }
    const fit = olsLineFit(points);
    if (!fit) {
      setMessage("The selected independent variable has no variation.");
      olsLineClearCanvas(canvas);
      return;
    }
    setMessage("");
    olsLineDrawPlot(canvas, points, fit, xOption.textLabel, yText);
  }

  function textLabelFor(key) {
    return olsLineTextLabel(latexLabelFor(key));
  }

  function latexLabelFor(key) {
    const col = columns.find((item) => item.key === key);
    return col?.latex || col?.label || key;
  }

  function setMessage(text) {
    message.textContent = text;
  }

  function renderSummary(model, yLatex) {
    if (!summary) return;
    summary.innerHTML = `
      <div class="regression-ols-equation">
        <span>OLS regression</span>
        \\[\\widehat{${yLatex}} = ${olsLineEquationRhs(model)}\\]
      </div>
    `;
    typesetMath(summary);
  }

  function clearSummary() {
    if (summary) summary.innerHTML = "";
  }

  function renderHoldControls(model = null, xOption = null) {
    if (!holdControls) return;
    const dummyTerms = model && xOption ? olsLineDummyBaselineTerms(model, xOption.termIndex) : [];
    if (!dummyTerms.length) {
      holdControls.innerHTML = "";
      holdControls.hidden = true;
      return;
    }
    dummyTerms.forEach((term) => {
      if (![0, 1].includes(dummyChoices.get(term.index))) dummyChoices.set(term.index, 0);
    });
    holdControls.hidden = false;
    holdControls.innerHTML = `
      <span>dummy</span>
      ${dummyTerms.map((term) => `
        <label>${escapeHtml(term.label)}
          <select data-ols-dummy-term="${term.index}">
            <option value="0"${dummyChoices.get(term.index) === 0 ? " selected" : ""}>0</option>
            <option value="1"${dummyChoices.get(term.index) === 1 ? " selected" : ""}>1</option>
          </select>
        </label>
      `).join("")}
    `;
  }
}

function olsLineIndependentOptions(terms) {
  return terms.map((term, index) => ({
    id: `${index}:${term.expr}`,
    textLabel: olsLineTextLabel(term.latex),
    latex: term.latex,
    expr: term.expr,
    termIndex: term.termIndex
  }));
}

function olsLineDrawPlot(canvas, points, fit, xLabel, yLabel) {
  const { ctx, w, h } = canvasSetup(canvas, 430);
  const line = cssColor("--line", "#bac8d5");
  const muted = cssColor("--muted", "#5c6b77");
  const accent = cssColor("--accent", "#008c8c");
  const fitColor = cssColor("--danger", "#d65f45");
  const pad = { l: 62, r: 24, t: 28, b: 58 };
  const xScale = olsLineScale(points.map((point) => point.x));
  const yScale = olsLineScale(points.map((point) => point.y).concat([fit.a + fit.b * xScale.min, fit.a + fit.b * xScale.max]));
  const X = (value) => pad.l + (value - xScale.min) / (xScale.max - xScale.min) * (w - pad.l - pad.r);
  const Y = (value) => h - pad.b - (value - yScale.min) / (yScale.max - yScale.min) * (h - pad.t - pad.b);
  olsLineDrawAxes(ctx, w, h, pad, xScale, yScale, xLabel, yLabel, line, muted);
  ctx.strokeStyle = fitColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(X(xScale.min), Y(fit.a + fit.b * xScale.min));
  ctx.lineTo(X(xScale.max), Y(fit.a + fit.b * xScale.max));
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.78;
  points.forEach((point) => {
    ctx.beginPath();
    ctx.arc(X(point.x), Y(point.y), 3.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function olsLineDrawAxes(ctx, w, h, pad, xScale, yScale, xLabel, yLabel, line, muted) {
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t);
  ctx.lineTo(pad.l, h - pad.b);
  ctx.lineTo(w - pad.r, h - pad.b);
  ctx.stroke();
  ctx.fillStyle = muted;
  ctx.font = "12px Segoe UI, sans-serif";
  for (let i = 0; i <= 2; i += 1) {
    const t = i / 2;
    const x = pad.l + t * (w - pad.l - pad.r);
    const y = h - pad.b - t * (h - pad.t - pad.b);
    ctx.fillText(fmt(xScale.min + t * (xScale.max - xScale.min), 2), x - 12, h - pad.b + 22);
    ctx.fillText(fmt(yScale.min + t * (yScale.max - yScale.min), 2), 16, y + 4);
  }
  ctx.fillText(xLabel, pad.l + (w - pad.l - pad.r) / 2 - 8, h - 14);
  ctx.save();
  ctx.translate(16, pad.t + (h - pad.t - pad.b) / 2 + 10);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();
}

function olsLineScale(values) {
  let min = Math.min(...values), max = Math.max(...values);
  if (Math.abs(max - min) < 1e-9) {
    min -= 0.5;
    max += 0.5;
  }
  const pad = (max - min) * 0.08;
  return { min: min - pad, max: max + pad };
}

function olsLineClearCanvas(canvas) {
  const { ctx, w, h } = canvasSetup(canvas, 430);
  ctx.clearRect(0, 0, w, h);
}

function olsLineFit(points) {
  const xbar = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const ybar = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const sxx = points.reduce((sum, point) => sum + (point.x - xbar) ** 2, 0);
  if (sxx <= 1e-12) return null;
  const sxy = points.reduce((sum, point) => sum + (point.x - xbar) * (point.y - ybar), 0);
  const b = sxy / sxx;
  return { a: ybar - b * xbar, b };
}

function olsLineEvalExpression(row, expr) {
  return Function("row", `${olsLineNumDef()} return ${expr};`)(row);
}

function olsLineNum(value) {
  if (value === null || value === undefined || value === "" || value === "*") return NaN;
  return Number(value);
}

function olsLineNumDef() {
  return "const mcNum = (value) => (value === null || value === undefined || value === '' || value === '*') ? NaN : Number(value);";
}

function olsLineIsConstantKey(key) {
  return ["c", "constant"].includes(key);
}

function olsLineIsInterceptTerm(term) {
  const tokens = term?.tokens || [];
  if (tokens.length === 1 && tokens[0].type === "var" && olsLineIsConstantKey(tokens[0].value)) return true;
  return ["c", "1", "constant"].includes(olsLinePlainLabel(term?.latex).trim());
}

function olsLinePlainLabel(label) {
  return String(label || "").replace(/\\mathrm\{([^}]+)\}/g, "$1").replace(/[\\{}]/g, "");
}

function olsLineTextLabel(label) {
  return olsLinePlainLabel(label)
    .replace(/_([A-Za-z0-9])/g, (_, value) => olsLineSubscript(value))
    .replace(/\^([A-Za-z0-9])/g, (_, value) => olsLineSuperscript(value));
}

function olsLineNumber(value) {
  return fmt(value, 5);
}

function olsLineSelectedFit(model, termIndex, dummyChoices = new Map()) {
  let intercept = 0;
  let slope = NaN;
  for (let index = 0; index < model.terms.length; index += 1) {
    const coefficient = model.b[index];
    if (!Number.isFinite(coefficient)) return null;
    if (index === termIndex) {
      slope = coefficient;
      continue;
    }
    if (olsLineIsInterceptTerm(model.terms[index])) {
      intercept += coefficient;
      continue;
    }
    const baseline = olsLineIsDummyColumn(model, index) ? dummyChoices.get(index) : olsLineColumnMean(model.X, index);
    if (!Number.isFinite(baseline)) return null;
    intercept += coefficient * baseline;
  }
  if (!Number.isFinite(intercept) || !Number.isFinite(slope)) return null;
  return { a: intercept, b: slope };
}

function olsLineEquationRhs(model) {
  const terms = model.terms.map((term, index) => olsLineEquationTerm(model.b[index], term, index === 0)).filter(Boolean);
  return terms.join(" ") || "0";
}

function olsLineEquationTerm(value, term, first) {
  if (!Number.isFinite(value)) return "";
  const body = `${olsLineNumber(Math.abs(value))}${olsLineIsInterceptTerm(term) ? "" : `\\,${olsLineWrappedLatex(term.latex)}`}`;
  if (first) return value < 0 ? `-${body}` : body;
  return `${value < 0 ? "-" : "+"} ${body}`;
}

function olsLineWrappedLatex(latex) {
  const clean = String(latex || "").trim();
  return /^[a-zA-Z](?:_\d)?$|^\\mathrm\{[^}]+\}$/.test(clean) ? clean : `\\left(${clean}\\right)`;
}

function olsLineDummyBaselineTerms(model, selectedTermIndex) {
  return model.terms
    .map((term, index) => ({ index, label: olsLineTextLabel(term.latex) }))
    .filter((term) => term.index !== selectedTermIndex && !olsLineIsInterceptTerm(model.terms[term.index]) && olsLineIsDummyColumn(model, term.index));
}

function olsLineIsDummyColumn(model, termIndex) {
  const values = model.X.map((row) => row[termIndex]).filter(Number.isFinite);
  const hasZero = values.some((value) => Math.abs(value) <= 1e-9);
  const hasOne = values.some((value) => Math.abs(value - 1) <= 1e-9);
  return hasZero && hasOne && values.every((value) => Math.abs(value) <= 1e-9 || Math.abs(value - 1) <= 1e-9);
}

function olsLineColumnMean(matrix, termIndex) {
  const values = matrix.map((row) => row[termIndex]).filter(Number.isFinite);
  if (!values.length) return NaN;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function olsLineSubscript(value) {
  return { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "i": "ᵢ", "j": "ⱼ", "n": "ₙ" }[value] || value;
}

function olsLineSuperscript(value) {
  return { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "n": "ⁿ" }[value] || value;
}
