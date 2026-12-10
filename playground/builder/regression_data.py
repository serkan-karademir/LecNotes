from __future__ import annotations

import re
import zipfile
import posixpath
from pathlib import Path
from xml.etree import ElementTree as ET


NS = {
    "x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}

MISSING_TEXT = {"", "*", ".", "na", "n/a", "nan", "null", "none"}
ID_KEYS = {"case", "id", "obs", "obsid", "observation", "observationid", "samplenumber"}
DEPENDENT_PRIORITY = ["y", "ex", "price", "taste", "cons2", "cons", "soda"]
DEFAULT_X_PRIORITY = ["x", "x1", "x_1", "ecab", "sqft", "h2s", "income", "income2", "acetic", "age"]


def case_path(name: str) -> Path:
    return Path(__file__).resolve().parents[2] / "course" / "files" / "cases" / name


def read_case00_payload() -> dict[str, object]:
    return read_tabular_case_payload("case00", fixed_dependent=True)


def read_case01_payload() -> dict[str, object]:
    return read_tabular_case_payload("case01")


def read_case02_payload() -> dict[str, object]:
    return read_tabular_case_payload("case02")


def read_case03_payload() -> dict[str, object]:
    return read_tabular_case_payload("case03")


def read_tabular_case_payload(case_id: str, fixed_dependent: bool = False) -> dict[str, object]:
    workbook = read_standard_case_workbook(case_path(f"{case_id}.xlsx"))
    data_columns = workbook["columns"]
    default_dependent = choose_default_dependent(data_columns)
    default_x = choose_default_x(data_columns, default_dependent)
    return {
        "rows": add_constant(workbook["rows"]),
        "columns": data_columns,
        "modelColumns": [constant_column()] + [col for col in data_columns if col.get("model")],
        "dependentOptions": [col["key"] for col in data_columns if col.get("model")],
        "defaultDependent": default_dependent,
        "fixedDependent": fixed_dependent,
        "defaultX": default_x,
        "defaultY": default_dependent or default_x,
        "metadata": workbook["metadata"],
    }


def read_standard_case_workbook(path: Path) -> dict[str, object]:
    sheets = read_xlsx_sheets(path)
    if len(sheets) < 2:
        raise ValueError(f"{path.name} must contain a description sheet and a data sheet.")
    description_cells = sheets[0]["cells"]
    data_cells = sheets[1]["cells"]
    descriptions = variable_descriptions(description_cells)
    headers = data_headers(data_cells)
    rows = data_rows(data_cells, headers)
    columns = column_specs(headers, rows, descriptions)
    return {
        "metadata": workbook_metadata(description_cells, path),
        "columns": columns,
        "rows": rows,
    }


def read_xlsx_sheets(path: Path) -> list[dict[str, object]]:
    with zipfile.ZipFile(path) as archive:
        strings = read_shared_strings(archive)
        workbook_root = ET.fromstring(archive.read("xl/workbook.xml"))
        rel_root = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        rels = {
            rel.attrib["Id"]: posixpath.normpath("xl/" + rel.attrib["Target"])
            for rel in rel_root.findall("rel:Relationship", NS)
        }
        sheets = []
        for sheet in workbook_root.findall(".//x:sheet", NS):
            rel_id = sheet.attrib.get(f"{{{NS['r']}}}id")
            sheet_path = rels.get(rel_id or "")
            if not sheet_path or sheet_path not in archive.namelist():
                continue
            sheet_root = ET.fromstring(archive.read(sheet_path))
            sheets.append({
                "name": sheet.attrib.get("name", ""),
                "cells": read_sheet_cells(sheet_root, strings),
            })
        return sheets


def read_sheet_cells(sheet: ET.Element, strings: list[str]) -> dict[tuple[int, str], object]:
    cells = {}
    for cell in sheet.findall(".//x:c", NS):
        ref = cell.attrib.get("r", "")
        if not ref:
            continue
        col, row = split_cell_ref(ref)
        value = cell_value(cell, strings)
        if value is not None:
            cells[(row, col)] = value
    return cells


def read_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    return ["".join(text.text or "" for text in item.findall(".//x:t", NS)) for item in root.findall("x:si", NS)]


def data_headers(cells: dict[tuple[int, str], object]) -> list[tuple[str, str, str]]:
    headers = []
    used: set[str] = set()
    for row, col in sorted(cells, key=lambda item: (item[0], column_number(item[1]))):
        if row != 1:
            continue
        label = clean_text(cells[(row, col)])
        if not label:
            continue
        key = unique_key(safe_key(label), used)
        headers.append((col, key, label))
    if not headers:
        raise ValueError("The second sheet must have variable headers in row 1.")
    return headers


def data_rows(cells: dict[tuple[int, str], object], headers: list[tuple[str, str, str]]) -> list[dict[str, object]]:
    rows = []
    row = 2
    empty_streak = 0
    while row < 10000 and empty_streak < 20:
        raw_values = [normalized_data_value(cells.get((row, col))) for col, _, _ in headers]
        if all(value is None for value in raw_values):
            empty_streak += 1
            row += 1
            continue
        empty_streak = 0
        rows.append({key: value for (_, key, _), value in zip(headers, raw_values)})
        row += 1
    return rows


def column_specs(headers: list[tuple[str, str, str]], rows: list[dict[str, object]], descriptions: dict[str, str]) -> list[dict[str, object]]:
    columns = []
    for _, key, label in headers:
        numeric = is_numeric_column(key, rows)
        identifier = is_identifier_key(key)
        columns.append({
            "key": key,
            "label": label,
            "latex": latex_label(label),
            "numeric": numeric and not identifier,
            "model": numeric and not identifier,
            "dummy": numeric and is_dummy_column(key, rows),
            "description": description_for(label, descriptions),
        })
    return columns


def workbook_metadata(cells: dict[tuple[int, str], object], path: Path) -> dict[str, object]:
    return {
        "datafileName": clean_text(cells.get((1, "B"))) or path.stem,
        "description": clean_text(cells.get((2, "B"))),
        "reference": clean_text(cells.get((3, "B"))),
        "variables": variable_descriptions(cells),
    }


def variable_descriptions(cells: dict[tuple[int, str], object]) -> dict[str, str]:
    descriptions = {}
    row = 6
    empty_streak = 0
    while row < 500 and empty_streak < 20:
        variable = clean_text(cells.get((row, "A")))
        description = clean_text(cells.get((row, "B")))
        if not variable and not description:
            empty_streak += 1
            row += 1
            continue
        empty_streak = 0
        if variable:
            descriptions[normal_key(variable)] = description
        row += 1
    return descriptions


def description_for(label: str, descriptions: dict[str, str]) -> str:
    key = normal_key(label)
    if key in descriptions:
        return descriptions[key]
    for desc_key, description in descriptions.items():
        if key.startswith(desc_key) or desc_key.startswith(key):
            return description
    return ""


def constant_column() -> dict[str, object]:
    return {"key": "constant", "label": "constant", "pickerLabel": "constant", "latex": "\\mathrm{constant}", "numeric": True}


def add_constant(rows: list[dict[str, object]]) -> list[dict[str, object]]:
    for row in rows:
        row["constant"] = 1
    return rows


def choose_default_dependent(columns: list[dict[str, object]]) -> str:
    candidates = [col for col in columns if col.get("model")]
    by_key = {normal_key(str(col["key"])): col for col in candidates}
    by_label = {normal_key(str(col["label"])): col for col in candidates}
    for key in DEPENDENT_PRIORITY:
        if key in by_key:
            return str(by_key[key]["key"])
        if key in by_label:
            return str(by_label[key]["key"])
    return str(candidates[0]["key"]) if candidates else ""


def choose_default_x(columns: list[dict[str, object]], dependent: str) -> str:
    candidates = [col for col in columns if col.get("model") and col.get("key") != dependent]
    by_key = {normal_key(str(col["key"])): col for col in candidates}
    by_label = {normal_key(str(col["label"])): col for col in candidates}
    for key in DEFAULT_X_PRIORITY:
        if key in by_key:
            return str(by_key[key]["key"])
        if key in by_label:
            return str(by_label[key]["key"])
    non_dummy = [col for col in candidates if not col.get("dummy")]
    return str((non_dummy or candidates)[0]["key"]) if candidates else dependent


def is_numeric_column(key: str, rows: list[dict[str, object]]) -> bool:
    if is_identifier_key(key):
        return False
    values = [row.get(key) for row in rows if row.get(key) is not None]
    return bool(values) and all(isinstance(value, (int, float)) for value in values)


def is_dummy_column(key: str, rows: list[dict[str, object]]) -> bool:
    values = {row.get(key) for row in rows if row.get(key) is not None}
    return bool(values) and values.issubset({0.0, 1.0})


def is_identifier_key(key: str) -> bool:
    return normal_key(key) in ID_KEYS


def normalized_data_value(value: object) -> object:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = clean_text(value)
    if normal_missing(text):
        return None
    try:
        return float(text)
    except ValueError:
        return text


def normal_missing(text: str) -> bool:
    return text.strip().lower() in MISSING_TEXT


def safe_key(label: str) -> str:
    text = clean_text(label)
    text = re.sub(r"\W+", "_", text, flags=re.ASCII).strip("_")
    return text or "var"


def unique_key(key: str, used: set[str]) -> str:
    candidate = key
    index = 2
    while candidate in used:
        candidate = f"{key}_{index}"
        index += 1
    used.add(candidate)
    return candidate


def latex_label(label: str) -> str:
    cleaned = clean_text(label)
    low = cleaned.lower()
    if low in {"x1", "x_1"}:
        return "x_1"
    if low in {"x2", "x_2"}:
        return "x_2"
    if cleaned == "H2S":
        return "\\mathrm{H}_{2}\\mathrm{S}"
    if re.fullmatch(r"[A-Z][0-9]+", cleaned):
        return f"\\mathrm{{{cleaned}}}"
    if cleaned.upper() == cleaned and any(ch.isalpha() for ch in cleaned):
        return f"\\mathrm{{{cleaned}}}"
    return cleaned


def clean_text(value: object) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def normal_key(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", "", clean_text(value).lower())


def split_cell_ref(ref: str) -> tuple[str, int]:
    col = "".join(ch for ch in ref if ch.isalpha())
    row = int("".join(ch for ch in ref if ch.isdigit()))
    return col, row


def column_number(col: str) -> int:
    value = 0
    for char in col.upper():
        value = value * 26 + ord(char) - 64
    return value


def cell_value(cell: ET.Element, strings: list[str]) -> str | float | None:
    value = cell.find("x:v", NS)
    if cell.attrib.get("t") == "s" and value is not None and value.text is not None:
        return strings[int(value.text)]
    if cell.attrib.get("t") == "inlineStr":
        return "".join(text.text or "" for text in cell.findall(".//x:t", NS))
    if value is None or value.text is None:
        return None
    try:
        return float(value.text)
    except ValueError:
        return value.text
