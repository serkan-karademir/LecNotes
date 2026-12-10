from __future__ import annotations


def data_panel() -> str:
    return """
    <section class="regression-tab-panel" data-reg-panel="data">
      <div class="regression-data-layout">
        <article class="table-card">
          <div class="plot-card__head"><h2>Data</h2></div>
          <div id="regression-data-table"></div>
        </article>
        <article class="plot-card">
          <div class="regression-plot-controls">
            <label>x-axis <select id="regression-x-axis"></select></label>
            <label>y-axis <select id="regression-y-axis"></select></label>
          </div>
          <canvas class="regression-canvas" id="regression-scatter" width="900" height="460"></canvas>
        </article>
      </div>
    </section>
    """


def model_panel() -> str:
    return """
    <section class="regression-tab-panel" data-reg-panel="model" hidden>
      <article class="control-card regression-equation-card">
        <div class="plot-card__head"><h2>Model</h2></div>
        <div class="regression-equation" id="regression-equation"></div>
        <div class="regression-error" id="regression-model-error" role="status"></div>
        <div id="regression-model-calculator"></div>
      </article>
      <div class="regression-output-buttons" id="regression-output-buttons"></div>
      <div class="regression-block-grid" id="regression-model-blocks"></div>
    </section>
    """


def diagnostics_panel(residual_math: bool = False) -> str:
    residual_label = "Distribution of \\(e\\)" if residual_math else "Distribution of e"
    return f"""
    <section class="regression-tab-panel" data-reg-panel="diagnostics" hidden>
      <div class="regression-diagnostic-layout">
        <article class="table-card">
          <div class="plot-card__head"><h2>Summary</h2></div>
          <div id="regression-diagnostic-summary"></div>
        </article>
        <div class="regression-chart-stack">
          <article class="plot-card">
            <div class="plot-card__head"><h2>Distribution of \\(\\hat{{y}}\\)</h2></div>
            <canvas class="regression-canvas regression-histogram" id="regression-yhat-chart" width="900" height="360"></canvas>
          </article>
          <article class="plot-card">
            <div class="plot-card__head"><h2>{residual_label}</h2></div>
            <canvas class="regression-canvas regression-histogram" id="regression-e-chart" width="900" height="360"></canvas>
          </article>
        </div>
      </div>
    </section>
    """


def ols_panel(title: str = "OLS line", show_summary: bool = False) -> str:
    summary = '<div class="regression-ols-summary" id="regression-ols-summary"></div>' if show_summary else ""
    return f"""
    <section class="regression-tab-panel" data-reg-panel="ols" hidden>
      <article class="plot-card">
        <div class="plot-card__head">
          <h2>{title}</h2>
          <div class="regression-ols-head-controls">
            <div class="regression-ols-hold-controls" id="regression-ols-hold-controls" hidden></div>
            <label>x-axis <select id="regression-ols-x-axis"></select></label>
          </div>
        </div>
        {summary}
        <div class="regression-error" id="regression-ols-message" role="status"></div>
        <canvas class="regression-canvas" id="regression-ols-canvas" width="900" height="460"></canvas>
      </article>
    </section>
    """
