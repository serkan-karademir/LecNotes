from __future__ import annotations

import html
import re
from pathlib import Path

from .config import Page


def extract_title(tex: str) -> str | None:
    for command in ["chapter", "section"]:
        pattern = rf"\\{command}\*?\s*\{{([^{{}}]*(?:\{{[^{{}}]*\}}[^{{}}]*)*)\}}"
        match = re.search(pattern, tex)
        if match:
            return simple_tex_to_text(match.group(1)).strip()
    return None


def title_from_path(path: Path) -> str:
    name = re.sub(r"^ch\d+[a-z]?-", "", path.stem)
    return " ".join(part.capitalize() for part in name.split("-"))


def slugify(value: str) -> str:
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-") or "page"


def page_label(page: Page) -> str:
    match = re.match(r"ch0*([0-9]+)([a-z]?)-", page.source.stem, flags=re.IGNORECASE)
    if not match:
        return ""
    return f"{match.group(1)}{match.group(2).upper()}."


def simple_tex_to_text(value: str) -> str:
    value = re.sub(r"\\(?:textbf|textit|emph|textsc)\s*\{([^{}]*)\}", r"\1", value)
    value = re.sub(r"\\\(|\\\)|\\\[|\\\]", "", value)
    value = re.sub(r"\$+", "", value)
    value = re.sub(r"\\[a-zA-Z]+\*?", "", value)
    value = value.replace("{", "").replace("}", "")
    return collapse_whitespace(value)


def strip_latex_comments(tex: str) -> str:
    return "\n".join(strip_latex_comment_line(line) for line in tex.splitlines())


def strip_latex_comment_line(line: str) -> str:
    escaped = False
    for index, char in enumerate(line):
        if char == "\\":
            escaped = not escaped
            continue
        if char == "%" and not escaped:
            return line[:index].rstrip()
        escaped = False
    return line


def strip_tags(value: str) -> str:
    value = re.sub(r"<script.*?</script>", " ", value, flags=re.DOTALL | re.IGNORECASE)
    value = re.sub(r"<style.*?</style>", " ", value, flags=re.DOTALL | re.IGNORECASE)
    return html.unescape(re.sub(r"<[^>]+>", " ", value))


def collapse_whitespace(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def first_sentence(value: str, limit: int = 240) -> str:
    value = collapse_whitespace(value)
    if len(value) <= limit:
        return value
    sentence = re.split(r"(?<=[.!?])\s+", value[: limit + 80], maxsplit=1)[0]
    if len(sentence) > limit:
        sentence = value[:limit].rstrip()
    return sentence.rstrip(" ,;:") + "..."
