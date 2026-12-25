"""FunASR Paraformer-zh secondary ASR engine with VAD + punctuation timestamps."""

from __future__ import annotations

import gc
from pathlib import Path
from typing import Any

from . import AsrResult, AsrSegment


class ParaformerAsrEngine:
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        import funasr
        from funasr import AutoModel

        self.model_cfg = model_cfg
        self.key = model_cfg.get("key", "paraformer_zh")
        self.model_id = model_cfg.get("model_id", "paraformer-zh")
        self.version = getattr(funasr, "__version__", "unknown")
        opts = dict(model_cfg.get("options") or {})

        self.model = AutoModel(
            model=self.model_id,
            vad_model=opts.get("vad_model", "fsmn-vad"),
            punc_model=opts.get("punc_model", "ct-punc"),
            disable_update=True,
        )

    def transcribe(self, audio_path: Path, expected_duration: float | None = None) -> AsrResult:
        res = self.model.generate(
            input=str(audio_path),
            batch_size_s=300,
            sentence_timestamp=True,
        )
        segs: list[AsrSegment] = []
        if isinstance(res, list) and res:
            item = res[0]
            sent_info = item.get("sentence_info") or []
            if sent_info:
                for s in sent_info:
                    start_ms = float(s.get("start", 0.0))
                    end_ms = float(s.get("end", start_ms))
                    text = str(s.get("text", "")).strip()
                    segs.append(
                        AsrSegment(
                            start=round(max(0.0, start_ms / 1000.0), 3),
                            end=round(max(start_ms / 1000.0, end_ms / 1000.0), 3),
                            text=text,
                        )
                    )
            else:
                text = str(item.get("text", "")).strip()
                timestamps = item.get("timestamp") or []
                if timestamps and isinstance(timestamps[0], (list, tuple)):
                    start_s = float(timestamps[0][0]) / 1000.0
                    end_s = float(timestamps[-1][1]) / 1000.0
                else:
                    start_s = 0.0
                    end_s = float(expected_duration or 0.0)
                if text:
                    segs.append(AsrSegment(start=round(start_s, 3), end=round(end_s, 3), text=text))

        max_end = max((s.end for s in segs), default=0.0)
        duration = float(expected_duration or max_end)
        return AsrResult(
            engine_name="funasr",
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
