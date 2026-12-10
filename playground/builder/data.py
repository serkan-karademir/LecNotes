
from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def source_dir() -> Path:
    return Path(__file__).resolve().parents[1] / "src"


def load_distributions() -> list[dict[str, Any]]:
    path = source_dir() / "data" / "distributions.json"
    return json.loads(path.read_text(encoding="utf-8"))


DISTRIBUTIONS = load_distributions()
