import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from sfpipe.manifest import load_manifest


class TestManifest(unittest.TestCase):
    def _write_fixture(self, root: Path, bad_sha: bool = False) -> None:
        (root / "01_PDF").mkdir(parents=True, exist_ok=True)
        (root / "02_MP3").mkdir(parents=True, exist_ok=True)
        pdf = root / "01_PDF" / "v1-l1.pdf"
        mp3 = root / "02_MP3" / "v1-l1.mp3"
        pdf.write_bytes(b"%PDF-1.4 dummy")
        mp3.write_bytes(b"ID3 dummy")

        pdf_sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
        mp3_sha = hashlib.sha256(mp3.read_bytes()).hexdigest()
        if bad_sha:
            pdf_sha = "0" * 64

        manifest = {
            "schema": "source-first-handoff-1",
            "lessons": [
                {
                    "lesson": "v1-l1",
                    "volume": 1,
                    "lessonNo": 1,
                    "pdfPages": 1,
                    "mp3ContainerSeconds": 10.5,
                    "pdf": {"file": "01_PDF/v1-l1.pdf", "sha256": pdf_sha, "bytes": pdf.stat().st_size},
                    "mp3": {"file": "02_MP3/v1-l1.mp3", "sha256": mp3_sha, "bytes": mp3.stat().st_size},
                }
            ],
        }
        (root / "SOURCE_MANIFEST.json").write_text(json.dumps(manifest), encoding="utf-8")

    def test_valid_manifest_passes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_fixture(root, bad_sha=False)
            items = load_manifest(root, lessons_filter=["v1-l1"], verify_sha=True)
            self.assertEqual(len(items), 1)
            self.assertEqual(items[0].lesson, "v1-l1")

    def test_sha_mismatch_raises(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_fixture(root, bad_sha=True)
            with self.assertRaises(ValueError):
                load_manifest(root, lessons_filter=["v1-l1"], verify_sha=True)


if __name__ == "__main__":
    unittest.main()
