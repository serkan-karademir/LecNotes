import { $, escapeHtml, fmt, typesetMath } from "./core.js";

export function initRegressionDataView(rows, columns) {
  const table = $("#regression-data-table");
  if (!table) return;
  renderTable(table, rows, columns);
}

function renderTable(target, rows, columns) {
  const body = rows.map((row, index) => `
    <tr>
      <td>${index + 1}</td>
      ${columns.map((col) => `<td>${cellText(row[col.key])}</td>`).join("")}
    </tr>
  `).join("");
  target.innerHTML = `
    <div class="table-wrap regression-data-wrap">
      <table>
        <thead><tr><th>#</th>${columns.map((col) => `<th>${headerHtml(col)}</th>`).join("")}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
  typesetMath(target);
}

function cellText(value) {
  return Number.isFinite(value) ? escapeHtml(fmt(value, 5)) : escapeHtml(value ?? "");
}

function headerHtml(col) {
  return col.latex ? `\\(${col.latex}\\)` : escapeHtml(col.label);
}
