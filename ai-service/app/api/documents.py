# -*- coding: utf-8 -*-
"""
POST /internal/rag/documents/process

Synchronous document processing pipeline:
  parse → chunk → embed → index → return chunks to Java

Java's DocumentProcessingOrchestrator is @Async so it calls this endpoint
in a background thread — we can block here without impacting the Java HTTP server.

Java expects a synchronous response containing:
  success, processingStatus, previewText, chunks[], errorCode, errorMessage, traceId

processingStatus values: SUCCESS | FAILED | EMPTY_CONTENT | PARSE_FAILED | EMBEDDING_TIMEOUT
"""

import uuid
from fastapi import APIRouter, Header, HTTPException
from loguru import logger

from app.core.config import settings
from app.models.request_models import DocumentProcessRequest
from app.models.response_models import DocumentProcessResponse, ChunkDto
from app.services.parser_service import parse_document
from app.services.chunking_service import chunk_document, generate_preview
from app.services.embedding_service import index_chunks

router = APIRouter()


def _verify_key(key: str) -> None:
    if key != settings.internal_api_key:
        raise HTTPException(status_code=401, detail="Invalid internal API key")


@router.post(
    "/internal/rag/documents/process",
    response_model=DocumentProcessResponse,
    summary="Parse, chunk, embed and index a document for RAG",
)
def process_document(
    req: DocumentProcessRequest,
    x_internal_key: str = Header(..., alias="X-Internal-Key"),
) -> DocumentProcessResponse:
    """
    Synchronous RAG document processing pipeline.

    Steps:
    1. Validate internal key
    2. Parse document text (PDF/DOCX/PPTX/TXT/MD)
    3. Chunk text with overlap
    4. Embed chunks and update FAISS index (delete old → insert new)
    5. Return success=True with chunk list and previewText

    On any failure, returns success=False with a machine-readable errorCode.
    """
    _verify_key(x_internal_key)
    trace_id = str(uuid.uuid4())

    logger.info(
        "Document process start: requestId={} documentId={} courseId={} file={}",
        req.request_id, req.document_id, req.course_id, req.file_name,
    )

    # ── 1. Parse ────────────────────────────────────────────────────────────
    parse_result = parse_document(req.file_path, req.file_type)

    # parser_service returns: "file_not_found: <path>"
    if parse_result.error and parse_result.error.startswith("file_not_found"):
        logger.error("File not found: {}", req.file_path)
        return DocumentProcessResponse(
            success=False,
            processingStatus="FAILED",
            errorCode="parse_failed",
            errorMessage=parse_result.error,
            traceId=trace_id,
        )

    if parse_result.error and parse_result.error.startswith("parse_exception"):
        return DocumentProcessResponse(
            success=False,
            processingStatus="PARSE_FAILED",
            errorCode="parse_failed",
            errorMessage=parse_result.error,
            traceId=trace_id,
        )

    if parse_result.error and parse_result.error.startswith("unsupported_file_type"):
        return DocumentProcessResponse(
            success=False,
            processingStatus="PARSE_FAILED",
            errorCode="unsupported_file_type",
            errorMessage=f"Unsupported file type: {req.file_type}",
            traceId=trace_id,
        )

    if parse_result.error == "empty_content" or not parse_result.raw_text.strip():
        logger.warning("Empty document: documentId={}", req.document_id)
        return DocumentProcessResponse(
            success=False,
            processingStatus="EMPTY_CONTENT",
            errorCode="empty_content",
            errorMessage="Document produced no extractable text.",
            traceId=trace_id,
        )

    # ── 2. Preview ──────────────────────────────────────────────────────────
    preview_text = generate_preview(parse_result.raw_text, max_chars=500)

    # ── 3. Chunk ────────────────────────────────────────────────────────────
    chunk_size = int(settings.default_chunk_size)
    chunk_overlap = int(settings.default_chunk_overlap)
    raw_chunks = chunk_document(parse_result, chunk_size=chunk_size, overlap=chunk_overlap)

    if not raw_chunks:
        return DocumentProcessResponse(
            success=False,
            processingStatus="EMPTY_CONTENT",
            errorCode="empty_content",
            errorMessage="Chunking produced zero chunks.",
            traceId=trace_id,
        )

    logger.info(
        "Chunked: documentId={} chunks={} chunk_size={} overlap={}",
        req.document_id, len(raw_chunks), chunk_size, chunk_overlap,
    )

    # ── 4. Embed & Index ────────────────────────────────────────────────────
    try:
        vector_refs = index_chunks(
            course_id=req.course_id,
            document_id=req.document_id,
            version_no=req.version_no or "1.0",
            document_title=req.title,
            section_id=req.section_id,
            chunks=raw_chunks,
        )
    except RuntimeError as exc:
        if "embedding_batch_failed" in str(exc):
            return DocumentProcessResponse(
                success=False,
                processingStatus="EMBEDDING_TIMEOUT",
                errorCode="embedding_timeout",
                errorMessage="Embedding batch failed — check model/API availability.",
                traceId=trace_id,
            )
        raise
    except Exception as exc:
        logger.error("Indexing error: documentId={} error={}", req.document_id, exc)
        return DocumentProcessResponse(
            success=False,
            processingStatus="FAILED",
            errorCode="indexing_failed",
            errorMessage=str(exc),
            traceId=trace_id,
        )

    # ── 5. Build response chunk list ────────────────────────────────────────
    chunk_dtos = [
        ChunkDto(
            chunkNo=c["chunkNo"],
            pageNo=c.get("pageNo"),
            chunkText=c["chunkText"],
            chunkSummary=c.get("chunkSummary", ""),
            vectorRef=vector_refs[i],
        )
        for i, c in enumerate(raw_chunks)
    ]

    logger.info(
        "Document process SUCCESS: documentId={} chunks={} traceId={}",
        req.document_id, len(chunk_dtos), trace_id,
    )

    return DocumentProcessResponse(
        success=True,
        processingStatus="SUCCESS",
        previewText=preview_text,
        traceId=trace_id,
        chunks=chunk_dtos,
    )
