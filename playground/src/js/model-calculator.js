import { typesetMath } from "./core.js";
import { modelCalculatorAddAbs, modelCalculatorAddLogBase, modelCalculatorAddPower, modelCalculatorAddPowerExpression, modelCalculatorAddToken, modelCalculatorBackspace, modelCalculatorMoveCursor } from "./model-calculator-tokens.js";
import { modelCalculatorTokensToLatex } from "./model-calculator-expressions.js";
import { calculatorMarkup, setCalculatorDisabledKeys, variableButtons } from "./model-calculator-ui.js";

export function createModelCalculator(options) {
  const root = options.root;
  if (!root) return null;
  const state = options.state || { tokens: [], cursor: 0, labels: {} };
  const api = { state, render, clear, setDisabledVariables, setDisabledKeys, setError };
  let disabledVariables = new Set(options.disabledVariables || []);
  let disabledKeys = new Set(options.disabledKeys || []);
  let pickerMode = "independent";
  root.innerHTML = calculatorMarkup();
  const term = root.querySelector("[data-mc-term]");
  const picker = root.querySelector("[data-mc-picker]");
  const pickerTitle = root.querySelector("[data-mc-picker-title]");
  const pickerGrid = root.querySelector("[data-mc-variable-grid]");
  bindButtons();
  mountPicker();
  typesetMath(root);
  render();
  return api;

  function bindButtons() {
    root.querySelectorAll("[data-mc-token]").forEach((button) => button.addEventListener("click", () => {
      try {
        tokenApi().addToken(state, button.dataset.mcToken);
        render();
      } catch (error) {
        setError(error?.message || "This key could not be applied.");
      }
    }));
    root.querySelectorAll("[data-mc-template]").forEach((button) => button.addEventListener("click", () => {
      try {
        applyTemplate(state, button.dataset.mcTemplate);
        render();
      } catch (error) {
        setError(error?.message || "This key could not be applied.");
      }
    }));
    root.querySelector("[data-mc-action='clear']").addEventListener("click", () => {
      clear();
      render();
    });
    root.querySelector("[data-mc-action='backspace']").addEventListener("click", () => {
      tokenApi().backspace(state);
      render();
    });
    root.querySelector("[data-mc-action='add']").addEventListener("click", () => options.onAdd?.(api));
    root.querySelector("[data-mc-action='remove-term']").addEventListener("click", () => options.onRemoveTerm?.(api));
    root.querySelector("[data-mc-action='variables']").addEventListener("click", () => openPicker("independent"));
    root.querySelector("[data-mc-action='dependent-variables']").addEventListener("click", () => openPicker("dependent"));
    root.querySelector("[data-mc-action='left']").addEventListener("click", () => {
      tokenApi().moveCursor(state, -1);
      render();
    });
    root.querySelector("[data-mc-action='right']").addEventListener("click", () => {
      tokenApi().moveCursor(state, 1);
      render();
    });
    root.querySelector("[data-mc-close-picker]").addEventListener("click", closePicker);
    picker.addEventListener("click", (event) => {
      if (event.target === picker) closePicker();
    });
  }

  function mountPicker() {
    if (picker?.parentElement !== document.body) {
      document.body.appendChild(picker);
    }
  }

  function render() {
    if (state.pendingDependent && !state.tokens.length) state.pendingDependent = false;
    clearError();
    refreshDisabledKeys();
    term.innerHTML = `\\[${expressionApi().tokensToLatex(state.tokens, state.cursor)}\\]`;
    typesetMath(term);
    options.onChange?.(api);
  }

  function clear() {
    state.tokens = [];
    state.cursor = 0;
    state.pendingDependent = false;
  }

  function setDisabledVariables(keys = []) {
    disabledVariables = new Set(keys);
    if (!picker.hidden) renderPicker();
  }

  function setDisabledKeys(keys = []) {
    disabledKeys = new Set(keys);
    refreshDisabledKeys();
  }

  function setError(message) {
    term.classList.add("is-error");
    term.setAttribute("aria-invalid", "true");
    term.dataset.error = message || "";
  }

  function clearError() {
    term.classList.remove("is-error");
    term.removeAttribute("aria-invalid");
    delete term.dataset.error;
  }

  function openPicker(mode) {
    pickerMode = mode;
    renderPicker();
    picker.hidden = false;
    document.body.classList.add("has-model-calculator-picker");
  }

  function renderPicker() {
    const isDependent = pickerMode === "dependent";
    const variables = isDependent ? options.dependentVariables || [] : options.variables || [];
    pickerTitle.textContent = isDependent ? "Dependent variable" : "Independent variables";
    pickerGrid.innerHTML = variableButtons(variables, isDependent ? new Set() : disabledVariables);
    pickerGrid.querySelectorAll("[data-mc-variable]").forEach((button) => button.addEventListener("click", () => {
      if (button.disabled) return;
      try {
        tokenApi().addToken(state, `var:${button.dataset.mcVariable}`);
        if (isDependent) state.pendingDependent = true;
        closePicker();
        render();
      } catch (error) {
        closePicker();
        setError(error?.message || "This variable could not be added.");
      }
    }));
    typesetMath(pickerGrid);
  }

  function closePicker() {
    picker.hidden = true;
    document.body.classList.remove("has-model-calculator-picker");
  }

  function refreshDisabledKeys() {
    const keys = new Set(disabledKeys);
    if (state.pendingDependent) keys.add("variables");
    setCalculatorDisabledKeys(root, keys);
  }
}

function applyTemplate(state, template) {
  const api = tokenApi();
  if (template === "square") api.addPower(state, 2);
  if (template === "power") api.addPower(state);
  if (template === "power-expression") api.addPowerExpression(state);
  if (template === "logbase") api.addLogBase(state);
  if (template === "abs") api.addAbs(state);
}

function tokenApi() {
  return window.modelCalculatorTokenApi || {
    addAbs: modelCalculatorAddAbs,
    addLogBase: modelCalculatorAddLogBase,
    addPower: modelCalculatorAddPower,
    addPowerExpression: modelCalculatorAddPowerExpression,
    addToken: modelCalculatorAddToken,
    backspace: modelCalculatorBackspace,
    moveCursor: modelCalculatorMoveCursor,
  };
}

function expressionApi() {
  return window.modelCalculatorExpressionApi || {
    tokensToLatex: modelCalculatorTokensToLatex,
  };
}
