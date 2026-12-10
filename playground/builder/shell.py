
from __future__ import annotations

import html

from .config import CSS_FILES, JS_FILES, PLAYGROUND_TITLE, PROJECT_TITLE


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


NOTE_TARGETS = {
    "distribution": {
        "bernoulli": "../../chapters/ch03-random-variables.html#bernoulli-distribution",
        "binomial": "../../chapters/ch03-random-variables.html#binomial-distribution",
        "poisson": "../../chapters/ch03-random-variables.html#poisson-distribution",
        "hypergeometric": "../../chapters/ch03-random-variables.html#hypergeometric-distribution",
        "geometric": "../../chapters/ch03-random-variables.html#geometric-distribution",
        "negative-binomial": "../../chapters/ch03-random-variables.html#negative-binomial-distribution",
        "discrete-uniform": "../../chapters/ch03-random-variables.html#discrete-uniform-distribution",
        "uniform": "../../chapters/ch03-random-variables.html#uniform-distribution",
        "triangular": "../../chapters/ch03-random-variables.html#triangular-distribution",
        "exponential": "../../chapters/ch03-random-variables.html#exponential-distribution",
        "normal": "../../chapters/ch03-random-variables.html#normal-distribution",
        "chi-square": "../../chapters/ch05-sampling-distributions.html#distribution-of-sample-variances",
        "f": "../../chapters/ch08-hypothesis-testing.html#hypothesis-testing-equality-of-variances-of-two-normal-populations",
    },
    "inference": {
        "confidence-intervals": "../../chapters/ch07-confidence-intervals.html#confidence-interval-estimation-one-population",
        "hypothesis-tests": "../../chapters/ch08-hypothesis-testing.html#hypothesis-testing-one-population",
        "lookup": "../../chapters/ch08-hypothesis-testing.html#p-value",
    },
    "simulation": {
        "birthday": "../../chapters/ch02-probability-basics.html#birthday-paradox",
        "bayes": "../../chapters/ch02-probability-basics.html#bayes-theorem",
        "binomial-poisson": "../../chapters/ch03-random-variables.html#how-to-derive-poisson-distribution-from-binomial-distribution",
        "finite-sampling": "../../chapters/ch03-random-variables.html#hypergeometric-distribution",
        "german-tank": "../../chapters/ch06-point-estimators.html#german-tank-problem",
        "lln": "../../chapters/ch05-sampling-distributions.html#law-of-large-numbers-theorem",
        "clt": "../../chapters/ch05-sampling-distributions.html#central-limit-theorem",
    },
}


def note_target(section: str, key: str) -> str:
    return NOTE_TARGETS.get(section, {}).get(key, "")


def notes_button(href: str, label: str = "Open notes chapter") -> str:
    if not href:
        return ""
    return f'<a class="button button-primary" href="{html.escape(href)}">{html.escape(label)}</a>'


def notes_panel(href: str, recall: str = "Recall lecture notes:") -> str:
    if not href:
        return ""
    return f"""
      <aside class="hero-panel">
        <span class="notes-recall">{html.escape(recall)}</span>
        {notes_button(href)}
      </aside>
    """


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
    links.append(f'<a href="{root}course/index.html" data-page="course">Course</a>')
    links.append(f'<a href="{root}course/index.html#rules" data-page="course-learning">Learning, attendance, exams</a>')
    links.append(f'<a href="{root}course/index.html#exam-rules" data-page="course-rules">Rules</a>')
    links.append(f'<a href="{root}course/index.html#materials" data-page="course-materials">Course Material</a>')
    links.append('<div class="course-nav-divider" role="separator" aria-label="Lab related links"></div>')
    links.append(f'<a href="{prefix}index.html" data-page="lab">Lab</a>')
    links.append(f'<a href="{prefix}index.html#distribution-map" data-page="lab-distributions">Distribution Map</a>')
    links.append(f'<a href="{prefix}index.html#inference" data-page="lab-inference">Confidence Intervals and Hypothesis Testing</a>')
    links.append(f'<a href="{prefix}index.html#regression-analysis" data-page="lab-regression">Regression Analysis</a>')
    links.append(f'<a href="{prefix}index.html#simulations" data-page="lab-simulations">Simulations</a>')
    links.append("</nav>")
    return "\n".join(links)


def active_nav(data_attrs: str) -> str:
    if 'data-page="distribution"' in data_attrs or 'data-page="distribution-map"' in data_attrs:
        return "lab-distributions"
    if any(token in data_attrs for token in ('data-page="ci"', 'data-page="ht"', 'data-page="lookup"', 'data-page="tables"', 'data-page="workbook"')):
        return "lab-inference"
    if 'data-page="regression' in data_attrs:
        return "lab-regression"
    if data_attrs:
        return "lab-simulations"
    return "lab"


