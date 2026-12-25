"""Strict validator for sf-pdf-catalog-2 and sf-mp3-inventory-2 contracts."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import jsonschema

_SCHEMA_DIR = Path(__file__).resolve().parent / "schema"


def _load_schema(name: str) -> dict[str, Any]:
    return json.loads((_SCHEMA_DIR / name).read_text(encoding="utf-8"))


def validate_catalog(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    schema = _load_schema("sf-pdf-catalog-2.schema.json")
    try:
        jsonschema.validate(instance=data, schema=schema)
    except jsonschema.ValidationError as exc:
        errors.append(f"Schema error: {exc.message}")
        return errors

    seen_ids: set[str] = set()
    prev_sec_order = 0
    main_vocab = 0
    sub_vocab = 0
    proper_names = 0

    for sec in data["sections"]:
        sec_order = int(sec["order"])
        if sec_order <= prev_sec_order:
            errors.append(f"Non-monotonic section order: {sec_order} after {prev_sec_order}")
        prev_sec_order = sec_order

        prev_item_order = 0
        for item in sec["items"]:
            sid = item["sourceId"]
            if sid in seen_ids:
                errors.append(f"Duplicate sourceId: {sid}")
            seen_ids.add(sid)

            item_order = int(item["order"])
            if item_order <= prev_item_order:
                errors.append(
                    f"Non-monotonic item order in {sec['sectionId']}: {item_order} after {prev_item_order}"
                )
            prev_item_order = item_order

            role = item["role"]
            if role == "main" and sec["kind"] == "vocabulary":
                main_vocab += 1
            elif role == "sub":
                sub_vocab += 1
            elif role == "proper_name":
                proper_names += 1

    counts = data["counts"]
    if (
        counts["mainVocab"] != main_vocab
        or counts["subVocab"] != sub_vocab
        or counts["properNames"] != proper_names
    ):
        errors.append(
            f"Count mismatch: stored={counts}, computed={{'mainVocab': {main_vocab}, 'subVocab': {sub_vocab}, 'properNames': {proper_names}}}"
        )

    expected_pages = data.get("expectedPdfPages")
    cov = data["pageCoverage"]
    cov_pages = [int(p["pdfPage"]) for p in cov]
    if len(cov_pages) != len(set(cov_pages)):
        errors.append("Duplicate pdfPage in pageCoverage.")
    target_n = int(expected_pages) if expected_pages is not None else len(cov_pages)
    if target_n > 0 and sorted(cov_pages) != list(range(1, target_n + 1)):
        errors.append(
            f"pageCoverage pages {sorted(cov_pages)} do not cover 1..{target_n}."
        )

    if data["status"] == "complete":
        if any(p["status"] != "complete" for p in cov):
            errors.append("Catalog status is 'complete' but some pages are not complete.")
        if data["uninspectedPages"]:
            errors.append("Catalog status is 'complete' but uninspectedPages is non-empty.")

    return errors


def validate_inventory(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    schema = _load_schema("sf-mp3-inventory-2.schema.json")
    try:
        jsonschema.validate(instance=data, schema=schema)
    except jsonschema.ValidationError as exc:
        errors.append(f"Schema error: {exc.message}")
        return errors

    expected_dur = data.get("expectedContainerSeconds")
    seen_ids: set[str] = set()
    prev_order = 0
    prev_start = -1.0

    for seg in data["segments"]:
        sid = seg["sourceId"]
        if sid in seen_ids:
            errors.append(f"Duplicate segment sourceId: {sid}")
        seen_ids.add(sid)

        order = int(seg["order"])
        if order <= prev_order:
            errors.append(f"Non-monotonic segment order: {order} after {prev_order}")
        prev_order = order

        start = seg.get("startSeconds")
        end = seg.get("endSeconds")
        if start is not None and end is not None:
            if not (start < end):
                errors.append(f"Segment {sid} has startSeconds ({start}) >= endSeconds ({end}).")
            if expected_dur is not None and end > float(expected_dur) + 1e-6:
                errors.append(
                    f"Segment {sid} endSeconds ({end}) exceeds expectedContainerSeconds ({expected_dur})."
                )
            if start < prev_start - 1e-6:
                errors.append(
                    f"Segments not sorted by startSeconds at {sid}: {start} < {prev_start}."
                )
            prev_start = start

    return errors


def validate_file(path: Path) -> list[str]:
    try:
        raw = path.read_text(encoding="utf-8")
    except Exception as exc:
        return [f"UTF-8 read error for {path}: {exc}"]
    try:
        data = json.loads(raw)
    except Exception as exc:
        return [f"JSON parse error for {path}: {exc}"]

    schema_name = data.get("schema")
    if schema_name == "sf-pdf-catalog-2":
        return validate_catalog(data)
    if schema_name == "sf-mp3-inventory-2":
        return validate_inventory(data)
    return [f"Unknown schema '{schema_name}' in {path}"]


def validate_directory(root: Path) -> dict[str, list[str]]:
    root = Path(root)
    results: dict[str, list[str]] = {}
    files = sorted(
        list(root.rglob("*.pdf-catalog.json")) + list(root.rglob("*.mp3-inventory.json"))
    )
    for f in files:
        errs = validate_file(f)
        if errs:
            results[str(f)] = errs
    return results
