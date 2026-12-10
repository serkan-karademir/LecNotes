
from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from pathlib import Path

from .config import Page
from .figures import FigureRenderer
from .macros import normalize_math_macros
from .postprocess import fallback_latex_to_html, postprocess_html
from .tikz import command_to_parenthetical_note, replace_environment, replace_tikz_environments, unwrap_one_arg_command
from .utils import strip_latex_comments


def convert_latex_fragment(tex: str, page: Page, pandoc: str, renderer: "FigureRenderer") -> str:
    cleaned = preprocess_latex(tex, page, renderer)
    with tempfile.TemporaryDirectory(prefix="lecnotes-html-") as tmp:
        tmp_path = Path(tmp)
        tex_path = tmp_path / f"{page.slug}.tex"
        tex_path.write_text(cleaned, encoding="utf-8")
        cmd = [
            pandoc,
            str(tex_path),
            "--from",
            "latex",
            "--to",
            "html5",
            "--mathjax",
            "--wrap=none",
            "--shift-heading-level-by=1",
        ]
        proc = subprocess.run(
            cmd,
            cwd=page.source.parent,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode != 0:
            print(f"Pandoc failed for {page.source.name}; using fallback converter.", file=sys.stderr)
            if proc.stderr.strip():
                print(proc.stderr.strip()[:4000], file=sys.stderr)
            return fallback_latex_to_html(cleaned)
        body = postprocess_html(proc.stdout)
        if not body.strip():
            return fallback_latex_to_html(cleaned)
        return body



def preprocess_latex(tex: str, page: Page, renderer: "FigureRenderer") -> str:
    tex = strip_latex_comments(tex)
    tex = tex.replace("\r\n", "\n")

    # Remove the page title command because the HTML template supplies a stable h1.
    tex = re.sub(r"\\chapter\*?\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}", "", tex, count=1)

    # Remove indexing and PDF-only checkpoints.
    tex = re.sub(r"\\index\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}", "", tex)
    tex = re.sub(r"\\checkpoint(?:\[[^\]]*\])?(?:\{[^{}]*\})?", "", tex)

    # Replace large PDF-only graphics/animations with semantic HTML-friendly notes.
    tex = replace_environment(
        tex,
        "animateinline",
        r"\begin{quote}\textit{Interactive animation available in the PDF version.}\end{quote}",
        begin_suffix=r"(?:\[[^\]]*\])?\{[^}]*\}",
    )
    tex = replace_tikz_environments(tex, page, renderer)
    tex = replace_environment(
        tex,
        "axis",
        r"\begin{quote}\textit{Plot available in the PDF version.}\end{quote}",
        begin_suffix=r"(?:\[[^\]]*\])?",
    )
    tex = replace_environment(
        tex,
        "comment",
        "",
    )

    # Environments that are layout-only in the PDF.
    tex = re.sub(r"\\begin\{fullwidth\}", "", tex)
    tex = re.sub(r"\\end\{fullwidth\}", "", tex)
    tex = re.sub(r"\\begin\{center\}", "", tex)
    tex = re.sub(r"\\end\{center\}", "", tex)
    tex = re.sub(r"\\begin\{flushleft\}", "", tex)
    tex = re.sub(r"\\end\{flushleft\}", "", tex)
    tex = re.sub(r"\\begin\{flushright\}", "", tex)
    tex = re.sub(r"\\end\{flushright\}", "", tex)
    tex = re.sub(r"\\begin\{minipage\}(?:\[[^\]]*\])?\{[^}]*\}", "", tex)
    tex = re.sub(r"\\end\{minipage\}", "", tex)

    # Custom teaching environments.
    tex = re.sub(r"\\begin\{solution\}", r"\\begin{quote}\\textbf{Solution.} ", tex)
    tex = re.sub(r"\\end\{solution\}", r"\\end{quote}", tex)
    tex = re.sub(r"\\begin\{Exercise\}(?:\[[^\]]*\])?", r"\\begin{quote}\\textbf{Exercise.} ", tex)
    tex = re.sub(r"\\end\{Exercise\}", r"\\end{quote}", tex)
    tex = re.sub(r"\\begin\{tasks\}(?:\([^)]*\))?", r"\\begin{enumerate}", tex)
    tex = re.sub(r"\\end\{tasks\}", r"\\end{enumerate}", tex)

    # Sidenotes become regular notes in HTML.
    tex = command_to_parenthetical_note(tex, "marginnote", "Note")
    tex = command_to_parenthetical_note(tex, "sidenote", "Note")

    # Color is visual-only here; keep the content.
    tex = unwrap_one_arg_command(tex, "textcolor", leading_arg=True)
    tex = unwrap_one_arg_command(tex, "colorbox", leading_arg=True)

    # Pandoc does not need local spacing commands.
    tex = re.sub(r"\\(?:vspace|hspace)\*?\s*\{[^}]*\}", "", tex)
    tex = re.sub(r"\\(?:newpage|clearpage|pagebreak|smallskip|medskip|bigskip)\b", "\n\n", tex)
    tex = re.sub(r"\\newframe\b", "", tex)
    tex = normalize_math_macros(tex)

    return tex
