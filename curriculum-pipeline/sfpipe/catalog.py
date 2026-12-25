"""Phase A: Per-page VLM extraction and merge into sf-pdf-catalog-2."""

from __future__ import annotations

import json
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import jsonschema

from .manifest import LessonSource
from .readers.base import BaseReader

_SCHEMA_DIR = Path(__file__).resolve().parent / "schema"
_PROMPT_PATH = Path(__file__).resolve().parent / "prompts" / "page_catalog.md"

_ITEM_FIELDS = (
    "role",
    "bookNo",
    "hanzi",
    "pinyin",
    "hanViet",
    "meaningVi",
    "wordType",
    "speaker",
    "verbatim",
    "rows",
    "choices",
    "locator",
    "certainty",
    "notes",
)


@dataclass
class CatalogRunStats:
    lesson: str
    model_key: str
    pages_total: int
    pages_complete: int = 0
    pages_partial: int = 0
    pages_failed: int = 0
    retries: int = 0
    seconds_total: float = 0.0
    per_page_seconds: list[float] = field(default_factory=list)


def _load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def _last_item_context(page_obj: dict[str, Any] | None) -> str:
    if not page_obj:
        return "Không có (đây là trang đầu tiên)."
    sections = page_obj.get("sections") or []
    for sec in reversed(sections):
        items = sec.get("items") or []
        if items:
            last = items[-1]
            snippet = last.get("hanzi") or last.get("verbatim") or last.get("pinyin") or ""
            return f"section='{sec.get('heading')}' ({sec.get('kind')}), role={last.get('role')}, text={snippet[:120]}"
    return "Trang trước không có mục nào."


def _merge_continuation_text(prev_val: str | None, next_val: str | None) -> str | None:
    if not next_val:
        return prev_val
    if not prev_val:
        return next_val
    return f"{prev_val} {next_val}".strip()


