import { labelHtml } from "./core.js";

export function pValue(cdfValue, alt) {
  if (alt === "greater") return 1 - cdfValue;
  if (alt === "less") return cdfValue;
  return Math.min(1, 2 * Math.min(cdfValue, 1 - cdfValue));
}

export function resultHtml(result) {
  return `
    <div class="result-main">${result.main}</div>
    <div class="result-grid">
      ${result.items.map((item) => `<span>${labelHtml(item.label)}<strong>${item.value}</strong></span>`).join("")}
    </div>
  `;
}

export function caseControls(fields) {
  return fields.map((field) => {
    if (field.type === "select") {
      return `<label><span>${labelHtml(field.label)}</span><select name="${field.name}">${field.options.map((opt) => `<option value="${opt.value}" ${opt.value === field.value ? "selected" : ""}>${opt.label}</option>`).join("")}</select></label>`;
    }
    return `<label><span>${labelHtml(field.label)}</span><input name="${field.name}" type="number" value="${field.value}" min="${field.min ?? ""}" max="${field.max ?? ""}" step="${field.step ?? "0.01"}"></label>`;
  }).join("");
}
