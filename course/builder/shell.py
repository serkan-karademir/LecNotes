from __future__ import annotations

import html

from .config import COURSE_TITLE, CSS_FILES, JS_FILES, PDF_NAME


CAT_MARK = """<span class="brand-cat" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><path d="M12.5 20.5 10.5 8l11 7.2a19.5 19.5 0 0 1 5 0L37.5 8l-2 12.5c2.2 2.1 3.5 5 3.5 8.4 0 7.4-6.3 12.6-15 12.6S9 36.3 9 28.9c0-3.4 1.3-6.3 3.5-8.4Z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3"/><circle cx="18.4" cy="27.1" r="1.9" fill="currentColor"/><circle cx="29.6" cy="27.1" r="1.9" fill="currentColor"/><path d="M21.4 33.2c1.8 1.5 3.4 1.5 5.2 0M24 29.7l-2.4 2.1h4.8L24 29.7ZM13.8 31.2h-5m5.4 4.1-4.4 2.2m24.4-6.3h5m-5.4 4.1 4.4 2.2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></span>"""


def companion_brand() -> str:
    return f'{CAT_MARK}<span>Your Interactive Companion</span>'


CHAPTER_LINKS = [
    ("overview", "Ch. 0", "Essence of These Lecture Notes"),
    ("ch01-describing-data", "Ch. 1", "Describing Data"),
    ("ch02-probability-basics", "Ch. 2", "Probability Basics"),
    ("ch03-random-variables", "Ch. 3", "Random Variables"),
    ("ch05-sampling-distributions", "Ch. 5", "Sampling Distributions"),
    ("ch06-point-estimators", "Ch. 6", "Point Estimators"),
    ("ch07-confidence-intervals", "Ch. 7", "Confidence Intervals"),
    ("ch08-hypothesis-testing", "Ch. 8", "Hypothesis Testing"),
    ("ch09-linear-regression", "Ch. 9", "Linear Regression Analysis"),
]


def sidebar_nav(prefix: str) -> str:
    root = f"{prefix}../"
    links = ['<nav class="chapter-nav" aria-label="Site navigation">']
    links.append(f'<a href="{root}index.html" data-page="index">Home</a>')
    for slug, label, title in CHAPTER_LINKS:
        links.append(
            f'<a href="{root}chapters/{slug}.html" data-page="{html.escape(slug)}">'
            f'<span>{html.escape(label)}</span>{html.escape(title)}</a>'
        )
    links.append('<div class="course-nav-divider" role="separator" aria-label="Course related links"></div>')
    links.append(f'<a href="{prefix}index.html" data-page="course">Course</a>')
    links.append(f'<a href="{prefix}index.html#rules" data-page="course-learning">Learning, attendance, exams</a>')
    links.append(f'<a href="{prefix}index.html#exam-rules" data-page="course-rules">Rules</a>')
    links.append(f'<a href="{prefix}index.html#materials" data-page="course-materials">Course Material</a>')
    links.append('<div class="course-nav-divider" role="separator" aria-label="Lab related links"></div>')
    links.append(f'<a href="{root}playground/index.html" data-page="lab">Lab</a>')
    links.append(f'<a href="{root}playground/index.html#distribution-map" data-page="lab-distributions">Distribution Map</a>')
    links.append(f'<a href="{root}playground/index.html#inference" data-page="lab-inference">Confidence Intervals and Hypothesis Testing</a>')
    links.append(f'<a href="{root}playground/index.html#regression-analysis" data-page="lab-regression">Regression Analysis</a>')
    links.append(f'<a href="{root}playground/index.html#simulations" data-page="lab-simulations">Simulations</a>')
    links.append("</nav>")
    return "\n".join(links)


def css_links(prefix: str) -> str:
    return "\n  ".join(f'<link rel="stylesheet" href="{prefix}assets/css/{name}">' for name in CSS_FILES)


def script_tags(prefix: str) -> str:
    tags = [f'<script defer src="{prefix}assets/js/materials-data.js"></script>']
    tags.extend(f'<script defer src="{prefix}assets/js/{name}"></script>' for name in JS_FILES)
    return "\n  ".join(tags)


def page_shell(title: str, body: str, prefix: str = "") -> str:
    document_title = COURSE_TITLE if title == COURSE_TITLE else f"{title} - {COURSE_TITLE}"
    return f"""<!doctype html>
<html lang="en" data-active-page="course">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(document_title)}</title>
  <script>
    (() => {{
      try {{
        const cookie = document.cookie.match(/(?:^|;\\s*)lecnotes-theme=(dark|light)/);
        const theme = localStorage.getItem("lecnotes-theme") || localStorage.getItem("stat-lab-theme") || (cookie ? cookie[1] : "") || "light";
        document.documentElement.dataset.theme = theme;
        const sidebar = window.matchMedia("(max-width: 860px)").matches ? "closed" : (localStorage.getItem("lecnotes-sidebar-v2") || "open");
        document.documentElement.dataset.sidebar = sidebar;
      }} catch (error) {{
        document.documentElement.dataset.theme = "light";
        document.documentElement.dataset.sidebar = "closed";
      }}
    }})();
  </script>
  {css_links(prefix)}
  {script_tags(prefix)}
</head>
<body>
  <header class="course-header">
    <div class="site-primary">
      <button class="icon-button menu-button" id="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
      <button class="icon-button theme-button" id="theme-toggle" type="button" aria-label="Toggle dark mode">&#9680;</button>
      <a class="brand" href="{prefix}../index.html">{companion_brand()}</a>
    </div>
    <nav class="course-nav" aria-label="Course navigation">
      <a href="{prefix}../assets/pdf/{PDF_NAME}" download>PDF</a>
    </nav>
  </header>
  <div class="site-frame">
    <aside class="sidebar" id="sidebar">
      {sidebar_nav(prefix)}
    </aside>
    <main class="course-shell">
      {body}
    </main>
  </div>
  <footer class="course-footer">
    <span>Serkan Karademir &amp; Mustafa Eray Y&uuml;cel</span>
    <span>Ihsan Dogramaci Bilkent University</span>
    <a href="https://sites.google.com/view/erayyucel/probability-and-statistics">Course website</a>
  </footer>
</body>
</html>
"""
