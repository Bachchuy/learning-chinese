"""faster-whisper primary ASR engine (no initial_prompt)."""

from __future__ import annotations

import gc
import subprocess
from pathlib import Path
from typing import Any

from . import AsrResult, AsrSegment


def decode_audio_16k_mono(audio_path: Path) -> Any:
    """Decode audio via ffmpeg to float32 16kHz mono PCM, avoiding PyAV metadata_errors."""
    import numpy as np

    cmd = [
        "ffmpeg",
        "-nostdin",
        "-threads",
        "0",
        "-i",
        str(audio_path),
        "-f",
        "f32le",
        "-acodec",
        "pcm_f32le",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-",
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, check=False)
        if proc.returncode == 0 and proc.stdout:
            return np.frombuffer(proc.stdout, dtype=np.float32).copy()
    except OSError:
        pass

    # Fallback to faster_whisper's decoder, or raw path if unavailable.
    try:
        from faster_whisper.audio import decode_audio

        return decode_audio(str(audio_path), sampling_rate=16000)
    except Exception:
        return str(audio_path)


class WhisperAsrEngine:
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        import faster_whisper
        from faster_whisper import WhisperModel

        self.model_cfg = model_cfg
        self.key = model_cfg.get("key", "whisper_large_v3")
        self.model_id = model_cfg.get("model_id", "large-v3")
        self.version = getattr(faster_whisper, "__version__", "unknown")
        compute_type = model_cfg.get("dtype", "float16")
        self.options = dict(model_cfg.get("options") or {})
        self.model = WhisperModel(self.model_id, device="cuda", compute_type=compute_type)

    def transcribe(self, audio_path: Path, expected_duration: float | None = None) -> AsrResult:
        # Independence rule: never pass initial_prompt.
        audio_input = decode_audio_16k_mono(audio_path)
        segments_iter, info = self.model.transcribe(
            audio_input,
            language=self.options.get("language", "zh"),
            word_timestamps=bool(self.options.get("word_timestamps", True)),
            vad_filter=bool(self.options.get("vad_filter", True)),
            condition_on_previous_text=bool(self.options.get("condition_on_previous_text", False)),
            beam_size=int(self.options.get("beam_size", 5)),
        )
        segs: list[AsrSegment] = []
        for s in segments_iter:
            start = max(0.0, float(s.start))
            end = max(start, float(s.end))
            segs.append(AsrSegment(start=round(start, 3), end=round(end, 3), text=(s.text or "").strip()))

        duration = float(getattr(info, "duration", 0.0) or expected_duration or 0.0)
        return AsrResult(
            engine_name="faster-whisper",
            engine_version=self.version,
            model_id=self.model_id,
            duration=duration,
            segments=segs,
        )

    def close(self) -> None:
        try:
            del self.model
        except Exception:
            pass
        gc.collect()
        try:
            import torch

            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass
