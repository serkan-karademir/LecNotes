
from __future__ import annotations

import re
from pathlib import Path

from .config import Page
from .utils import extract_title, slugify, title_from_path


def resolve_source_root(requested_root: Path) -> Path:
    if (requested_root / "main.tex").exists():
        return requested_root
    candidates = sorted(path.parent for path in requested_root.glob("*/main.tex"))
    if len(candidates) == 1:
        print(f"Using LaTeX source directory: {candidates[0]}")
        return candidates[0]
    if candidates:
        pretty = "\n".join(f"  - {candidate}" for candidate in candidates)
        raise SystemExit(
            f"main.tex was not found directly under {requested_root}; multiple child sources were found:\n"
            f"{pretty}\nPass --source explicitly."
        )
    raise SystemExit(f"main.tex was not found under {requested_root}")


def discover_pages(root: Path, include_animation_chapters: bool = False) -> list[Page]:
    main_tex = (root / "main.tex").read_text(encoding="utf-8", errors="replace")
    items: list[tuple[str, str]] = []
    in_mainmatter = False
    for line in main_tex.splitlines():
        stripped = line.strip()
        if stripped.startswith("%"):
            continue
        if r"\mainmatter" in stripped:
            in_mainmatter = True
        if r"\backmatter" in stripped:
            in_mainmatter = False
        match = re.search(r"\\(?:include|input)\{([^}]+)\}", stripped)
        if not match:
            continue
        include_path = match.group(1)
        if include_path.startswith(("preamble/", "backmatter/")):
            continue
        if include_path.startswith("frontmatter/"):
            if include_path.endswith("essence"):
                items.append(("frontmatter", include_path))
            continue
        if in_mainmatter and include_path.startswith("chapters/"):
            items.append(("chapter", include_path))

    pages: list[Page] = []
    used_slugs: set[str] = set()
    for kind, include_path in items:
        path = root / f"{include_path}.tex"
        if not path.exists():
            continue
        tex = path.read_text(encoding="utf-8", errors="replace")
        if not include_animation_chapters and r"\begin{animateinline}" in tex:
            continue
        title = extract_title(tex) or title_from_path(path)
        slug = "overview" if kind == "frontmatter" else slugify(path.stem)
        base_slug = slug
        counter = 2
        while slug in used_slugs:
            slug = f"{base_slug}-{counter}"
            counter += 1
        used_slugs.add(slug)
        pages.append(Page(source=path, slug=slug, title=title, kind=kind))
    return pages
