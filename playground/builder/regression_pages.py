from __future__ import annotations

import json
import html
from pathlib import Path
from typing import Any

from .regression_data import read_case00_payload, read_tabular_case_payload
from .regression_panels import data_panel, diagnostics_panel, model_panel, ols_panel
from .shell import page_shell


CASE_PAGE_SPECS = {
    "case01": ("state-public-expenditures", "case01.xlsx"),
    "case02": ("home-prices", "case02.xlsx"),
    "case03": ("cheese-taste", "case03.xlsx"),
    "case04": ("soft-drinks", "case04.xlsx"),
    "case05": ("soda-promotions", "case05.xlsx"),
    "case06": ("homer", "case06.xlsx"),
}


def write_regression_basics_page(out_dir: Path) -> None:
    payload = read_case00_payload()
    metadata = payload.get("metadata", {})
    write_regression_page(
        out_dir,
        slug="the-basics",
        title=sentence_case_name(str(metadata.get("datafileName") or "The Basics")),
        description=str(metadata.get("description") or ""),
        workbook="case00.xlsx",
        payload=payload,
        data_page="regression-basics",
        reference=str(metadata.get("reference") or ""),
    )


def write_regression_case01_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case01")


def write_regression_case02_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case02")


def write_regression_case03_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case03")


def write_regression_case04_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case04")


def write_regression_case05_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case05")


def write_regression_case06_page(out_dir: Path) -> None:
    write_regression_case_page(out_dir, "case06")


def write_regression_case_page(out_dir: Path, case_id: str) -> None:
    slug, workbook = CASE_PAGE_SPECS[case_id]
    payload = read_tabular_case_payload(case_id)
    metadata = payload.get("metadata", {})
    title = sentence_case_name(str(metadata.get("datafileName") or slug.replace("-", " ")))
    write_regression_page(
        out_dir,
        slug=slug,
        title=title,
        description=str(metadata.get("description") or ""),
        workbook=workbook,
        payload=payload,
        data_page="regression-case",
        reference=str(metadata.get("reference") or ""),
    )


def write_regression_page(out_dir: Path, slug: str, title: str, description: str, workbook: str, payload: dict[str, Any], data_page: str, reference: str = "") -> None:
    data = json.dumps(payload, ensure_ascii=False)
    is_case = data_page == "regression-case"
    variable_table = variable_description_table(payload.get("columns", [])) if is_case else ""
    hero_side = case_hero_side(workbook, variable_table) if is_case else f"""
      <aside class="hero-panel">
        <a class="button button-primary" href="../../course/files/cases/{workbook}" download>Download the workbook</a>
      </aside>
    """
    ols_title = "OLS Results" if is_case else "OLS line"
    body = f"""
    <section class="hero{' regression-case-hero' if is_case else ''}">
      <div>
        <p class="eyebrow">Regression Analysis</p>
        <h1>{title}</h1>
        {description_block(description, reference)}
      </div>
      {hero_side}
    </section>
    <script>window.PG_REGRESSION_BASICS = {data};</script>
    <div class="modebar regression-tabs" role="group" aria-label="Regression workspace tabs">
      <button class="ghost-button is-active" type="button" data-reg-tab="data">Data</button>
      <button class="ghost-button" type="button" data-reg-tab="model">Model</button>
      <button class="ghost-button" type="button" data-reg-tab="diagnostics">Distributions</button>
      <button class="ghost-button" type="button" data-reg-tab="ols">{ols_title}</button>
    </div>
    {data_panel()}
    {model_panel()}
    {diagnostics_panel(residual_math=is_case)}
    {ols_panel(title=ols_title, show_summary=is_case)}
    """
    (out_dir / "regression" / f"{slug}.html").write_text(
        page_shell(title, body, prefix="../", data_attrs=f'data-page="{data_page}"'),
        encoding="utf-8",
    )


def sentence_case_name(name: str) -> str:
    cleaned = " ".join(name.strip().split())
    if not cleaned:
        return ""
    lowered = cleaned.lower()
    return lowered[:1].upper() + lowered[1:]


def description_block(description: str, reference: str) -> str:
    parts = []
    if description:
        parts.append(f"<p>{html.escape(description)}</p>")
    if reference:
        parts.append(f'<p class="regression-reference"><strong>Reference:</strong> {html.escape(reference)}</p>')
    return "\n        ".join(parts)


def case_hero_side(workbook: str, variable_table: str) -> str:
    return f"""
      <aside class="hero-side-stack">
        <div class="hero-panel">
          <a class="button button-primary" href="../../course/files/cases/{html.escape(workbook)}" download>Download the workbook</a>
        </div>
        {variable_table}
      </aside>
    """


def variable_description_table(columns: list[dict[str, Any]]) -> str:
    rows = "\n".join(
        f"""
          <tr>
            <td><code>{html.escape(str(col.get("label") or col.get("key") or ""))}</code></td>
            <td>{html.escape(str(col.get("description") or ""))}</td>
          </tr>
        """
        for col in columns
    )
    return f"""
        <article class="table-card regression-variable-card">
          <div class="table-wrap regression-variable-wrap">
            <table class="regression-variable-table">
              <thead><tr><th>Variable</th><th>Description</th></tr></thead>
              <tbody>{rows}</tbody>
            </table>
          </div>
        </article>
    """
