
from __future__ import annotations

import posixpath
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any


def default_workbook_path() -> Path:
    return Path(__file__).resolve().parents[1].parent / "Eray hoca" / "cx.xlsx"



def clean_formula(value: Any) -> str:
    text = str(value)
    text = text.replace("_xlfn.", "")
    text = re.sub(r"\s+", " ", text).strip()
    return text[:150]



def classify_sheet(name: str) -> str:
    if name.startswith("CI"):
        return "Confidence interval worksheets"
    if name.startswith("HT"):
        return "Hypothesis testing worksheets"
    if "table" in name.lower() or name in {"Normal", "t", "t vs z"}:
        return "Lookup tables and reference sheets"
    return "Distribution worksheets"



def column_number(cell_ref: str) -> int:
    letters = re.match(r"[A-Z]+", cell_ref.upper())
    if not letters:
        return 0
    value = 0
    for char in letters.group(0):
        value = value * 26 + ord(char) - 64
    return value



def sheet_size_from_dimension(ref: str | None) -> tuple[int, int]:
    if not ref:
        return 0, 0
    last = ref.split(":")[-1]
    row_match = re.search(r"\d+", last)
    return (int(row_match.group(0)) if row_match else 0, column_number(last))



def shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    values: list[str] = []
    for item in root.findall("x:si", ns):
        texts = [node.text or "" for node in item.findall(".//x:t", ns)]
        values.append("".join(texts))
    return values



def cell_text(cell: ET.Element, strings: list[str], ns: dict[str, str]) -> str | None:
    formula = cell.find("x:f", ns)
    if formula is not None and formula.text:
        return "=" + formula.text
    cell_type = cell.attrib.get("t")
    value = cell.find("x:v", ns)
    if cell_type == "s" and value is not None and value.text is not None:
        index = int(float(value.text))
        return strings[index] if 0 <= index < len(strings) else ""
    if cell_type == "inlineStr":
        return "".join(node.text or "" for node in cell.findall(".//x:t", ns))
    if value is not None and value.text is not None:
        return value.text
    return None



def workbook_manifest_from_xlsx(path: Path) -> dict[str, Any]:
    categories: dict[str, list[dict[str, Any]]] = {
        "Distribution worksheets": [],
        "Lookup tables and reference sheets": [],
        "Confidence interval worksheets": [],
        "Hypothesis testing worksheets": [],
    }
    with zipfile.ZipFile(path) as archive:
        ns = {
            "x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
            "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
            "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
        }
        workbook_root = ET.fromstring(archive.read("xl/workbook.xml"))
        rel_root = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        rels = {
            rel.attrib["Id"]: posixpath.normpath("xl/" + rel.attrib["Target"])
            for rel in rel_root.findall("rel:Relationship", ns)
        }
        strings = shared_strings(archive)
        for sheet in workbook_root.findall(".//x:sheet", ns):
            name = sheet.attrib.get("name", "Sheet")
            rel_id = sheet.attrib.get(f"{{{ns['r']}}}id")
            sheet_path = rels.get(rel_id or "")
            if not sheet_path or sheet_path not in archive.namelist():
                continue
            sheet_root = ET.fromstring(archive.read(sheet_path))
            dimension = sheet_root.find("x:dimension", ns)
            rows, cols = sheet_size_from_dimension(dimension.attrib.get("ref") if dimension is not None else None)
            preview: list[str] = []
            for row in sheet_root.findall(".//x:row", ns):
                row_index = int(row.attrib.get("r", "0"))
                if row_index > 14:
                    break
                for cell in row.findall("x:c", ns):
                    if column_number(cell.attrib.get("r", "")) > 10:
                        continue
                    text = cell_text(cell, strings, ns)
                    if text is None:
                        continue
                    cleaned = clean_formula(text)
                    if cleaned and cleaned not in preview:
                        preview.append(cleaned)
                    if len(preview) >= 8:
                        break
                if len(preview) >= 8:
                    break
            if not rows or not cols:
                cell_refs = [cell.attrib.get("r", "") for cell in sheet_root.findall(".//x:c", ns)]
                rows = max((int(re.search(r"\d+", ref).group(0)) for ref in cell_refs if re.search(r"\d+", ref)), default=0)
                cols = max((column_number(ref) for ref in cell_refs), default=0)
            categories[classify_sheet(name)].append({"name": name, "rows": rows, "cols": cols, "preview": preview})
    return {"path": str(path), "available": True, "categories": categories}



def workbook_manifest(path: Path) -> dict[str, Any]:
    categories: dict[str, list[dict[str, Any]]] = {
        "Distribution worksheets": [],
        "Lookup tables and reference sheets": [],
        "Confidence interval worksheets": [],
        "Hypothesis testing worksheets": [],
    }
    if not path.exists():
        return {"path": str(path), "available": False, "categories": categories}

    try:
        return workbook_manifest_from_xlsx(path)
    except Exception as exc:  # pragma: no cover - graceful static fallback.
        return {"path": str(path), "available": False, "error": str(exc), "categories": categories}
