"""Deterministic mock reader for local tests and dry runs."""

from __future__ import annotations

import re
from typing import Any

from .base import BaseReader


class MockReader(BaseReader):
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        super().__init__(model_cfg)
        self.resolved_revision = "mock-1"

    def generate_json(
        self,
        images: list[bytes],
        prompt: str,
        json_schema: dict[str, Any],
        temperature: float = 0.0,
    ) -> dict[str, Any]:
        m_page = re.search(r"trang PDF số\s+(\d+)", prompt)
        pdf_page = int(m_page.group(1)) if m_page else 1
        m_lesson = re.search(r"trong bài\s+([a-z0-9-]+)", prompt)
        lesson = m_lesson.group(1) if m_lesson else "mock"

        if pdf_page == 1:
            sections = [
                {
                    "heading": "课文 Kèwén",
                    "kind": "reading",
                    "continuesFromPrevious": False,
                    "items": [
                        {
                            "role": "utterance",
                            "bookNo": None,
                            "hanzi": "中午你去哪儿吃饭？",
                            "pinyin": "Zhōngwǔ nǐ qù nǎr chī fàn?",
                            "hanViet": None,
                            "meaningVi": "Buổi trưa bạn đi đâu ăn cơm?",
                            "wordType": None,
                            "speaker": "麦克",
                            "verbatim": None,
                            "rows": None,
                            "choices": None,
                            "locator": "top dialogue line 1",
                            "certainty": "high",
                            "notes": [f"mock:{lesson}"],
                            "continuesFromPrevious": False,
                        }
                    ],
                }
            ]
        elif pdf_page == 2:
            sections = [
                {
                    "heading": "生词 Shēngcí",
                    "kind": "vocabulary",
                    "continuesFromPrevious": False,
                    "items": [
                        {
                            "role": "main",
                            "bookNo": 1,
                            "hanzi": "中午",
                            "pinyin": "zhōngwǔ",
                            "hanViet": "trung ngọ",
                            "meaningVi": "buổi trưa",
                            "wordType": "danh từ",
                            "speaker": None,
                            "verbatim": None,
                            "rows": None,
                            "choices": None,
                            "locator": "vocab row 1",
                            "certainty": "high",
                            "notes": [],
                            "continuesFromPrevious": False,
                        },
                        {
                            "role": "sub",
                            "bookNo": None,
                            "hanzi": "一些",
                            "pinyin": "yìxiē",
                            "hanViet": "nhất ta",
                            "meaningVi": "một ít, một vài",
                            "wordType": "lượng từ",
                            "speaker": None,
                            "verbatim": None,
                            "rows": None,
                            "choices": None,
                            "locator": "vocab sub item",
                            "certainty": "high",
                            "notes": [],
                            "continuesFromPrevious": False,
                        },
                    ],
                }
            ]
        else:
            sections = [
                {
                    "heading": "练习 Liànxí",
                    "kind": "exercises",
                    "continuesFromPrevious": False,
                    "items": [
                        {
                            "role": "question",
                            "bookNo": pdf_page,
                            "hanzi": "一",
                            "pinyin": "yī",
                            "hanViet": None,
                            "meaningVi": None,
                            "wordType": None,
                            "speaker": None,
                            "verbatim": f"Mock exercise item page {pdf_page}",
                            "rows": None,
                            "choices": None,
                            "locator": f"page {pdf_page} body",
                            "certainty": "high",
                            "notes": [],
                            "continuesFromPrevious": False,
                        }
                    ],
                }
            ]

        return {
            "pdfPage": pdf_page,
            "printedPage": 73 + pdf_page,
            "status": "complete",
            "uncertainRegions": [],
            "sections": sections,
        }

    def transcribe(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float = 0.0,
    ) -> str:
        return "中午你去哪儿吃饭？\n中午\n一些\n一"