def merge_pages_to_catalog(
    lesson: str,
    source_file: str,
    expected_sha256: str | None,
    expected_pdf_pages: int | None,
    pages_data: list[dict[str, Any]],
    issues: list[str] | None = None,
) -> dict[str, Any]:
    """Merge ordered per-page outputs (1..N) into a sf-pdf-catalog-2 document."""
    merged_sections: list[dict[str, Any]] = []
    page_coverage: list[dict[str, Any]] = []
    uninspected_pages: list[int] = []
    all_issues: list[str] = list(issues or [])

    kind_counters: dict[tuple[int, str], int] = {}

    for page_obj in sorted(pages_data, key=lambda x: int(x["pdfPage"])):
        pdf_page = int(page_obj["pdfPage"])
        printed_page = page_obj.get("printedPage")
        page_status = page_obj.get("status", "failed")
        uncertain_regions = list(page_obj.get("uncertainRegions") or [])
        page_section_ids: list[str] = []

        if page_status == "failed":
            uninspected_pages.append(pdf_page)
            all_issues.append(f"Page {pdf_page} failed extraction.")
            page_coverage.append(
                {
                    "pdfPage": pdf_page,
                    "printedPage": printed_page,
                    "status": "failed",
                    "sectionIds": [],
                    "uncertainRegions": uncertain_regions,
                }
            )
            continue

        for sec in page_obj.get("sections") or []:
            sec_kind = sec.get("kind") or "other"
            continues_sec = bool(sec.get("continuesFromPrevious"))

            if continues_sec and merged_sections:
                target_sec = merged_sections[-1]
                if pdf_page not in target_sec["pdfPages"]:
                    target_sec["pdfPages"].append(pdf_page)
            else:
                sec_id = f"s{len(merged_sections) + 1:02d}"
                target_sec = {
                    "sectionId": sec_id,
                    "order": len(merged_sections) + 1,
                    "heading": sec.get("heading"),
                    "kind": sec_kind,
                    "pdfPages": [pdf_page],
                    "items": [],
                }
                merged_sections.append(target_sec)

            if target_sec["sectionId"] not in page_section_ids:
                page_section_ids.append(target_sec["sectionId"])

            for raw_item in sec.get("items") or []:
                continues_item = bool(raw_item.get("continuesFromPrevious"))
                if continues_item and target_sec["items"]:
                    prev_item = target_sec["items"][-1]
                    if pdf_page not in prev_item["pdfPages"]:
                        prev_item["pdfPages"].append(pdf_page)
                    if printed_page is not None and printed_page not in prev_item["printedPages"]:
                        prev_item["printedPages"].append(printed_page)
                    for field_name in ("hanzi", "pinyin", "hanViet", "meaningVi", "verbatim"):
                        prev_item[field_name] = _merge_continuation_text(
                            prev_item.get(field_name), raw_item.get(field_name)
                        )
                    if raw_item.get("rows"):
                        prev_item["rows"] = (prev_item.get("rows") or []) + list(raw_item["rows"])
                    for note in raw_item.get("notes") or []:
                        if note not in prev_item["notes"]:
                            prev_item["notes"].append(note)
                    if raw_item.get("certainty") == "uncertain":
                        prev_item["certainty"] = "uncertain"
                    continue

                key = (pdf_page, sec_kind)
                kind_counters[key] = kind_counters.get(key, 0) + 1
                idx = kind_counters[key]
                source_id = f"p{pdf_page:03d}-{sec_kind}-{idx:03d}"

                item: dict[str, Any] = {
                    "sourceId": source_id,
                    "order": len(target_sec["items"]) + 1,
                    "parentSourceId": None,
                    "pdfPages": [pdf_page],
                    "printedPages": [printed_page] if printed_page is not None else [],
                }
                for f in _ITEM_FIELDS:
                    val = raw_item.get(f)
                    if f == "notes":
                        val = list(val or [])
                    elif f == "certainty" and val not in ("high", "medium", "uncertain"):
                        val = "uncertain"
                    item[f] = val
                target_sec["items"].append(item)

        page_coverage.append(
            {
                "pdfPage": pdf_page,
                "printedPage": printed_page,
                "status": page_status if page_status in ("complete", "partial", "failed") else "partial",
                "sectionIds": page_section_ids,
                "uncertainRegions": uncertain_regions,
            }
        )

    main_vocab = 0
    sub_vocab = 0
    proper_names = 0
    for sec in merged_sections:
        for item in sec["items"]:
            role = item.get("role")
            if role == "main" and sec.get("kind") == "vocabulary":
                main_vocab += 1
            elif role == "sub":
                sub_vocab += 1
            elif role == "proper_name":
                proper_names += 1

    all_complete = bool(page_coverage) and all(pc["status"] == "complete" for pc in page_coverage)
    if expected_pdf_pages is not None and len(page_coverage) != expected_pdf_pages:
        all_complete = False

    return {
        "schema": "sf-pdf-catalog-2",
        "lesson": lesson,
        "sourceFile": source_file,
        "expectedSourceSha256": expected_sha256,
        "expectedPdfPages": expected_pdf_pages,
        "status": "complete" if all_complete else "partial",
        "pageCoverage": page_coverage,
        "sections": merged_sections,
        "counts": {
            "mainVocab": main_vocab,
            "subVocab": sub_vocab,
            "properNames": proper_names,
        },
        "issues": all_issues,
        "uninspectedPages": sorted(uninspected_pages),
    }


def _split_page_image_halves(img_bytes: bytes) -> list[tuple[str, bytes]]:
    """Split a tall/dense page into top and bottom overlapping halves for JSON recovery."""
    import io
    from PIL import Image

    with Image.open(io.BytesIO(img_bytes)) as im:
        rgb = im.convert("RGB")
        w, h = rgb.size
        if h < 16:
            return []
        top_end = min(h, max(1, int(h * 0.54)))
        bot_start = max(0, min(h - 1, int(h * 0.46)))
        halves: list[tuple[str, bytes]] = []
        for label, box in (("top", (0, 0, w, top_end)), ("bottom", (0, bot_start, w, h))):
            buf = io.BytesIO()
            rgb.crop(box).save(buf, format="PNG")
            halves.append((label, buf.getvalue()))
        return halves


