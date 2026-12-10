
from __future__ import annotations

import re
from collections.abc import Callable

from .tikz import find_matching_brace


def subscript(value: str | None) -> str:
    return f"_{{{value}}}" if value else ""


def operator(name: str) -> str:
    return rf"\operatorname{{{name}}}"


def read_optional(text: str, start: int) -> tuple[str | None, int]:
    cursor = start
    while cursor < len(text) and text[cursor].isspace():
        cursor += 1
    if cursor >= len(text) or text[cursor] != "[":
        return None, start
    close_index = text.find("]", cursor + 1)
    if close_index < 0:
        return None, start
    return text[cursor + 1 : close_index], close_index + 1


def read_braced(text: str, start: int) -> tuple[str, int] | None:
    cursor = start
    while cursor < len(text) and text[cursor].isspace():
        cursor += 1
    if cursor >= len(text) or text[cursor] != "{":
        return None
    close_index = find_matching_brace(text, cursor)
    if close_index is None:
        return None
    return text[cursor + 1 : close_index], close_index + 1


def expand_custom_command(source: str, command: str, min_args: int, max_args: int, repl: Callable[[str | None, list[str]], str], has_optional: bool = False) -> str:
    pattern = re.compile(rf"\\{command}(?![A-Za-z])")
    chunks: list[str] = []
    cursor = 0
    while True:
        match = pattern.search(source, cursor)
        if not match:
            chunks.append(source[cursor:])
            return "".join(chunks)
        chunks.append(source[cursor : match.start()])
        scan = match.end()
        opt_value: str | None = None
        if has_optional:
            opt_value, scan = read_optional(source, scan)
        args: list[str] = []
        next_scan = scan
        while len(args) < max_args:
            braced = read_braced(source, next_scan)
            if not braced:
                break
            args.append(braced[0])
            next_scan = braced[1]
        if len(args) < min_args:
            chunks.append(source[match.start() : match.end()])
            cursor = match.end()
        else:
            chunks.append(repl(opt_value, args))
            cursor = next_scan


def replace_optional_symbol(tex: str, command: str, repl: Callable[[str | None], str]) -> str:
    return re.sub(rf"\\{command}(?:\[([^\]]+)\])?(?![A-Za-z])", lambda match: repl(match.group(1)), tex)


