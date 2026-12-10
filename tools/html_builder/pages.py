
from __future__ import annotations

import html
import json
from pathlib import Path

from .assets import card_image_url
from .config import CSS_FILES, PDF_NAME, PROJECT_TITLE, Page
from .utils import first_sentence, page_label


CAT_MARK = """<span class="brand-cat" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><path d="M12.5 20.5 10.5 8l11 7.2a19.5 19.5 0 0 1 5 0L37.5 8l-2 12.5c2.2 2.1 3.5 5 3.5 8.4 0 7.4-6.3 12.6-15 12.6S9 36.3 9 28.9c0-3.4 1.3-6.3 3.5-8.4Z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3"/><circle cx="18.4" cy="27.1" r="1.9" fill="currentColor"/><circle cx="29.6" cy="27.1" r="1.9" fill="currentColor"/><path d="M21.4 33.2c1.8 1.5 3.4 1.5 5.2 0M24 29.7l-2.4 2.1h4.8L24 29.7ZM13.8 31.2h-5m5.4 4.1-4.4 2.2m24.4-6.3h5m-5.4 4.1 4.4 2.2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></span>"""


AUTO_NOTE_ANCHORS = {
    "ch02-probability-basics": [
        ("birthday-paradox", 'There are <span class="math inline">\\(M\\)</span> people attending a party.'),
        ("bayes-theorem", "Consider an epidemic where"),
    ],
    "ch06-point-estimators": [
        ("german-tank-problem", "German tank problem"),
    ],
}


def companion_brand() -> str:
    return f'{CAT_MARK}<span>Your Interactive Companion</span>'


def inject_auto_note_anchors(slug: str, body: str) -> str:
    for anchor, needle in AUTO_NOTE_ANCHORS.get(slug, []):
        if f'id="{anchor}"' in body:
            continue
        index = body.find(needle)
        if index < 0:
            continue
        marker = f'<span id="{html.escape(anchor)}" class="note-target"></span>'
        body = f"{body[:index]}{marker}{body[index:]}"
    return body


def css_links(prefix: str) -> str:
    return "\n  ".join(f'<link rel="stylesheet" href="{prefix}assets/css/{name}">' for name in CSS_FILES)


def write_pages(root: Path, out_dir: Path, pages: list[Page]) -> None:
    nav = build_nav(pages, prefix="../")
    for index, page in enumerate(pages):
        previous_page = pages[index - 1] if index > 0 else None
        next_page = pages[index + 1] if index + 1 < len(pages) else None
        page_html = render_page(
            page=page,
            pages=pages,
            body=inject_auto_note_anchors(page.slug, page.html_body),
            prefix="../",
            nav=nav,
            previous_page=previous_page,
            next_page=next_page,
        )
        (out_dir / "chapters" / f"{page.slug}.html").write_text(page_html, encoding="utf-8")



def write_index(out_dir: Path, pages: list[Page]) -> None:
    chapter_cards = []
    for page in pages:
        label = "Chapter 0" if page.kind == "frontmatter" else f"Chapter {page_label(page).rstrip('.')}"
        excerpt = html.escape(first_sentence(page.plain_text, limit=220))
        image_url = html.escape(card_image_url(out_dir, page), quote=True)
        background_image = (
            "linear-gradient(180deg, rgba(15, 27, 24, 0.1) 0%, rgba(15, 27, 24, 0.72) 68%, rgba(15, 27, 24, 0.9) 100%)"
        )
        if image_url:
            background_image += f", url('{image_url}')"
        chapter_cards.append(
            f"""
            <a class="chapter-card" href="chapters/{page.slug}.html" style="background-image: {background_image}">
              <span class="chapter-card__label">{html.escape(label)}</span>
              <strong>{html.escape(page.title)}</strong>
              <span class="chapter-card__excerpt">{excerpt}</span>
            </a>
            """
        )

    body = f"""
    <section class="home-hero">
      <div>
        <p class="eyebrow">FOR ECON 221 PROBABILITY AND STATISTICAL DISTRIBUTIONS &amp; ECON 222 STATISTICAL ESTIMATION AND INFERENCE</p>
        <h1>{html.escape(PROJECT_TITLE)}</h1>
      </div>
    </section>
    <section class="chapter-grid" aria-label="Chapters">
      {''.join(chapter_cards)}
    </section>
    <footer class="home-meta">
      <span>Serkan Karademir &amp; Mustafa Eray Y&uuml;cel</span>
      <span>Ihsan Dogramaci Bilkent University</span>
      <a href="https://sites.google.com/view/erayyucel/probability-and-statistics">Course website</a>
    </footer>
    """
    page = Page(source=out_dir / "index.html", slug="index", title=PROJECT_TITLE, kind="home", html_body=body)
    document = render_shell(
        title=PROJECT_TITLE,
        body=body,
        prefix="",
        nav=build_nav(pages, prefix=""),
        active_slug="index",
        extra_class="home",
    )
    (out_dir / "index.html").write_text(document, encoding="utf-8")



