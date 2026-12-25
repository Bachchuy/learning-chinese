"""Stage private Kaggle datasets (sources + code) outside git and verify every SHA-256."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path


def sha256_file(path: Path, chunk_size: int = 1024 * 1024) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def stage_sources(handoff_dir: Path, staging_sources: Path) -> int:
    manifest_src = handoff_dir / "SOURCE_MANIFEST.json"
    if not manifest_src.is_file():
        raise FileNotFoundError(f"Missing {manifest_src}")

    manifest = json.loads(manifest_src.read_text(encoding="utf-8"))
    staging_sources.mkdir(parents=True, exist_ok=True)
    shutil.copy2(manifest_src, staging_sources / "SOURCE_MANIFEST.json")

    copied = 0
    for entry in manifest.get("lessons", []):
        for kind in ("pdf", "mp3"):
            info = entry[kind]
            rel = Path(info["file"])
            src = handoff_dir / rel
            dst = staging_sources / rel
            if not src.is_file():
                raise FileNotFoundError(f"Missing source file: {src}")
            dst.parent.mkdir(parents=True, exist_ok=True)
            if not dst.is_file() or sha256_file(dst) != info["sha256"]:
                shutil.copy2(src, dst)
            actual = sha256_file(dst)
            if actual != info["sha256"]:
                raise ValueError(f"SHA mismatch after staging {dst}: {actual} != {info['sha256']}")
            copied += 1
    return copied


def stage_code(repo_root: Path, staging_code: Path, job_name: str = "pilot.json") -> None:
    if staging_code.exists():
        for item in staging_code.iterdir():
            if item.name == "dataset-metadata.json":
                continue
            if item.is_dir():
                shutil.rmtree(item)
            else:
                item.unlink()
    staging_code.mkdir(parents=True, exist_ok=True)

    for folder in ("sfpipe", "config", "jobs"):
        shutil.copytree(
            repo_root / folder,
            staging_code / folder,
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "*.pyo"),
        )
    shutil.copy2(repo_root / "requirements-kaggle.txt", staging_code / "requirements-kaggle.txt")
    job_src = repo_root / "jobs" / job_name
    if not job_src.is_file():
        raise FileNotFoundError(f"Job file not found: {job_src}")
    shutil.copy2(job_src, staging_code / "active_job.json")


def write_dataset_metadata(target_dir: Path, title: str, slug_id: str) -> None:
    meta = {
        "title": title,
        "id": slug_id,
        "licenses": [{"name": "other"}],
    }
    (target_dir / "dataset-metadata.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Build private Kaggle staging directories.")
    parser.add_argument("--user", required=True, help="Kaggle username (not key).")
    parser.add_argument(
        "--handoff",
        default=r"D:\code\learning-chinese\_private-curriculum\AI_STUDIO_HANDOFF_20261216",
    )
    parser.add_argument(
        "--staging",
        default=r"D:\code\learning-chinese\_private-curriculum\kaggle-staging",
    )
    parser.add_argument("--job", default="pilot.json")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    handoff_dir = Path(args.handoff)
    staging_root = Path(args.staging)
    staging_sources = staging_root / "sources"
    staging_code = staging_root / "code"

    n_files = stage_sources(handoff_dir, staging_sources)
    write_dataset_metadata(
        staging_sources,
        title="hanyu-source-first",
        slug_id=f"{args.user}/hanyu-source-first",
    )

    stage_code(repo_root, staging_code, job_name=args.job)
    write_dataset_metadata(
        staging_code,
        title="hanyu-sfpipe-code",
        slug_id=f"{args.user}/hanyu-sfpipe-code",
    )

    tpl_path = repo_root / "kaggle" / "kernel" / "kernel-metadata.template.json"
    kernel_meta_path = repo_root / "kaggle" / "kernel" / "kernel-metadata.json"
    tpl_text = tpl_path.read_text(encoding="utf-8").replace("<USER>", args.user)
    kernel_meta_path.write_text(tpl_text, encoding="utf-8")

    print(f"Staged {n_files} verified source files -> {staging_sources}")
    print(f"Staged code bundle -> {staging_code}")
    print(f"Wrote private kernel metadata -> {kernel_meta_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
