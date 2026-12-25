import copy
import unittest

from sfpipe.validate import validate_catalog, validate_inventory


def _valid_catalog() -> dict:
    return {
        "schema": "sf-pdf-catalog-2",
        "lesson": "v1-l7",
        "sourceFile": "v1-l7.pdf",
        "expectedSourceSha256": "abc",
        "expectedPdfPages": 2,
        "status": "complete",
        "pageCoverage": [
            {"pdfPage": 1, "printedPage": 74, "status": "complete", "sectionIds": ["s01"], "uncertainRegions": []},
            {"pdfPage": 2, "printedPage": 75, "status": "complete", "sectionIds": ["s01"], "uncertainRegions": []},
        ],
        "sections": [
            {
                "sectionId": "s01",
                "order": 1,
                "heading": "生词",
                "kind": "vocabulary",
                "pdfPages": [1, 2],
                "items": [
                    {
                        "sourceId": "p001-vocabulary-001",
                        "order": 1,
                        "role": "main",
                        "bookNo": 1,
                        "parentSourceId": None,
                        "hanzi": "中午",
                        "pinyin": "zhōngwǔ",
                        "hanViet": "trung ngọ",
                        "meaningVi": "buổi trưa",
                        "wordType": "n",
                        "speaker": None,
                        "verbatim": None,
                        "rows": None,
                        "choices": None,
                        "pdfPages": [1],
                        "printedPages": [74],
                        "locator": "r1",
                        "certainty": "high",
                        "notes": [],
                    },
                    {
                        "sourceId": "p002-vocabulary-001",
                        "order": 2,
                        "role": "sub",
                        "bookNo": None,
                        "parentSourceId": None,
                        "hanzi": "一些",
                        "pinyin": "yìxiē",
                        "hanViet": None,
                        "meaningVi": "một ít",
                        "wordType": None,
                        "speaker": None,
                        "verbatim": None,
                        "rows": None,
                        "choices": None,
                        "pdfPages": [2],
                        "printedPages": [75],
                        "locator": "r2",
                        "certainty": "high",
                        "notes": [],
                    },
                ],
            }
        ],
        "counts": {"mainVocab": 1, "subVocab": 1, "properNames": 0},
        "issues": [],
        "uninspectedPages": [],
    }


def _valid_inventory() -> dict:
    return {
        "schema": "sf-mp3-inventory-2",
        "lesson": "v1-l7",
        "sourceFile": "v1-l7.mp3",
        "expectedSourceSha256": "def",
        "expectedContainerSeconds": 10.0,
        "status": "complete",
        "listeningPerformed": True,
        "coverageRanges": [[0.0, 10.0]],
        "uninspectedRanges": [],
        "segments": [
            {
                "sourceId": "a0001",
                "order": 1,
                "section": "other",
                "role": "utterance",
                "startSeconds": 1.0,
                "endSeconds": 3.5,
                "timestampStatus": "approximate",
                "verbatimHanzi": "你好",
                "pinyinHeard": None,
                "alternatives": [],
                "speaker": None,
                "repeatOf": None,
                "certainty": "high",
                "notes": [],
            }
        ],
        "issues": [],
    }


class TestValidate(unittest.TestCase):
    def test_valid_contracts(self) -> None:
        self.assertEqual(validate_catalog(_valid_catalog()), [])
        self.assertEqual(validate_inventory(_valid_inventory()), [])

    def test_duplicate_source_id_rejected(self) -> None:
        cat = copy.deepcopy(_valid_catalog())
        cat["sections"][0]["items"][1]["sourceId"] = "p001-vocabulary-001"
        errs = validate_catalog(cat)
        self.assertTrue(any("Duplicate sourceId" in e for e in errs))

    def test_missing_page_coverage_rejected(self) -> None:
        cat = copy.deepcopy(_valid_catalog())
        cat["pageCoverage"].pop()
        errs = validate_catalog(cat)
        self.assertTrue(any("do not cover" in e for e in errs))

    def test_wrong_counts_rejected(self) -> None:
        cat = copy.deepcopy(_valid_catalog())
        cat["counts"]["mainVocab"] = 99
        errs = validate_catalog(cat)
        self.assertTrue(any("Count mismatch" in e for e in errs))

    def test_bad_inventory_timestamps_rejected(self) -> None:
        inv = copy.deepcopy(_valid_inventory())
        inv["segments"][0]["startSeconds"] = 5.0
        inv["segments"][0]["endSeconds"] = 3.0
        errs = validate_inventory(inv)
        self.assertTrue(any("startSeconds" in e for e in errs))


if __name__ == "__main__":
    unittest.main()
