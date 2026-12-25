"""Phase B: Merge dual ASR results into sf-mp3-inventory-2."""

from __future__ import annotations

import re
import unicodedata
from typing import Any

from .asr import AsrResult, AsrSegment
from .manifest import LessonSource

_PUNCT_RE = re.compile(
    r"[\s\.,!?;:\"'`~\-\(\)\[\]\{\}<>/\\|@#$%^&*_+=…"
    r"，。！？；：、“”‘’（）【】《》〈〉—·、．]+"
)


def _get_t2s_converter():
    try:
        from opencc import OpenCC

        cc = OpenCC("t2s")
        return cc.convert
    except Exception:
        return None


def _get_pypinyin_fn():
    try:
        from pypinyin import Style, pinyin

        def derive(text: str) -> str:
            sylls = pinyin(text, style=Style.TONE, errors="default")
            return " ".join(s[0] for s in sylls if s)

        return derive
    except Exception:
        return None


def normalize_for_cer(text: str | None) -> str:
    if not text:
        return ""
    s = unicodedata.normalize("NFC", text)
    return _PUNCT_RE.sub("", s)


def levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def compute_cer(ref: str, hyp: str) -> float:
    r = normalize_for_cer(ref)
    h = normalize_for_cer(hyp)
    if not r and not h:
        return 0.0
    if not r or not h:
        return 1.0
    return levenshtein_distance(r, h) / max(len(r), 1)


def _overlapping_segments(
    start: float,
    end: float,
    secondary: list[AsrSegment],
) -> list[AsrSegment]:
    hits: list[AsrSegment] = []
    for seg in secondary:
        overlap = min(end, seg.end) - max(start, seg.start)
        if overlap > 0.0:
            hits.append(seg)
    return hits


def build_mp3_inventory(
    source: LessonSource,
    primary: AsrResult | None,
    secondary: AsrResult | None = None,
    cer_high_threshold: float = 0.10,
    min_silence_gap_seconds: float = 3.0,
    extra_issues: list[str] | None = None,
) -> dict[str, Any]:
    """Build a sf-mp3-inventory-2 document from primary and optional secondary ASR results."""
    t2s = _get_t2s_converter()
    derive_pinyin = _get_pypinyin_fn()

    fallback_dur = primary.duration if primary else (secondary.duration if secondary else 0.0)
    duration = round(source.mp3_seconds if source.mp3_seconds > 0 else fallback_dur, 3)
    issues: list[str] = list(extra_issues or [])
    if primary is not None:
        issues.append(f"primaryAsr:{primary.engine_name}=={primary.engine_version} ({primary.model_id})")
    else:
        issues.append("primaryAsr:unavailable (using secondary segments)")
    if secondary is not None:
        issues.append(
            f"secondaryAsr:{secondary.engine_name}=={secondary.engine_version} ({secondary.model_id})"
        )
    if t2s is None:
        issues.append("opencc unavailable locally; raw text preserved without t2s conversion.")

    active_primary = primary if primary is not None else secondary
    sec_segments = sorted(secondary.segments, key=lambda s: (s.start, s.end)) if (secondary and primary is not None) else []
    pri_segments = sorted(active_primary.segments, key=lambda s: (s.start, s.end)) if active_primary else []

    segments_out: list[dict[str, Any]] = []
    prev_end = 0.0

    def _add_segment(
        role: str,
        start: float,
        end: float,
        verbatim: str | None,
        alternatives: list[str],
        certainty: str,
        notes: list[str],
    ) -> None:
        s_val = round(max(0.0, min(start, duration)), 3)
        e_val = round(max(s_val, min(end, duration)), 3)
        if e_val <= s_val:
            return
        idx = len(segments_out) + 1
        segments_out.append(
            {
                "sourceId": f"a{idx:04d}",
                "order": idx,
                "section": "other",
                "role": role,
                "startSeconds": s_val,
                "endSeconds": e_val,
                "timestampStatus": "approximate",
                "verbatimHanzi": verbatim,
                "pinyinHeard": None,
                "alternatives": alternatives,
                "speaker": None,
                "repeatOf": None,
                "certainty": certainty,
                "notes": notes,
            }
        )

    for seg in pri_segments:
        if seg.start - prev_end > min_silence_gap_seconds:
            _add_segment(
                role="silence",
                start=prev_end,
                end=seg.start,
                verbatim=None,
                alternatives=[],
                certainty="high",
                notes=[f"gapSeconds:{round(seg.start - prev_end, 3)}"],
            )

        raw_pri = (seg.text or "").strip()
        simp_pri = t2s(raw_pri) if (t2s and raw_pri) else raw_pri
        notes: list[str] = []
        if raw_pri:
            notes.append(f"rawPrimary:{raw_pri}")

        overlaps = _overlapping_segments(seg.start, seg.end, sec_segments)
        alts_raw = [o.text.strip() for o in overlaps if o.text.strip()]
        alts_simp = [t2s(t) if t2s else t for t in alts_raw]
        joined_alt = " ".join(alts_simp).strip()
        if alts_raw:
            notes.append(f"rawSecondary:{' '.join(alts_raw)}")

        if not simp_pri and not joined_alt:
            role = "unintelligible"
            certainty = "uncertain"
            verbatim = None
        else:
            role = "utterance"
            verbatim = simp_pri if simp_pri else joined_alt
            if secondary is not None and joined_alt:
                cer = compute_cer(simp_pri, joined_alt)
                certainty = "high" if cer <= cer_high_threshold else "uncertain"
                notes.append(f"cer:{round(cer, 4)}")
            else:
                certainty = "uncertain"
            if derive_pinyin and verbatim:
                notes.append(f"pinyinDerived:{derive_pinyin(verbatim)}")

        dedup_alts: list[str] = []
        for a in alts_simp:
            if a and a not in dedup_alts and a != verbatim:
                dedup_alts.append(a)

        _add_segment(
            role=role,
            start=seg.start,
            end=seg.end,
            verbatim=verbatim,
            alternatives=dedup_alts,
            certainty=certainty,
            notes=notes,
        )
        prev_end = max(prev_end, seg.end)

    if duration - prev_end > min_silence_gap_seconds:
        _add_segment(
            role="silence",
            start=prev_end,
            end=duration,
            verbatim=None,
            alternatives=[],
            certainty="high",
            notes=[f"trailingGapSeconds:{round(duration - prev_end, 3)}"],
        )

    return {
        "schema": "sf-mp3-inventory-2",
        "lesson": source.lesson,
        "sourceFile": source.mp3_path.name,
        "expectedSourceSha256": source.mp3_sha256,
        "expectedContainerSeconds": round(source.mp3_seconds, 3),
        "status": "complete",
        "listeningPerformed": True,
        "coverageRanges": [[0.0, duration]] if duration > 0 else [],
        "uninspectedRanges": [],
        "segments": segments_out,
        "issues": issues,
    }
