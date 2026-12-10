from __future__ import annotations

from pathlib import Path

from .shell import page_shell


def write_blue_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>BLUE?</h1>
        <p>Generate a random cloud of observations, then move a candidate regression line. The OLS line is the linear fit with the lowest MSE and RMSE and the highest \\(R^2\\) for the generated data.</p>
      </div>
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="blue-data-controls">
          <label>Observations <input id="blue-n" type="number" value="80" min="0" max="1000" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="blue-generate">Generate data</button>
          <button class="ghost-button" type="button" id="blue-toggle-squares" aria-pressed="true">Hide squares</button>
        </div>
        <div class="controls blue-coefficients" id="blue-line-controls">
          <label>Intercept
            <span class="blue-coeff-row">
              <input id="blue-intercept-range" type="range" min="-1" max="2" step="0.001" value="0">
              <input id="blue-intercept" type="number" min="-1" max="2" step="0.001" value="0">
            </span>
          </label>
          <label>Slope
            <span class="blue-coeff-row">
              <input id="blue-slope-range" type="range" min="-2" max="3" step="0.001" value="0">
              <input id="blue-slope" type="number" min="-2" max="3" step="0.001" value="0">
            </span>
          </label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="blue-reset-line">Reset line to OLS</button>
        </div>
        <div class="simulation-status blue-metrics" id="blue-metrics" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Data and fitted lines</h2></div>
          <canvas class="simulation-canvas" id="blue-canvas" width="900" height="520"></canvas>
        </article>
        <article class="table-card">
          <div class="plot-card__head"><h2>Generated data</h2></div>
          <div id="blue-data-table"></div>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "blue.html").write_text(
        page_shell("BLUE?", body, prefix="../", data_attrs='data-page="blue"'),
        encoding="utf-8",
    )
