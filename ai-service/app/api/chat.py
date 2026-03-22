# -*- coding: utf-8 -*-
"""
POST /internal/rag/chat/answer

Full RAG pipeline: scope guard → retrieval → generation → citation assembly.

Response status machine (strictly enforced):
  SUCCESS         — answer + ≥1 citation; all citation documentId/quoteText non-null
  GENERAL_ANSWER  — 无知识库依据时的通识 LLM 回答；须合规标注非本课资料；citations=[]
  NO_EVIDENCE     — 兼容旧路径（当前 RAG 多走 GENERAL_ANSWER）
  OUT_OF_SCOPE    — 兼容旧路径（当前多走 GENERAL_ANSWER）
  FAILED          — processing exception; errorCode set for audit

Java side additionally validates:
  - SUCCESS with empty citations → GENERAL_ANSWER-style fallback in API when answer present
  - FAILED must include errorCode and traceId
"""

import uuid
import traceback

from fastapi import APIRouter, Body, Header, HTTPException
from loguru import logger

from app.core.config import settings
from app.models.request_models import ChatAnswerRequest
from app.models.response_models import ChatAnswerResponse, CitationDto
from app.services.rag_service import answer as rag_answer, RagResult

router = APIRouter()


def _verify_key(key: str) -> None:
    if key != settings.internal_api_key:
        raise HTTPException(status_code=401, detail="Invalid internal API key")


@router.post(
    "/internal/rag/chat/answer",
    response_model=ChatAnswerResponse,
    summary="Answer a student question using RAG",
)
def chat_answer(
    req: ChatAnswerRequest = Body(...),
    x_internal_key: str = Header(..., alias="X-Internal-Key"),
) -> ChatAnswerResponse:
    """
    Full RAG Q&A endpoint.

    Accepts a question with course context, runs the retrieval-augmented
    generation pipeline, and returns a structured response.

    All four response states are explicitly handled — no fallback to a
    generic 'success' when evidence is absent.
    """
    _verify_key(x_internal_key)

    logger.info(
        "chat_answer: requestId={} courseId={} userId={} sessionId={} question='{}'",
        req.request_id, req.course_id, req.user_id, req.session_id,
        req.question[:60],
    )

    # Convert history format to plain dicts for rag_service
    history_dicts = [{"role": m.role, "content": m.content} for m in (req.history or [])]

    try:
        result: RagResult = rag_answer(
            course_id=req.course_id,
            question=req.question,
            history=history_dicts,
            request_id=req.request_id,
            section_id=None,   # Phase 5: course-level retrieval; section filter optional
            top_k=settings.default_top_k,
        )
    except Exception as exc:
        tb = traceback.format_exc()
        logger.error(
            "RAG pipeline exception: requestId={} error={}\n{}",
            req.request_id, exc, tb,
        )
        return ChatAnswerResponse(
            responseStatus="FAILED",
            isOutOfScope=False,
            hasSufficientEvidence=False,
            errorCode="internal_error",
            errorMessage=f"RAG pipeline exception: {exc}",
            traceId=str(uuid.uuid4()),
        )

    # ── Map RagResult → response contract ─────────────────────────────────
    if result.response_status == "SUCCESS":
        # Build citation DTOs — must have documentId and quoteText
        citations = [
            CitationDto(
                documentId=c.documentId,
                chunkId=None,              # Java fills from KnowledgeChunk lookup
                documentTitle=c.documentTitle,
                sectionTitle=None,
                pageNo=c.pageNo,
                chunkNo=c.chunkNo,
                quoteText=c.quoteText,
            )
            for c in result.citations
            if c.documentId and c.quoteText
        ]

        if not citations:
            logger.warning(
                "SUCCESS with no valid citations after filtering → GENERAL_ANSWER. traceId={}",
                result.trace_id,
            )
            return ChatAnswerResponse(
                responseStatus="GENERAL_ANSWER",
                answer=result.answer,
                citations=[],
                isOutOfScope=False,
                hasSufficientEvidence=False,
                modelName=result.model_name,
                traceId=result.trace_id,
            )

        return ChatAnswerResponse(
            responseStatus="SUCCESS",
            answer=result.answer,
            citations=citations,
            isOutOfScope=False,
            hasSufficientEvidence=True,
            modelName=result.model_name,
            traceId=result.trace_id,
        )

    elif result.response_status == "NO_EVIDENCE":
        logger.info("NO_EVIDENCE response: requestId={} traceId={}", req.request_id, result.trace_id)
        return ChatAnswerResponse(
            responseStatus="NO_EVIDENCE",
            answer=result.answer,
            isOutOfScope=False,
            hasSufficientEvidence=False,
            traceId=result.trace_id,
        )

    elif result.response_status == "GENERAL_ANSWER":
        logger.info(
            "GENERAL_ANSWER: requestId={} traceId={}", req.request_id, result.trace_id,
        )
        return ChatAnswerResponse(
            responseStatus="GENERAL_ANSWER",
            answer=result.answer,
            citations=[],
            isOutOfScope=False,
            hasSufficientEvidence=False,
            modelName=result.model_name,
            traceId=result.trace_id,
        )

    elif result.response_status == "OUT_OF_SCOPE":
        logger.info("OUT_OF_SCOPE response: requestId={} traceId={}", req.request_id, result.trace_id)
        return ChatAnswerResponse(
            responseStatus="OUT_OF_SCOPE",
            isOutOfScope=True,
            hasSufficientEvidence=False,
            traceId=result.trace_id,
        )

    else:  # FAILED
        logger.error(
            "FAILED response: requestId={} errorCode={} traceId={}",
            req.request_id, result.error_code, result.trace_id,
        )
        return ChatAnswerResponse(
            responseStatus="FAILED",
            isOutOfScope=False,
            hasSufficientEvidence=False,
            errorCode=result.error_code,
            errorMessage=result.error_message,
            traceId=result.trace_id,
        )
