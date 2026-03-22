# -*- coding: utf-8 -*-
"""
Chat answer router.
POST /internal/rag/chat/answer
Core RAG pipeline: scope guard -> retrieval -> LLM -> citation building -> response.
"""
from typing import List
from fastapi import APIRouter, Header, HTTPException
from loguru import logger

from app.core.config import settings
from app.models.schemas import ChatAnswerRequest, ChatAnswerResponse, CitationDto
from app.services.scope_guard import check_scope
from app.services.embedding_service import search_similar
from app.providers.deepseek_provider import chat_completion

router = APIRouter()

NO_EVIDENCE_ANSWER = (
    "Based on the current course knowledge base, I could not find sufficient evidence "
    "to answer your question. Please refer to the course materials or ask your instructor."
)

OUT_OF_SCOPE_ANSWER = (
    "Your question appears to be outside the scope of this course. "
    "Please ask questions related to the course content."
)


@router.post("/internal/rag/chat/answer", response_model=ChatAnswerResponse)
async def answer_question(
    request: ChatAnswerRequest,
    x_internal_key: str = Header(alias="X-Internal-Key", default="")
):
    if x_internal_key != settings.internal_api_key:
        raise HTTPException(status_code=401, detail="Unauthorized")

    req_id = request.requestId or "unknown"
    logger.info(f"Chat answer request: courseId={request.courseId}, requestId={req_id}")

    # Step 1: Scope guard (fast pre-filter)
    is_out_of_scope, scope_reason = check_scope(request.question)
    if is_out_of_scope:
        logger.info(f"OUT_OF_SCOPE: reason={scope_reason}, requestId={req_id}")
        return ChatAnswerResponse(
            responseStatus="OUT_OF_SCOPE",
            isOutOfScope=True,
            hasSufficientEvidence=False,
            answer=OUT_OF_SCOPE_ANSWER,
            modelName=settings.llm_model,
            citations=[]
        )

    # Step 2: Vector retrieval
    retrieval_results = search_similar(request.courseId, request.question, top_k=settings.default_top_k)

    # Filter by minimum score threshold (lower L2 distance = more similar)
    retrieval_min_score = 0.5
    valid_results = [r for r in retrieval_results if r["score"] <= (1.0 / retrieval_min_score)]

    if not valid_results:
        logger.info(f"NO_EVIDENCE: no qualifying chunks found, requestId={req_id}")
        return ChatAnswerResponse(
            responseStatus="NO_EVIDENCE",
            isOutOfScope=False,
            hasSufficientEvidence=False,
            answer=NO_EVIDENCE_ANSWER,
            modelName=settings.llm_model,
            citations=[]
        )

    # Step 3: Build context for LLM (placeholder - in production fetch chunk text from DB or index)
    # In this implementation, the Java side stores chunks in DB.
    # We use the vec IDs to identify which chunks were retrieved.
    context_note = f"[Retrieved {len(valid_results)} relevant knowledge chunks]"

    # Step 4: Build message history for LLM
    messages = _build_messages(request.question, request.history or [], context_note)

    # Step 5: Call LLM
    try:
        answer_text = chat_completion(messages, model=settings.llm_model)
    except Exception as e:
        logger.error(f"LLM call failed: requestId={req_id}, error={e}")
        return ChatAnswerResponse(
            responseStatus="FAILED",
            isOutOfScope=False,
            hasSufficientEvidence=False,
            answer="Service error, please try again.",
            errorReason=str(e)
        )

    # Step 6: Build citations from retrieval results
    citations = _build_citations(valid_results, request.courseId)

    logger.info(f"Chat answer SUCCESS: requestId={req_id}, citations={len(citations)}")
    return ChatAnswerResponse(
        responseStatus="SUCCESS",
        isOutOfScope=False,
        hasSufficientEvidence=True,
        answer=answer_text,
        modelName=settings.llm_model,
        citations=citations
    )


def _build_messages(question: str, history: list, context: str) -> list:
    system_prompt = (
        "You are a teaching assistant for a Software Engineering Introduction course. "
        "Answer questions ONLY based on course materials. "
        "Be concise, accurate, and educational. "
        "If you cannot answer based on available evidence, say so clearly. "
        "Do NOT fabricate information not supported by course content."
    )
    messages = [{"role": "system", "content": system_prompt}]

    # Add limited history (last N rounds)
    max_rounds = 5
    if history:
        recent = history[-max_rounds * 2:]  # Each round = 2 messages
        for msg in recent:
            messages.append({"role": msg.role, "content": msg.content})

    # Current question with retrieved context note
    messages.append({
        "role": "user",
        "content": f"{context}\n\nQuestion: {question}"
    })
    return messages


def _build_citations(retrieval_results: list, course_id: int) -> List[CitationDto]:
    """
    Build citation DTOs from retrieval results.
    vec_id is used as a reference. Java side maps vec_id to chunk details via KnowledgeChunk.vectorRef.
    """
    citations = []
    for result in retrieval_results:
        vec_id = result["vecId"]
        citations.append(CitationDto(
            documentId=course_id,  # Placeholder - Java resolves actual documentId from vectorRef
            chunkId=vec_id,
            documentTitle=None,
            sectionTitle=None,
            pageNo=None,
            chunkNo=vec_id,
            quoteText=f"[chunk_ref: vec_{course_id}_{vec_id}]"
        ))
    return citations
