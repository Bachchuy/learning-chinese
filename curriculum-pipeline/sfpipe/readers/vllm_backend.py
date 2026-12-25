"""vLLM offline multimodal reader backend with structured JSON output."""

from __future__ import annotations

import gc
import io
import json
from typing import Any

from PIL import Image

from .base import BaseReader, check_text_sanity, extract_json_object


def _resolve_hf_revision(model_id: str) -> str | None:
    try:
        from huggingface_hub import HfApi

        info = HfApi().model_info(model_id)
        return getattr(info, "sha", None)
    except Exception:
        return None


class VllmReader(BaseReader):
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        super().__init__(model_cfg)
        from transformers import AutoProcessor
        from vllm import LLM

        opts = dict(model_cfg.get("options") or {})
        dtype = model_cfg.get("dtype", "half")
        llm_kwargs: dict[str, Any] = {
            "model": self.model_id,
            "dtype": dtype,
            "max_model_len": int(opts.get("max_model_len", 8192)),
            "max_num_seqs": int(opts.get("max_num_seqs", 2)),
            "gpu_memory_utilization": float(opts.get("gpu_memory_utilization", 0.88)),
            "limit_mm_per_prompt": opts.get("limit_mm_per_prompt", {"image": 1}),
            "trust_remote_code": bool(opts.get("trust_remote_code", True)),
        }
        if opts.get("quantization"):
            llm_kwargs["quantization"] = opts["quantization"]
        if opts.get("tensor_parallel_size"):
            import torch

            req_tp = int(opts["tensor_parallel_size"])
            avail_gpus = torch.cuda.device_count() if torch.cuda.is_available() else 1
            llm_kwargs["tensor_parallel_size"] = max(1, min(req_tp, avail_gpus or 1))

        self.max_new_tokens = int(opts.get("max_new_tokens", 4096))
        self.processor = AutoProcessor.from_pretrained(
            self.model_id,
            trust_remote_code=bool(opts.get("trust_remote_code", True)),
        )
        self.llm = LLM(**llm_kwargs)
        self.resolved_revision = _resolve_hf_revision(self.model_id)

    def _build_prompt(self, prompt: str, num_images: int) -> str:
        content: list[dict[str, Any]] = [{"type": "image"} for _ in range(num_images)]
        content.append({"type": "text", "text": prompt})
        messages = [{"role": "user", "content": content}]
        return self.processor.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
        )

    def _sampling_params(
        self,
        temperature: float,
        json_schema: dict[str, Any] | None = None,
    ) -> Any:
        from vllm import SamplingParams
        import vllm.sampling_params as sp_mod

        kwargs: dict[str, Any] = {
            "temperature": float(temperature),
            "max_tokens": self.max_new_tokens,
        }
        if json_schema is not None:
            if hasattr(sp_mod, "GuidedDecodingParams"):
                kwargs["guided_decoding"] = sp_mod.GuidedDecodingParams(
                    json=json.dumps(json_schema, ensure_ascii=False)
                )
            elif hasattr(sp_mod, "StructuredOutputsParams"):
                kwargs["structured_outputs"] = sp_mod.StructuredOutputsParams(
                    json=json.dumps(json_schema, ensure_ascii=False)
                )
        return SamplingParams(**kwargs)

    def _run(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float,
        json_schema: dict[str, Any] | None = None,
    ) -> str:
        pil_images = [Image.open(io.BytesIO(b)).convert("RGB") for b in images]
        formatted = self._build_prompt(prompt, len(pil_images))
        mm_data: dict[str, Any] = {
            "image": pil_images[0] if len(pil_images) == 1 else pil_images
        }
        sampling = self._sampling_params(temperature, json_schema=json_schema)
        outputs = self.llm.generate(
            [{"prompt": formatted, "multi_modal_data": mm_data}],
            sampling_params=sampling,
            use_tqdm=False,
        )
        raw = outputs[0].outputs[0].text
        ok, reason = check_text_sanity(raw)
        if not ok:
            raise RuntimeError(f"Sanity check failed ({self.model_key}): {reason}")
        return raw

    def generate_json(
        self,
        images: list[bytes],
        prompt: str,
        json_schema: dict[str, Any],
        temperature: float = 0.0,
    ) -> dict[str, Any]:
        raw = self._run(images, prompt, temperature=temperature, json_schema=json_schema)
        return extract_json_object(raw)

    def transcribe(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float = 0.0,
    ) -> str:
        return self._run(images, prompt, temperature=temperature, json_schema=None)

    def close(self) -> None:
        try:
            del self.llm
            del self.processor
        except Exception:
            pass
        try:
            from vllm.distributed.parallel_state import (
                destroy_distributed_environment,
                destroy_model_parallel,
            )

            destroy_model_parallel()
            destroy_distributed_environment()
        except Exception:
            pass
        gc.collect()
        try:
            import torch

            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass
