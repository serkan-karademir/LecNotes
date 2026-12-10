
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path
from typing import Any

from .config import CSS_FILES, JS_FILES
from .data import DISTRIBUTIONS, source_dir


def classic_script(source: str) -> str:
    source = re.sub(r"^import .*?;\n", "", source, flags=re.MULTILINE)
    source = re.sub(r"\bexport\s+(?=(?:const|let|var|function|class)\b)", "", source)
    return source


def copy_asset_tree(out_dir: Path) -> None:
    asset_root = source_dir()
    css_target = out_dir / "assets" / "css"
    js_target = out_dir / "assets" / "js"
    css_target.mkdir(parents=True, exist_ok=True)
    js_target.mkdir(parents=True, exist_ok=True)
    for name in CSS_FILES:
        shutil.copy2(asset_root / "css" / name, css_target / name)
    for name in JS_FILES:
        source = asset_root / "js" / name
        transformed = classic_script(source.read_text(encoding="utf-8"))
        (js_target / name).write_text(transformed, encoding="utf-8")


def write_data(out_dir: Path, workbook: dict[str, Any]) -> None:
    payload = "window.PG_DISTRIBUTIONS = " + json.dumps(DISTRIBUTIONS, ensure_ascii=False) + ";\n"
    payload += "window.PG_WORKBOOK = " + json.dumps(workbook, ensure_ascii=False) + ";\n"
    (out_dir / "assets" / "js" / "playground-data.js").write_text(payload, encoding="utf-8")


def write_assets(out_dir: Path, workbook: dict[str, Any]) -> None:
    copy_asset_tree(out_dir)
    write_data(out_dir, workbook)
