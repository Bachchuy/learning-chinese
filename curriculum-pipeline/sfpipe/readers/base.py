"""Abstract reader interface for page catalog and verbatim transcription."""

from __future__ import annotations

import json
import re
from abc import ABC, abstractmethod
from typing import Any


class BaseReader(ABC):
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        self.model_cfg = model_cfg
        self.model_key = model_cfg.get("key", "unknown")
        self.model_id = model_cfg.get("model_id", "unknown")
        self.resolved_revision: str | None = None

    @abstractmethod
    def generate_json(
        self,
        images: list[bytes],
        prompt: str,
        json_schema: dict[str, Any],
        temperature: float = 0.0,
    ) -> dict[str, Any]:
        """Run VLM generation constrained to json_schema and parse into dict."""

    @abstractmethod
    def transcribe(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float = 0.0,
    ) -> str:
        """Run plain verbatim transcription on page image(s)."""

    def close(self) -> None:
        """Optional cleanup of GPU memory."""
        return None


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Parse JSON from model text, tolerating accidental markdown fences."""
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
    try:
        obj = json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise
        obj = json.loads(text[start : end + 1])
    if not isinstance(obj, dict):
        raise ValueError(f"Expected JSON object, got {type(obj).__name__}")
    return obj


def check_text_sanity(text: str) -> tuple[bool, str | None]:
    """Detect common fp16 NaN/degenerate repetition failures."""
    if not text or not text.strip():
        return False, "empty output"
    if "\ufffd" in text and text.count("\ufffd") > 5:
        return False, "excessive replacement characters"
    if len(text) >= 80:
        # Check extreme single-char repetition (e.g. '!!!!!!' or '的'*60)
        for ch in set(text[:200]):
            if text.count(ch) / len(text) > 0.75 and ch not in (' ', '\n', '"', '{', '}'):
                return False, f"degenerate character repetition: {repr(ch)}"
    return True, None
