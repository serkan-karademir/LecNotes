
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

from .assets import write_assets
from .data import DISTRIBUTIONS
from .distribution_pages import write_distribution_page
from .home import write_index
from .inference_pages import write_case_page, write_lookup_page, write_tables_page, write_workbook_page
from .regression_pages import write_regression_basics_page, write_regression_case01_page, write_regression_case02_page, write_regression_case03_page, write_regression_case04_page, write_regression_case05_page, write_regression_case06_page
from .simulation_blue_page import write_blue_page
from .simulation_clt_page import write_clt_page
from .simulation_lln_page import write_lln_page
from .simulation_pages import write_airplane_seat_page, write_binomial_poisson_page, write_birthday_page, write_election_disclosure_page, write_galton_page, write_monty_page
from .simulation_sampling_pages import write_bayes_page, write_finite_sampling_page, write_german_tank_page, write_random_numbers_page
from .workbook import default_workbook_path, workbook_manifest


def build(out_dir: Path, workbook_path: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for child in ["assets", "distributions", "inference", "regression", "simulations"]:
        target = out_dir / child
        if target.exists():
            shutil.rmtree(target)
    for child in ["assets/css", "assets/js", "distributions", "inference", "regression", "simulations"]:
        (out_dir / child).mkdir(parents=True, exist_ok=True)

    workbook = workbook_manifest(workbook_path)
    write_assets(out_dir, workbook)
    write_index(out_dir, workbook)
    for dist in DISTRIBUTIONS:
        write_distribution_page(out_dir, dist)
    write_workbook_page(out_dir, "Workbook sheets", "workbook", "all", "Every worksheet detected in cx.xlsx is listed here, grouped by purpose, so the HTML companion covers the workbook material without embedding Excel itself.")
    write_case_page(out_dir, "Confidence intervals", "confidence-intervals", "ci", "confidence", "Compute the confidence interval cases from Chapter 7 directly in the browser.")
    write_case_page(out_dir, "Hypothesis tests", "hypothesis-tests", "ht", "hypothesis", "Compute the test statistic, p-value, and decision for the main Chapter 8 testing cases.")
    write_lookup_page(out_dir)
    write_tables_page(out_dir)
    write_regression_basics_page(out_dir)
    write_regression_case01_page(out_dir)
    write_regression_case02_page(out_dir)
    write_regression_case03_page(out_dir)
    write_regression_case04_page(out_dir)
    write_regression_case05_page(out_dir)
    write_regression_case06_page(out_dir)
    write_lln_page(out_dir)
    write_clt_page(out_dir)
    write_blue_page(out_dir)
    write_finite_sampling_page(out_dir)
    write_bayes_page(out_dir)
    write_random_numbers_page(out_dir)
    write_german_tank_page(out_dir)
    write_galton_page(out_dir)
    write_binomial_poisson_page(out_dir)
    write_birthday_page(out_dir)
    write_election_disclosure_page(out_dir)
    write_monty_page(out_dir)
    write_airplane_seat_page(out_dir)


def main() -> int:
    parser = argparse.ArgumentParser(description="Build the standalone lab static site.")
    parser.add_argument("--out", default=None, help="Output directory. Defaults to the lab source folder itself.")
    parser.add_argument("--workbook", default=None, help="Path to cx.xlsx.")
    args = parser.parse_args()
    out_dir = Path(args.out).resolve() if args.out else Path(__file__).resolve().parents[1]
    workbook_path = Path(args.workbook).resolve() if args.workbook else default_workbook_path()
    build(out_dir, workbook_path)
    print(f"Lab built: {out_dir}")
    return 0
