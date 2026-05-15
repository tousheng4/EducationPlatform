# -*- coding: utf-8 -*-
"""
RAG orchestration service — the main pipeline for chat/answer.

Pipeline:
  1. Scope guard (keyword check) → if triggered, GENERAL_ANSWER via通识 LLM
  2. Vector retrieval (FAISS search, course-scoped)
  3. No hits / citation failure → GENERAL_ANSWER (通识 LLM + 合规说明)
  4. Controlled generation with course context → SUCCESS + citations
  5. Contract: SUCCESS requires answer + ≥1 citation

Return type: RagResult (dataclass)
"""

import uuid
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

from loguru import logger

from app.core.config import settings
from app.services.scope_guard import check_scope
from app.services.embedding_service import search_chunks


# ── Evidence thresholds ────────────────────────────────────────────────────────
MIN_EVIDENCE_SCORE: float = settings.min_evidence_score
TOP_K: int = int(settings.default_top_k)

# System prompt template for the LLM (RAG mode — course materials only)
_SYSTEM_PROMPT = (
    "你是课程思政智能教学助手。你只能根据下面提供的【课程资料】回答学生的问题。\n"
    "如果课程资料中没有足够的内容支撑回答，请直接说'依据不足，无法作答'，不要自行发挥。\n"
    "回答要简洁、准确，避免重复引用原文。\n"
    "必须在回答末尾标注参考了哪些资料片段（格式：[来源: 文档标题 第X页/第X块]）。"
)

# 通识模式：无知识库依据时的 LLM 提示（教学合规）
_GENERAL_SYSTEM_PROMPT = (
    "你是高校课程思政与通用学习场景的助手。\n"
    "当前**没有**可用的本课程知识库检索依据（可能原因：资料库无匹配内容，或问题与课程常见主题关联较弱）。\n"
    "请直接回答学生问题，给出简明、准确、中立的通识性解释；不要只建议查阅资料或联系教师。\n"
    "不得编造教材原文、页码、课程资料出处或教师观点。\n"
    "回答开头须有明显标注：「【非本课资料】未检索到本课程资料依据，以下为大模型通用回答。」\n"
    "篇幅适中，避免不当内容。"
)


@dataclass
class CitationResult:
    documentId: int
    documentTitle: str
    sectionId: Optional[int]
    chunkNo: int
    pageNo: Optional[int]
    quoteText: str
    score: float


@dataclass
class RagResult:
    response_status: str           # SUCCESS | GENERAL_ANSWER | NO_EVIDENCE | OUT_OF_SCOPE | FAILED
    answer: Optional[str] = None
    citations: List[CitationResult] = field(default_factory=list)
    is_out_of_scope: bool = False
    has_sufficient_evidence: bool = False
    model_name: Optional[str] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    trace_id: str = ""


