"""Command-line interface for sfpipe."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

from .compare import run_comparison
from .validate import validate_directory
from .worker import run_worker

_PKG_ROOT = Path(__file__).resolve().parent.parent


def _gpu_info() -> str:
    try:
        res = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip()
    except Exception:
        pass
    return "unavailable"


def _cmd_run(args: argparse.Namespace) -> int:
    job_cfg = json.loads(Path(args.job).read_text(encoding="utf-8"))
    pipeline_cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
    registry_path = Path(args.registry)
    sources_dir = Path(args.sources)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    lessons = list(args.lessons) if args.lessons else list(job_cfg["lessons"])
    worker_log = run_worker(
        job_cfg=job_cfg,
        pipeline_cfg=pipeline_cfg,
        registry_path=registry_path,
        sources_dir=sources_dir,
        out_dir=out_dir,
        lessons=lessons,
        backend_override=args.backend,
        worker_id="cli",
    )

    run_log: dict[str, Any] = {
        "runId": job_cfg.get("runId", "local"),
        "gpu": _gpu_info(),
        "workers": [worker_log],
        "totalWallSeconds": worker_log["totalSeconds"],
    }
    (out_dir / "run-log.json").write_text(
        json.dumps(run_log, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    val_errs = worker_log.get("validationErrors") or []
    print(f"Completed {len(lessons)} lessons -> {out_dir} (validationErrors={len(val_errs)})")
    return 1 if val_errs else 0


def _cmd_validate(args: argparse.Namespace) -> int:
    target = Path(args.target)
    errors = validate_directory(target)
    if errors:
        for path_str, errs in errors.items():
            print(f"FAIL {path_str}: {errs}", file=sys.stderr)
        return 1
    files = list(target.rglob("*.pdf-catalog.json")) + list(target.rglob("*.mp3-inventory.json"))
    print(f"PASS {len(files)} contract file(s) validated in {target}")
    return 0


def _cmd_compare(args: argparse.Namespace) -> int:
    report = run_comparison(
        results_dir=Path(args.results),
        drafts_dir=Path(args.drafts),
        census_path=Path(args.census),
        baseline_asr_dir=Path(args.baseline_asr) if args.baseline_asr else None,
        out_dir=Path(args.out) if args.out else Path(args.results),
    )
    print(
        f"Comparison report written -> {args.out or args.results} "
        f"(models={len(report.get('catalogModels', {}))})"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m sfpipe.cli")
    sub = parser.add_subparsers(dest="command", required=True)

    p_run = sub.add_parser("run", help="Run pipeline on local or mock backend")
    p_run.add_argument("--job", required=True)
    p_run.add_argument("--sources", required=True)
    p_run.add_argument("--out", required=True)
    p_run.add_argument("--config", default=str(_PKG_ROOT / "config" / "pipeline.json"))
    p_run.add_argument("--registry", default=str(_PKG_ROOT / "config" / "models.json"))
    p_run.add_argument("--lessons", nargs="*")
    p_run.add_argument("--backend", choices=["mock", "vllm", "hf"], default=None)
    p_run.set_defaults(func=_cmd_run)

    p_val = sub.add_parser("validate", help="Validate catalog & inventory JSON files")
    p_val.add_argument("target")
    p_val.set_defaults(func=_cmd_validate)

    p_cmp = sub.add_parser("compare", help="Compare results against local drafts & census")
    p_cmp.add_argument("--results", required=True)
    p_cmp.add_argument("--drafts", required=True)
    p_cmp.add_argument("--census", required=True)
    p_cmp.add_argument("--baseline-asr", default=None)
    p_cmp.add_argument("--out", default=None)
    p_cmp.set_defaults(func=_cmd_compare)

    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
