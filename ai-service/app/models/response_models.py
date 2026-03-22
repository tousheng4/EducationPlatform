# -*- coding: utf-8 -*-
"""
Pydantic response models for the AI service API.
Field names MUST match what Java's Jackson deserialiser expects.

Java source: integration.ai.dto.DocumentProcessResponse
Java source: integration.ai.dto.ChatAnswerResponse

Jackson reads fields by name. For boolean fields in Java named isXxx,
Jackson setter is setXxx so we use alias="isXxx" to emit the right JSON key.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


# ──────────────────────────────────────────────────────────────
# Document Processing Response
# ──────────────────────────────────────────────────────────────

class ChunkDto(BaseModel):
    """
    One knowledge chunk returned synchronously to Java for DB persistence.
    Java DTO: DocumentProcessResponse.ChunkDto
    """
    chunkNo: int
    pageNo: Optional[int] = None
    chunkText: str
    chunkSummary: Optional[str] = None
    vectorRef: str

    model_config = {"populate_by_name": True}


class DocumentProcessResponse(BaseModel):
    """
    Synchronous response to Java for a document processing request.
    Java DTO: DocumentProcessResponse.java

    processingStatus values: SUCCESS | FAILED | EMPTY_CONTENT | PARSE_FAILED | EMBEDDING_TIMEOUT
    Java persists chunks into KnowledgeChunk table using chunkText, chunkNo, vectorRef.
    """
    success: bool
    processingStatus: str
    previewText: Optional[str] = None
    errorCode: Optional[str] = None
    errorMessage: Optional[str] = None
    traceId: Optional[str] = None
    chunks: List[ChunkDto] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


# ──────────────────────────────────────────────────────────────
# Chat Answer Response
# ──────────────────────────────────────────────────────────────

class CitationDto(BaseModel):
    """
    One citation entry linked to a chunk in the knowledge base.
    Java DTO: ChatAnswerResponse.CitationDto
    documentId and quoteText MUST be non-null for SUCCESS.
    """
    documentId: int
    chunkId: Optional[int] = None     # Python doesn't know Java DB chunk ID; Java fills this
    documentTitle: str
    sectionTitle: Optional[str] = None
    pageNo: Optional[int] = None
    chunkNo: int
    quoteText: str

    model_config = {"populate_by_name": True}


class ChatAnswerResponse(BaseModel):
    """
    Response to Java for a chat question.
    Java DTO: ChatAnswerResponse.java

    Contract (enforced by Java):
    - SUCCESS:         responseStatus=SUCCESS, answer!=null, citations.size>=1
    - GENERAL_ANSWER:  responseStatus=GENERAL_ANSWER, answer set, citations=[]
    - NO_EVIDENCE:     responseStatus=NO_EVIDENCE, citations=[]
    - OUT_OF_SCOPE:    responseStatus=OUT_OF_SCOPE, citations=[], isOutOfScope=true
    - FAILED:          responseStatus=FAILED, errorCode set
    """
    responseStatus: str               # SUCCESS | GENERAL_ANSWER | NO_EVIDENCE | OUT_OF_SCOPE | FAILED
    answer: Optional[str] = None
    citations: List[CitationDto] = Field(default_factory=list)
    isOutOfScope: bool = False
    hasSufficientEvidence: bool = False
    modelName: Optional[str] = None
    errorCode: Optional[str] = None
    errorMessage: Optional[str] = None
    traceId: Optional[str] = None

    model_config = {"populate_by_name": True}