def normalize_math_macros(tex: str) -> str:
    command_specs = [
        ("prob", 1, 2, lambda opt, a: rf"\operatorname{{P}}{subscript(opt)}\!\left({a[0]}\,\middle|\,{a[1]}\right)" if len(a) == 2 else rf"\operatorname{{P}}{subscript(opt)}\!\left({a[0]}\right)", True),
        ("ev", 1, 1, lambda opt, a: rf"\operatorname{{E}}{subscript(opt)}\!\left({a[0]}\right)", True),
        ("cdf", 1, 1, lambda opt, a: rf"F{subscript(opt)}\!\left({a[0]}\right)", True),
        ("pdf", 1, 1, lambda opt, a: rf"f{subscript(opt)}\!\left({a[0]}\right)", True),
        ("lik", 1, 1, lambda opt, a: rf"L{subscript(opt)}\!\left({a[0]}\right)", True),
        ("loglik", 1, 1, lambda opt, a: rf"\operatorname{{LogL}}{subscript(opt)}\!\left({a[0]}\right)", True),
        ("seq", 2, 3, lambda _opt, a: r"\left\{" + a[0] + r"\right\}_{" + a[1] + "}" + (("^{" + a[2] + "}") if len(a) == 3 else ""), False),
        ("set", 1, 1, lambda _opt, a: r"\left\{" + a[0] + r"\right\}", False),
        ("card", 1, 1, lambda _opt, a: r"\left|" + a[0] + r"\right|", False),
        ("ceil", 1, 1, lambda _opt, a: r"\left\lceil " + a[0] + r" \right\rceil", False),
        ("chisq", 1, 1, lambda _opt, a: r"\chi^2_{" + a[0] + "}", False),
        ("est", 1, 1, lambda _opt, a: r"\hat{" + a[0] + "}", False),
        ("zcrit", 1, 1, lambda _opt, a: r"z_{1-\frac{" + a[0] + r"}{2}}", False),
        ("zcritupper", 1, 1, lambda _opt, a: r"z_{1-" + a[0] + "}", False),
        ("zcritlower", 1, 1, lambda _opt, a: r"z_{" + a[0] + "}", False),
        ("comb", 2, 2, lambda _opt, a: r"\binom{" + a[0] + "}{" + a[1] + "}", False),
        ("perm", 2, 2, lambda _opt, a: rf"\operatorname{{P}}\!\left({a[0]},{a[1]}\right)", False),
        ("tcrit", 2, 2, lambda _opt, a: r"t_{" + a[0] + r",1-\frac{" + a[1] + r"}{2}}", False),
        ("chicrit", 2, 2, lambda _opt, a: r"\chi^2_{" + a[0] + "," + a[1] + "}", False),
        ("tcritupper", 2, 2, lambda _opt, a: r"t_{" + a[0] + ",1-" + a[1] + "}", False),
        ("tcritlower", 2, 2, lambda _opt, a: r"t_{" + a[0] + "," + a[1] + "}", False),
        ("chicritupper", 2, 2, lambda _opt, a: r"\chi^2_{" + a[0] + ",1-" + a[1] + "}", False),
        ("chicritlower", 2, 2, lambda _opt, a: r"\chi^2_{" + a[0] + "," + a[1] + "}", False),
    ]
    for command, min_args, max_args, repl, has_optional in command_specs:
        tex = expand_custom_command(tex, command, min_args, max_args, repl, has_optional=has_optional)
    tex = replace_optional_symbol(tex, "xbar", lambda opt: rf"\bar{{X}}{subscript(opt)}")
    tex = replace_optional_symbol(tex, "yhat", lambda opt: rf"\hat{{y}}{subscript(opt)}")
    tex = replace_optional_symbol(tex, "ehat", lambda opt: rf"\hat{{e}}{subscript(opt)}")
    tex = replace_optional_symbol(tex, "betahat", lambda opt: rf"\hat{{\beta}}{subscript(opt)}")
    literal_macros = {
        "ECON": r"ECON \(221\) \& ECON \(222\)", "R": r"\mathbb{R}", "euler": r"\mathrm{e}",
        "Var": operator("Var"), "Cov": operator("Cov"), "Range": operator("Range"), "IQR": operator("IQR"),
        "CV": operator("CV"), "ME": operator("ME"), "UCL": operator("UCL"), "LCL": operator("LCL"),
        "fpc": operator("fpc"), "Bernoulli": operator("Bernoulli"), "Binomial": operator("Binomial"),
        "Poisson": operator("Poisson"), "Uniform": operator("Uniform"), "Exponential": operator("Exponential"),
        "Normal": operator("Normal"), "Bern": operator("Bernoulli"), "Bin": operator("Binomial"),
        "Pois": operator("Poisson"), "Unif": operator("Uniform"), "Exp": operator("Exponential"),
        "Norm": operator("Normal"), "iid": r"\textit{i.i.d.}", "FOC": r"\text{F.O.C.}",
        "barx": r"\bar{x}", "bary": r"\bar{y}", "bard": r"\bar{d}", "sigmasqhat": r"\hat{\sigma}^{2}",
        "rsq": r"R^{2}", "Hnull": r"H_{0}", "Halt": r"H_{1}", "reject": r"\textbf{Reject }H_{0}",
        "failreject": r"\textbf{Fail to reject }H_{0}", "ie": r"\textit{i.e.}", "hairsp": "",
    }
    for macro, replacement in literal_macros.items():
        tex = re.sub(rf"\\{macro}(?![A-Za-z])", lambda _match, value=replacement: value, tex)
    return tex