def answer(
    course_id: int,
    question: str,
    history: List[Dict[str, str]],
    request_id: str,
    section_id: Optional[int] = None,
    top_k: int = TOP_K,
) -> RagResult:
    """
    Execute the full RAG pipeline for a student question.

    History format: [{"role": "user"|"assistant", "content": "..."}]
    """
    trace_id = str(uuid.uuid4())
    logger.info(
        "RAG answer start: requestId={} courseId={} question_len={}",
        request_id, course_id, len(question),
    )

    # ── 1. Scope guard → 仍走通识 LLM（GENERAL_ANSWER），并合规标注非本课资料
    is_oos, oos_reason = check_scope(question)
    if is_oos:
        logger.info("Scope guard → GENERAL_ANSWER: courseId={} reason={}", course_id, oos_reason)
        return _general_answer_result(
            question, history, trace_id, scenario="out_of_scope", extra_hint=oos_reason,
        )

    # ── 2. Retrieval ──────────────────────────────────────────────────────
    try:
        hits = search_chunks(
            course_id=course_id,
            query=question,
            top_k=top_k,
            min_score=MIN_EVIDENCE_SCORE,
            section_id=section_id,
        )
    except Exception as exc:
        logger.error("Retrieval failed: courseId={} error={}", course_id, exc)
        return RagResult(
            response_status="FAILED",
            error_code="retrieval_failed",
            error_message=str(exc),
            trace_id=trace_id,
        )

    if not hits:
        logger.info("No retrieval hits → GENERAL_ANSWER: courseId={} question='{}'", course_id, question[:50])
        return _general_answer_result(
            question, history, trace_id, scenario="no_kb", extra_hint=None,
        )

    # ── 3. Build context ──────────────────────────────────────────────────
    context_parts = []
    for i, hit in enumerate(hits, start=1):
        page_info = f" 第{hit['pageNo']}页" if hit.get("pageNo") else ""
        context_parts.append(
            f"[资料{i}] 《{hit['documentTitle']}》{page_info}\n{hit['chunkText']}"
        )
    context = "\n\n".join(context_parts)

    # ── 4. LLM generation ─────────────────────────────────────────────────
    model_name = settings.minimax_model
    generated_answer: Optional[str] = None

    if settings.minimax_api_key:
        try:
            generated_answer = _generate_with_llm(question, context, history, trace_id)
        except Exception as exc:
            logger.error("LLM generation failed: traceId={} error={}", trace_id, exc)
            # Fallback: construct answer from top chunk text
            generated_answer = _fallback_answer(hits)
            model_name = "fallback-excerpt"
    else:
        # No API key: construct a minimal evidence-based answer without LLM
        generated_answer = _fallback_answer(hits)
        model_name = "no-llm-excerpt"
        logger.warning("No MINIMAX_API_KEY set; using fallback excerpt answer.")

    if not generated_answer or not generated_answer.strip():
        return _general_answer_result(
            question, history, trace_id, scenario="generation_empty", extra_hint=None,
        )

    if _is_insufficient_evidence_answer(generated_answer):
        logger.info(
            "RAG answer judged evidence insufficient, switching to GENERAL_ANSWER: traceId={}",
            trace_id,
        )
        return _general_answer_result(
            question, history, trace_id, scenario="generation_insufficient", extra_hint=None,
        )

    # ── 5. Citation assembly ──────────────────────────────────────────────
    citations = _build_citations(hits)
    if not citations:
        logger.warning(
            "Citation assembly empty → GENERAL_ANSWER. traceId={}", trace_id,
        )
        return _general_answer_result(
            question, history, trace_id, scenario="citation_failed", extra_hint=None,
        )

    logger.info(
        "RAG SUCCESS: courseId={} citations={} traceId={}",
        course_id, len(citations), trace_id,
    )
    return RagResult(
        response_status="SUCCESS",
        answer=generated_answer,
        citations=citations,
        is_out_of_scope=False,
        has_sufficient_evidence=True,
        model_name=model_name,
        trace_id=trace_id,
    )


def _static_general_answer(scenario: str) -> str:
    """无 LLM 时的固定合规提示（明显标注非本课资料 / 非本课知识库）。"""
    header = (
        "【非本课资料】【说明】未检索到本课程知识库中的有效依据，且当前未启用大模型服务。"
        "以下内容仅为系统提示，不代表教材、教师或学校观点。\n\n"
    )
    if scenario == "out_of_scope":
        return (
            header
            + "您的问题可能与课程常见主题关联较弱；请结合本课章节资源学习，或向任课教师咨询。"
        )
    return (
        header
        + "建议查阅本课程章节资源、讲义，或向任课教师提问。"
    )


def _generate_general_llm(
    question: str,
    history: List[Dict[str, str]],
    trace_id: str,
    scenario: str,
    extra_hint: Optional[str],
) -> str:
    """通识模式调用 LLM；须含「非本课资料」标注及「未引用本课程知识库」类声明。"""
    from app.providers.minimax_provider import chat_completion

    messages = [{"role": "system", "content": _GENERAL_SYSTEM_PROMPT}]
    for turn in history[-4:]:
        messages.append({"role": turn["role"], "content": turn["content"]})

    scenario_zh = {
        "out_of_scope": "关键词显示该问题可能超出本课常见范围",
        "no_kb": "课程知识库中未检索到与问题匹配的片段",
        "citation_failed": "检索到片段但未能形成规范引用条目",
        "generation_empty": "基于资料生成失败，转为通识回答",
        "generation_insufficient": "检索到片段但模型判断课程资料不足以支撑回答",
    }.get(scenario, scenario)

    hint = f"\n（内部场景：{scenario_zh}"
    if extra_hint:
        hint += f"；{extra_hint}"
    hint += "）"
    user_block = (
        f"【学生问题】\n{question}\n"
        f"{hint}\n\n"
        "请按要求作答：先用一句话标注「未检索到本课程资料依据，以下为大模型通用回答」，"
        "然后直接回答学生问题。不要只建议查阅资料，不要编造课程资料来源。"
    )
    messages.append({"role": "user", "content": user_block})
    text = chat_completion(messages)
    logger.debug("General LLM answer: traceId={} len={}", trace_id, len(text))
    return text


