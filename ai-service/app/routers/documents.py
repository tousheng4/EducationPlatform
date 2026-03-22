# -*- coding: utf-8 -*-
"""
Document processing router.
POST /internal/rag/documents/process
Called by Java backend after review approval.
"""
from fastapi import APIRouter, Header, HTTPException
from loguru import logger

from app.core.config import settings
from app.models.schemas import DocumentProcessRequest, DocumentProcessResponse, ChunkDto
from app.services import parser_service, chunking_service, embedding_service

router = APIRouter()


@router.post("/internal/rag/documents/process", response_model=DocumentProcessResponse)
async def process_document(
    request: DocumentProcessRequest,
    x_internal_key: str = Header(alias="X-Internal-Key", default="")
):
    # Internal key authentication
    if x_internal_key != settings.internal_api_key:
        raise HTTPException(status_code=401, detail="Unauthorized")

    doc_id = request.documentId
    logger.info(f"Document processing started: documentId={doc_id}, type={request.fileType}")

    # Step 1: Extract text
    text = parser_service.extract_text(request.filePath, request.fileType)
    if not text:
        logger.warning(f"Document text extraction returned empty: documentId={doc_id}")
        return DocumentProcessResponse(
            success=False,
            processingStatus="EMPTY_CONTENT",
            errorReason="empty_content"
        )

    # Step 2: Chunk text
    raw_chunks = chunking_service.chunk_text(text)
    if not raw_chunks:
        return DocumentProcessResponse(
            success=False,
            processingStatus="EMPTY_CONTENT",
            errorReason="empty_content_after_chunking"
        )

    # Step 3: Build/update vector index
    try:
        vector_refs = embedding_service.build_or_update_index(request.courseId, raw_chunks)
    except Exception as e:
        logger.error(f"Embedding failed: documentId={doc_id}, error={e}")
        return DocumentProcessResponse(
            success=False,
            processingStatus="FAILED",
            errorReason="embedding_timeout"
        )

    # Step 4: Compose response
    preview = chunking_service.generate_preview(text)
    chunks = []
    for i, chunk in enumerate(raw_chunks):
        chunks.append(ChunkDto(
            chunkNo=chunk["chunkNo"],
            pageNo=chunk.get("pageNo"),
            chunkText=chunk["chunkText"],
            chunkSummary=chunk.get("chunkSummary"),
            vectorRef=vector_refs[i] if i < len(vector_refs) else None
        ))

    logger.info(f"Document processing succeeded: documentId={doc_id}, chunks={len(chunks)}")
    return DocumentProcessResponse(
        success=True,
        processingStatus="SUCCESS",
        previewText=preview,
        chunks=chunks
    )
