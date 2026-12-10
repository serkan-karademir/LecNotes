const modelCalculatorKeys = [
  { label: "dep. var", action: "dependent-variables" },
  { label: "indep. var", action: "variables" },
  { label: "\\(e\\)", token: "const:e" },
  { label: "7", token: "num:7" },
  { label: "8", token: "num:8" },
  { label: "9", token: "num:9" },
  { label: "&times;", token: "op:*" },
  { label: "\\(x^2\\)", template: "square" },
  { label: "\\(\\sqrt{x}\\)", token: "func:sqrt" },
  { label: "\\(x^n\\)", template: "power" },
  { label: "4", token: "num:4" },
  { label: "5", token: "num:5" },
  { label: "6", token: "num:6" },
  { label: "&divide;", token: "op:/" },
  { label: "\\(|x|\\)", template: "abs" },
  { label: "\\(a^b\\)", template: "power-expression" },
  { label: "\\(\\log_n(x)\\)", template: "logbase" },
  { label: "1", token: "num:1" },
  { label: "2", token: "num:2" },
  { label: "3", token: "num:3" },
  { label: "+", token: "op:+" },
  { label: "&larr;", action: "left", title: "Move left" },
  { label: "&rarr;", action: "right", title: "Move right" },
  { label: "(", token: "group:(" },
  { label: ")", token: "group:)" },
  { label: "0", token: "num:0" },
  { label: ".", token: "num:." },
  { label: "-", token: "op:-" }
];

export function calculatorMarkup() {
  return `
    <div class="model-calculator">
      <div class="model-calculator__entry">
        <div class="model-calculator__term" data-mc-term></div>
        <div class="model-calculator__actions">
          <button type="button" data-mc-action="remove-term">Remove term</button>
          <button type="button" data-mc-action="clear">Clear</button>
          <button type="button" data-mc-action="backspace" aria-label="Backspace">&#9003;</button>
          <button type="button" data-mc-action="add">Add</button>
        </div>
      </div>
      <div class="model-calculator__keys" aria-label="Model calculator keys">
        ${modelCalculatorKeys.map(keyButton).join("")}
      </div>
      <div class="model-calculator__picker" data-mc-picker hidden>
        <div class="model-calculator__picker-panel" data-mc-picker-panel>
          <div class="model-calculator__picker-head">
            <h2 data-mc-picker-title>Variables</h2>
            <button type="button" data-mc-close-picker aria-label="Close variables">&times;</button>
          </div>
          <div class="model-calculator__variable-grid" data-mc-variable-grid></div>
        </div>
      </div>
    </div>
  `;
}

export function setCalculatorDisabledKeys(root, keys) {
  const disabled = new Set(keys);
  root.querySelectorAll(".model-calculator__key").forEach((button) => {
    const key = button.dataset.mcAction || button.dataset.mcTemplate || button.dataset.mcToken;
    button.disabled = disabled.has(key);
  });
}

export function variableButtons(variables, disabledVariables) {
  return variables.map((col) => variableButton(col, disabledVariables)).join("");
}

function keyButton(key) {
  const action = key.action ? ` data-mc-action="${key.action}"` : "";
  const token = key.token ? ` data-mc-token="${key.token}"` : "";
  const template = key.template ? ` data-mc-template="${key.template}"` : "";
  const title = key.title ? ` title="${key.title}" aria-label="${key.title}"` : "";
  return `<button class="model-calculator__key" type="button"${action}${token}${template}${title}>${key.label}</button>`;
}

function variableButton(col, disabledVariables) {
  const label = col.pickerLabel ? escapeText(col.pickerLabel) : col.latex ? `\\(${col.latex}\\)` : escapeText(col.label || col.key);
  const disabled = disabledVariables.has(col.key) ? " disabled" : "";
  return `<button type="button" data-mc-variable="${escapeText(col.key)}"${disabled}>${label}</button>`;
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
