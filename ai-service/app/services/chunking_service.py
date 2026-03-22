# -*- coding: utf-8 -*-
"""
Text chunking service.

Strategy:
- Paragraph-first: split at double-newlines, then single newlines, then sentence boundaries.
- Chinese-aware: uses character count, not word count.
- Page-aware: when PageSegments are available, tracks source page_no per chunk.

Default: chunk_size=500 chars, overlap=50 chars (sufficient for most Chinese educational docs).
"""

from typing import List, Dict, Any, Optional

from loguru import logger

from app.services.parser_service import ParseResult, PageSegment

DEFAULT_CHUNK_SIZE = 500   # characters
DEFAULT_OVERLAP = 50       # characters
SUMMARY_MAX = 120          # characters for chunkSummary


def chunk_document(
    parse_result: ParseResult,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_OVERLAP,
) -> List[Dict[str, Any]]:
    """
    Split a ParseResult into chunk dicts ready for embedding.

    Each dict has:
      chunkNo      int   (1-based)
      chunkText    str
      chunkSummary str   (first 120 chars)
      pageNo       int | None
    """
    if parse_result.page_segments:
        return _chunk_with_pages(parse_result.page_segments, chunk_size, overlap)
    else:
        return _chunk_flat_text(parse_result.raw_text, chunk_size, overlap)


def generate_preview(text: str, max_chars: int = 500) -> str:
    """Short preview extracted from the start of raw text."""
    if not text:
        return ""
    clean = text.strip()
    if len(clean) <= max_chars:
        return clean
    # Try to break at a sentence boundary
    for boundary in ["。\n", "。", "\n\n", "\n"]:
        pos = clean.rfind(boundary, 0, max_chars)
        if pos > max_chars // 2:
            return clean[:pos + len(boundary)].strip() + "..."
    return clean[:max_chars] + "..."


# ── Internal helpers ───────────────────────────────────────────────────────────

def _split_into_paragraphs(text: str) -> List[str]:
    """
    Split text into paragraph-level units.
    Priority: double-newline > single newline > sentence boundary.
    """
    # Normalise Windows line endings
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    paras = [p.strip() for p in text.split("\n\n") if p.strip()]
    return paras


def _make_summary(text: str) -> str:
    s = text.strip()
    if len(s) <= SUMMARY_MAX:
        return s
    return s[:SUMMARY_MAX] + "..."


def _chunk_flat_text(
    text: str,
    chunk_size: int,
    overlap: int,
) -> List[Dict[str, Any]]:
    """
    Chunk plain text without page info.
    Uses paragraph-aware sliding window.
    """
    paragraphs = _split_into_paragraphs(text)
    return _merge_paragraphs(paragraphs, chunk_size, overlap, page_no=None)


def _chunk_with_pages(
    segments: List[PageSegment],
    chunk_size: int,
    overlap: int,
) -> List[Dict[str, Any]]:
    """
    Chunk page-aware segments. Each page is chunked independently so that
    chunk boundaries never cross page boundaries (preserves page_no accuracy).
    """
    all_chunks: List[Dict[str, Any]] = []
    chunk_no = 1
    for seg in segments:
        if not seg.text.strip():
            continue
        paras = _split_into_paragraphs(seg.text)
        page_chunks = _merge_paragraphs(paras, chunk_size, overlap, page_no=seg.page_no)
        for c in page_chunks:
            c["chunkNo"] = chunk_no
            all_chunks.append(c)
            chunk_no += 1
    return all_chunks


def _merge_paragraphs(
    paragraphs: List[str],
    chunk_size: int,
    overlap: int,
    page_no: Optional[int],
) -> List[Dict[str, Any]]:
    """
    Merge short paragraphs into chunks ≤ chunk_size, with overlap.
    Long paragraphs are split by sentence boundaries.
    """
    chunks: List[Dict[str, Any]] = []
    chunk_no = 1
    buffer = ""

    def flush(text: str) -> None:
        nonlocal chunk_no
        text = text.strip()
        if text:
            chunks.append({
                "chunkNo": chunk_no,
                "chunkText": text,
                "chunkSummary": _make_summary(text),
                "pageNo": page_no,
            })
            chunk_no += 1

    for para in paragraphs:
        # If para alone exceeds chunk_size, split it further
        if len(para) > chunk_size:
            if buffer:
                flush(buffer)
                buffer = ""
            for sub in _hard_split(para, chunk_size, overlap):
                flush(sub)
        elif len(buffer) + len(para) + 1 <= chunk_size:
            buffer = (buffer + "\n" + para).strip() if buffer else para
        else:
            # Current buffer is full — emit, then start new buffer with overlap
            flush(buffer)
            # Overlap: keep last `overlap` chars of previous buffer
            tail = buffer[-overlap:] if len(buffer) > overlap else buffer
            buffer = (tail + "\n" + para).strip()

    if buffer:
        flush(buffer)

    return chunks


def _hard_split(text: str, chunk_size: int, overlap: int) -> List[str]:
    """
    Character-level hard split for oversized paragraphs.
    Tries to break at Chinese sentence endings (。！？) first.
    """
    results = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        if end < len(text):
            # Try sentence boundary
            for boundary in ["。", "！", "？", ".", "!", "?", "\n"]:
                pos = text.rfind(boundary, start, end)
                if pos > start + chunk_size // 2:
                    end = pos + len(boundary)
                    break
        segment = text[start:end].strip()
        if segment:
            results.append(segment)
        start = end - overlap if end < len(text) else len(text)
    return results
