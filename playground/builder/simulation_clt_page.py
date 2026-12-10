from __future__ import annotations

from pathlib import Path

from .shell import note_target, notes_panel, page_shell


def write_clt_page(out_dir: Path) -> None:
    panel = notes_panel(note_target("simulation", "clt"), "Recall Central Limit Theorem:")
    body = """
    <section class="hero">
      <div>
        <h1>Central Limit Theorem</h1>
        <div class="clt-explanation">
          <p>Let \\(\\{X_i\\}_{i=1}^{N}\\) be a sequence of identically and independently distributed random variables with a finite expected value \\(\\mu\\), and a finite and positive variance \\(\\sigma^2\\). For each \\(n\\), define the random variable \\(\\overline{X}_n\\) as:</p>
          \\[
            \\overline{X}_n=\\frac{X_1+X_2+\\cdots+X_n}{n}
          \\]
          <p>Let \\(Z\\) be a standard normal random variable. For any \\(z\\in\\mathbb{R}\\), we have</p>
          \\[
            \\lim_{n\\to\\infty}P\\left(\\frac{\\overline{X}_n-\\mu}{\\frac{\\sigma}{\\sqrt{n}}}\\le z\\right)=P(Z\\le z)
          \\]
          <p>Informally, CLT states that for <strong>sufficiently large \\(n\\)</strong>, the random variable</p>
          \\[
            \\frac{\\overline{X}_n-\\mu}{\\frac{\\sigma}{\\sqrt{n}}}
          \\]
          <p><strong>is approximately</strong> standard normal distributed regardless of the distribution of \\(X_i\\) and <strong>exactly</strong> standard normal distributed if \\(X_i\\) are normally distributed.</p>
        </div>
      </div>
      __NOTES_PANEL__
    </section>
    <section class="clt-workspace">
      <aside class="control-card">
        <p class="eyebrow">Distribution</p>
        <div class="controls">
          <label>Family <select id="clt-distribution"></select></label>
          <div class="controls" id="clt-params"></div>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="clt-reset">Reset</button>
          <button class="ghost-button" type="button" id="clt-add-term">Add&nbsp;\\(X_i\\)</button>
          <button class="ghost-button" type="button" id="clt-run">Run</button>
          <button class="ghost-button" type="button" id="clt-fast">Fast</button>
          <button class="ghost-button" type="button" id="clt-stop">Stop</button>
        </div>
        <div class="simulation-status" id="clt-status" style="margin-top: 14px;"></div>
        <p class="empty clt-warning" id="clt-warning" hidden></p>
      </aside>
      <section class="clt-plot-stack">
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Random variable \\(X\\)</h2>
          </div>
          <canvas class="clt-canvas" id="clt-x-canvas" width="920" height="280"></canvas>
        </article>
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Sum \\(S_n=\\sum X_i\\)</h2>
          </div>
          <div class="clt-scroll" id="clt-sum-scroll">
            <canvas class="clt-canvas" id="clt-sum-canvas" width="920" height="280"></canvas>
          </div>
        </article>
        <article class="plot-card">
          <div class="plot-card__head">
            <h2>Standardized sum</h2>
          </div>
          <canvas class="clt-canvas" id="clt-z-canvas" width="920" height="280"></canvas>
        </article>
      </section>
    </section>
    """.replace("__NOTES_PANEL__", panel)
    (out_dir / "simulations" / "central-limit-theorem.html").write_text(
        page_shell("Central Limit Theorem", body, prefix="../", data_attrs='data-page="clt"'),
        encoding="utf-8",
    )
