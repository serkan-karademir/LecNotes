
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

from .config import CARD_IMAGE_CSS_URL_DIR, CARD_IMAGE_REL_DIR, DEFAULT_CARD_IMAGE, PDF_NAME, Page
from .utils import page_label


def copy_pdf(root: Path, out_dir: Path) -> None:
    source_pdf = root / "main.pdf"
    target_pdf = out_dir / "assets" / "pdf" / PDF_NAME
    if source_pdf.exists():
        shutil.copy2(source_pdf, target_pdf)
    else:
        target_pdf.write_bytes(b"")
        print("main.pdf was not found; PDF link target was created as an empty placeholder.", file=sys.stderr)



def copy_playground(project_root: Path, out_dir: Path, rebuild: bool = False) -> None:
    source_dir = project_root / "playground"
    if not source_dir.exists():
        print("lab directory was not found; lab link will not be copied.", file=sys.stderr)
        return

    builder = source_dir / "build_playground.py"
    if rebuild and builder.exists():
        proc = subprocess.run(
            [sys.executable, str(builder), "--out", str(source_dir)],
            cwd=project_root,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode != 0:
            print("Lab rebuild failed; copying the last generated lab files.", file=sys.stderr)
            if proc.stderr.strip():
                print(proc.stderr.strip()[:4000], file=sys.stderr)
        elif proc.stdout.strip():
            print(proc.stdout.strip())

    target_dir = out_dir / "playground"
    if target_dir.exists():
        shutil.rmtree(target_dir)

    def ignore(_dir: str, names: list[str]) -> set[str]:
        return {
            name
            for name in names
            if name in {"build_playground.py", "builder", "src", "__pycache__"} or name.endswith((".pyc", ".pyo"))
        }

    shutil.copytree(source_dir, target_dir, ignore=ignore)


def copy_course(project_root: Path, out_dir: Path) -> None:
    source_dir = project_root / "course"
    if not source_dir.exists():
        print("course directory was not found; course link will not be copied.", file=sys.stderr)
        return

    builder = source_dir / "build_course.py"
    if builder.exists():
        proc = subprocess.run(
            [sys.executable, str(builder), "--out", str(source_dir)],
            cwd=project_root,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode != 0:
            print("Course section rebuild failed; copying the last generated course files.", file=sys.stderr)
            if proc.stderr.strip():
                print(proc.stderr.strip()[:4000], file=sys.stderr)
        elif proc.stdout.strip():
            print(proc.stdout.strip())

    target_dir = out_dir / "course"
    if target_dir.exists():
        shutil.rmtree(target_dir)

    def ignore(_dir: str, names: list[str]) -> set[str]:
        return {
            name
            for name in names
            if name in {"build_course.py", "builder", "src", "tools", "__pycache__"} or name.endswith((".pyc", ".pyo"))
        }

    shutil.copytree(source_dir, target_dir, ignore=ignore)



def card_image_url(out_dir: Path, page: Page) -> str:
    image_dir = out_dir / CARD_IMAGE_REL_DIR
    stems = []
    if page.kind == "frontmatter":
        stems.append("chapter0")
    else:
        label = page_label(page).rstrip(".")
        if label:
            card_number = int(label) - 1 if label.isdigit() and int(label) > 4 else label
            stems.append(f"chapter{str(card_number).lower()}")
    stems.append(page.slug)

    unique_stems = list(dict.fromkeys(stems))
    for extension in [".png", ".jpg", ".jpeg", ".webp"]:
        for stem in unique_stems:
            candidate = image_dir / f"{stem}{extension}"
            if candidate.exists():
                return f"{CARD_IMAGE_CSS_URL_DIR}/{candidate.name}"

    default_image = image_dir / DEFAULT_CARD_IMAGE
    if default_image.exists():
        return f"{CARD_IMAGE_CSS_URL_DIR}/{DEFAULT_CARD_IMAGE}"
    return ""



def copy_card_images(root: Path, out_dir: Path) -> None:
    target_dir = out_dir / CARD_IMAGE_REL_DIR
    target_dir.mkdir(parents=True, exist_ok=True)
    source_dirs = [
        out_dir.parent / "assets" / "chapter-cards",
        root / "assets" / "chapter-cards",
    ]
    copied: set[str] = set()
    for source_dir in source_dirs:
        if not source_dir.exists():
            continue
        for image in source_dir.iterdir():
            if image.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
                continue
            if image.name in copied:
                continue
            shutil.copy2(image, target_dir / image.name)
            copied.add(image.name)




def write_assets(root: Path, out_dir: Path) -> None:
    asset_root = Path(__file__).resolve().parent / "assets"
    for folder in ["css", "js"]:
        target = out_dir / "assets" / folder
        target.mkdir(parents=True, exist_ok=True)
        for source in (asset_root / folder).iterdir():
            if source.is_file():
                shutil.copy2(source, target / source.name)
    copy_card_images(root, out_dir)
