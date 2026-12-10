from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from .config import CSS_FILES, JS_FILES


def source_dir() -> Path:
    return Path(__file__).resolve().parents[1] / "src"


def load_materials() -> list[dict[str, str]]:
    path = source_dir() / "data" / "materials.json"
    materials = json.loads(path.read_text(encoding="utf-8"))
    for item in materials:
        item["href"] = local_material_path(item)
    return materials


def local_material_path(item: dict[str, str]) -> str:
    safe_name = re.sub(r'[<>:"/\\\\|?*]+', "-", item["title"].strip())
    safe_name = re.sub(r"\s+", " ", safe_name).strip().rstrip(".")
    safe_name = safe_name.replace("&", "and")
    if "." not in Path(safe_name).name:
        safe_name = f"{safe_name}.{item['kind']}"
    return f"files/{item['group']}/{safe_name}"


def write_assets(out_dir: Path) -> list[dict[str, str]]:
    src = source_dir()
    css_target = out_dir / "assets" / "css"
    js_target = out_dir / "assets" / "js"
    css_target.mkdir(parents=True, exist_ok=True)
    js_target.mkdir(parents=True, exist_ok=True)

    for name in CSS_FILES:
        shutil.copy2(src / "css" / name, css_target / name)
    for name in JS_FILES:
        shutil.copy2(src / "js" / name, js_target / name)

    materials = load_materials()
    payload = json.dumps(materials, ensure_ascii=False)
    (js_target / "materials-data.js").write_text(f"window.COURSE_MATERIALS = {payload};\n", encoding="utf-8")
    return materials
