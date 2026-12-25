"""Cross-check Phase A catalog items against an independent Reader B verbatim transcription."""

from __future__ import annotations

import difflib
import re
import unicodedata
from pathlib import Path
from typing import Any

from .readers.base import BaseReader

_PROMPT_PATH = Path(__file__).resolve().parent / "prompts" / "page_transcribe.md"

# Strip ASCII and full-width CJK punctuation plus whitespace.
_PUNCT_RE = re.compile(
    r"[\s\.,!?;:\"'`~\-\(\)\[\]\{\}<>/\\|@#$%^&*_+=…"
    r"，。！？；：、“”‘’（）【】《》〈〉—·、．]+"
)


def normalize_hanzi(text: str | None) -> str:
    if not text:
        return ""
    s = unicodedata.normalize("NFC", text)
    return _PUNCT_RE.sub("", s)


def fuzzy_substring_ratio(needle: str, haystack: str) -> float:
    """Return best difflib similarity ratio of needle against windows of haystack."""
    n = normalize_hanzi(needle)
    h = normalize_hanzi(haystack)
    if not n or not h:
        return 0.0
    if n in h:
        return 1.0

    # Also check raw lines in haystack before flattening.
    best = 0.0
    for line in haystack.splitlines():
        nl = normalize_hanzi(line)
        if not nl:
            continue
        if n in nl:
            return 1.0
        r = difflib.SequenceMatcher(None, n, nl).ratio()
        if r > best:
            best = r

    L = len(n)
    if len(h) <= L + 2:
        return max(best, difflib.SequenceMatcher(None, n, h).ratio())

    for win_len in sorted({max(1, L - 1), L, L + 1}):
        if win_len > len(h):
            continue
        for start in range(0, len(h) - win_len + 1):
            sub = h[start : start + win_len]
            r = difflib.SequenceMatcher(None, n, sub).ratio()
            if r > best:
                best = r
                if best >= 0.99:
                    return best
    return best


def transcribe_pages(
    page_images: list[bytes],
    reader_b: BaseReader,
) -> dict[int, str]:
    prompt = _PROMPT_PATH.read_text(encoding="utf-8")
    out: dict[int, str] = {}
    for page_idx, img in enumerate(page_images, start=1):
        try:
            out[page_idx] = reader_b.transcribe([img], prompt=prompt, temperature=0.0)
        except Exception as exc:
            out[page_idx] = f"[TRANSCRIBE_ERROR: {type(exc).__name__}: {exc}]"
    return out


def apply_crosscheck(
    catalog: dict[str, Any],
    page_transcriptions: dict[int, str],
    fuzzy_threshold: float = 0.85,
    reader_key: str = "crosscheck",
) -> dict[str, int]:
    """Compare catalog item hanzi against Reader B transcriptions. Mutates notes & certainty."""
    agreed = 0
    absent = 0
    skipped = 0

    for sec in catalog.get("sections") or []:
        for item in sec.get("items") or []:
            hanzi = item.get("hanzi")
            norm = normalize_hanzi(hanzi)
            if not norm:
                skipped += 1
                continue

            pages = item.get("pdfPages") or []
            combined_text = "\n".join(page_transcriptions.get(int(p), "") for p in pages)
            ratio = fuzzy_substring_ratio(norm, combined_text)
            notes = item.setdefault("notes", [])
            if ratio >= fuzzy_threshold:
                if "crosscheck:agree" not in notes:
                    notes.append("crosscheck:agree")
                agreed += 1
            else:
                if "crosscheck:absent" not in notes:
                    notes.append("crosscheck:absent")
                item["certainty"] = "uncertain"
                absent += 1

    if absent > 0:
        issues = catalog.setdefault("issues", [])
        issues.append(
            f"Crosscheck ({reader_key}): {agreed} agreed, {absent} absent (threshold={fuzzy_threshold})."
        )
    return {"agreed": agreed, "absent": absent, "skipped": skipped}
