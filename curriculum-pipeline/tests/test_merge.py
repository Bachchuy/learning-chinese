import unittest

from sfpipe.catalog import merge_pages_to_catalog
from sfpipe.validate import validate_catalog


def _item(role: str, hanzi: str | None, continues: bool = False) -> dict:
    return {
        "role": role,
        "bookNo": None,
        "hanzi": hanzi,
        "pinyin": "pīnyīn" if hanzi else None,
        "hanViet": None,
        "meaningVi": "nghĩa" if hanzi else None,
        "wordType": None,
        "speaker": None,
        "verbatim": None,
        "rows": None,
        "choices": None,
        "locator": "body",
        "certainty": "high",
        "notes": [],
        "continuesFromPrevious": continues,
    }


class TestMerge(unittest.TestCase):
    def test_three_page_merge_with_continuation_and_counts(self) -> None:
        pages = [
            {
                "pdfPage": 1,
                "printedPage": 74,
                "status": "complete",
                "uncertainRegions": [],
                "sections": [
                    {
                        "heading": "课文",
                        "kind": "reading",
                        "continuesFromPrevious": False,
                        "items": [_item("utterance", "第一句。")],
                    }
                ],
            },
            {
                "pdfPage": 2,
                "printedPage": 75,
                "status": "complete",
                "uncertainRegions": [],
                "sections": [
                    {
                        "heading": None,
                        "kind": "reading",
                        "continuesFromPrevious": True,
                        "items": [
                            _item("utterance", "第二部分。", continues=True),
                            _item("utterance", "新的一句。"),
                        ],
                    },
                    {
                        "heading": "生词",
                        "kind": "vocabulary",
                        "continuesFromPrevious": False,
                        "items": [
                            _item("main", "中午"),
                            _item("sub", "一些"),
                        ],
                    },
                ],
            },
            {
                "pdfPage": 3,
                "printedPage": 76,
                "status": "complete",
                "uncertainRegions": [],
                "sections": [
                    {
                        "heading": "专名",
                        "kind": "vocabulary",
                        "continuesFromPrevious": True,
                        "items": [_item("proper_name", "玛丽")],
                    }
                ],
            },
        ]
        cat = merge_pages_to_catalog(
            lesson="v1-l7",
            source_file="v1-l7.pdf",
            expected_sha256="abc",
            expected_pdf_pages=3,
            pages_data=pages,
        )
        self.assertEqual(cat["status"], "complete")
        self.assertEqual(len(cat["sections"]), 2)
        self.assertEqual(cat["sections"][0]["sectionId"], "s01")
        self.assertEqual(cat["sections"][0]["pdfPages"], [1, 2])
        self.assertEqual(cat["sections"][0]["items"][0]["hanzi"], "第一句。 第二部分。")
        self.assertEqual(cat["sections"][0]["items"][0]["pdfPages"], [1, 2])
        self.assertEqual(cat["sections"][0]["items"][1]["sourceId"], "p002-reading-001")
        self.assertEqual(cat["counts"], {"mainVocab": 1, "subVocab": 1, "properNames": 1})
        self.assertEqual(validate_catalog(cat), [])

    def test_partial_status_when_page_failed(self) -> None:
        pages = [
            {"pdfPage": 1, "printedPage": 1, "status": "complete", "uncertainRegions": [], "sections": []},
            {"pdfPage": 2, "printedPage": None, "status": "failed", "uncertainRegions": ["blur"], "sections": []},
        ]
        cat = merge_pages_to_catalog("v1-l4", "v1-l4.pdf", "abc", 2, pages)
        self.assertEqual(cat["status"], "partial")
        self.assertEqual(cat["uninspectedPages"], [2])
        self.assertEqual(validate_catalog(cat), [])

    def test_split_page_fallback_recovers_truncated_json(self) -> None:
        import io
        import json
        from pathlib import Path
        from PIL import Image
        from sfpipe.catalog import extract_lesson_catalog
        from sfpipe.manifest import LessonSource
        from sfpipe.readers.base import BaseReader

        buf = io.BytesIO()
        Image.new("RGB", (200, 400), color="white").save(buf, format="PNG")
        tall_png = buf.getvalue()

        class SplitRecoverReader(BaseReader):
            def __init__(self) -> None:
                super().__init__({"key": "mock_split", "model_id": "mock"})
                self.calls = 0

            def generate_json(self, images, prompt, json_schema, temperature=0.0):
                self.calls += 1
                with Image.open(io.BytesIO(images[0])) as im:
                    _, h = im.size
                if h >= 350:
                    raise json.JSONDecodeError("Unterminated string", "{", 1)
                word = "上半" if "nửa trên" in prompt else "下半"
                return {
                    "pdfPage": 1,
                    "printedPage": 60,
                    "status": "complete",
                    "uncertainRegions": [],
                    "sections": [
                        {
                            "heading": "生词",
                            "kind": "vocabulary",
                            "continuesFromPrevious": "nửa dưới" in prompt,
                            "items": [_item("main", word)],
                        }
                    ],
                }

            def transcribe(self, images, prompt, temperature=0.0):
                return ""

        src = LessonSource(
            lesson="v1-l7",
            volume=1,
            lesson_no=7,
            pdf_pages=1,
            mp3_seconds=10.0,
            pdf_path=Path("v1-l7.pdf"),
            pdf_sha256="a" * 64,
            pdf_bytes=100,
            mp3_path=Path("v1-l7.mp3"),
            mp3_sha256="b" * 64,
            mp3_bytes=100,
        )
        reader = SplitRecoverReader()
        cat, stats = extract_lesson_catalog(src, [tall_png], reader, retry_temperatures=[0.0], max_retries=1)
        self.assertEqual(stats.pages_failed, 0)
        self.assertEqual(stats.pages_partial, 1)
        self.assertEqual(cat["uninspectedPages"], [])
        hanzi_list = [it["hanzi"] for sec in cat["sections"] for it in sec["items"]]
        self.assertEqual(hanzi_list, ["上半", "下半"])
        self.assertEqual(validate_catalog(cat), [])


if __name__ == "__main__":
    unittest.main()
