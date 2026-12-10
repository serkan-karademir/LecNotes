#!/usr/bin/env python3
"""Download course material links into course/files/."""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "src" / "data" / "materials.json"
FILES_DIR = ROOT / "files"


def local_material_path(item: dict[str, str]) -> Path:
    safe_name = re.sub(r'[<>:"/\\\\|?*]+', "-", item["title"].strip())
    safe_name = re.sub(r"\s+", " ", safe_name).strip().rstrip(".")
    safe_name = safe_name.replace("&", "and")
    if "." not in Path(safe_name).name:
        safe_name = f"{safe_name}.{item['kind']}"
    return FILES_DIR / item["group"] / safe_name


def drive_file_id(url: str) -> str | None:
    parsed = urllib.parse.urlparse(url)
    query = urllib.parse.parse_qs(parsed.query)
    if "id" in query and query["id"]:
        return query["id"][0]
    match = re.search(r"/file/d/([^/]+)", parsed.path)
    if match:
        return match.group(1)
    return None


def download_url(url: str) -> str:
    file_id = drive_file_id(url)
    if file_id:
        return f"https://drive.google.com/uc?export=download&id={urllib.parse.quote(file_id)}"
    return url


def fetch(url: str, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(
        download_url(url),
        headers={"User-Agent": "Mozilla/5.0"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        data = response.read()
    if data[:100].lower().find(b"<html") != -1:
        raise RuntimeError("download returned HTML instead of a file")
    target.write_bytes(data)


def main() -> int:
    materials = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    failures: list[str] = []
    for index, item in enumerate(materials, start=1):
        target = local_material_path(item)
        if target.exists() and target.stat().st_size > 0:
            print(f"[{index:02d}/{len(materials)}] exists {target.relative_to(ROOT)}")
            continue
        try:
            fetch(item["href"], target)
            print(f"[{index:02d}/{len(materials)}] downloaded {target.relative_to(ROOT)}")
            time.sleep(0.2)
        except (OSError, urllib.error.URLError, RuntimeError) as exc:
            failures.append(f"{item['title']}: {exc}")
            print(f"[{index:02d}/{len(materials)}] failed {item['title']}: {exc}", file=sys.stderr)
    if failures:
        print("\nFailures:", file=sys.stderr)
        for failure in failures:
            print(f"- {failure}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
