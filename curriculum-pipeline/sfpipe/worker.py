"""Worker executing a shard of lessons on Kaggle GPUs (or mock CPU)."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any

from .asr import create_asr_engine
from .catalog import extract_lesson_catalog
from .crosscheck import apply_crosscheck, transcribe_pages
from .inventory import build_mp3_inventory
from .manifest import LessonSource, load_manifest
from .pdf_render import render_pdf_pages
from .readers import create_reader, load_model_registry
from .readers.base import check_text_sanity
from .validate import validate_catalog, validate_inventory

_SCHEMA_DIR = Path(__file__).resolve().parent / "schema"
_PROMPTS_DIR = Path(__file__).resolve().parent / "prompts"


def _write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _deadline_from_env() -> float | None:
    raw = os.environ.get("SFPIPE_DEADLINE_EPOCH")
    if not raw:
        return None
    try:
        return float(raw)
    except ValueError:
        return None


def _past_deadline(deadline_epoch: float | None) -> bool:
    return deadline_epoch is not None and time.time() >= deadline_epoch


def _smoke_check_reader(
    reader: Any,
    smoke_spec: tuple[bytes, dict[str, Any] | None, str, str] | None,
) -> None:
    if smoke_spec is None:
        return
    smoke_png, page_schema, prompt, mode = smoke_spec
    if mode == "json":
        out = reader.generate_json(
            [smoke_png], prompt=prompt, json_schema=page_schema or {}, temperature=0.0
        )
        if not isinstance(out, dict) or "sections" not in out:
            raise RuntimeError("Smoke test output missing 'sections'")
    elif mode == "transcribe":
        text = reader.transcribe([smoke_png], prompt=prompt, temperature=0.0)
        ok, reason = check_text_sanity(text)
        if not ok:
            raise RuntimeError(f"Smoke transcribe sanity failed: {reason}")


def _try_create_reader(
    registry: dict[str, dict[str, Any]],
    model_key: str,
    backend_override: str | None = None,
    smoke_spec: tuple[bytes, dict[str, Any] | None, str, str] | None = None,
) -> tuple[Any, str, list[str]]:
    notes: list[str] = []
    cfg = registry[model_key]

    def _attempt(target_cfg: dict[str, Any], backend_name: str) -> Any:
        reader = create_reader(target_cfg, backend_override=backend_name)
        try:
            _smoke_check_reader(reader, smoke_spec)
            return reader
        except Exception:
            reader.close()
            raise

    if backend_override:
        r = _attempt(cfg, backend_override)
        return r, backend_override, notes

    primary_backend = cfg.get("backend", "vllm")
    try:
        r = _attempt(cfg, primary_backend)
        return r, primary_backend, notes
    except Exception as exc:
        notes.append(f"{model_key} backend={primary_backend} failed: {type(exc).__name__}: {exc}")
        fb_backend = cfg.get("fallback_backend")
        if fb_backend:
            try:
                r = _attempt(cfg, fb_backend)
                notes.append(f"{model_key} fell back to backend={fb_backend}")
                return r, fb_backend, notes
            except Exception as exc2:
                notes.append(
                    f"{model_key} fallback backend={fb_backend} failed: {type(exc2).__name__}: {exc2}"
                )
        fb_key = cfg.get("fallback_key")
        if fb_key and fb_key in registry:
            r, used_b, sub_notes = _try_create_reader(
                registry, fb_key, backend_override=None, smoke_spec=smoke_spec
            )
            notes.extend(sub_notes)
            notes.append(f"{model_key} fell back to model={fb_key} ({used_b})")
            return r, used_b, notes
        raise RuntimeError("; ".join(notes))


def run_worker(
    job_cfg: dict[str, Any],
    pipeline_cfg: dict[str, Any],
    registry_path: Path,
    sources_dir: Path,
    out_dir: Path,
    lessons: list[str],
    backend_override: str | None = None,
    worker_id: str = "w0",
) -> dict[str, Any]:
    t_worker_start = time.perf_counter()
    deadline_epoch = _deadline_from_env()
    registry = load_model_registry(registry_path)
    manifest_lessons: list[LessonSource] = load_manifest(
        sources_dir=sources_dir,
        lessons_filter=lessons,
        verify_sha=True,
    )
    by_lesson = {s.lesson: s for s in manifest_lessons}
    ordered_sources = [by_lesson[l] for l in lessons if l in by_lesson]

    pdf_cfg = pipeline_cfg.get("pdf", {})
    gen_cfg = pipeline_cfg.get("generation", {})
    cc_cfg = pipeline_cfg.get("crosscheck", {})
    asr_cfg = pipeline_cfg.get("asr", {})

    stages = job_cfg.get("stages", {})
    do_catalog = bool(stages.get("catalog", True))
    do_crosscheck = bool(stages.get("crosscheck", True))
    do_asr = bool(stages.get("asr", True))

    log: dict[str, Any] = {
        "workerId": worker_id,
        "lessons": [s.lesson for s in ordered_sources],
        "shaVerified": {s.lesson: {"pdf": s.pdf_sha256, "mp3": s.mp3_sha256} for s in ordered_sources},
        "models": {},
        "fallbacks": [],
        "skipped": [],
        "timings": [],
        "validationErrors": [],
    }

    def _skip(stage: str, model: str | None, lesson: str, reason: str = "deadline") -> None:
        log["skipped"].append(
            {"stage": stage, "model": model, "lesson": lesson, "reason": reason}
        )

    # 1. Phase B: Dual ASR first
    if do_asr:
        pri_key = job_cfg.get("asr_primary_model", "whisper_large_v3")
        sec_key = job_cfg.get("asr_secondary_model", "paraformer_zh")
        asr_backend = "mock" if backend_override == "mock" else None

        pri_results: dict[str, Any] = {}
        pri_errors: list[str] = []
        if pri_key:
            try:
                pri_engine = create_asr_engine(registry[pri_key], backend_override=asr_backend)
            except Exception as exc:
                msg = f"Primary ASR {pri_key} init failed: {type(exc).__name__}: {exc}"
                log["fallbacks"].append(msg)
                pri_errors.append(msg)
                pri_engine = None
            if pri_engine is not None:
                try:
                    for src in ordered_sources:
                        if _past_deadline(deadline_epoch):
                            _skip("asr_primary", pri_key, src.lesson)
                            continue
                        t0 = time.perf_counter()
                        try:
                            pri_results[src.lesson] = pri_engine.transcribe(
                                src.mp3_path, expected_duration=src.mp3_seconds
                            )
                            log["timings"].append(
                                {
                                    "stage": "asr_primary",
                                    "lesson": src.lesson,
                                    "model": pri_key,
                                    "seconds": round(time.perf_counter() - t0, 3),
                                    "segments": len(pri_results[src.lesson].segments),
                                }
                            )
                        except Exception as exc:
                            msg = f"Primary ASR {pri_key} failed on {src.lesson}: {type(exc).__name__}: {exc}"
                            log["fallbacks"].append(msg)
                            pri_errors.append(msg)
                finally:
                    pri_engine.close()

        sec_results: dict[str, Any] = {}
        if sec_key:
            try:
                sec_engine = create_asr_engine(registry[sec_key], backend_override=asr_backend)
            except Exception as exc:
                msg = f"Secondary ASR {sec_key} init failed: {type(exc).__name__}: {exc}"
                log["fallbacks"].append(msg)
                pri_errors.append(msg)
                sec_engine = None
            if sec_engine is not None:
                try:
                    for src in ordered_sources:
                        if _past_deadline(deadline_epoch):
                            _skip("asr_secondary", sec_key, src.lesson)
                            continue
                        t0 = time.perf_counter()
                        try:
                            sec_results[src.lesson] = sec_engine.transcribe(
                                src.mp3_path, expected_duration=src.mp3_seconds
                            )
                            log["timings"].append(
                                {
                                    "stage": "asr_secondary",
                                    "lesson": src.lesson,
                                    "model": sec_key,
                                    "seconds": round(time.perf_counter() - t0, 3),
                                    "segments": len(sec_results[src.lesson].segments),
                                }
                            )
                        except Exception as exc:
                            msg = f"Secondary ASR {sec_key} failed on {src.lesson}: {type(exc).__name__}: {exc}"
                            log["fallbacks"].append(msg)
                            pri_errors.append(msg)
                finally:
                    sec_engine.close()

        for src in ordered_sources:
            pri_res = pri_results.get(src.lesson)
            sec_res = sec_results.get(src.lesson)
            if pri_res is None and sec_res is None:
                continue
            inv = build_mp3_inventory(
                source=src,
                primary=pri_res,
                secondary=sec_res,
                cer_high_threshold=float(asr_cfg.get("cer_high_threshold", 0.10)),
                min_silence_gap_seconds=float(asr_cfg.get("min_silence_gap_seconds", 3.0)),
                extra_issues=pri_errors if pri_res is None else None,
            )
            inv_path = out_dir / "asr" / f"{src.lesson}.mp3-inventory.json"
            _write_json(inv_path, inv)
            errs = validate_inventory(inv)
            if errs:
                log["validationErrors"].append({"file": str(inv_path), "errors": errs})

            raw_asr_path = out_dir / "asr" / f"{src.lesson}.asr-raw.json"
            _write_json(
                raw_asr_path,
                {
                    "lesson": src.lesson,
                    "primary": (
                        {
                            "engine": pri_res.engine_name,
                            "modelId": pri_res.model_id,
                            "segments": [s.__dict__ for s in pri_res.segments],
                        }
                        if pri_res is not None
                        else None
                    ),
                    "secondary": (
                        {
                            "engine": sec_res.engine_name,
                            "modelId": sec_res.model_id,
                            "segments": [s.__dict__ for s in sec_res.segments],
                        }
                        if sec_res is not None
                        else None
                    ),
                },
            )

    # Pre-render PDFs once per lesson if catalog or crosscheck is needed and not already past deadline.
    rendered_pages: dict[str, list[bytes]] = {}
    if (do_catalog or do_crosscheck) and ordered_sources and not _past_deadline(deadline_epoch):
        for src in ordered_sources:
            rendered_pages[src.lesson] = render_pdf_pages(
                src.pdf_path,
                dpi=int(pdf_cfg.get("dpi", 200)),
                max_pixels=pdf_cfg.get("max_pixels"),
            )

    page_schema = json.loads((_SCHEMA_DIR / "page-catalog.schema.json").read_text(encoding="utf-8"))
    cat_prompt_tmpl = (_PROMPTS_DIR / "page_catalog.md").read_text(encoding="utf-8")
    transcribe_prompt = (_PROMPTS_DIR / "page_transcribe.md").read_text(encoding="utf-8")

    first_src = ordered_sources[0] if ordered_sources else None
    first_png = (
        rendered_pages[first_src.lesson][0]
        if (first_src and first_src.lesson in rendered_pages and rendered_pages[first_src.lesson])
        else None
    )

    # 2. Phase A: Catalog model 1 -> model 2 -> ...
    written_catalogs: list[tuple[str, str, Path]] = []
    if do_catalog and ordered_sources:
        cat_smoke_spec = (
            (
                first_png,
                page_schema,
                cat_prompt_tmpl.format(
                    pdf_page=1,
                    lesson=first_src.lesson,
                    prev_context="Không có (smoke test).",
                ),
                "json",
            )
            if first_png is not None
            else None
        )

        for cat_key in job_cfg.get("catalog_models", []):
            if _past_deadline(deadline_epoch):
                for src in ordered_sources:
                    _skip("catalog", cat_key, src.lesson)
                continue

            reader_a, used_a, fb_notes = _try_create_reader(
                registry,
                cat_key,
                backend_override=backend_override,
                smoke_spec=cat_smoke_spec,
            )
            log["fallbacks"].extend(fb_notes)
            log["models"][f"catalog:{cat_key}"] = {
                "actualKey": reader_a.model_key,
                "modelId": reader_a.model_id,
                "backend": used_a,
                "revision": reader_a.resolved_revision,
            }
            try:
                for src in ordered_sources:
                    if _past_deadline(deadline_epoch):
                        _skip("catalog", cat_key, src.lesson)
                        continue
                    catalog, stats = extract_lesson_catalog(
                        source=src,
                        page_images=rendered_pages[src.lesson],
                        reader=reader_a,
                        retry_temperatures=gen_cfg.get("retry_temperatures", [0.0, 0.2]),
                        max_retries=int(gen_cfg.get("max_retries", 2)),
                    )
                    out_path = out_dir / cat_key / f"{src.lesson}.pdf-catalog.json"
                    _write_json(out_path, catalog)
                    written_catalogs.append((cat_key, src.lesson, out_path))
                    errs = validate_catalog(catalog)
                    if errs:
                        log["validationErrors"].append({"file": str(out_path), "errors": errs})

                    log["timings"].append(
                        {
                            "stage": "catalog",
                            "lesson": src.lesson,
                            "model": cat_key,
                            "pages": stats.pages_total,
                            "pagesComplete": stats.pages_complete,
                            "pagesPartial": stats.pages_partial,
                            "pagesFailed": stats.pages_failed,
                            "retries": stats.retries,
                            "seconds": stats.seconds_total,
                            "perPageSeconds": stats.per_page_seconds,
                        }
                    )
            finally:
                reader_a.close()

    # 3. Crosscheck last: transcribe pages, then reload/apply/revalidate/rewrite each catalog.
    cc_key = job_cfg.get("crosscheck_model", "paddleocr_vl")
    if do_catalog and do_crosscheck and cc_key and written_catalogs:
        if _past_deadline(deadline_epoch):
            for _, lesson_id, _ in written_catalogs:
                _skip("crosscheck", cc_key, lesson_id)
        else:
            cc_smoke_spec = (
                (first_png, None, transcribe_prompt, "transcribe")
                if first_png is not None
                else None
            )
            reader_b, used_b, fb_notes = _try_create_reader(
                registry,
                cc_key,
                backend_override=backend_override,
                smoke_spec=cc_smoke_spec,
            )
            log["fallbacks"].extend(fb_notes)
            cc_used_key = reader_b.model_key
            log["models"][f"crosscheck:{cc_key}"] = {
                "actualKey": cc_used_key,
                "modelId": reader_b.model_id,
                "backend": used_b,
                "revision": reader_b.resolved_revision,
            }
            transcriptions: dict[str, dict[int, str]] = {}
            try:
                lessons_needed = list(dict.fromkeys(lesson_id for _, lesson_id, _ in written_catalogs))
                for lesson_id in lessons_needed:
                    if _past_deadline(deadline_epoch):
                        _skip("crosscheck", cc_used_key, lesson_id)
                        continue
                    t0 = time.perf_counter()
                    transcriptions[lesson_id] = transcribe_pages(rendered_pages[lesson_id], reader_b)
                    log["timings"].append(
                        {
                            "stage": "crosscheck_transcribe",
                            "lesson": lesson_id,
                            "model": cc_used_key,
                            "pages": len(rendered_pages[lesson_id]),
                            "seconds": round(time.perf_counter() - t0, 3),
                        }
                    )
            finally:
                reader_b.close()

            thresh = float(cc_cfg.get("fuzzy_threshold", 0.85))
            for cat_key, lesson_id, cat_path in written_catalogs:
                if lesson_id not in transcriptions or not cat_path.is_file():
                    continue
                catalog = json.loads(cat_path.read_text(encoding="utf-8"))
                cc_stats = apply_crosscheck(
                    catalog,
                    transcriptions[lesson_id],
                    fuzzy_threshold=thresh,
                    reader_key=cc_used_key,
                )
                _write_json(cat_path, catalog)
                errs = validate_catalog(catalog)
                if errs:
                    log["validationErrors"].append({"file": str(cat_path), "errors": errs})
                for t in log["timings"]:
                    if t.get("stage") == "catalog" and t.get("model") == cat_key and t.get("lesson") == lesson_id:
                        t["crosscheck"] = cc_stats

    log["totalSeconds"] = round(time.perf_counter() - t_worker_start, 3)
    return log


def main() -> int:
    import argparse

    parser = argparse.ArgumentParser(prog="python -m sfpipe.worker")
    parser.add_argument("--job", required=True)
    parser.add_argument("--config", required=True)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--sources", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--lessons", nargs="+", required=True)
    parser.add_argument("--backend", default=None)
    parser.add_argument("--worker-id", default="w0")
    parser.add_argument("--log-out", required=True)
    args = parser.parse_args()

    job_cfg = json.loads(Path(args.job).read_text(encoding="utf-8"))
    pipeline_cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
    log = run_worker(
        job_cfg=job_cfg,
        pipeline_cfg=pipeline_cfg,
        registry_path=Path(args.registry),
        sources_dir=Path(args.sources),
        out_dir=Path(args.out),
        lessons=list(args.lessons),
        backend_override=args.backend,
        worker_id=args.worker_id,
    )
    _write_json(Path(args.log_out), log)
    return 1 if log.get("validationErrors") else 0


if __name__ == "__main__":
    raise SystemExit(main())
