from __future__ import annotations

import argparse
import shutil
from pathlib import Path

from .assets import write_assets
from .pages import write_index


def build(out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for child in ["assets"]:
        target = out_dir / child
        if target.exists():
            shutil.rmtree(target)
    index = out_dir / "index.html"
    if index.exists():
        index.unlink()
    materials = write_assets(out_dir)
    write_index(out_dir, materials)


def main() -> int:
    parser = argparse.ArgumentParser(description="Build the standalone course information section.")
    parser.add_argument("--out", default=None, help="Output directory. Defaults to the course source folder itself.")
    args = parser.parse_args()
    out_dir = Path(args.out).resolve() if args.out else Path(__file__).resolve().parents[1]
    build(out_dir)
    print(f"Course section built: {out_dir}")
    return 0
