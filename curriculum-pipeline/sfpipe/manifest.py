"""Load and SHA-256 verify SOURCE_MANIFEST.json."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


def compute_sha256(path: Path, chunk_size: int = 1024 * 1024) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


@dataclass(frozen=True)
class LessonSource:
    lesson: str
    volume: int
    lesson_no: int
    pdf_pages: int
    mp3_seconds: float
    pdf_path: Path
    pdf_sha256: str
    pdf_bytes: int
    mp3_path: Path
    mp3_sha256: str
    mp3_bytes: int


def load_manifest(
    sources_dir: Path,
    lessons_filter: Iterable[str] | None = None,
    verify_sha: bool = True,
) -> list[LessonSource]:
    sources_dir = Path(sources_dir)
    manifest_path = sources_dir / "SOURCE_MANIFEST.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"SOURCE_MANIFEST.json not found in {sources_dir}")

    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    wanted = set(lessons_filter) if lessons_filter is not None else None
    results: list[LessonSource] = []

    for entry in data.get("lessons", []):
        lesson_id = entry["lesson"]
        if wanted is not None and lesson_id not in wanted:
            continue

        pdf_info = entry["pdf"]
        mp3_info = entry["mp3"]
        pdf_path = sources_dir / pdf_info["file"]
        mp3_path = sources_dir / mp3_info["file"]

        if not pdf_path.is_file():
            raise FileNotFoundError(f"Missing PDF for {lesson_id}: {pdf_path}")
        if not mp3_path.is_file():
            raise FileNotFoundError(f"Missing MP3 for {lesson_id}: {mp3_path}")

        if verify_sha:
            actual_pdf_sha = compute_sha256(pdf_path)
            if actual_pdf_sha != pdf_info["sha256"]:
                raise ValueError(
                    f"PDF SHA-256 mismatch for {lesson_id}: "
                    f"expected {pdf_info['sha256']}, got {actual_pdf_sha}"
                )
            actual_mp3_sha = compute_sha256(mp3_path)
            if actual_mp3_sha != mp3_info["sha256"]:
                raise ValueError(
                    f"MP3 SHA-256 mismatch for {lesson_id}: "
                    f"expected {mp3_info['sha256']}, got {actual_mp3_sha}"
                )

        results.append(
            LessonSource(
                lesson=lesson_id,
                volume=int(entry["volume"]),
                lesson_no=int(entry["lessonNo"]),
                pdf_pages=int(entry["pdfPages"]),
                mp3_seconds=float(entry["mp3ContainerSeconds"]),
                pdf_path=pdf_path,
                pdf_sha256=pdf_info["sha256"],
                pdf_bytes=int(pdf_info["bytes"]),
                mp3_path=mp3_path,
                mp3_sha256=mp3_info["sha256"],
                mp3_bytes=int(mp3_info["bytes"]),
            )
        )

    if wanted is not None:
        found = {x.lesson for x in results}
        missing = sorted(wanted - found)
        if missing:
            raise KeyError(f"Lessons not found in manifest: {missing}")

    return results