def _general_answer_result(
    question: str,
    history: List[Dict[str, str]],
    trace_id: str,
    scenario: str,
    extra_hint: Optional[str],
) -> RagResult:
    """统一产出 GENERAL_ANSWER：优先 LLM，其次静态合规文案。"""
    model_name: Optional[str] = None
    answer_text: Optional[str] = None

    if settings.minimax_api_key:
        try:
            answer_text = _generate_general_llm(
                question, history, trace_id, scenario, extra_hint,
            )
            model_name = settings.minimax_model
        except Exception as exc:
            logger.error("General LLM failed: traceId={} error={}", trace_id, exc)
            answer_text = _static_general_answer(
                "out_of_scope" if scenario == "out_of_scope" else "no_kb",
            )
            model_name = "static-fallback"
    else:
        answer_text = _static_general_answer(
            "out_of_scope" if scenario == "out_of_scope" else "no_kb",
        )
        model_name = "no-llm-static"

    if not answer_text or not answer_text.strip():
        answer_text = _static_general_answer("no_kb")
        model_name = model_name or "no-llm-static"

    return RagResult(
        response_status="GENERAL_ANSWER",
        answer=answer_text.strip(),
        citations=[],
        is_out_of_scope=False,
        has_sufficient_evidence=False,
        model_name=model_name,
        trace_id=trace_id,
    )


def _is_insufficient_evidence_answer(answer_text: str) -> bool:
    normalized = (answer_text or "").strip()
    if not normalized:
        return True
    signals = (
        "依据不足",
        "无法作答",
        "无法回答",
        "未涉及",
        "没有涉及",
        "没有足够",
        "并未涉及",
        "不能作答",
    )
    return any(signal in normalized for signal in signals)


# ── Internal helpers ───────────────────────────────────────────────────────────

def _generate_with_llm(
    question: str,
    context: str,
    history: List[Dict[str, str]],
    trace_id: str,
) -> str:
    """Call the MiniMax LLM with RAG context and return the generated answer."""
    from app.providers.minimax_provider import chat_completion

    messages = [{"role": "system", "content": _SYSTEM_PROMPT}]

    # Include last 4 turns of history (keep context window manageable)
    for turn in history[-4:]:
        messages.append({"role": turn["role"], "content": turn["content"]})

    user_prompt = (
        f"【课程资料】\n{context}\n\n"
        f"【学生问题】\n{question}\n\n"
        "请根据以上课程资料回答学生的问题。"
    )
    messages.append({"role": "user", "content": user_prompt})

    answer_text = chat_completion(messages)
    logger.debug("LLM answer generated: traceId={} len={}", trace_id, len(answer_text))
    return answer_text


def _fallback_answer(hits: List[Dict[str, Any]]) -> str:
    """
    Construct a minimal answer from the top retrieval hit without an LLM.
    Used in dev/no-API-key mode to allow smoke testing.
    """
    top = hits[0]
    excerpt = top["chunkText"][:300]
    return (
        f"根据课程资料《{top['documentTitle']}》，相关内容摘要如下：\n\n"
        f"{excerpt}...\n\n"
        "（注：本回答由系统自动摘录，未经 AI 模型整合。）"
    )


def _build_citations(hits: List[Dict[str, Any]]) -> List[CitationResult]:
    """Convert retrieval hits to CitationResult objects."""
    citations = []
    seen = set()
    for hit in hits:
        doc_id = hit.get("documentId")
        chunk_no = hit.get("chunkNo")
        quote = hit.get("chunkText", "")[:300]  # truncate long quotes

        if not doc_id or not quote:
            continue

        key = (doc_id, chunk_no)
        if key in seen:
            continue
        seen.add(key)

        citations.append(CitationResult(
            documentId=doc_id,
            documentTitle=hit.get("documentTitle", ""),
            sectionId=hit.get("sectionId"),
            chunkNo=chunk_no or 0,
            pageNo=hit.get("pageNo"),
            quoteText=quote,
            score=hit.get("score", 0.0),
        ))

    return citations
