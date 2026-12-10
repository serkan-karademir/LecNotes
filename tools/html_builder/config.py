
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass
class Page:
    source: Path
    slug: str
    title: str
    kind: str
    html_body: str = ""
    plain_text: str = ""


PROJECT_TITLE = "Lecture Notes in Probability and Statistics"
PDF_NAME = "LecNotes.pdf"
FIGURE_RENDERER_VERSION = "2026-05-15-png-figures-v1"
CALLOUT_TITLE_MARKER = "HTMLCALLOUTTITLE:"
CARD_IMAGE_REL_DIR = "assets/images/chapter-cards"
DEFAULT_CARD_IMAGE = "chapter0.png"
CARD_IMAGE_CSS_URL_DIR = "assets/images/chapter-cards"
CSS_FILES = ["lecnotes-01.css", "lecnotes-02.css", "lecnotes-03.css", "lecnotes-04.css"]