def render_page(
    page: Page,
    pages: list[Page],
    body: str,
    prefix: str,
    nav: str,
    previous_page: Page | None,
    next_page: Page | None,
) -> str:
    page_kicker = "Chapter 0" if page.kind == "frontmatter" else f"Chapter {page_label(page).rstrip('.')}"
    prev_next = []
    if previous_page:
        prev_next.append(
            f'<a class="pager-link" href="{previous_page.slug}.html"><span>Previous</span><strong>{html.escape(previous_page.title)}</strong></a>'
        )
    if next_page:
        prev_next.append(
            f'<a class="pager-link pager-link-next" href="{next_page.slug}.html"><span>Next</span><strong>{html.escape(next_page.title)}</strong></a>'
        )

    page_body = f"""
    <article class="note-page">
      <header class="note-page__header">
        <p class="eyebrow">{html.escape(page_kicker)}</p>
        <h1>{html.escape(page.title)}</h1>
      </header>
      <div class="content">
        {body}
      </div>
      <nav class="pager" aria-label="Chapter navigation">
        {''.join(prev_next)}
      </nav>
    </article>
    """
    return render_shell(
        title=f"{page.title} - {PROJECT_TITLE}",
        body=page_body,
        prefix=prefix,
        nav=nav,
        active_slug=page.slug,
    )



def render_shell(
    title: str,
    body: str,
    prefix: str,
    nav: str,
    active_slug: str,
    extra_class: str = "",
) -> str:
    return f"""<!doctype html>
<html lang="en" data-active-page="{html.escape(active_slug)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <script>
    (() => {{
      try {{
        const cookie = document.cookie.match(/(?:^|;\\s*)lecnotes-theme=(dark|light)/);
        const theme = localStorage.getItem("lecnotes-theme") || localStorage.getItem("stat-lab-theme") || (cookie ? cookie[1] : "") || "light";
        document.documentElement.dataset.theme = theme;
        const sidebar = localStorage.getItem("lecnotes-sidebar-v2") || "open";
        document.documentElement.dataset.sidebar = sidebar;
      }} catch (error) {{
        document.documentElement.dataset.theme = "light";
        document.documentElement.dataset.sidebar = "closed";
      }}
    }})();
  </script>
  {css_links(prefix)}
  <script defer src="{prefix}assets/js/mathjax-config.js"></script>
  <script defer src="{prefix}assets/js/search-index.js"></script>
  <script defer src="{prefix}assets/js/lecnotes.js"></script>
  <script async id="MathJax-script" src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
</head>
<body class="{html.escape(extra_class)}">
  <header class="site-header">
    <div class="site-primary">
      <button class="icon-button menu-button" id="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
      <button class="icon-button theme-button" id="theme-toggle" type="button" aria-label="Toggle theme">&#9680;</button>
      <a class="brand" href="{prefix}index.html">{companion_brand()}</a>
    </div>
    <div class="site-tools">
      <a class="pdf-link" href="{prefix}assets/pdf/{PDF_NAME}" download>PDF</a>
    </div>
  </header>
  <div class="site-frame">
    <aside class="sidebar" id="sidebar">
      {nav}
    </aside>
    <main class="site-main">
      {body}
    </main>
  </div>
</body>
</html>
"""



