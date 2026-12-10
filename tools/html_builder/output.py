from __future__ import annotations

import shutil
from pathlib import Path


def prepare_output_dir(root: Path, out_dir: Path) -> None:
    root_resolved = root.resolve()
    out_resolved = out_dir.resolve()
    if root_resolved not in [out_resolved, *out_resolved.parents]:
        raise RuntimeError(f"Refusing to write outside project root: {out_resolved}")

    out_dir.mkdir(parents=True, exist_ok=True)
    for child in ["assets", "chapters"]:
        target = out_dir / child
        if target.exists():
            shutil.rmtree(target)
    for file_name in ["index.html", "search-index.json"]:
        target = out_dir / file_name
        if target.exists():
            target.unlink()

    (out_dir / "assets" / "css").mkdir(parents=True, exist_ok=True)
    (out_dir / "assets" / "js").mkdir(parents=True, exist_ok=True)
    (out_dir / "assets" / "pdf").mkdir(parents=True, exist_ok=True)
    (out_dir / "chapters").mkdir(parents=True, exist_ok=True)
