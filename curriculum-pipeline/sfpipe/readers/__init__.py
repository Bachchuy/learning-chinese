"""Reader backends and registry loader."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .base import BaseReader


def load_model_registry(registry_path: Path) -> dict[str, dict[str, Any]]:
    data = json.loads(Path(registry_path).read_text(encoding="utf-8"))
    by_key: dict[str, dict[str, Any]] = {}
    for role, entries in data.get("roles", {}).items():
        for entry in entries:
            rec = dict(entry)
            rec["role"] = role
            by_key[rec["key"]] = rec
    return by_key


def create_reader(
    model_cfg: dict[str, Any],
    backend_override: str | None = None,
) -> BaseReader:
    backend = backend_override or model_cfg.get("backend", "vllm")
    if backend == "mock":
        from .mock_backend import MockReader

        return MockReader(model_cfg=model_cfg)
    if backend == "vllm":
        from .vllm_backend import VllmReader

        return VllmReader(model_cfg=model_cfg)
    if backend == "hf":
        from .hf_backend import HfReader

        return HfReader(model_cfg=model_cfg)
    raise ValueError(f"Unsupported reader backend: {backend}")
