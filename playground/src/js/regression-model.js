import { $, typesetMath } from "./core.js";
import { createModelCalculator } from "./model-calculator.js";
import { modelCalculatorJsExpression, modelCalculatorTokensContainVar, modelCalculatorTokensToLatex, modelCalculatorValidateTerm } from "./model-calculator-expressions.js";

export function initRegressionModelBuilder(rows, columns = [], config = {}, oldDependentOptions = []) {
  const equation = $("#regression-equation");
  const calculatorRoot = $("#regression-model-calculator");
  const error = $("#regression-model-error");
  if (!equation || !calculatorRoot || !error) return;
  const options = typeof config === "object" ? config : { dependentKey: config, dependentOptions: oldDependentOptions };
  const dependentKey = options.dependentKey || "";
  const variableList = calculatorVariables(columns, dependentKey, options.allColumns || []);
  const dependentVariables = dependentVariableList(options.dependentOptions || [], options.allColumns || variableList);
  const state = {
    tokens: [],
    cursor: 0,
    terms: [],
    labels: labelMap([...variableList, ...dependentVariables]),
    dependentKey,
    dependentLabel: dependentKey ? labelFor(variableList, dependentKey) : "",
    dependentExpr: "",
    dependentVars: dependentKey ? [dependentKey] : [],
    dependentOptions: options.dependentOptions || [],
    fixedDependent: options.fixedDependent === true
  };
  const calculator = createModelCalculator({
    root: calculatorRoot,
    state,
    variables: variableList,
    dependentVariables,
    disabledKeys: disabledKeys(state),
    disabledVariables: state.dependentKey ? [state.dependentKey] : [],
    onChange: () => clearError(error),
    onAdd: () => addCurrentTerm(state, rows, error, calculator, rerender),
    onRemoveTerm: () => removeLastTerm(state, error, calculator, rerender)
  });
  const rerender = () => {
    render(state, equation, error);
    calculator?.setDisabledVariables(state.dependentVars);
    calculator?.setDisabledKeys(disabledKeys(state));
    calculator?.render();
    emitModelChange(state);
  };
  rerender();
}

function addCurrentTerm(state, rows, error, calculator, rerender) {
  if (state.pendingDependent) return addDependentFromCurrent(state, rows, error, calculator, rerender);
  if (!state.dependentKey) return showError(error, calculator, "Choose a dependent variable before adding RHS terms.");
  const validation = mcExprApi().validateTerm(state.tokens, rows, state.terms);
  if (!validation.ok) return showError(error, calculator, validation.message);
  if (state.dependentVars.some((key) => mcExprApi().tokensContainVar(state.tokens, key))) return showError(error, calculator, "The dependent variable cannot be on the RHS.");
  addTermInDisplayOrder(state, {
    tokens: state.tokens.slice(),
    latex: mcExprApi().tokensToLatex(state.tokens),
    expr: mcExprApi().jsExpression(state.tokens)
  });
  state.tokens = [];
  state.cursor = 0;
  rerender();
}

function addDependentFromCurrent(state, rows, error, calculator, rerender) {
  if (state.fixedDependent) return showError(error, calculator, "The dependent variable is fixed in this workbook.");
  if (state.dependentKey) return showError(error, calculator, "Remove the dependent variable before choosing another.");
  const validation = mcExprApi().validateTerm(state.tokens, rows, []);
  if (!validation.ok) return showError(error, calculator, validation.message);
  const keys = dependentKeysIn(state);
  if (!keys.length) return showError(error, calculator, "Use dep. var at least once before pressing Add.");
  if (state.terms.some((term) => keys.some((key) => mcExprApi().tokensContainVar(term.tokens, key)))) {
    return showError(error, calculator, "Remove this variable from the RHS before making it dependent.");
  }
  const singleKey = state.tokens.length === 1 && state.tokens[0].type === "var" ? state.tokens[0].value : "";
  state.dependentKey = singleKey || "__dependent_expression__";
  state.dependentLabel = mcExprApi().tokensToLatex(state.tokens);
  state.dependentExpr = mcExprApi().jsExpression(state.tokens);
  state.dependentVars = keys;
  state.tokens = [];
  state.cursor = 0;
  state.pendingDependent = false;
  emitDependentChange(state.dependentKey, state.dependentLabel, state.dependentExpr, state.dependentVars);
  rerender();
}

