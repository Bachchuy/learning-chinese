"""Dual ASR engine wrappers and mock ASR for local tests."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class AsrSegment:
    start: float
    end: float
    text: str


@dataclass(frozen=True)
class AsrResult:
    engine_name: str
    engine_version: str
    model_id: str
    duration: float
    segments: list[AsrSegment]


def create_asr_engine(model_cfg: dict[str, Any], backend_override: str | None = None):
    backend = backend_override or model_cfg.get("backend")
    if backend == "mock":
        return MockAsrEngine(model_cfg)
    if backend == "faster_whisper":
        from .whisper_asr import WhisperAsrEngine

        return WhisperAsrEngine(model_cfg)
    if backend == "funasr":
        from .paraformer_asr import ParaformerAsrEngine

        return ParaformerAsrEngine(model_cfg)
    raise ValueError(f"Unsupported ASR backend: {backend}")


class MockAsrEngine:
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        self.model_cfg = model_cfg
        self.key = model_cfg.get("key", "mock_asr")
        self.model_id = model_cfg.get("model_id", "mock")

    def transcribe(self, audio_path: Path, expected_duration: float | None = None) -> AsrResult:
        dur = float(expected_duration or 12.0)
        segs = [
            AsrSegment(start=1.0, end=3.2, text="第七课 你吃什么"),
            AsrSegment(start=7.0, end=9.5, text="中午你去哪儿吃饭"),
        ]
        return AsrResult(
            engine_name=self.key,
            engine_version="mock-1",
            model_id=self.model_id,
            duration=dur,
            segments=segs,
        )

    def close(self) -> None:
        return None