def _recover_page_by_halves(
    img_bytes: bytes,
    page_idx: int,
    lesson: str,
    prev_context: str,
    prompt_tmpl: str,
    page_schema: dict[str, Any],
    reader: BaseReader,
) -> dict[str, Any] | None:
    """Recover a page whose full-image JSON truncated/failed by extracting top & bottom halves."""
    halves = _split_page_image_halves(img_bytes)
    if len(halves) != 2:
        return None

    combined_sections: list[dict[str, Any]] = []
    uncertain_regions: list[str] = ["split-page-recovery"]
    printed_page: Any = None
    cur_context = prev_context

    for label, half_bytes in halves:
        part_prompt = (
            prompt_tmpl.format(
                pdf_page=page_idx,
                lesson=lesson,
                prev_context=cur_context,
            )
            + f"\nLưu ý: Đây là nửa {'trên' if label == 'top' else 'dưới'} của trang (có phần giao nhau). "
            "Chỉ trích xuất các mục nhìn thấy rõ trong phần ảnh này."
        )
        candidate = reader.generate_json(
            images=[half_bytes],
            prompt=part_prompt,
            json_schema=page_schema,
            temperature=0.0,
        )
        candidate["pdfPage"] = page_idx
        jsonschema.validate(instance=candidate, schema=page_schema)
        if printed_page is None and candidate.get("printedPage") is not None:
            printed_page = candidate.get("printedPage")
        uncertain_regions.extend(candidate.get("uncertainRegions") or [])
        part_secs = candidate.get("sections") or []
        combined_sections.extend(part_secs)
        cur_context = _last_item_context(candidate)

    return {
        "pdfPage": page_idx,
        "printedPage": printed_page,
        "status": "partial",
        "uncertainRegions": uncertain_regions,
        "sections": combined_sections,
    }


def extract_lesson_catalog(
    source: LessonSource,
    page_images: list[bytes],
    reader: BaseReader,
    retry_temperatures: list[float] | None = None,
    max_retries: int = 2,
) -> tuple[dict[str, Any], CatalogRunStats]:
    """Run Phase A page-by-page catalog extraction on a lesson."""
    page_schema = _load_json(_SCHEMA_DIR / "page-catalog.schema.json")
    prompt_tmpl = _PROMPT_PATH.read_text(encoding="utf-8")
    temps = list(retry_temperatures or [0.0, 0.2])

    stats = CatalogRunStats(
        lesson=source.lesson,
        model_key=reader.model_key,
        pages_total=len(page_images),
    )
    pages_data: list[dict[str, Any]] = []
    issues: list[str] = []
    prev_page_obj: dict[str, Any] | None = None

    t_lesson_start = time.perf_counter()
    for page_idx, img_bytes in enumerate(page_images, start=1):
        t_page_start = time.perf_counter()
        prev_context = _last_item_context(prev_page_obj)
        prompt = prompt_tmpl.format(
            pdf_page=page_idx,
            lesson=source.lesson,
            prev_context=prev_context,
        )

        page_obj: dict[str, Any] | None = None
        last_err: str | None = None
        attempts = 1 + max_retries
        for attempt in range(attempts):
            temp = temps[min(attempt, len(temps) - 1)] if attempt > 0 else 0.0
            if attempt > 0:
                stats.retries += 1
            try:
                candidate = reader.generate_json(
                    images=[img_bytes],
                    prompt=prompt,
                    json_schema=page_schema,
                    temperature=temp,
                )
                candidate["pdfPage"] = page_idx
                jsonschema.validate(instance=candidate, schema=page_schema)
                page_obj = candidate
                break
            except Exception as exc:
                last_err = f"{type(exc).__name__}: {exc}"

        if page_obj is None:
            stats.retries += 1
            try:
                page_obj = _recover_page_by_halves(
                    img_bytes=img_bytes,
                    page_idx=page_idx,
                    lesson=source.lesson,
                    prev_context=prev_context,
                    prompt_tmpl=prompt_tmpl,
                    page_schema=page_schema,
                    reader=reader,
                )
                if page_obj is not None:
                    issues.append(f"Page {page_idx} recovered via top/bottom split after: {last_err}")
            except Exception as split_exc:
                last_err = f"{last_err}; split fallback failed: {type(split_exc).__name__}: {split_exc}"

        elapsed = round(time.perf_counter() - t_page_start, 3)
        stats.per_page_seconds.append(elapsed)

        if page_obj is None:
            stats.pages_failed += 1
            issues.append(f"Page {page_idx} failed after {attempts} attempts: {last_err}")
            page_obj = {
                "pdfPage": page_idx,
                "printedPage": None,
                "status": "failed",
                "uncertainRegions": [last_err or "extraction failed"],
                "sections": [],
            }
        else:
            st = page_obj.get("status", "partial")
            if st == "complete":
                stats.pages_complete += 1
            elif st == "partial":
                stats.pages_partial += 1
            else:
                stats.pages_failed += 1
            prev_page_obj = page_obj

        pages_data.append(page_obj)

    stats.seconds_total = round(time.perf_counter() - t_lesson_start, 3)

    catalog = merge_pages_to_catalog(
        lesson=source.lesson,
        source_file=source.pdf_path.name,
        expected_sha256=source.pdf_sha256,
        expected_pdf_pages=source.pdf_pages,
        pages_data=pages_data,
        issues=issues,
    )
    return catalog, stats
