"""Transformers fallback VLM reader backend (fp16 on T4)."""

from __future__ import annotations

import gc
import io
import json
from typing import Any

from PIL import Image

from .base import BaseReader, check_text_sanity, extract_json_object


class HfReader(BaseReader):
    def __init__(self, model_cfg: dict[str, Any]) -> None:
        super().__init__(model_cfg)
        import torch
        from transformers import AutoProcessor

        opts = dict(model_cfg.get("options") or {})
        trust_remote = bool(opts.get("trust_remote_code", True))
        dtype_name = model_cfg.get("dtype", "half")
        torch_dtype = torch.float16 if dtype_name in ("half", "float16", "fp16") else torch.bfloat16

        self.max_new_tokens = int(opts.get("max_new_tokens", 4096))
        self.processor = AutoProcessor.from_pretrained(self.model_id, trust_remote_code=trust_remote)

        model_cls = None
        try:
            from transformers import AutoModelForImageTextToText

            model_cls = AutoModelForImageTextToText
        except ImportError:
            from transformers import AutoModelForVision2Seq

            model_cls = AutoModelForVision2Seq

        try:
            self.model = model_cls.from_pretrained(
                self.model_id,
                torch_dtype=torch_dtype,
                device_map="auto",
                trust_remote_code=trust_remote,
            )
        except Exception:
            from transformers import AutoModelForCausalLM

            self.model = AutoModelForCausalLM.from_pretrained(
                self.model_id,
                torch_dtype=torch_dtype,
                device_map="auto",
                trust_remote_code=trust_remote,
            )

        self.model.eval()
        try:
            from huggingface_hub import HfApi

            self.resolved_revision = getattr(HfApi().model_info(self.model_id), "sha", None)
        except Exception:
            self.resolved_revision = None

    def _run(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float,
    ) -> str:
        import torch

        pil_images = [Image.open(io.BytesIO(b)).convert("RGB") for b in images]
        content: list[dict[str, Any]] = [{"type": "image", "image": img} for img in pil_images]
        content.append({"type": "text", "text": prompt})
        messages = [{"role": "user", "content": content}]

        if hasattr(self.processor, "apply_chat_template"):
            text = self.processor.apply_chat_template(
                messages, tokenize=False, add_generation_prompt=True
            )
        else:
            text = prompt

        inputs = self.processor(
            text=[text],
            images=pil_images,
            padding=True,
            return_tensors="pt",
        )
        device = next(self.model.parameters()).device
        inputs = {k: v.to(device) if hasattr(v, "to") else v for k, v in inputs.items()}

        gen_kwargs: dict[str, Any] = {
            "max_new_tokens": self.max_new_tokens,
            "do_sample": temperature > 0.0,
        }
        if temperature > 0.0:
            gen_kwargs["temperature"] = float(temperature)

        with torch.inference_mode():
            out_ids = self.model.generate(**inputs, **gen_kwargs)

        prompt_len = inputs["input_ids"].shape[1] if "input_ids" in inputs else 0
        trimmed = out_ids[:, prompt_len:]
        decoded = self.processor.batch_decode(
            trimmed, skip_special_tokens=True, clean_up_tokenization_spaces=False
        )[0]
        ok, reason = check_text_sanity(decoded)
        if not ok:
            raise RuntimeError(f"Sanity check failed ({self.model_key}): {reason}")
        return decoded

    def generate_json(
        self,
        images: list[bytes],
        prompt: str,
        json_schema: dict[str, Any],
        temperature: float = 0.0,
    ) -> dict[str, Any]:
        schema_prompt = (
            f"{prompt}\n\nJSON Schema (strictly adhere):\n"
            f"{json.dumps(json_schema, ensure_ascii=False)}"
        )
        raw = self._run(images, schema_prompt, temperature=temperature)
        return extract_json_object(raw)

    def transcribe(
        self,
        images: list[bytes],
        prompt: str,
        temperature: float = 0.0,
    ) -> str:
        return self._run(images, prompt, temperature=temperature)

    def close(self) -> None:
        try:
            del self.model
            del self.processor
        except Exception:
            pass
        gc.collect()
        try:
            import torch

            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass
