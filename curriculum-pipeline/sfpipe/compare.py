"""Local-only comparison report against verified drafts, rea27 census, and v7-asr baseline."""

from __future__ import annotations

import difflib
import json
import re
import unicodedata
from pathlib import Path
from typing import Any

from .crosscheck import fuzzy_substring_ratio, normalize_hanzi

_PUNCT_SPACE_RE = re.compile(
    r"[\s\.,!?;:\"'`~\-\(\)\[\]\{\}<>/\\|@#$%^&*_+=…"
    r"，。！？；：、“”‘’（）【】《》〈〉—·、．]+"
)
_DIGIT_RE = re.compile(r"[0-9０-９零一二三四五六七八九十百千万两]+")
_ARABIC_TO_ZH = str.maketrans("0123456789", "零一二三四五六七八九")


_ITEM_NUM_PREFIX_RE = re.compile(r"^\s*(?:\(\d+\)|（\d+）|\d+[.、．)])\s*")
_SPEAKER_PREFIX_RE = re.compile(r"^[^：:\n]{1,16}[：:]\s*")


def normalize_pinyin(text: str | None) -> str:
    if not text:
        return ""
    s = unicodedata.normalize("NFC", text).lower()
    return _PUNCT_SPACE_RE.sub("", s)


def strip_match_prefixes(text: str | None, kind: str | None = None) -> str:
    """Strip leading item numbers and (for readings) speaker labels for fair draft comparison."""
    if not text:
        return ""
    s = _ITEM_NUM_PREFIX_RE.sub("", text.strip(), count=1)
    if kind == "reading":
        s = _SPEAKER_PREFIX_RE.sub("", s, count=1)
    return s.strip()


def _has_digits(text: str) -> bool:
    return bool(re.search(r"[0-9０-９]", text))


def _digits_to_zh(text: str) -> str:
    # Convert ASCII/fullwidth digits to Chinese digit characters for digit-mismatch diagnosis.
    half = text.translate(str.maketrans("０１２３４５６７８９", "0123456789"))
    return half.translate(_ARABIC_TO_ZH)


def _load_draft_items(drafts_dir: Path, lesson: str) -> list[dict[str, Any]]:
    path = drafts_dir / f"hanyu-{lesson}.json"
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    out: list[dict[str, Any]] = []
    for block in data.get("draft", {}).get("blocks", []):
        kind = block.get("kind")
        if kind not in ("reading", "vocabulary"):
            continue
        for item in block.get("items", []):
            hanzi = item.get("hanzi")
            if normalize_hanzi(hanzi):
                out.append(
                    {
                        "blockId": block.get("id"),
                        "kind": kind,
                        "id": item.get("id"),
                        "hanzi": hanzi,
                        "pinyin": item.get("pinyin"),
                        "hanViet": item.get("hanViet"),
                        "meaningVi": item.get("meaning"),
                    }
                )
    return out


