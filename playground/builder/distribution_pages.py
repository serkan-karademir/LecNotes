
from __future__ import annotations

import html
from pathlib import Path
from typing import Any

from .shell import formula_grid, note_target, notes_button, page_shell, parameter_range_text


def write_distribution_page(out_dir: Path, dist: dict[str, Any]) -> None:
    chapter_href = note_target("distribution", str(dist["slug"]))
    body = f"""
    <section class="hero">
      <div>
        <p class="eyebrow">{html.escape(dist['family'])} distribution</p>
        <h1>{html.escape(dist['title'])}</h1>
        <p>{html.escape(dist['summary'])}</p>
      </div>
      <aside class="hero-panel">
        <span><strong>\\({html.escape(dist['symbol'])}\\)</strong></span>
        {notes_button(chapter_href)}
      </aside>
    </section>

    <section class="workspace">
      <aside class="side-panel">
        <article class="info-card">
          <p class="eyebrow">Formulas</p>
          <div class="formula-grid">
{formula_grid(dist)}
          </div>
        </article>
        <article class="control-card">
          <p class="eyebrow">Parameters</p>
          <div class="controls" id="parameter-controls"></div>
        </article>
        <article class="control-card">
          <p class="eyebrow">Probability calculator</p>
          <div class="prob-grid">
            <label>Lower <input id="prob-lower" type="number" step="0.01"></label>
            <label>Upper <input id="prob-upper" type="number" step="0.01"></label>
          </div>
          <p id="probability-result"></p>
        </article>
      </aside>

      <section class="plot-stack">
        <div class="metric-strip" id="metric-strip"></div>
        <div class="modebar" role="group" aria-label="Graph mode">
          <button class="ghost-button is-active" type="button" data-mode="density">PDF/PMF</button>
          <button class="ghost-button" type="button" data-mode="cdf">CDF</button>
          <button class="ghost-button" type="button" data-mode="survival">Survival</button>
          <button class="ghost-button" type="button" data-mode="hazard">Hazard</button>
          <button class="ghost-button" type="button" data-mode="visualize">Visualize</button>
          <button class="ghost-button" type="button" data-mode="simulate">Simulate</button>
        </div>
        <div class="mode-help">
          <span><strong>PDF/PMF</strong> Probability density or mass at each x value.</span>
          <span><strong>CDF</strong> Accumulated probability up to x.</span>
          <span><strong>Survival</strong> Probability above x.</span>
          <span><strong>Hazard</strong> Instantaneous or discrete failure rate.</span>
          <span><strong>Visualize</strong> One generated value with its position.</span>
          <span><strong>Simulate</strong> Histogram from generated draws.</span>
        </div>
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Distribution graph</h2>
            <div class="simbar">
              <button class="ghost-button" type="button" id="reset-sim">Reset</button>
              <button class="ghost-button" type="button" id="step-sim">Step</button>
              <button class="ghost-button" type="button" id="run-sim">Run</button>
              <button class="ghost-button" type="button" id="fast-sim">Fast</button>
            </div>
          </div>
          <canvas id="plot-canvas" width="900" height="430"></canvas>
        </article>
        <article class="control-card">
          <p class="eyebrow">Axes</p>
          <div class="axis-grid">
            <label><input id="fixed-x" type="checkbox"> Fixed x-axis</label>
            <label>x min <input id="xmin" type="number" value="0" step="0.1"></label>
            <label>x max <input id="xmax" type="number" value="10" step="0.1"></label>
            <label><input id="fixed-y" type="checkbox"> Fixed y-axis</label>
            <label>y min <input id="ymin" type="number" value="0" step="0.01"></label>
            <label>y max <input id="ymax" type="number" value="1" step="0.01"></label>
          </div>
        </article>
        <article class="table-card">
          <div class="plot-card__head"><h2>Dynamic values</h2></div>
          <div class="table-wrap">
            <table id="value-table">
              <thead><tr><th>x</th><th>f(x)</th><th>F(x)</th><th>S(x)</th><th>h(x)</th></tr></thead>
              <tbody></tbody>
            </table>
          </div>
        </article>
      </section>
    </section>
    """
    target = out_dir / "distributions" / f"{dist['slug']}.html"
    target.write_text(
        page_shell(dist["title"], body, prefix="../", data_attrs=f'data-page="distribution" data-distribution="{html.escape(dist["slug"])}"'),
        encoding="utf-8",
    )