def build_nav(pages: list[Page], prefix: str) -> str:
    links = ['<nav class="chapter-nav" aria-label="Lecture notes chapters">']
    links.append(f'<a href="{prefix}index.html" data-page="index">Home</a>')
    for page in pages:
        label = "Ch. 0" if page.kind == "frontmatter" else f"Ch. {page_label(page).rstrip('.')}"
        title = page.title if page.kind == "frontmatter" else chapter_nav_title(page.title)
        links.append(
            f'<a href="{prefix}chapters/{page.slug}.html" data-page="{html.escape(page.slug)}">'
            f'<span>{html.escape(label)}</span>{html.escape(title)}</a>'
        )
    links.append('<div class="course-nav-divider" role="separator" aria-label="Course related links"></div>')
    links.append(f'<a href="{prefix}course/index.html" data-page="course">Course</a>')
    links.append(f'<a href="{prefix}course/index.html#rules" data-page="course-learning">Learning, attendance, exams</a>')
    links.append(f'<a href="{prefix}course/index.html#exam-rules" data-page="course-rules">Rules</a>')
    links.append(f'<a href="{prefix}course/index.html#materials" data-page="course-materials">Course Material</a>')
    links.append('<div class="course-nav-divider" role="separator" aria-label="Lab related links"></div>')
    links.append(f'<a href="{prefix}playground/index.html" data-page="lab">Lab</a>')
    links.append(f'<a href="{prefix}playground/index.html#distribution-map" data-page="lab-distributions">Distribution Map</a>')
    links.append(f'<a href="{prefix}playground/index.html#inference" data-page="lab-inference">Confidence Intervals and Hypothesis Testing</a>')
    links.append(f'<a href="{prefix}playground/index.html#regression-analysis" data-page="lab-regression">Regression Analysis</a>')
    links.append(f'<a href="{prefix}playground/index.html#simulations" data-page="lab-simulations">Simulations</a>')
    links.append("</nav>")
    return "\n".join(links)


def chapter_nav_title(title: str) -> str:
    small_words = {"and", "or", "of", "the", "in", "to", "for", "with", "a", "an"}
    words = title.split()
    display = []
    for index, word in enumerate(words):
        lower = word.lower()
        if index > 0 and lower in small_words:
            display.append(lower)
        else:
            display.append(lower[:1].upper() + lower[1:])
    return " ".join(display)



def write_search_index(out_dir: Path, pages: list[Page]) -> None:
    entries = []
    for page in pages:
        entries.append(
            {
                "title": page.title,
                "url": f"chapters/{page.slug}.html",
                "kind": page.kind,
                "text": page.plain_text,
                "snippet": first_sentence(page.plain_text, limit=260),
            }
        )
    entries.append(
        {
            "title": "Probability and Statistics Lab",
            "url": "playground/index.html",
            "kind": "lab",
            "text": "Interactive distribution graphs, dynamic tables, simulation controls, finite population sampling, Bayes theorem simulation, random number generators, German tank problem, Galton board, confidence intervals, hypothesis tests, Z table, t table, chi-square table, F table, p-values, and power tools.",
            "snippet": "Your interactive companion for distributions, simulations, intervals, tests, statistical tables, p-values, and power.",
        }
    )
    entries.append(
        {
            "title": "Course Information",
            "url": "course/index.html",
            "kind": "course",
            "text": "Course rules, syllabus links, exam logistics, supplementary materials, Excel workbooks, PDF handouts, ECON 221, and ECON 222.",
            "snippet": "Course rules, official syllabi, and supplementary Excel and PDF materials.",
        }
    )
    compact_payload = json.dumps(entries, ensure_ascii=False)
    (out_dir / "search-index.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
    (out_dir / "assets" / "js" / "search-index.js").write_text(
        f"window.LECNOTES_SEARCH_INDEX = {compact_payload};\n",
        encoding="utf-8",
    )
