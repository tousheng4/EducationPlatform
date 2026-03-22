# -*- coding: utf-8 -*-
"""
Request and response schemas for all internal API endpoints.
Field names match Java DTO field names (camelCase via alias).
"""
from typing import List, Optional
from pydantic import BaseModel, Field


# =====================================================
# Document Processing
# =====================================================

class DocumentProcessRequest(BaseModel):
    documentId: int
    courseId: int
    sectionId: int
    filePath: str
    fileType: str
    title: str


class ChunkDto(BaseModel):
    chunkNo: int
    pageNo: Optional[int] = None
    chunkText: str
    chunkSummary: Optional[str] = None
    vectorRef: Optional[str] = None


class DocumentProcessResponse(BaseModel):
    success: bool
    processingStatus: str  # SUCCESS | FAILED | EMPTY_CONTENT | PARSE_FAILED | EMBEDDING_TIMEOUT
    previewText: Optional[str] = None
    errorReason: Optional[str] = None
    chunks: Optional[List[ChunkDto]] = None


# =====================================================
# Chat / RAG Answer
# =====================================================

class HistoryMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatAnswerRequest(BaseModel):
    courseId: int
    sectionId: Optional[int] = None
    classGroupId: Optional[int] = None
    question: str
    history: Optional[List[HistoryMessage]] = []
    requestId: Optional[str] = None


class CitationDto(BaseModel):
    documentId: int
    chunkId: Optional[int] = None
    documentTitle: Optional[str] = None
    sectionTitle: Optional[str] = None
    pageNo: Optional[int] = None
    chunkNo: Optional[int] = None
    quoteText: str


class ChatAnswerResponse(BaseModel):
    responseStatus: str  # SUCCESS | NO_EVIDENCE | OUT_OF_SCOPE | FAILED
    isOutOfScope: bool = False
    hasSufficientEvidence: bool = False
    answer: str
    modelName: Optional[str] = None
    citations: Optional[List[CitationDto]] = []
    errorReason: Optional[str] = None
