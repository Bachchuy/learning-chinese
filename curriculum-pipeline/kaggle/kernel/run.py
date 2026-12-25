"""Kaggle script kernel entrypoint for source-first extraction."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from pathlib import Path


def _find_inputs() -> tuple[Path, Path]:
    input_root = Path("/kaggle/input")
    manifest_hits = list(input_root.glob("**/SOURCE_MANIFEST.json"))
    if not manifest_hits:
        raise FileNotFoundError("Could not locate SOURCE_MANIFEST.json under /kaggle/input")
    sources_dir = manifest_hits[0].parent

    sfpipe_hits = [p for p in input_root.glob("**/sfpipe/__init__.py") if p.is_file()]
    if not sfpipe_hits:
        raise FileNotFoundError("Could not locate sfpipe/__init__.py under /kaggle/input")
    code_dir = sfpipe_hits[0].parent.parent
    return sources_dir, code_dir


def _run_cmd(cmd: list[str], env: dict[str, str] | None = None) -> tuple[int, str, str]:
    proc = subprocess.run(cmd, capture_output=True, text=True, env=env)
    return proc.returncode, proc.stdout, proc.stderr


def _install_deps(code_dir: Path) -> tuple[dict[str, str], str | None]:
    req_file = code_dir / "requirements-kaggle.txt"
    print(f"[setup] Installing base dependencies from {req_file} ...")
    rc, _, err = _run_cmd([sys.executable, "-m", "pip", "install", "-q", "-r", str(req_file)])
    if rc != 0:
        print(f"[setup] base pip install returned {rc}:\n{err[-2000:]}")

    vllm_err: str | None = None
    print("[setup] Attempting best-effort install of latest vllm ...")
    rc_v, _, err_v = _run_cmd([sys.executable, "-m", "pip", "install", "-q", "vllm"])
    if rc_v != 0:
        vllm_err = f"pip install vllm failed (rc={rc_v}): {err_v[-1200:]}"
        print(f"[setup] {vllm_err}")

    versions: dict[str, str] = {}
    for pkg in ("vllm", "torch", "transformers", "faster_whisper", "funasr", "fitz", "jsonschema"):
        try:
            mod = __import__(pkg)
            versions[pkg] = getattr(mod, "__version__", "installed")
        except Exception as exc:
            versions[pkg] = f"IMPORT_ERR: {exc}"
    return versions, vllm_err


def main() -> int:
    t0 = time.perf_counter()
    start_epoch = time.time()
    sources_dir, code_dir = _find_inputs()
    sys.path.insert(0, str(code_dir))

    out_dir = Path("/kaggle/working/results")
    out_dir.mkdir(parents=True, exist_ok=True)

    pkg_versions, vllm_install_err = _install_deps(code_dir)

    rc_smi, smi_out, _ = _run_cmd(["nvidia-smi"])
    print(f"[env] nvidia-smi rc={rc_smi}\n{smi_out}")

    job_path = code_dir / "active_job.json"
    if not job_path.is_file():
        job_path = code_dir / "jobs" / "pilot.json"
    config_path = code_dir / "config" / "pipeline.json"
    registry_path = code_dir / "config" / "models.json"

    job_cfg = json.loads(job_path.read_text(encoding="utf-8"))
    pipeline_cfg = json.loads(config_path.read_text(encoding="utf-8"))

    from sfpipe.manifest import load_manifest

    manifest_sources = load_manifest(sources_dir, job_cfg["lessons"], verify_sha=True)
    print(f"[manifest] Verified {len(manifest_sources)} lessons.")

    soft_deadline_hours = float(
        pipeline_cfg.get("execution", {}).get("soft_deadline_hours", 5.5)
    )
    deadline_epoch = start_epoch + soft_deadline_hours * 3600.0

    lessons = list(job_cfg["lessons"])
    strategy = job_cfg.get(
        "gpu_strategy",
        pipeline_cfg.get("execution", {}).get("gpu_strategy", "single"),
    )

    shards: list[tuple[str | None, list[str]]]
    if strategy == "data_parallel" and len(lessons) >= 2 and smi_out.count("MiB /") >= 2:
        shards = [("0", lessons[0::2]), ("1", lessons[1::2])]
    else:
        shards = [(None, lessons)]

    procs: list[tuple[str, subprocess.Popen, Path]] = []
    for idx, (gpu_vis, shard_lessons) in enumerate(shards):
        log_file = out_dir / f"worker-{idx}-log.json"
        env = dict(os.environ)
        if gpu_vis is not None:
            env["CUDA_VISIBLE_DEVICES"] = gpu_vis
        else:
            env.pop("CUDA_VISIBLE_DEVICES", None)
        env["SFPIPE_DEADLINE_EPOCH"] = str(deadline_epoch)
        env["PYTHONPATH"] = f"{code_dir}:{env.get('PYTHONPATH', '')}"
        cmd = [
            sys.executable,
            "-m",
            "sfpipe.worker",
            "--job",
            str(job_path),
            "--config",
            str(config_path),
            "--registry",
            str(registry_path),
            "--sources",
            str(sources_dir),
            "--out",
            str(out_dir),
            "--worker-id",
            f"w{idx}",
            "--log-out",
            str(log_file),
            "--lessons",
            *shard_lessons,
        ]
        procs.append((f"w{idx}", subprocess.Popen(cmd, env=env), log_file))

    worker_logs = []
    exit_code = 0
    for _, proc, log_file in procs:
        rc = proc.wait()
        if rc != 0:
            exit_code = rc
        if log_file.is_file():
            worker_logs.append(json.loads(log_file.read_text(encoding="utf-8")))

    wall_seconds = round(time.perf_counter() - t0, 3)
    session_hours = round(wall_seconds / 3600.0, 4)

    run_log = {
        "runId": job_cfg.get("runId", "kaggle"),
        "packages": pkg_versions,
        "vllmInstallError": vllm_install_err,
        "nvidiaSmi": smi_out,
        "gpuStrategy": strategy,
        "softDeadlineHours": soft_deadline_hours,
        "workers": worker_logs,
        "totalWallSeconds": wall_seconds,
        "sessionHours": session_hours,
    }
    (out_dir / "run-log.json").write_text(
        json.dumps(run_log, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[done] wall={wall_seconds}s, sessionHours={session_hours}, exit={exit_code}")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
