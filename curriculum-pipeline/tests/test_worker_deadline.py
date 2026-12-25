import hashlib
import json
import os
import tempfile
import time
import unittest
from pathlib import Path

from sfpipe.worker import run_worker


def _make_source_fixture(root: Path, lesson: str = "v1-l1") -> None:
    import pymupdf

    (root / "01_PDF").mkdir(parents=True, exist_ok=True)
    (root / "02_MP3").mkdir(parents=True, exist_ok=True)
    pdf = root / "01_PDF" / f"{lesson}.pdf"
    mp3 = root / "02_MP3" / f"{lesson}.mp3"

    doc = pymupdf.open()
    doc.new_page()
    doc.save(str(pdf))
    doc.close()
    mp3.write_bytes(b"ID3 dummy")

    pdf_sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
    mp3_sha = hashlib.sha256(mp3.read_bytes()).hexdigest()
    manifest = {
        "schema": "source-first-handoff-1",
        "lessons": [
            {
                "lesson": lesson,
                "volume": 1,
                "lessonNo": 1,
                "pdfPages": 1,
                "mp3ContainerSeconds": 12.0,
                "pdf": {"file": f"01_PDF/{lesson}.pdf", "sha256": pdf_sha, "bytes": pdf.stat().st_size},
                "mp3": {"file": f"02_MP3/{lesson}.mp3", "sha256": mp3_sha, "bytes": mp3.stat().st_size},
            }
        ],
    }
    (root / "SOURCE_MANIFEST.json").write_text(json.dumps(manifest), encoding="utf-8")


class TestWorkerDeadline(unittest.TestCase):
    def test_past_deadline_skips_all_stages(self) -> None:
        repo = Path(__file__).resolve().parent.parent
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            sources = tmp_path / "sources"
            out_dir = tmp_path / "out"
            _make_source_fixture(sources, "v1-l1")

            job_cfg = {
                "lessons": ["v1-l1"],
                "stages": {"catalog": True, "crosscheck": True, "asr": True},
                "catalog_models": ["qwen3vl8b"],
                "crosscheck_model": "paddleocr_vl",
                "asr_primary_model": "whisper_large_v3",
                "asr_secondary_model": "paraformer_zh",
            }
            pipeline_cfg = json.loads((repo / "config" / "pipeline.json").read_text(encoding="utf-8"))

            prev = os.environ.get("SFPIPE_DEADLINE_EPOCH")
            os.environ["SFPIPE_DEADLINE_EPOCH"] = str(time.time() - 60.0)
            try:
                log = run_worker(
                    job_cfg=job_cfg,
                    pipeline_cfg=pipeline_cfg,
                    registry_path=repo / "config" / "models.json",
                    sources_dir=sources,
                    out_dir=out_dir,
                    lessons=["v1-l1"],
                    backend_override="mock",
                    worker_id="test_deadline",
                )
            finally:
                if prev is None:
                    os.environ.pop("SFPIPE_DEADLINE_EPOCH", None)
                else:
                    os.environ["SFPIPE_DEADLINE_EPOCH"] = prev

            self.assertTrue(len(log["skipped"]) > 0)
            self.assertEqual(list(out_dir.rglob("*.pdf-catalog.json")), [])
            self.assertEqual(list(out_dir.rglob("*.mp3-inventory.json")), [])

    def test_stage_order_writes_and_crosschecks(self) -> None:
        repo = Path(__file__).resolve().parent.parent
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            sources = tmp_path / "sources"
            out_dir = tmp_path / "out"
            _make_source_fixture(sources, "v1-l1")

            job_cfg = {
                "lessons": ["v1-l1"],
                "stages": {"catalog": True, "crosscheck": True, "asr": True},
                "catalog_models": ["qwen3vl8b"],
                "crosscheck_model": "paddleocr_vl",
                "asr_primary_model": "whisper_large_v3",
                "asr_secondary_model": "paraformer_zh",
            }
            pipeline_cfg = json.loads((repo / "config" / "pipeline.json").read_text(encoding="utf-8"))

            log = run_worker(
                job_cfg=job_cfg,
                pipeline_cfg=pipeline_cfg,
                registry_path=repo / "config" / "models.json",
                sources_dir=sources,
                out_dir=out_dir,
                lessons=["v1-l1"],
                backend_override="mock",
                worker_id="test_order",
            )
            stages_seq = [t["stage"] for t in log["timings"]]
            self.assertEqual(
                stages_seq,
                ["asr_primary", "asr_secondary", "catalog", "crosscheck_transcribe"],
            )
            cat_file = out_dir / "qwen3vl8b" / "v1-l1.pdf-catalog.json"
            self.assertTrue(cat_file.is_file())
            cat = json.loads(cat_file.read_text(encoding="utf-8"))
            first_item = cat["sections"][0]["items"][0]
            self.assertIn("crosscheck:agree", first_item["notes"])


if __name__ == "__main__":
    unittest.main()
