
from __future__ import annotations

import html
from pathlib import Path

from .shell import note_target, notes_panel, page_shell


def write_workbook_page(out_dir: Path, title: str, slug: str, filter_value: str, lead: str) -> None:
    body = f"""
    <section class="hero">
      <div>
        <h1>{html.escape(title)}</h1>
        <p>{html.escape(lead)}</p>
      </div>
      <aside class="hero-panel">
        <span><strong>cx.xlsx</strong> Source workbook</span>
        <span><strong>Static</strong> Copied with the lab</span>
      </aside>
    </section>
    <section id="workbook-root"></section>
    """
    (out_dir / "inference" / f"{slug}.html").write_text(
        page_shell(title, body, prefix="../", data_attrs=f'data-page="workbook" data-workbook-filter="{filter_value}"'),
        encoding="utf-8",
    )



def write_case_page(out_dir: Path, title: str, slug: str, page_type: str, filter_value: str, lead: str) -> None:
    target = note_target("inference", slug)
    hero_class = "hero" if target else "hero hero-simple"
    body = f"""
    <section class="{hero_class}">
      <div>
        <h1>{html.escape(title)}</h1>
        <p>{html.escape(lead)}</p>
      </div>
      {notes_panel(target, f"Recall {title}:")}
    </section>
    <section class="calculator-grid">
      <aside class="case-list" id="case-list"></aside>
      <section class="control-card">
        <p class="eyebrow" id="calc-family"></p>
        <h2 id="calc-title"></h2>
        <p id="calc-description"></p>
        <div class="controls" id="calc-controls"></div>
        <div class="calculator-result" id="calc-result"></div>
      </section>
    </section>
    """
    (out_dir / "inference" / f"{slug}.html").write_text(
        page_shell(title, body, prefix="../", data_attrs=f'data-page="{page_type}" data-workbook-filter="{filter_value}"'),
        encoding="utf-8",
    )



def write_lookup_page(out_dir: Path) -> None:
    target = note_target("inference", "lookup")
    body = f"""
    <section class="hero">
      <div>
        <h1>Lookup tables and power</h1>
        <p>Compute quantiles, cumulative probabilities, right tails, and one-sample z-test power in one place.</p>
      </div>
      {notes_panel(target, "Recall p-values and power:")}
    </section>
    <section class="calculator-grid">
      <section class="control-card">
        <p class="eyebrow">Critical values</p>
        <h2>Quantile and tail lookup</h2>
        <div class="controls" id="lookup-controls">
          <label>Distribution
            <select name="dist">
              <option value="normal">Standard normal</option>
              <option value="t">t</option>
              <option value="chisq">Chi-square</option>
              <option value="f">F</option>
            </select>
          </label>
          <label>Cumulative probability <input name="p" type="number" value="0.975" min="0.001" max="0.999" step="0.001"></label>
          <label>\\(x\\) value <input name="x" type="number" value="1.96" step="0.01"></label>
          <label>df / numerator df <input name="df1" type="number" value="30" min="1" step="1"></label>
          <label>denominator df <input name="df2" type="number" value="30" min="1" step="1"></label>
        </div>
        <div class="calculator-result" id="lookup-result"></div>
      </section>
      <section class="control-card">
        <p class="eyebrow">Hypothesis testing</p>
        <h2>One-sample z power</h2>
        <div class="controls" id="power-controls">
          <label>\\(\\mu_0\\) <input name="mu0" type="number" value="40" step="0.1"></label>
          <label>true \\(\\mu\\) <input name="mu1" type="number" value="55" step="0.1"></label>
          <label>\\(\\sigma^2\\) <input name="sigma2" type="number" value="10000" min="0.001" step="1"></label>
          <label>\\(n\\) <input name="n" type="number" value="161" min="2" step="1"></label>
          <label>\\(\\alpha\\) <input name="alpha" type="number" value="0.05" min="0.001" max="0.5" step="0.001"></label>
          <label>Alternative
            <select name="alt">
              <option value="greater">mu &gt; mu0</option>
              <option value="less">mu &lt; mu0</option>
              <option value="two">mu != mu0</option>
            </select>
          </label>
        </div>
        <div class="calculator-result" id="power-result"></div>
      </section>
    </section>
    """
    (out_dir / "inference" / "lookup.html").write_text(
        page_shell("Lookup tables and power", body, prefix="../", data_attrs='data-page="lookup" data-workbook-filter="lookup"'),
        encoding="utf-8",
    )



def write_tables_page(out_dir: Path) -> None:
    target = note_target("inference", "statistical-tables")
    body = f"""
    <section class="hero">
      <div>
        <h1>Statistical tables</h1>
        <p>Standard normal, t, chi-square, and F tables for the critical values used throughout the notes.</p>
      </div>
      {notes_panel(target, "Recall statistical tables:")}
    </section>
    <section class="plot-stack">
      <div class="modebar" id="reference-table-tabs" role="group" aria-label="Statistical table">
        <button class="ghost-button is-active" type="button" data-table="z">Z</button>
        <button class="ghost-button" type="button" data-table="t">t</button>
        <button class="ghost-button" type="button" data-table="chi">Chi-square</button>
        <button class="ghost-button" type="button" data-table="f">F</button>
      </div>
      <div class="controls" id="reference-table-controls"></div>
      <section id="reference-table-root"></section>
    </section>
    """
    (out_dir / "inference" / "statistical-tables.html").write_text(
        page_shell("Statistical tables", body, prefix="../", data_attrs='data-page="tables"'),
        encoding="utf-8",
    )