def _load_catalog_items(catalog: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for sec in catalog.get("sections", []):
        kind = sec.get("kind")
        if kind not in ("reading", "vocabulary", "proper_names"):
            continue
        for item in sec.get("items", []):
            if item.get("role") == "non_learning":
                continue
            hanzi = item.get("hanzi")
            if normalize_hanzi(hanzi):
                out.append(
                    {
                        "sectionId": sec.get("sectionId"),
                        "kind": kind,
                        "role": item.get("role"),
                        "sourceId": item.get("sourceId"),
                        "hanzi": hanzi,
                        "pinyin": item.get("pinyin"),
                        "hanViet": item.get("hanViet"),
                        "meaningVi": item.get("meaningVi"),
                        "certainty": item.get("certainty"),
                    }
                )
    return out


def compare_catalog_to_draft(
    catalog: dict[str, Any],
    draft_items: list[dict[str, Any]],
    fuzzy_threshold: float = 0.85,
) -> dict[str, Any]:
    cat_items = _load_catalog_items(catalog)
    used_cat: set[int] = set()
    matched_pairs: list[tuple[dict[str, Any], dict[str, Any], float, bool]] = []
    draft_only: list[dict[str, Any]] = []

    for d_item in draft_items:
        d_raw = normalize_hanzi(d_item["hanzi"])
        d_stripped = normalize_hanzi(strip_match_prefixes(d_item["hanzi"], d_item.get("kind")))
        d_variants = (d_raw, d_stripped) if d_stripped and d_stripped != d_raw else (d_raw,)
        best_idx = -1
        best_ratio = 0.0
        exact = False
        for idx, c_item in enumerate(cat_items):
            if idx in used_cat:
                continue
            c_raw = normalize_hanzi(c_item["hanzi"])
            if not c_raw:
                continue
            c_stripped = normalize_hanzi(strip_match_prefixes(c_item["hanzi"], c_item.get("kind")))
            c_variants = (c_raw, c_stripped) if c_stripped and c_stripped != c_raw else (c_raw,)

            if any(dv == cv for dv in d_variants for cv in c_variants):
                best_idx = idx
                best_ratio = 1.0
                exact = True
                break
            ratio = max(
                difflib.SequenceMatcher(None, dv, cv).ratio()
                for dv in d_variants
                for cv in c_variants
            )
            if ratio > best_ratio:
                best_ratio = ratio
                best_idx = idx
        if best_idx >= 0 and (exact or best_ratio >= fuzzy_threshold):
            used_cat.add(best_idx)
            matched_pairs.append((d_item, cat_items[best_idx], best_ratio, exact))
        else:
            draft_only.append({"id": d_item["id"], "hanzi": d_item["hanzi"], "kind": d_item["kind"]})

    catalog_only = [
        {"sourceId": c["sourceId"], "hanzi": c["hanzi"], "kind": c["kind"], "role": c["role"]}
        for idx, c in enumerate(cat_items)
        if idx not in used_cat
    ]

    n_draft = len(draft_items)
    n_exact = sum(1 for _, _, _, ex in matched_pairs if ex)
    n_fuzzy = len(matched_pairs)

    py_total = 0
    py_exact = 0
    hv_present = 0
    hv_total = 0
    mv_present = 0
    mv_total = 0
    for d_item, c_item, _, _ in matched_pairs:
        if d_item.get("pinyin"):
            py_total += 1
            if normalize_pinyin(d_item["pinyin"]) == normalize_pinyin(c_item.get("pinyin")):
                py_exact += 1
        if d_item.get("hanViet"):
            hv_total += 1
            if c_item.get("hanViet"):
                hv_present += 1
        if d_item.get("meaningVi"):
            mv_total += 1
            if c_item.get("meaningVi"):
                mv_present += 1

    cov = catalog.get("pageCoverage", [])
    pages_total = len(cov)
    pages_failed = sum(1 for p in cov if p.get("status") == "failed")
    pages_valid = pages_total - pages_failed

    lesson = catalog.get("lesson")
    known_checks: dict[str, Any] = {}
    if lesson == "v1-l7":
        known_checks["hasYiXie"] = any(
            "一些" in (c.get("hanzi") or "") for c in cat_items
        )
    if lesson == "v1-l14":
        vocab_secs = [s for s in catalog.get("sections", []) if s.get("kind") == "vocabulary"]
        first_vocab_n = len(vocab_secs[0].get("items", [])) if vocab_secs else 0
        counts = catalog.get("counts", {})
        known_checks["coreVocabCount"] = first_vocab_n
        known_checks["countsSum"] = (
            counts.get("mainVocab", 0) + counts.get("subVocab", 0) + counts.get("properNames", 0)
        )

    return {
        "lesson": lesson,
        "draftItems": n_draft,
        "catalogItems": len(cat_items),
        "recallExact": round(n_exact / n_draft, 4) if n_draft else 0.0,
        "recallFuzzy": round(n_fuzzy / n_draft, 4) if n_draft else 0.0,
        "pinyinExact": round(py_exact / py_total, 4) if py_total else 0.0,
        "hanVietPresence": round(hv_present / hv_total, 4) if hv_total else None,
        "meaningViPresence": round(mv_present / mv_total, 4) if mv_total else None,
        "pagesTotal": pages_total,
        "pagesFailed": pages_failed,
        "jsonValidityRate": round(pages_valid / pages_total, 4) if pages_total else 0.0,
        "knownChecks": known_checks,
        "draftOnlyItems": draft_only,
        "catalogOnlyItems": catalog_only,
    }


def evaluate_asr_transcript(
    census_rows: list[dict[str, Any]],
    transcript_text: str,
    fuzzy_threshold: float = 0.85,
) -> dict[str, Any]:
    native_direct = [r for r in census_rows if r.get("type") == "native-direct" and normalize_hanzi(r.get("hanzi"))]
    found = 0
    digit_mismatches = 0
    missed: list[str] = []

    for row in native_direct:
        hz = row["hanzi"]
        ratio = fuzzy_substring_ratio(hz, transcript_text)
        if ratio >= fuzzy_threshold:
            found += 1
        else:
            if _has_digits(hz):
                alt_hz = _digits_to_zh(hz)
                if fuzzy_substring_ratio(alt_hz, transcript_text) >= fuzzy_threshold:
                    found += 1
                    digit_mismatches += 1
                    continue
            missed.append(hz)

    total = len(native_direct)
    return {
        "nativeDirectTotal": total,
        "found": found,
        "recall": round(found / total, 4) if total else 0.0,
        "digitMismatches": digit_mismatches,
        "missedSample": missed[:15],
    }


def _find_run_log(results_dir: Path) -> dict[str, Any]:
    direct = results_dir / "run-log.json"
    if direct.is_file():
        return json.loads(direct.read_text(encoding="utf-8"))
    hits = sorted(results_dir.rglob("run-log.json"))
    if hits:
        return json.loads(hits[0].read_text(encoding="utf-8"))
    return {}


def _load_run_timings(run_log: dict[str, Any]) -> dict[tuple[str, str], dict[str, Any]]:
    out: dict[tuple[str, str], dict[str, Any]] = {}
    for w in run_log.get("workers", []):
        for t in w.get("timings", []):
            if t.get("stage") == "catalog":
                out[(t["model"], t["lesson"])] = t
    return out


def run_comparison(
    results_dir: Path,
    drafts_dir: Path,
    census_path: Path,
    baseline_asr_dir: Path | None = None,
    out_dir: Path | None = None,
) -> dict[str, Any]:
    results_dir = Path(results_dir)
    out_dir = Path(out_dir or results_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    run_log = _find_run_log(results_dir)
    timings = _load_run_timings(run_log)
    census_data = json.loads(Path(census_path).read_text(encoding="utf-8")) if census_path.is_file() else {}

    catalog_models: dict[str, list[dict[str, Any]]] = {}
    for cat_file in sorted(results_dir.rglob("*.pdf-catalog.json")):
        model_key = cat_file.parent.name
        catalog = json.loads(cat_file.read_text(encoding="utf-8"))
        lesson = catalog["lesson"]
        draft_items = _load_draft_items(drafts_dir, lesson)
        metrics = compare_catalog_to_draft(catalog, draft_items)
        t_info = timings.get((model_key, lesson), {})
        secs = t_info.get("seconds")
        pages = metrics["pagesTotal"] or 1
        metrics["retries"] = t_info.get("retries", 0)
        metrics["seconds"] = secs
        metrics["secondsPerPage"] = round(secs / pages, 3) if secs is not None else None
        catalog_models.setdefault(model_key, []).append(metrics)

    asr_report: dict[str, list[dict[str, Any]]] = {"whisper_large_v3": [], "paraformer_zh": [], "v7_asr_baseline": []}
    for raw_file in sorted(results_dir.rglob("*.asr-raw.json")):
        raw = json.loads(raw_file.read_text(encoding="utf-8"))
        lesson = raw["lesson"]
        rows = census_data.get(lesson, {}).get("rows", [])
        if not rows:
            continue

        pri_text = "\n".join(s.get("text", "") for s in (raw.get("primary", {}) or {}).get("segments", []))
        pri_eval = evaluate_asr_transcript(rows, pri_text)
        pri_eval["lesson"] = lesson
        asr_report["whisper_large_v3"].append(pri_eval)

        if raw.get("secondary"):
            sec_text = "\n".join(s.get("text", "") for s in raw["secondary"].get("segments", []))
            sec_eval = evaluate_asr_transcript(rows, sec_text)
            sec_eval["lesson"] = lesson
            asr_report["paraformer_zh"].append(sec_eval)

        if baseline_asr_dir:
            base_file = baseline_asr_dir / f"{lesson}.json"
            if base_file.is_file():
                base_data = json.loads(base_file.read_text(encoding="utf-8"))
                base_text = "\n".join(r.get("text", "") for r in base_data.get("rows", []))
                base_eval = evaluate_asr_transcript(rows, base_text)
                base_eval["lesson"] = lesson
                asr_report["v7_asr_baseline"].append(base_eval)

    models_used: dict[str, Any] = {}
    fallbacks: list[str] = []
    skipped: list[dict[str, Any]] = []
    for w in run_log.get("workers", []):
        models_used.update(w.get("models", {}))
        fallbacks.extend(w.get("fallbacks", []))
        skipped.extend(w.get("skipped", []))

    session_hours = run_log.get("sessionHours")
    if session_hours is None and run_log.get("totalWallSeconds") is not None:
        session_hours = round(float(run_log["totalWallSeconds"]) / 3600.0, 4)

    report = {
        "sessionHours": session_hours,
        "modelsUsed": models_used,
        "fallbacks": fallbacks,
        "skipped": skipped,
        "catalogModels": catalog_models,
        "asr": asr_report,
    }
    (out_dir / "pilot-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    md_lines = [
        "# Báo cáo đối chiếu Pilot (Source-First Kaggle Pipeline)",
        "",
        f"- **Session hours:** `{session_hours}`",
    ]
    if models_used:
        md_lines.append("- **Models & backend thực chạy:**")
        for role_key, info in models_used.items():
            md_lines.append(
                f"  - `{role_key}` → `{info.get('modelId')}` (backend: `{info.get('backend')}`, key: `{info.get('actualKey')}`)"
            )
    if fallbacks:
        md_lines.append("- **Fallbacks / Cảnh báo kỹ thuật:**")
        for fb in fallbacks:
            md_lines.append(f"  - {fb}")
    if skipped:
        md_lines.append(f"- **Mục bị bỏ qua (skipped={len(skipped)}):** `{json.dumps(skipped, ensure_ascii=False)}`")
    md_lines.append("")

    for model_key, rows in catalog_models.items():
        md_lines.append(f"## Phase A — Catalog ({model_key})")
        md_lines.append("| Bài | Draft | Catalog | Exact | Fuzzy | Pinyin Exact | Hán-Việt | Nghĩa Việt | JSON Valid | Retries | s/trang | Known checks |")
        md_lines.append("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|")
        for r in rows:
            hv = f"{r['hanVietPresence']:.1%}" if r["hanVietPresence"] is not None else "-"
            mv = f"{r['meaningViPresence']:.1%}" if r["meaningViPresence"] is not None else "-"
            spp = f"{r['secondsPerPage']}" if r["secondsPerPage"] is not None else "-"
            kc = json.dumps(r["knownChecks"], ensure_ascii=False) if r["knownChecks"] else "-"
            md_lines.append(
                f"| {r['lesson']} | {r['draftItems']} | {r['catalogItems']} | "
                f"{r['recallExact']:.1%} | {r['recallFuzzy']:.1%} | {r['pinyinExact']:.1%} | "
                f"{hv} | {mv} | {r['jsonValidityRate']:.1%} | {r['retries']} | {spp} | `{kc}` |"
            )
        md_lines.append("")

    md_lines.append("## Phase B — ASR vs Census (`native-direct`)")
    md_lines.append("| Engine | Bài | Tổng native-direct | Tìm thấy | Recall | Lệch chữ số |")
    md_lines.append("|---|---|---:|---:|---:|---:|")
    for eng, rows in asr_report.items():
        for r in rows:
            md_lines.append(
                f"| {eng} | {r['lesson']} | {r['nativeDirectTotal']} | {r['found']} | {r['recall']:.1%} | {r['digitMismatches']} |"
            )
    md_lines.append("")
    (out_dir / "PILOT_REPORT.md").write_text("\n".join(md_lines), encoding="utf-8")
    return report
