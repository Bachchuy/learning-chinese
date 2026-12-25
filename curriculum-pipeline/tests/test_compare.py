import unittest

from sfpipe.compare import compare_catalog_to_draft, evaluate_asr_transcript, normalize_pinyin
from sfpipe.crosscheck import apply_crosscheck, normalize_hanzi


class TestCompare(unittest.TestCase):
    def test_normalization_and_matching(self) -> None:
        self.assertEqual(normalize_hanzi(" 中午，你好！ "), "中午你好")
        self.assertEqual(normalize_pinyin(" Zhōngwǔ! "), "zhōngwǔ")

        catalog = {
            "lesson": "v1-l7",
            "pageCoverage": [{"pdfPage": 1, "printedPage": 74, "status": "complete", "sectionIds": ["s01"], "uncertainRegions": []}],
            "sections": [
                {
                    "sectionId": "s01",
                    "order": 1,
                    "heading": "生词",
                    "kind": "vocabulary",
                    "pdfPages": [1],
                    "items": [
                        {
                            "sourceId": "p001-vocabulary-001",
                            "order": 1,
                            "role": "main",
                            "hanzi": "中午",
                            "pinyin": "zhōngwǔ",
                            "hanViet": "trung ngọ",
                            "meaningVi": "buổi trưa",
                            "pdfPages": [1],
                            "certainty": "high",
                            "notes": [],
                        },
                        {
                            "sourceId": "p001-vocabulary-002",
                            "order": 2,
                            "role": "sub",
                            "hanzi": "一些",
                            "pinyin": "yìxiē",
                            "hanViet": None,
                            "meaningVi": "một ít",
                            "pdfPages": [1],
                            "certainty": "high",
                            "notes": [],
                        },
                    ],
                }
            ],
        }
        cc = apply_crosscheck(catalog, {1: "中午\n没有别的"})
        self.assertEqual(cc["agreed"], 1)
        self.assertEqual(cc["absent"], 1)
        self.assertEqual(catalog["sections"][0]["items"][1]["certainty"], "uncertain")

        draft_items = [
            {"id": "b03-i01", "kind": "vocabulary", "hanzi": "中午", "pinyin": "zhōngwǔ", "hanViet": "trung ngọ", "meaningVi": "buổi trưa"},
            {"id": "b03-i23", "kind": "vocabulary", "hanzi": "一些", "pinyin": "yìxiē", "hanViet": None, "meaningVi": "một ít"},
        ]
        res = compare_catalog_to_draft(catalog, draft_items)
        self.assertEqual(res["recallExact"], 1.0)
        self.assertEqual(res["pinyinExact"], 1.0)
        self.assertTrue(res["knownChecks"]["hasYiXie"])

    def test_asr_digit_mismatch_tracking(self) -> None:
        census_rows = [
            {"type": "native-direct", "hanzi": "601号"},
            {"type": "native-direct", "hanzi": "王老师在吗？"},
            {"type": "missing", "hanzi": "忽略"},
        ]
        res = evaluate_asr_transcript(census_rows, "六零一号 王老师在吗")
        self.assertEqual(res["nativeDirectTotal"], 2)
        self.assertEqual(res["found"], 2)
        self.assertEqual(res["digitMismatches"], 1)

    def test_speaker_and_number_prefix_matching(self) -> None:
        catalog = {
            "lesson": "v1-l14",
            "pageCoverage": [{"pdfPage": 1, "printedPage": 124, "status": "complete", "sectionIds": ["s01", "s02"], "uncertainRegions": []}],
            "sections": [
                {
                    "sectionId": "s01",
                    "order": 1,
                    "heading": "课文",
                    "kind": "reading",
                    "pdfPages": [1],
                    "items": [
                        {
                            "sourceId": "p001-reading-001",
                            "order": 1,
                            "role": "utterance",
                            "hanzi": "关经理：王老师，好久不见了。",
                            "pinyin": None,
                            "hanViet": None,
                            "meaningVi": None,
                            "pdfPages": [1],
                            "certainty": "high",
                            "notes": [],
                        }
                    ],
                },
                {
                    "sectionId": "s02",
                    "order": 2,
                    "heading": "生词",
                    "kind": "vocabulary",
                    "pdfPages": [1],
                    "items": [
                        {
                            "sourceId": "p001-vocabulary-001",
                            "order": 1,
                            "role": "main",
                            "hanzi": "1. 忽然",
                            "pinyin": "hūrán",
                            "hanViet": "hốt nhiên",
                            "meaningVi": "bỗng nhiên",
                            "pdfPages": [1],
                            "certainty": "high",
                            "notes": [],
                        }
                    ],
                },
            ],
        }
        draft_items = [
            {"id": "b01-i01", "kind": "reading", "hanzi": "王老师，好久不见了。", "pinyin": None, "hanViet": None, "meaningVi": None},
            {"id": "b20-i01", "kind": "vocabulary", "hanzi": "忽然", "pinyin": "hūrán", "hanViet": "hốt nhiên", "meaningVi": "bỗng nhiên"},
        ]
        res = compare_catalog_to_draft(catalog, draft_items)
        self.assertEqual(res["recallExact"], 1.0)
        self.assertEqual(res["recallFuzzy"], 1.0)
        self.assertEqual(res["draftOnlyItems"], [])


if __name__ == "__main__":
    unittest.main()
