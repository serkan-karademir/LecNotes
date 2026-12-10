
from __future__ import annotations

from pathlib import Path

from .shell import note_target, notes_panel, page_shell


def write_galton_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>Galton board</h1>
        <p>Choose the board size, number of balls, and probability of moving right; the landing bins show the binomial pattern forming from many small random turns.</p>
      </div>
    </section>
    <section class="galton-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="galton-controls">
          <label>Rows <input id="galton-rows" type="number" value="30" min="4" max="30" step="1"></label>
          <label>Balls <input id="galton-balls" type="number" value="300" min="1" max="5000" step="1"></label>
          <label>Probability of moving right <input id="galton-prob" type="number" value="0.5" min="0.01" max="0.99" step="0.01"></label>
          <label>Balls per second <input id="galton-rate" type="number" value="18" min="1" max="90" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="galton-reset">Reset</button>
          <button class="ghost-button" type="button" id="galton-step">Drop one</button>
          <button class="ghost-button" type="button" id="galton-start">Start</button>
          <button class="ghost-button" type="button" id="galton-finish">Finish</button>
        </div>
        <div class="galton-status" id="galton-status" style="margin-top: 14px;"></div>
      </aside>
      <article class="plot-card">
        <div class="plot-card__head"><h2>Animated board</h2></div>
        <canvas class="galton-canvas" id="galton-canvas" width="900" height="560"></canvas>
      </article>
    </section>
    """
    (out_dir / "simulations" / "galton-board.html").write_text(
        page_shell("Galton board", body, prefix="../", data_attrs='data-page="galton"'),
        encoding="utf-8",
    )

def write_binomial_poisson_page(out_dir: Path) -> None:
    target = note_target("simulation", "binomial-poisson")
    body = f"""
    <section class="hero">
      <div>
        <h1>Poisson approximation</h1>
        <p>Choose the binomial parameters \\(n\\) and \\(p\\). The comparison curve uses \\(\\lambda=np\\), so the Poisson distribution always has the same mean as the current binomial distribution.</p>
      </div>
      {notes_panel(target, "Recall Poisson approximation:")}
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="bp-controls">
          <label>\\(n\\) <input id="bp-n" type="number" value="20" min="1" max="10000" step="1"></label>
          <label>\\(p\\) <input id="bp-p" type="number" value="0.2" min="0.001" max="0.999" step="0.001"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="bp-reset">Reset</button>
          <button class="ghost-button" type="button" id="bp-step">Increase n</button>
          <button class="ghost-button" type="button" id="bp-decrease-p">Decrease p</button>
          <button class="ghost-button" type="button" id="bp-start">Start</button>
          <button class="ghost-button" type="button" id="bp-stop">Stop</button>
        </div>
        <div class="simulation-status" id="bp-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>PMF comparison</h2><span class="sheet-meta">bars: binomial, line: poisson</span></div>
          <canvas class="simulation-canvas" id="bp-canvas" width="900" height="460"></canvas>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "binomial-poisson.html").write_text(
        page_shell("Poisson approximation", body, prefix="../", data_attrs='data-page="binomial-poisson"'),
        encoding="utf-8",
    )

