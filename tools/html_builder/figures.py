
from __future__ import annotations

import hashlib
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from .config import FIGURE_RENDERER_VERSION, Page


def latex_path(path: Path) -> str:
    return str(path.resolve()).replace("\\", "/")


def default_pgf_declarations(existing: str) -> str:
    declarations = []
    if r"\pgfmathdeclarefunction{gauss}" not in existing:
        declarations.append(r"""\pgfmathdeclarefunction{gauss}{3}{%
  \pgfmathparse{1/(#3*sqrt(2*pi))*exp(-((#1-#2)^2)/(2*#3^2))}%
}""")
    if r"\pgfmathdeclarefunction{gauss2}" not in existing:
        declarations.append(r"""\pgfmathdeclarefunction{gauss2}{2}{%
  \pgfmathparse{1/(#2*sqrt(2*pi))*exp(-((x-#1)^2)/(2*#2^2))}%
}""")
    return "\n\n".join(declarations)


def sanitize_tikz_code(tikz_code: str) -> str:
    tikz_code = re.sub(r"(xlabel|ylabel|zlabel)\s*=\s*(\\\([^,\]\n]*?\\\))", r"\1={\2}", tikz_code)
    return re.sub(r"\n\s*\n+", "\n", tikz_code)


class FigureRenderer:
    def __init__(self, root: Path, out_dir: Path, enabled: bool = True, max_figures: int | None = None) -> None:
        self.root = root
        self.out_dir = out_dir
        self.enabled = enabled
        self.max_figures = max_figures
        self.pdflatex = shutil.which("pdflatex")
        self.pdftocairo = shutil.which("pdftocairo")
        self.cache_dir = root / ".html_cache" / "figures"
        self.figure_dir = out_dir / "assets" / "figures"
        self.rendered = 0
        self.reused = 0
        self.failed = 0
        self.skipped = 0
        self.failure_samples: list[str] = []
        self.used_cache_files: set[Path] = set()

        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.figure_dir.mkdir(parents=True, exist_ok=True)

        if self.enabled and (not self.pdflatex or not self.pdftocairo):
            self.enabled = False
            print("TikZ figure rendering disabled because pdflatex or pdftocairo was not found.", file=sys.stderr)

    def render_tikz(self, tikz_code: str, page: Page, declarations: str = "") -> str | None:
        if not self.enabled:
            self.skipped += 1
            return None
        if self.max_figures is not None and self.rendered + self.reused >= self.max_figures:
            self.skipped += 1
            return None

        tikz_code = sanitize_tikz_code(tikz_code)
        digest_source = FIGURE_RENDERER_VERSION + "\n" + declarations + "\n" + tikz_code
        digest = hashlib.sha1(digest_source.encode("utf-8", errors="replace")).hexdigest()[:14]
        file_name = f"{page.slug}-{digest}.png"
        cached = self.cache_dir / file_name
        target = self.figure_dir / file_name
        relative = f"../assets/figures/{file_name}"

        if cached.exists():
            shutil.copy2(cached, target)
            self.used_cache_files.add(cached.resolve())
            self.reused += 1
            return relative

        with tempfile.TemporaryDirectory(prefix="lecnotes-figure-") as tmp:
            tmp_path = Path(tmp)
            tex_path = tmp_path / "figure.tex"
            tex_path.write_text(self.figure_document(tikz_code, declarations), encoding="utf-8")
            pdf_proc = subprocess.run(
                [self.pdflatex or "pdflatex", "-interaction=nonstopmode", "-halt-on-error", "figure.tex"],
                cwd=tmp_path,
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                encoding="utf-8",
                errors="replace",
                timeout=60,
            )
            if pdf_proc.returncode != 0 or not (tmp_path / "figure.pdf").exists():
                self.record_failure(page, "pdflatex", pdf_proc.stdout + pdf_proc.stderr)
                return None

            png_proc = subprocess.run(
                [self.pdftocairo or "pdftocairo", "-png", "-singlefile", "-r", "220", "figure.pdf", "figure"],
                cwd=tmp_path,
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                encoding="utf-8",
                errors="replace",
                timeout=60,
            )
            if png_proc.returncode != 0 or not (tmp_path / "figure.png").exists():
                self.record_failure(page, "pdftocairo", png_proc.stdout + png_proc.stderr)
                return None

            shutil.copy2(tmp_path / "figure.png", cached)
            shutil.copy2(cached, target)
            self.used_cache_files.add(cached.resolve())
            self.rendered += 1
            return relative

    def figure_document(self, tikz_code: str, declarations: str) -> str:
        fallbacks = default_pgf_declarations(declarations)
        return rf"""
\documentclass[tikz,border=3pt]{{standalone}}
\usepackage[utf8]{{inputenc}}
\usepackage[T1]{{fontenc}}
\usepackage{{amsmath,amssymb,amsfonts,mathtools}}
\usepackage{{graphicx,contour,stackengine,xspace,units,ifthen}}
\usepackage[dvipsnames]{{xcolor}}
\usepackage{{tikz}}
\usepackage{{pgfplots}}
\usepackage{{xparse}}
\usetikzlibrary{{shapes,snakes,calc,mindmap,positioning,backgrounds,patterns}}
\usetikzlibrary{{arrows.meta,decorations.pathmorphing,decorations.pathreplacing,decorations.markings}}
\usetikzlibrary{{intersections,matrix,fit,quotes,angles,plotmarks}}
\usepgfplotslibrary{{statistics,fillbetween}}
\pgfplotsset{{compat=1.12}}
\def\N{{50}}
\colorlet{{lightcyan}}{{cyan!40!white}}
\colorlet{{mydarkblue}}{{blue!30!black}}
\contourlength{{1.2pt}}
\tikzset{{>=latex}}
\tikzstyle{{mybox}} = [
  draw=cyan,
  fill=white,
  fill opacity=1,
  text opacity=1,
  very thick,
  rectangle,
  rounded corners,
  inner sep=10pt,
  inner ysep=20pt
]
\tikzstyle{{fancytitle}} = [
  fill=mydarkblue,
  draw=mydarkblue,
  text=white,
  fill opacity=1,
  text opacity=1,
  font=\bfseries,
  rounded corners=1pt,
  inner xsep=7pt,
  inner ysep=3pt
]
\newenvironment{{fullwidth}}{{}}{{}}
\newcommand{{\allcaps}}[1]{{\MakeUppercase{{#1}}}}
\input{{{latex_path(self.root / "preamble" / "macros.tex")}}}
{fallbacks}
{declarations}
\begin{{document}}
{tikz_code}
\end{{document}}
"""

    def record_failure(self, page: Page, stage: str, log: str) -> None:
        self.failed += 1
        if len(self.failure_samples) < 8:
            tail = "\n".join(log.splitlines()[-8:])
            self.failure_samples.append(f"{page.source.name}: {stage} failed. {tail}")

    def print_summary(self) -> None:
        if not self.enabled and self.skipped:
            print(f"TikZ figures skipped: {self.skipped}")
            return
        if self.rendered or self.reused or self.failed or self.skipped:
            print(
                f"TikZ figures: {self.rendered} rendered, {self.reused} reused, "
                f"{self.failed} failed, {self.skipped} skipped"
            )
        for sample in self.failure_samples:
            print(sample, file=sys.stderr)

    def cleanup_cache(self) -> None:
        if not self.cache_dir.exists() or not self.used_cache_files:
            return
        for cached_figure in [*self.cache_dir.glob("*.svg"), *self.cache_dir.glob("*.png")]:
            if cached_figure.resolve() not in self.used_cache_files:
                cached_figure.unlink()
