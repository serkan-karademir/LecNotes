
from __future__ import annotations

from pathlib import Path
from typing import Any

from .config import PLAYGROUND_TITLE
from .data import DISTRIBUTIONS
from .shell import dist_card, page_shell


def write_index(out_dir: Path, workbook: dict[str, Any]) -> None:
    body = f"""
    <section class="hero hero-simple">
      <div>
        <p class="eyebrow">FOR ECON 221 Probability and Statistical Distributions &amp; ECON 222 Statistical Estimation and Inference</p>
        <h1>{PLAYGROUND_TITLE}</h1>
      </div>
    </section>

    <section class="section-head" id="distribution-map">
      <div>
        <h2>Distribution Map</h2>
      </div>
    </section>
    <div class="card-grid distribution-card-grid">
      {''.join(dist_card(dist) for dist in DISTRIBUTIONS)}
    </div>

    <section class="section-head" id="inference">
      <div>
        <h2>Confidence Intervals and Hypothesis Testing</h2>
      </div>
    </section>
    <div class="card-grid">
      <a class="tool-card" href="inference/confidence-intervals.html"><canvas class="tool-card__viz" data-viz="ci" width="320" height="118"></canvas><h3>Confidence intervals</h3><p>Visualize the sampling uncertainty around the estimate while computing the interval.</p></a>
      <a class="tool-card" href="inference/hypothesis-tests.html"><canvas class="tool-card__viz" data-viz="ht" width="320" height="118"></canvas><h3>Hypothesis testing</h3><p>See the rejection region, test statistic, p-value, and decision together.</p></a>
      <a class="tool-card" href="inference/lookup.html"><canvas class="tool-card__viz" data-viz="lookup" width="320" height="118"></canvas><h3>Lookup tables and power</h3><p>Connect critical values and tail areas to the power calculation.</p></a>
      <a class="tool-card" href="inference/statistical-tables.html"><canvas class="tool-card__viz" data-viz="tables" width="320" height="118"></canvas><h3>Statistical tables</h3><p>Use the Z, t, chi-square, and F tables in the same style as the notes.</p></a>
    </div>

    <section class="section-head" id="regression-analysis">
      <div>
        <h2>Regression Analysis</h2>
      </div>
    </section>
    <div class="card-grid regression-card-grid">
      <a class="tool-card" href="regression/the-basics.html"><h3>The Basics</h3><p>Inspect the case data and compare variables in a two-dimensional regression workspace.</p></a>
      <a class="tool-card" href="regression/state-public-expenditures.html"><h3>State public expenditures</h3><p>Model 1960 state spending against economic ability, demographics, growth, and western-state status.</p></a>
      <a class="tool-card" href="regression/home-prices.html"><h3>Home prices</h3><p>Study Albuquerque resale prices with square footage, age, features, taxes, and missing entries.</p></a>
      <a class="tool-card" href="regression/cheese-taste.html"><h3>Cheddar cheese taste</h3><p>Model cheddar taste scores against acetic acid, hydrogen sulfide, and lactic acid measurements.</p></a>
      <a class="tool-card" href="regression/soft-drinks.html"><h3>Soft drinks</h3><p>Study soft drink consumption with age, income, gender, and urban/rural indicators.</p></a>
      <a class="tool-card" href="regression/soda-promotions.html"><h3>Soda promotions</h3><p>Explore soda consumption, income, work status, and binary consumption outcomes.</p></a>
      <a class="tool-card" href="regression/homer.html"><h3>Homer</h3><p>Use the main y, x, and D1-D3 indicator data before the richer story is added.</p></a>
    </div>

    <section class="section-head" id="simulations">
      <div>
        <h2>Simulations</h2>
      </div>
    </section>
    <div class="card-grid simulations-grid">
      <a class="tool-card" href="simulations/random-number-generators.html"><canvas class="tool-card__viz" data-viz="random-numbers" width="320" height="118"></canvas><h3>Random number generators</h3><p>Generate and inspect a linear congruential sequence.</p></a>
      <a class="tool-card" href="simulations/birthday-paradox.html"><canvas class="tool-card__viz" data-viz="birthday" width="320" height="118"></canvas><h3>Birthday paradox</h3><p>Add people to a calendar heat map and see shared birthdays appear.</p></a>
      <a class="tool-card" href="simulations/bayes-theorem.html"><canvas class="tool-card__viz" data-viz="bayes" width="320" height="118"></canvas><h3>Bayes theorem simulation</h3><p>Simulate the red-red, white-white, and mixed-card question.</p></a>
      <a class="tool-card" href="simulations/monty-hall.html"><canvas class="tool-card__viz" data-viz="monty" width="320" height="118"></canvas><h3>Monty Hall</h3><p>Choose the number of doors and compare staying with switching.</p></a>
      <a class="tool-card" href="simulations/airplane-seat.html"><canvas class="tool-card__viz" data-viz="airplane-seat" width="320" height="118"></canvas><h3>Airplane seat problem</h3><p>Let one passenger lose a ticket, then watch whether the last passenger gets the assigned seat.</p></a>
      <a class="tool-card" href="simulations/finite-population-sampling.html"><canvas class="tool-card__viz" data-viz="finite-sampling" width="320" height="118"></canvas><h3>Finite population sampling</h3><p>Rank random numbers and return a sample without replacement.</p></a>
      <a class="tool-card" href="simulations/galton-board.html"><canvas class="tool-card__viz" data-viz="galton" width="320" height="118"></canvas><h3>Galton board</h3><p>Drop animated balls through pegs with a chosen right-move probability.</p></a>
      <a class="tool-card" href="simulations/binomial-poisson.html"><canvas class="tool-card__viz" data-viz="binomial-poisson" width="320" height="118"></canvas><h3>Poisson approximation</h3><p>Choose n and p, then compare the binomial PMF with Poisson(lambda=np).</p></a>
      <a class="tool-card" href="simulations/german-tank.html"><canvas class="tool-card__viz" data-viz="german-tank" width="320" height="118"></canvas><h3>German tank problem</h3><p>Sample plate numbers and estimate the hidden population size.</p></a>
      <a class="tool-card" href="simulations/law-of-large-numbers.html"><canvas class="tool-card__viz" data-viz="lln" width="320" height="118"></canvas><h3>Law of Large Numbers</h3><p>Draw from a chosen distribution and watch the running mean converge to \\(\\mu\\).</p></a>
      <a class="tool-card" href="simulations/central-limit-theorem.html"><canvas class="tool-card__viz" data-viz="clt" width="320" height="118"></canvas><h3>Central Limit Theorem</h3><p>Choose a distribution, build sums, and watch the standardized sum move toward the normal curve.</p></a>
      <a class="tool-card" href="simulations/election-disclosure.html"><canvas class="tool-card__viz" data-viz="election-disclosure" width="320" height="118"></canvas><h3>Disclosure of ballot box results</h3><p>Reveal ballot boxes over time and track intervals and a one-sided test.</p></a>
      <a class="tool-card" href="simulations/blue.html"><canvas class="tool-card__viz" data-viz="blue" width="320" height="118"></canvas><h3>BLUE?</h3><p>Generate random data, move a candidate line, and watch OLS keep the lowest MSE and highest \\(R^2\\).</p></a>
    </div>

    <footer class="home-meta">
      <span>Serkan Karademir &amp; Mustafa Eray Y&uuml;cel</span>
      <span>Ihsan Dogramaci Bilkent University</span>
      <a href="https://sites.google.com/view/erayyucel/probability-and-statistics">Course website</a>
    </footer>
    """
    (out_dir / "index.html").write_text(page_shell("Map", body), encoding="utf-8")