def write_birthday_page(out_dir: Path) -> None:
    target = note_target("simulation", "birthday")
    body = f"""
    <section class="hero">
      <div>
        <h1>Birthday paradox</h1>
        <p>Add people one at a time to a calendar. The heat map records how many people have each birthday, so repeated birthdays become visible as the room grows.</p>
      </div>
      {notes_panel(target, "Recall Birthday paradox:")}
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Simulation</p>
        <div class="simbar">
          <button class="ghost-button" type="button" id="birthday-reset">Reset</button>
          <button class="ghost-button" type="button" id="birthday-one">Add a person</button>
          <button class="ghost-button" type="button" id="birthday-start">Start</button>
          <button class="ghost-button" type="button" id="birthday-stop">Stop</button>
        </div>
        <div class="simulation-status" id="birthday-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Calendar matrix</h2></div>
          <canvas class="simulation-canvas" id="birthday-canvas" width="900" height="460"></canvas>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "birthday-paradox.html").write_text(
        page_shell("Birthday paradox", body, prefix="../", data_attrs='data-page="birthday"'),
        encoding="utf-8",
    )

def write_election_disclosure_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>Disclosure of ballot box results</h1>
        <p>Simulate a population of voters, disclose ballot box results in batches, and watch the estimated support for candidate A move with its confidence interval and a hypothesis test against \\(p=0.5\\).</p>
      </div>
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="election-controls">
          <label>Population size N <input id="election-N" type="number" value="1000" min="100" max="5000" step="100"></label>
          <label>True support for A <input id="election-p" type="number" value="0.4" min="0.01" max="0.99" step="0.01"></label>
          <label>\\(\\alpha\\) <input id="election-alpha" type="number" value="0.05" min="0.001" max="0.2" step="0.001"></label>
          <label>Voters disclosed per step <input id="election-batch" type="number" value="100" min="10" max="1000" step="10"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="election-reset">Reset</button>
          <button class="ghost-button" type="button" id="election-one">Disclose next</button>
          <button class="ghost-button" type="button" id="election-start">Start</button>
          <button class="ghost-button" type="button" id="election-stop">Stop</button>
        </div>
        <div class="simulation-status" id="election-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Disclosure path</h2><span class="sheet-meta">vertical bars: finite-population CI</span></div>
          <canvas class="simulation-canvas" id="election-canvas" width="900" height="460"></canvas>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "election-disclosure.html").write_text(
        page_shell("Disclosure of ballot box results", body, prefix="../", data_attrs='data-page="election-disclosure"'),
        encoding="utf-8",
    )

def write_monty_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>Monty Hall</h1>
        <p>Choose the number of doors and pick one. The host cancels losing doors until only your door and one other door remain, then you decide whether to stay or switch.</p>
      </div>
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="monty-controls">
          <label>Doors <input id="monty-doors" type="number" value="3" min="3" max="100" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="monty-reset">Reset</button>
          <button class="ghost-button" type="button" id="monty-one">New round</button>
          <button class="ghost-button" type="button" id="monty-start">Start</button>
          <button class="ghost-button" type="button" id="monty-stop">Stop</button>
        </div>
        <div class="simulation-status" id="monty-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Doors</h2></div>
          <div class="monty-stage">
            <div class="monty-message" id="monty-message"></div>
            <div class="simbar">
              <button class="ghost-button" type="button" id="monty-stay">Stay</button>
              <button class="ghost-button" type="button" id="monty-switch">Switch</button>
            </div>
            <div class="monty-grid" id="monty-grid"></div>
          </div>
        </article>
        <article class="plot-card">
          <div class="plot-card__head"><h2>Stay vs switch</h2></div>
          <canvas class="simulation-canvas monty-chart" id="monty-canvas" width="900" height="260" style="min-height: 260px; height: 260px;"></canvas>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "monty-hall.html").write_text(
        page_shell("Monty Hall", body, prefix="../", data_attrs='data-page="monty"'),
        encoding="utf-8",
    )


def write_airplane_seat_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <h1>Airplane seat problem</h1>
        <p>Assume that there are \\(X\\) passengers and \\(X\\) seats. Passengers board an airplane one at a time. One passenger lost his ticket and cannot remember his seat number, so he randomly chooses a seat and sits. Each subsequent passenger will sit in their assigned seat if it is available; if not, they will randomly select one of the remaining empty seats. What can you infer about the probability of the last passenger sitting in her/his assigned seat?</p>
      </div>
    </section>
    <section class="simulation-layout">
      <aside class="control-card">
        <p class="eyebrow">Parameters</p>
        <div class="controls" id="airplane-controls">
          <label>\\(X\\) (passengers/seats) <input id="airplane-x" type="number" value="30" min="2" max="120" step="1"></label>
          <label>Lost-ticket passenger <input id="airplane-lost" type="number" value="1" min="1" max="120" step="1"></label>
        </div>
        <div class="simbar" style="margin-top: 14px;">
          <button class="ghost-button" type="button" id="airplane-reset">Reset</button>
          <button class="ghost-button" type="button" id="airplane-one">New round</button>
          <button class="ghost-button" type="button" id="airplane-random-lost" aria-pressed="false">Random each round</button>
          <button class="ghost-button" type="button" id="airplane-start">Start</button>
          <button class="ghost-button" type="button" id="airplane-stop">Stop</button>
        </div>
        <div class="simulation-status" id="airplane-status" style="margin-top: 14px;"></div>
      </aside>
      <section class="plot-stack">
        <article class="plot-card">
          <div class="plot-card__head"><h2>Last passenger result</h2></div>
          <canvas class="simulation-canvas airplane-history" id="airplane-history-canvas" width="900" height="260"></canvas>
        </article>
        <article class="plot-card">
          <div class="plot-card__head"><h2>Boarding map</h2></div>
          <div class="airplane-message" id="airplane-message"></div>
          <canvas class="simulation-canvas" id="airplane-canvas" width="900" height="520"></canvas>
        </article>
        <article class="table-card">
          <div class="plot-card__head"><h2>Seat log</h2></div>
          <div id="airplane-table"></div>
        </article>
      </section>
    </section>
    """
    (out_dir / "simulations" / "airplane-seat.html").write_text(
        page_shell("Airplane seat problem", body, prefix="../", data_attrs='data-page="airplane-seat"'),
        encoding="utf-8",
    )