def css_links(prefix: str) -> str:
    return "\n  ".join(f'<link rel="stylesheet" href="{prefix}assets/css/{name}">' for name in CSS_FILES)


def script_tags(prefix: str) -> str:
    return "\n  ".join(f'<script defer src="{prefix}assets/js/{name}"></script>' for name in JS_FILES)


def page_shell(title: str, body: str, prefix: str = "", data_attrs: str = "") -> str:
    return f"""<!doctype html>
<html lang="en" data-active-page="{active_nav(data_attrs)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)} - {PLAYGROUND_TITLE}</title>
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
  <script defer src="{prefix}assets/js/playground-data.js"></script>
  {script_tags(prefix)}
  <script>
    window.MathJax = {{
      loader: {{ load: ["[tex]/html"] }},
      tex: {{ packages: {{"[+]": ["html"]}}, inlineMath: [["\\\\(", "\\\\)"]], displayMath: [["\\\\[", "\\\\]"]] }}
    }};
  </script>
  <script async id="MathJax-script" src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
</head>
<body data-root="{html.escape(prefix)}" {data_attrs}>
  <header class="topbar">
    <div class="site-primary">
      <button class="icon-button menu-button" id="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
      <button class="icon-button theme-button" id="theme-toggle" type="button" aria-label="Toggle dark mode">&#9680;</button>
      <a class="brand" href="{prefix}../index.html">{companion_brand()}</a>
    </div>
    <nav class="topnav" aria-label="Lab navigation">
      <a href="{prefix}../assets/pdf/LecNotes.pdf" download>PDF</a>
    </nav>
  </header>
  <div class="site-frame">
    <aside class="sidebar" id="sidebar">
      {sidebar_nav(prefix)}
    </aside>
    <main class="shell">
      {body}
    </main>
  </div>
</body>
</html>
"""


def dist_card(dist: dict[str, Any]) -> str:
    return f"""
    <a class="dist-card" href="distributions/{dist['slug']}.html">
      <small>{html.escape(dist['family'])}</small>
      <h3>{html.escape(dist['title'])}</h3>
      <p>{html.escape(dist['summary'])}</p>
      <div class="badge-row">
        <span class="badge">\\({html.escape(dist['symbol'])}\\)</span>
      </div>
    </a>
    """



def parameter_range_text(dist: dict[str, Any]) -> str:
    ranges = {
        "bernoulli": "p\\in[0,1]",
        "binomial": "n\\in\\{1,2,\\ldots\\},\\ p\\in[0,1]",
        "poisson": "\\lambda>0",
        "hypergeometric": "N\\in\\{1,2,\\ldots\\},\\ M\\in\\{0,\\ldots,N\\},\\ K\\in\\{0,\\ldots,N\\}",
        "geometric": "p\\in(0,1]",
        "negative-binomial": "r\\in\\{1,2,\\ldots\\},\\ p\\in(0,1]",
        "discrete-uniform": "a,b\\in\\mathbb{Z},\\ a\\le b",
        "uniform": "a,b\\in\\mathbb{R},\\ a<b",
        "triangular": "a,c,b\\in\\mathbb{R},\\ a<c<b",
        "exponential": "\\lambda>0",
        "normal": "\\mu\\in\\mathbb{R},\\ \\sigma^2>0",
        "chi-square": "\\nu>0",
        "f": "\\nu_1>0,\\ \\nu_2>0",
    }
    return ranges.get(dist["slug"], "")



def formula_grid(dist: dict[str, Any]) -> str:
    density_label = "PMF and support" if dist["family"] == "Discrete" else "PDF and support"
    cdf_label = "CMF/CDF and support" if dist["family"] == "Discrete" else "CDF and support"
    support = html.escape(str(dist.get("support", "")).replace("{", "\\{").replace("}", "\\}"))
    parameter_ranges = html.escape(parameter_range_text(dist))
    return f"""
          <div><span>{density_label}</span><strong>\\({html.escape(str(dist['law']))}\\)</strong><small>Support: \\({support}\\)</small></div>
          <div><span>{cdf_label}</span><strong>\\({html.escape(str(dist.get('cdf', 'F(x)')))}\\)</strong><small>Support: \\({support}\\)</small></div>
          <div><span>Parameters and range</span><strong>\\({parameter_ranges}\\)</strong></div>
          <div><span>Mean</span><strong>\\({html.escape(str(dist['mean']))}\\)</strong></div>
          <div><span>Variance</span><strong>\\({html.escape(str(dist['variance']))}\\)</strong></div>
    """
