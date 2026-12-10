
from __future__ import annotations

import re

from .config import CALLOUT_TITLE_MARKER, Page


def extract_pgf_declarations(tex: str) -> str:
    declarations = re.findall(
        r"\\pgfmathdeclarefunction\{[^}]+\}\{[^}]+\}\{.*?^}",
        tex,
        flags=re.DOTALL | re.MULTILINE,
    )
    return "\n\n".join(declarations)



def find_matching_brace(text: str, open_index: int) -> int | None:
    depth = 0
    escaped = False
    for index in range(open_index, len(text)):
        char = text[index]
        if escaped:
            escaped = False
            continue
        if char == "\\":
            escaped = True
            continue
        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0:
                return index
    return None



def extract_braced_after(text: str, start: int) -> tuple[str, int] | None:
    open_index = text.find("{", start)
    if open_index < 0:
        return None
    close_index = find_matching_brace(text, open_index)
    if close_index is None:
        return None
    return text[open_index + 1 : close_index], close_index + 1



def strip_tikz_box_wrappers(body: str) -> str:
    body = body.strip()
    body = re.sub(r"^%\s*", "", body, flags=re.MULTILINE)
    minipage_match = re.search(r"\\begin\{minipage\}(?:\[[^\]]*\])?\{[^}]*\}", body)
    if minipage_match:
        body = body[minipage_match.end() :]
        body = re.sub(r"\\end\{minipage\}\s*$", "", body.strip())
    return body.strip()



def tikz_box_to_latex_callout(tikz_code: str) -> str | None:
    if "mybox" not in tikz_code or "fancytitle" not in tikz_code:
        return None

    node_match = re.search(r"\\node\s*\[[^\]]*mybox[^\]]*\]", tikz_code)
    if not node_match:
        return None
    content = extract_braced_after(tikz_code, node_match.end())
    if not content:
        return None

    title_match = re.search(r"\\node\s*\[[^\]]*fancytitle[^\]]*\][^;]*", tikz_code)
    title = "In a nutshell"
    if title_match:
        title_content = extract_braced_after(tikz_code, title_match.start())
        if title_content:
            title = title_content[0].strip()

    title = title.replace(r"\&", "&")
    body = strip_tikz_box_wrappers(content[0])
    if not body:
        return None
    return rf"\begin{{quote}}\textbf{{{CALLOUT_TITLE_MARKER}{title}}} {body}\end{{quote}}"



def replace_tikz_environments(tex: str, page: Page, renderer: FigureRenderer) -> str:
    pattern = r"\\begin\{tikzpicture\}(?:\[[^\]]*\])?.*?\\end\{tikzpicture\}"
    declarations = extract_pgf_declarations(tex)

    def repl(match: re.Match[str]) -> str:
        tikz_code = match.group(0)
        callout = tikz_box_to_latex_callout(tikz_code)
        if callout:
            return callout
        image_path = renderer.render_tikz(tikz_code, page, declarations)
        if image_path:
            return rf"\begin{{center}}\includegraphics{{{image_path}}}\end{{center}}"
        return r"\begin{quote}\textit{Figure available in the PDF version.}\end{quote}"

    return re.sub(pattern, repl, tex, flags=re.DOTALL)



def replace_environment(tex: str, name: str, replacement: str, begin_suffix: str = "") -> str:
    pattern = rf"\\begin\{{{re.escape(name)}\}}{begin_suffix}.*?\\end\{{{re.escape(name)}\}}"
    return re.sub(pattern, lambda _: replacement, tex, flags=re.DOTALL)



def command_to_parenthetical_note(tex: str, command: str, label: str) -> str:
    pattern = rf"\\{command}\s*\{{([^{{}}]*(?:\{{[^{{}}]*\}}[^{{}}]*)*)\}}"
    return re.sub(pattern, rf"\\footnote{{{label}: \1}}", tex)



def unwrap_one_arg_command(tex: str, command: str, leading_arg: bool = False) -> str:
    if leading_arg:
        pattern = rf"\\{command}\s*\{{[^{{}}]*\}}\s*\{{([^{{}}]*(?:\{{[^{{}}]*\}}[^{{}}]*)*)\}}"
    else:
        pattern = rf"\\{command}\s*\{{([^{{}}]*(?:\{{[^{{}}]*\}}[^{{}}]*)*)\}}"
    return re.sub(pattern, r"\1", tex)
