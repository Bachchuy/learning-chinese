"""Render PDF pages to PNG bytes using PyMuPDF. Never touches text layer."""

from __future__ import annotations

import math
from pathlib import Path

try:
    import pymupdf
except ImportError:  # pragma: no cover
    import fitz as pymupdf


def render_pdf_pages(
    pdf_path: Path,
    dpi: int = 200,
    max_pixels: int | None = 12845056,
) -> list[bytes]:
    """Render every page of pdf_path as PNG bytes in 1..N order."""
    doc = pymupdf.open(str(pdf_path))
    pages: list[bytes] = []
    try:
        base_scale = dpi / 72.0
        for page in doc:
            rect = page.rect
            scale = base_scale
            if max_pixels is not None and max_pixels > 0:
                est_pixels = (rect.width * scale) * (rect.height * scale)
                if est_pixels > max_pixels:
                    scale *= math.sqrt(max_pixels / est_pixels)
            mat = pymupdf.Matrix(scale, scale)
            pix = page.get_pixmap(matrix=mat, alpha=False)
            pages.append(pix.tobytes("png"))
    finally:
        doc.close()
    return pages
