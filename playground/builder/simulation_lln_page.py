from __future__ import annotations

from pathlib import Path

from .shell import note_target, notes_panel, page_shell


def write_lln_page(out_dir: Path) -> None:
    panel = notes_panel(note_target("simulation", "lln"), "Recall Law of Large Numbers:")
    body = """
    <section class="hero">
      <div>
        <h1>Law of Large Numbers</h1>
        <div class="clt-explanation">
          <p>Let \\(\\{X_i\\}_{i=1}^{N}\\) be a sequence of identically and independently distributed random variables with a finite expected value \\(\\mu\\). For each \\(n\\le N\\), define the random variable \\(\\overline{X}_n\\) as:</p>
          \\[
            \\overline{X}_n=\\frac{X_1+X_2+\\cdots+X_n}{n}
          \\]
          <p>Then,</p>
          \\[
            \\forall\\epsilon&gt;0,\\ \\lim_{n\\to\\infty}P\\left(\\left|\\overline{X}_n-\\mu\\right|\\le\\epsilon\\right)=1
          \\]
          <p>For sufficiently large \\(n\\), the mean of independently and identically distributed <em>(i.i.d.)</em> \\(n\\) random variables will <strong>almost surely</strong> be arbitrarily close to the expected value of the individual random variables.</p>
        </div>
      </div>
      __NOTES_PANEL__
    </section>
    <section class="clt-workspace lln-workspace">
      <aside class="control-card">
        <p class="eyebrow">Distribution</p>
        <div class="controls">
          <label>Family <select id="lln-distribution"></select></label>
          <div class="controls" id="lln-params"></div>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="lln-reset">Reset</button>
          <button class="ghost-button" type="button" id="lln-draw">Draw \\(X_i\\)</button>
          <button class="ghost-button" type="button" id="lln-run">Run</button>
          <button class="ghost-button" type="button" id="lln-fast">Fast</button>
          <button class="ghost-button" type="button" id="lln-stop">Stop</button>
        </div>
        <div class="simulation-status" id="lln-status" style="margin-top: 14px;"></div>
        <p class="empty clt-warning" id="lln-warning" hidden></p>
      </aside>
      <section class="clt-plot-stack">
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Random variable \\(X\\)</h2>
          </div>
          <canvas class="clt-canvas" id="lln-x-canvas" width="920" height="280"></canvas>
        </article>
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Running mean \\(\\overline X_n=\\sum X_i/n\\)</h2>
          </div>
          <canvas class="clt-canvas" id="lln-mean-canvas" width="920" height="280"></canvas>
        </article>
      </section>
    </section>
    """.replace("__NOTES_PANEL__", panel)
    (out_dir / "simulations" / "law-of-large-numbers.html").write_text(
        page_shell("Law of Large Numbers", body, prefix="../", data_attrs='data-page="lln"'),
        encoding="utf-8",
    )
