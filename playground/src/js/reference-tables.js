import { $, $$, escapeHtml, fmt } from "./core.js";
import { chiInv, fInv, normalCdf, tInv } from "./stats.js";

export function initReferenceTables() {
  const root = $("#reference-table-root");
  if (!root) return;
  const tabs = $("#reference-table-tabs");
  const controls = $("#reference-table-controls");
  let active = "z";
  let fAlpha = 0.95;

  function tableHtml(headers, rows) {
    return `<div class="table-wrap reference-table"><table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  function render() {
    $$("#reference-table-tabs button").forEach((button) => button.classList.toggle("is-active", button.dataset.table === active));
    if (active === "z") {
      controls.innerHTML = "";
      const cols = Array.from({ length: 10 }, (_, i) => i / 100);
      const rows = Array.from({ length: 35 }, (_, i) => i / 10).map((base) => [
        fmt(base, 1),
        ...cols.map((col) => fmt(normalCdf(base + col), 4))
      ]);
      root.innerHTML = `<article class="table-card"><div class="plot-card__head"><h2>Standard normal table</h2><span class="sheet-meta">entries are Phi(z)</span></div>${tableHtml(["z", ...cols.map((c) => fmt(c, 2))], rows)}</article>`;
    } else if (active === "t") {
      controls.innerHTML = "";
      const probs = [0.75, 0.80, 0.85, 0.90, 0.95, 0.975, 0.98, 0.99, 0.9925, 0.995];
      const dfs = [...Array.from({ length: 30 }, (_, i) => i + 1), 40, 60, 120];
      const rows = dfs.map((df) => [String(df), ...probs.map((p) => fmt(tInv(p, df), 4))]);
      root.innerHTML = `<article class="table-card"><div class="plot-card__head"><h2>t critical values</h2><span class="sheet-meta">columns: cumulative probability</span></div>${tableHtml(["df", ...probs.map((p) => fmt(p, 4))], rows)}</article>`;
    } else if (active === "chi") {
      controls.innerHTML = "";
      const probs = [0.005, 0.01, 0.025, 0.05, 0.10, 0.90, 0.95, 0.975, 0.99, 0.995];
      const dfs = [...Array.from({ length: 30 }, (_, i) => i + 1), 40, 60, 120];
      const rows = dfs.map((df) => [String(df), ...probs.map((p) => fmt(chiInv(p, df), 4))]);
      root.innerHTML = `<article class="table-card"><div class="plot-card__head"><h2>Chi-square critical values</h2><span class="sheet-meta">columns: cumulative probability</span></div>${tableHtml(["df", ...probs.map((p) => fmt(p, 4))], rows)}</article>`;
    } else {
      controls.innerHTML = `
        <label>Cumulative probability
          <select id="f-table-alpha">
            <option value="0.90" ${fAlpha === 0.90 ? "selected" : ""}>0.90</option>
            <option value="0.95" ${fAlpha === 0.95 ? "selected" : ""}>0.95</option>
            <option value="0.975" ${fAlpha === 0.975 ? "selected" : ""}>0.975</option>
            <option value="0.99" ${fAlpha === 0.99 ? "selected" : ""}>0.99</option>
          </select>
        </label>
      `;
      const prob = fAlpha;
      const numDfs = [1, 2, 3, 4, 5, 10, 20, 30];
      const denDfs = [1, 2, 3, 4, 5, 10, 20, 30, 60, 120];
      const rows = numDfs.map((df1) => [String(df1), ...denDfs.map((df2) => fmt(fInv(prob, df1, df2), 4))]);
      root.innerHTML = `<article class="table-card"><div class="plot-card__head"><h2>F critical values</h2><span class="sheet-meta">rows: numerator df, columns: denominator df</span></div>${tableHtml(["df1 / df2", ...denDfs.map(String)], rows)}</article>`;
      $("#f-table-alpha").addEventListener("change", (event) => {
        fAlpha = Number(event.target.value);
        render();
      });
    }
  }

  tabs.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-table]");
    if (!button) return;
    active = button.dataset.table;
    render();
  });
  render();
}
