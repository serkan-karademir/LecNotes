
from __future__ import annotations

import html
import re

from .config import CALLOUT_TITLE_MARKER
from .utils import simple_tex_to_text


def postprocess_html(body: str) -> str:
    body = body.strip()
    body = re.sub(r"<p>\s*</p>", "", body)
    body = body.replace("<blockquote>", '<blockquote class="note-block">')

    callout_pattern = re.compile(
        rf'<blockquote class="note-block">\s*<p><strong>{re.escape(CALLOUT_TITLE_MARKER)}([^<]+)</strong>\s*(.*?)</blockquote>',
        flags=re.DOTALL,
    )

    def callout_repl(match: re.Match[str]) -> str:
        title = match.group(1).strip()
        content = match.group(2).strip()
        if content.startswith("</p>"):
            content = content[4:].strip()
        elif "</p>" in content:
            content = f"<p>{content}"
        return (
            f'<aside class="nutshell-block">'
            f'<div class="nutshell-title">{title}</div>'
            f'<div class="nutshell-content">{content}</div>'
            f"</aside>"
        )

    body = callout_pattern.sub(callout_repl, body)
    body = re.sub(r"<table>", '<div class="table-wrap"><table>', body)
    body = re.sub(r"</table>", "</table></div>", body)
    body = body.replace('class="math display"', 'class="math display"')
    return body



def fallback_latex_to_html(tex: str) -> str:
    lines = tex.splitlines()
    chunks: list[str] = []
    paragraph: list[str] = []

    def flush() -> None:
        if paragraph:
            text = " ".join(paragraph).strip()
            chunks.append(f"<p>{html.escape(text)}</p>")
            paragraph.clear()

    for raw in lines:
        line = raw.strip()
        if not line:
            flush()
            continue
        heading = re.match(r"\\(section|subsection|subsubsection)\*?\{(.+)\}", line)
        if heading:
            flush()
            level = {"section": "h2", "subsection": "h3", "subsubsection": "h4"}[heading.group(1)]
            chunks.append(f"<{level}>{html.escape(simple_tex_to_text(heading.group(2)))}</{level}>")
            continue
        paragraph.append(simple_tex_to_text(line))
    flush()
    return "\n".join(chunks)
