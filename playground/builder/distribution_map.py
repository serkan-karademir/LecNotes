from __future__ import annotations

from pathlib import Path

from .shell import page_shell


def write_distribution_map_page(out_dir: Path) -> None:
    body = """
    <section class="hero hero-simple">
      <div>
        <p class="eyebrow">Distributions</p>
        <h1>Distribution relationship map</h1>
        <p>Use this map as a derivation view: nodes are the distributions in this lab, while edges are the operations that turn one distribution into another.</p>
      </div>
    </section>

    <section class="map-shell">
      <aside class="control-card map-panel">
        <p class="eyebrow">Edges</p>
        <div class="map-filter" id="distribution-map-filter" role="group" aria-label="Distribution map edge filter">
          <button class="ghost-button is-active" type="button" data-kind="all">All</button>
          <button class="ghost-button" type="button" data-kind="sum">Sums</button>
          <button class="ghost-button" type="button" data-kind="limit">Limits</button>
          <button class="ghost-button" type="button" data-kind="transform">Transforms</button>
          <button class="ghost-button" type="button" data-kind="special">Special cases</button>
        </div>
        <div class="map-legend">
          <span class="map-key map-key--sum">sum/statistic</span>
          <span class="map-key map-key--limit">limit</span>
          <span class="map-key map-key--transform">transformation</span>
          <span class="map-key map-key--special">special case</span>
        </div>
        <article class="map-proof" id="distribution-map-proof" aria-live="polite">
          <p class="eyebrow">Proof viewer</p>
          <h2>Click an edge</h2>
          <p>Select any arrow to see the derivation that justifies that relationship.</p>
        </article>
      </aside>

      <article class="plot-card map-card">
        <div class="plot-card__head">
          <h2>Derivation network</h2>
          <span class="sheet-meta">click arrows or labels for proof</span>
        </div>
        <div class="distribution-map-scroll">
          <div class="distribution-map" id="distribution-map"></div>
        </div>
      </article>
    </section>
    """
    (out_dir / "distributions" / "map.html").write_text(
        page_shell("Distribution relationship map", body, prefix="../", data_attrs='data-page="distribution-map"'),
        encoding="utf-8",
    )
