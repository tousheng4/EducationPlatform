# -*- coding: utf-8 -*-
"""
Document text extraction service.
Supports: PDF (with page tracking), DOCX, PPTX, TXT, Markdown.

Returns ParseResult with raw text and optional page-tagged segments.
All text is UTF-8. Chinese content is preserved as-is.
"""

import os
from typing import Optional, List, Tuple
from dataclasses import dataclass, field
from loguru import logger


@dataclass
class PageSegment:
    """Text from a single page / slide (for page-aware chunking)."""
    page_no: int
    text: str


@dataclass
class ParseResult:
    """Result of document text extraction."""
    raw_text: str                              # Full concatenated text
    page_segments: List[PageSegment] = field(default_factory=list)  # Per-page (PDF/PPTX)
    error: Optional[str] = None


def parse_document(file_path: str, file_type: str) -> ParseResult:
    """
    Extract text from a document file.
    Returns ParseResult; on failure sets error field instead of raising.
    """
    if not os.path.exists(file_path):
        msg = f"file_not_found: {file_path}"
        logger.error(msg)
        return ParseResult(raw_text="", error=msg)

    ext = file_type.lower().lstrip(".")
    try:
        if ext == "pdf":
            return _parse_pdf(file_path)
        elif ext == "docx":
            return _parse_docx(file_path)
        elif ext == "pptx":
            return _parse_pptx(file_path)
        elif ext in ("txt", "md"):
            return _parse_text_file(file_path)
        else:
            msg = f"unsupported_file_type: {ext}"
            logger.warning(msg)
            return ParseResult(raw_text="", error=msg)
    except Exception as exc:
        msg = f"parse_exception: {exc}"
        logger.error("Document parsing failed: file={}, type={}, error={}", file_path, ext, exc)
        return ParseResult(raw_text="", error=msg)


# ── Private parsers ────────────────────────────────────────────────────────────

def _parse_pdf(file_path: str) -> ParseResult:
    import PyPDF2
    segments: List[PageSegment] = []
    with open(file_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page_no, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            text = text.strip()
            if text:
                segments.append(PageSegment(page_no=page_no, text=text))

    if not segments:
        return ParseResult(raw_text="", error="empty_content")

    raw_text = "\n\n".join(s.text for s in segments)
    return ParseResult(raw_text=raw_text, page_segments=segments)


def _parse_docx(file_path: str) -> ParseResult:
    from docx import Document
    doc = Document(file_path)
    paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    if not paragraphs:
        return ParseResult(raw_text="", error="empty_content")
    raw_text = "\n".join(paragraphs)
    return ParseResult(raw_text=raw_text)


def _parse_pptx(file_path: str) -> ParseResult:
    from pptx import Presentation
    prs = Presentation(file_path)
    segments: List[PageSegment] = []
    for slide_no, slide in enumerate(prs.slides, start=1):
        texts = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                texts.append(shape.text.strip())
        if texts:
            segments.append(PageSegment(page_no=slide_no, text="\n".join(texts)))

    if not segments:
        return ParseResult(raw_text="", error="empty_content")

    raw_text = "\n\n".join(s.text for s in segments)
    return ParseResult(raw_text=raw_text, page_segments=segments)


def _parse_text_file(file_path: str) -> ParseResult:
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    if not content.strip():
        return ParseResult(raw_text="", error="empty_content")
    return ParseResult(raw_text=content)
