
from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

from .assets import copy_course, copy_pdf, copy_playground, write_assets
from .converter import convert_latex_fragment
from .discovery import discover_pages, resolve_source_root
from .figures import FigureRenderer
from .output import prepare_output_dir
from .pages import write_index, write_pages, write_search_index
from .utils import collapse_whitespace, strip_tags


def main() -> int:
    parser = argparse.ArgumentParser(description="Build static HTML lecture notes from LaTeX.")
    parser.add_argument("--source", default=".", help="Project directory containing main.tex.")
    parser.add_argument("--out", default="public_html", help="Output directory for the static site.")
    parser.add_argument("--pandoc", default=None, help="Path to pandoc. Defaults to pandoc on PATH.")
    parser.add_argument("--no-render-figures", action="store_true", help="Use HTML notes instead of rendering TikZ figures to PNG.")
    parser.add_argument("--max-figures", type=int, default=None, help="Optional cap for TikZ figures rendered in one build.")
    parser.add_argument("--include-animation-chapters", action="store_true", help="Include chapters built mostly from PDF animations.")
    parser.add_argument("--rebuild-playground", action="store_true", help="Regenerate the standalone lab before copying it into public_html.")
    args = parser.parse_args()

    requested_root = Path(args.source).resolve()
    root = resolve_source_root(requested_root)
    out_dir = Path(args.out)
    if not out_dir.is_absolute():
        output_base = requested_root if requested_root in [root, *root.parents] else root
        out_dir = (output_base / out_dir).resolve()
    pandoc = args.pandoc or shutil.which("pandoc")
    if not pandoc:
        print("Pandoc was not found on PATH. Install Pandoc or pass --pandoc.", file=sys.stderr)
        return 2

    pages = discover_pages(root, include_animation_chapters=args.include_animation_chapters)
    if not pages:
        print("No frontmatter/chapter files were found in main.tex.", file=sys.stderr)
        return 2

    print(f"Found {len(pages)} pages from main.tex")
    allowed_output_root = requested_root if requested_root in [root, *root.parents] else root
    prepare_output_dir(allowed_output_root, out_dir)
    write_assets(root, out_dir)
    renderer = FigureRenderer(root=root, out_dir=out_dir, enabled=not args.no_render_figures, max_figures=args.max_figures)
    for page in pages:
        print(f"Converting {page.source.relative_to(root)} -> {page.slug}.html")
        tex = page.source.read_text(encoding="utf-8", errors="replace")
        converted = convert_latex_fragment(tex, page, pandoc, renderer)
        page.html_body = converted
        page.plain_text = collapse_whitespace(strip_tags(converted))
    write_pages(root, out_dir, pages)
    write_index(out_dir, pages)
    write_search_index(out_dir, pages)
    copy_pdf(root, out_dir)
    copy_playground(requested_root, out_dir, rebuild=args.rebuild_playground)
    copy_course(requested_root, out_dir)
    renderer.cleanup_cache()
    renderer.print_summary()
    print(f"Done: {out_dir}")
    return 0
