
from __future__ import annotations

from pathlib import Path

from .shell import note_target, notes_panel, page_shell


def write_finite_sampling_page(out_dir: Path) -> None:
    target = note_target("simulation", "finite-sampling")
    body = f"""
    <section class="hero">
      <div>
        <h1>Finite population sampling</h1>
        <p>Attach a random value to every population unit, rank those random values, and recover a random sample without replacement.</p>
      </div>
      {notes_panel(target, "Recall sampling without replacement:")}
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="finite-controls">
          <label>Population size N <input id="finite-N" type="number" value="100" min="5" max="500" step="1"></label>
          <label>Sample size n <input id="finite-n" type="number" value="12" min="1" max="100" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="finite-resample">Resample</button>
        </div>
        <div class="simulation-status" id="finite-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Sample mechanism</h2></div>
          <canvas class="simulation-canvas" id="finite-canvas" width="900" height="460"></canvas>
        </article>
        <article class="table-card"><div class="plot-card__head"><h2>Selected units</h2></div><div id="finite-output"></div></article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "finite-population-sampling.html").write_text(
        page_shell("Finite population sampling", body, prefix="../", data_attrs='data-page="finite-sampling"'),
        encoding="utf-8",
    )



def write_bayes_page(out_dir: Path) -> None:
    target = note_target("simulation", "bayes")
    body = f"""
    <section class="hero">
      <div>
        <h1>Bayes theorem simulation</h1>
        <p>Three cards are equally likely: red-red, white-white, and red-white. Reveal one face and estimate the posterior probability from repeated trials.</p>
      </div>
      {notes_panel(target, "Recall Bayes' Theorem:")}
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Replications</p>
        <div class="simbar">
          <button class="ghost-button" type="button" id="bayes-reset">Reset</button>
          <button class="ghost-button" type="button" id="bayes-one">Draw one</button>
          <button class="ghost-button" type="button" id="bayes-start">Start</button>
          <button class="ghost-button" type="button" id="bayes-stop">Stop</button>
        </div>
        <div class="simulation-status" id="bayes-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Posterior estimate</h2></div>
          <canvas class="simulation-canvas" id="bayes-canvas" width="900" height="460"></canvas>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "bayes-theorem.html").write_text(
        page_shell("Bayes theorem simulation", body, prefix="../", data_attrs='data-page="bayes"'),
        encoding="utf-8",
    )



def write_random_numbers_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>Random number generators</h1>
        <p>Linear Congruential Generator (LCG) is one of the conventional random number generation schemes. These random numbers are not true random numbers, but are "pseudo-random numbers". Check the meaning of "pseudo" from a trusted dictionary. In that, our generator is meant to generate a known (deterministic) sequence of numbers which are only "mixed enough". So, after generating a long sequence of numbers, once we begin from a certain element of sequence, advancing one number at a time will provide us with a perception of randomness. We can use them in our statistical experiments and simulations with quite some reliability.</p>
        <p>An LCG is defined by the recurrence relation \\(X_{n+1}=\\left(a X_n+c\\right) \\bmod m\\), where \\(m\\) is the modulus, \\(a\\) is the multiplier, \\(c\\) is the increment, and \\(X_0\\) is the seed. Each generated value \\(X_n\\) must be one of the integers \\(0,1,2, \\ldots, m-1\\). Therefore, there are only \\(m\\) possible states. Since the rule is deterministic, once the same value appears again, all later values will repeat in exactly the same order. Thus every LCG sequence is eventually periodic. In the best case, the period can be as large as \\(m\\), but it can never exceed \\(m\\).</p>
      </div>
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">LCG parameters</p>
        <div class="controls" id="rng-controls">
          <label>a (multiplier) <input id="rng-a" type="number" value="6" step="1"></label>
          <label>c (increment) <input id="rng-c" type="number" value="23" step="1"></label>
          <label>m (modulus) <input id="rng-m" type="number" value="37" min="2" step="1"></label>
          <label>seed (starting value) <input id="rng-seed" type="number" value="66" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="rng-generate">Generate</button>
        </div>
        <div class="simulation-status" id="rng-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Generated sequence</h2><span class="sheet-meta">scaled values in [0,1)</span></div>
          <canvas class="simulation-canvas" id="rng-canvas" width="900" height="460"></canvas>
        </article>
        <article class="table-card"><div class="plot-card__head"><h2>Sequence table</h2></div><div id="rng-output"></div></article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "random-number-generators.html").write_text(
        page_shell("Random number generators", body, prefix="../", data_attrs='data-page="random-numbers"'),
        encoding="utf-8",
    )



def write_german_tank_page(out_dir: Path) -> None:
    target = note_target("simulation", "german-tank")
    panel = notes_panel(target, "Recall German tank problem:")
    body = """
    <section class="hero">
      <div>
        <h1>German tank problem</h1>
        <p>The problem is named after its use by Allied forces in World War II to estimate the monthly rate of German tank production from limited data. The approach enjoys the manufacturing practice of assigning and attaching ascending sequences of serial numbers to tank components, with some tanks being captured in battle by Allied forces. \\(N\\) being the total number of tanks produced, \\(m\\) being the highest serial number observed and \\(k\\) being the number of tanks captured, the estimator for \\(N\\) is given by:</p>
        <p>\\[
\\hat{N}=m+\\frac{m}{k}-1
\\]</p>
        <p>This simulation aims to demonstrate whether this is actually a good estimation method.</p>
      </div>
      __NOTES_PANEL__
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="tank-controls">
          <label>N <input id="tank-N" type="number" value="1000" min="20" max="10000" step="1"></label>
          <label>k <input id="tank-k" type="number" value="40" min="1" max="500" step="1"></label>
          <label>Replications <input id="tank-trials" type="number" value="400" min="1" max="3000" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="tank-reset">Reset</button>
          <button class="ghost-button" type="button" id="tank-one">Sample once</button>
          <button class="ghost-button" type="button" id="tank-start">Run</button>
          <button class="ghost-button" type="button" id="tank-stop">Stop</button>
        </div>
        <div class="simulation-status" id="tank-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>One sample and estimate</h2><span class="sheet-meta">red line: \\(\\hat N=\\lceil m+m/k-1\\rceil\\)</span></div>
          <canvas class="simulation-canvas" id="tank-canvas" width="900" height="460"></canvas>
        </article>
        <article class="plot-card">
          <div class="plot-card__head"><h2>Replicated estimates</h2><span class="sheet-meta">red line: true N</span></div>
          <canvas class="simulation-canvas" id="tank-rep-canvas" width="900" height="460"></canvas>
        </article>
        <article class="plot-card">
          <div class="plot-card__head"><h2>Average estimation error</h2><span class="sheet-meta">running mean of \\(\\hat N-N\\)</span></div>
          <canvas class="simulation-canvas" id="tank-diff-canvas" width="900" height="460"></canvas>
        </article>
      </section>
    </section>
    """.replace("__NOTES_PANEL__", panel)
    (out_dir / "simulations" / "german-tank.html").write_text(
        page_shell("German tank problem", body, prefix="../", data_attrs='data-page="german-tank"'),
        encoding="utf-8",
    )