function removeLastTerm(state, error, calculator, rerender) {
  if (state.terms.length) {
    state.terms.pop();
    rerender();
    return;
  }
  if (state.dependentKey && !state.fixedDependent) {
    state.dependentKey = "";
    state.dependentLabel = "";
    state.dependentExpr = "";
    state.dependentVars = [];
    state.pendingDependent = false;
    emitDependentChange("", "", "", []);
    rerender();
    return;
  }
  if (state.fixedDependent) return showError(error, calculator, "The dependent variable is fixed in this workbook.");
  showError(error, calculator, "There is no term to remove.");
}

function addTermInDisplayOrder(state, term) {
  if (isInterceptTerm(term)) state.terms.unshift(term);
  else state.terms.push(term);
}

function disabledKeys(state) {
  const keys = [];
  if (state.fixedDependent || state.dependentKey) keys.push("dependent-variables");
  return keys;
}

function emitDependentChange(key, label, expr, vars = []) {
  document.dispatchEvent(new CustomEvent("regression-dependent-change", { detail: { key, label, expr, vars } }));
}

function render(state, equation, error) {
  if (!state.dependentKey) {
    equation.innerHTML = "";
    error.textContent = "";
    return;
  }
  const rhs = state.terms.map((term, i) => termLabel(state.terms, term, i)).join(" + ");
  equation.innerHTML = `\\[${state.dependentLabel} = ${rhs}\\]`;
  error.textContent = "";
  typesetMath(equation);
}

function termLabel(terms, term, index) {
  const beta = betaLabel(terms, term, index);
  return isInterceptTerm(term) ? beta : `${beta} ${wrap(term.latex)}`;
}

function labelMap(columns) {
  return Object.fromEntries(columns.map((col) => [col.key, col.latex || col.label || col.key]));
}

function labelFor(columns, key) {
  return columns.find((col) => col.key === key)?.latex || key;
}

function calculatorVariables(columns, dependentKey, allColumns) {
  const items = new Map(columns.map((col) => [col.key, col]));
  if (dependentKey) {
    const dependent = allColumns.find((col) => col.key === dependentKey) || { key: dependentKey, label: dependentKey, latex: dependentKey };
    items.set(dependentKey, dependent);
  }
  return [...items.values()].filter((col) => col.numeric !== false);
}

function dependentVariableList(keys, allColumns) {
  return keys.map((key) => allColumns.find((col) => col.key === key) || { key, label: key, latex: key }).filter((col) => col.numeric !== false);
}

function dependentKeysIn(state) {
  return [...new Set(state.tokens.filter((token) => token.type === "var" && state.dependentOptions.includes(token.value)).map((token) => token.value))];
}

function betaLabel(terms, term, index) {
  if (isInterceptTerm(term)) return "\\beta_{0}";
  const priorSlopes = terms.slice(0, index).filter((item) => !isInterceptTerm(item)).length;
  return `\\beta_{${priorSlopes + 1}}`;
}

function isInterceptTerm(term) {
  if (term.tokens.length !== 1) return false;
  const token = term.tokens[0];
  if (token.type === "var") return ["c", "constant"].includes(token.value);
  if (token.type === "number") return Number(token.value) === 1;
  return false;
}

function wrap(latex) {
  return /^[a-z](?:_\d)?$/i.test(latex.trim()) ? latex : `\\left(${latex}\\right)`;
}

function showError(target, calculator, message) {
  target.textContent = message;
  calculator?.setError(message);
}

function clearError(target) {
  target.textContent = "";
}

function emitModelChange(state) {
  document.dispatchEvent(new CustomEvent("regression-model-change", {
    detail: { terms: state.terms.map(({ latex, expr, tokens }) => ({ latex, expr, tokens: modelTermTokens(tokens) })) }
  }));
}

function modelTermTokens(tokens = []) {
  return tokens.map(({ type, value, label }) => ({ type, value, label }));
}

function mcExprApi() {
  return window.modelCalculatorExpressionApi || {
    jsExpression: modelCalculatorJsExpression,
    tokensContainVar: modelCalculatorTokensContainVar,
    tokensToLatex: modelCalculatorTokensToLatex,
    validateTerm: modelCalculatorValidateTerm,
  };
}
