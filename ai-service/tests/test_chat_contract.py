# -*- coding: utf-8 -*-
"""
Chat /answer contract tests: status machine and auth.

Run: cd ai-service && pytest tests/test_chat_contract.py -v
"""

import uuid
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from main import app
from app.core.config import settings
from app.services.rag_service import CitationResult, RagResult

client = TestClient(app)
HEADERS = {"X-Internal-Key": settings.internal_api_key}


def _chat_body(question: str = "课程相关测试问题") -> dict:
    return {
        "requestId": f"req-{uuid.uuid4().hex[:12]}",
        "sessionId": 1,
        "userId": 1,
        "courseId": 1,
        "classGroupId": 1,
        "question": question,
        "history": [],
    }


def test_chat_answer_requires_key():
    r = client.post("/internal/rag/chat/answer", json=_chat_body())
    # FastAPI may validate request body first and return 422.
    assert r.status_code in (401, 422)


def test_chat_answer_success_with_citation():
    trace = str(uuid.uuid4())
    result = RagResult(
        response_status="SUCCESS",
        answer="回答",
        citations=[
            CitationResult(
                documentId=1,
                documentTitle="讲义",
                sectionId=None,
                chunkNo=1,
                pageNo=1,
                quoteText="引用文本",
                score=0.9,
            )
        ],
        is_out_of_scope=False,
        has_sufficient_evidence=True,
        model_name="mock-model",
        trace_id=trace,
    )
    with patch("app.api.chat.rag_answer", return_value=result):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(),
            headers=HEADERS,
        )
    assert r.status_code == 200
    data = r.json()
    assert data["responseStatus"] == "SUCCESS"
    assert data["traceId"] == trace
    assert len(data["citations"]) >= 1
    assert data["citations"][0]["quoteText"]


def test_chat_answer_no_evidence():
    trace = str(uuid.uuid4())
    result = RagResult(
        response_status="NO_EVIDENCE",
        trace_id=trace,
        has_sufficient_evidence=False,
    )
    with patch("app.api.chat.rag_answer", return_value=result):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(),
            headers=HEADERS,
        )
    data = r.json()
    assert data["responseStatus"] == "NO_EVIDENCE"
    assert data["isOutOfScope"] is False


def test_chat_answer_general_answer_after_scope_guard():
    """RAG layer returns GENERAL_ANSWER (通识 LLM + 合规); API maps through."""
    trace = str(uuid.uuid4())
    result = RagResult(
        response_status="GENERAL_ANSWER",
        answer="【非本课资料】【说明】本回答未引用本课程知识库。今日天气可查看当地气象服务。",
        citations=[],
        trace_id=trace,
        model_name="mock-model",
    )
    with patch("app.api.chat.rag_answer", return_value=result):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body("今天天气怎么样"),
            headers=HEADERS,
        )
    data = r.json()
    assert data["responseStatus"] == "GENERAL_ANSWER"
    assert data["isOutOfScope"] is False
    assert data["answer"]
    assert data["citations"] == []
    assert data["traceId"] == trace


def test_general_answer_prompt_requires_direct_answer():
    from app.services import rag_service

    captured = {}

    def fake_chat_completion(messages):
        captured["messages"] = messages
        return "【非本课资料】未检索到本课程资料依据，以下为大模型通用回答。\n\n动态规划是一种将复杂问题拆成重叠子问题来求解的方法。"

    with patch("app.providers.minimax_provider.chat_completion", side_effect=fake_chat_completion):
        answer = rag_service._generate_general_llm(
            question="解释一下动态规划",
            history=[],
            trace_id="trace-general",
            scenario="no_kb",
            extra_hint=None,
        )

    prompt_text = "\n".join(m["content"] for m in captured["messages"])
    assert "直接回答学生问题" in prompt_text
    assert "不要只建议查阅资料" in prompt_text
    assert "大模型通用回答" in answer


def test_chat_answer_failed_rag_result():
    trace = str(uuid.uuid4())
    result = RagResult(
        response_status="FAILED",
        error_code="model_timeout",
        error_message="upstream error",
        trace_id=trace,
    )
    with patch("app.api.chat.rag_answer", return_value=result):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(),
            headers=HEADERS,
        )
    data = r.json()
    assert data["responseStatus"] == "FAILED"
    assert data.get("errorCode") == "model_timeout"


def test_chat_answer_pipeline_exception_returns_failed():
    with patch("app.api.chat.rag_answer", side_effect=RuntimeError("forced")):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(),
            headers=HEADERS,
        )
    assert r.status_code == 200
    data = r.json()
    assert data["responseStatus"] == "FAILED"
    assert data.get("errorCode") == "internal_error"


def test_chat_question_chinese_utf8():
    q = "什么是软件工程中的需求分析？"
    trace = str(uuid.uuid4())
    result = RagResult(response_status="NO_EVIDENCE", trace_id=trace)

    with patch("app.api.chat.rag_answer") as m:
        m.return_value = result
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(question=q),
            headers=HEADERS,
        )
    assert r.status_code == 200
    m.assert_called_once()
    assert m.call_args.kwargs.get("question") == q


def test_chat_success_quoteText_contains_chinese_and_is_utf8_json_serializable():
    # QuoteText should preserve Chinese characters end-to-end.
    trace = str(uuid.uuid4())

    citations = [
        {
            "documentId": 123,
            "documentTitle": "软件工程导论",
            "sectionId": None,
            "chunkNo": 1,
            "pageNo": None,
            "quoteText": "中文引用文本：需求分析是核心阶段。",
            "score": 0.9,
        }
    ]

    result = RagResult(
        response_status="SUCCESS",
        answer="基于引用文本的回答。",
        citations=[
            CitationResult(
                documentId=citations[0]["documentId"],
                documentTitle=citations[0]["documentTitle"],
                sectionId=citations[0]["sectionId"],
                chunkNo=citations[0]["chunkNo"],
                pageNo=citations[0]["pageNo"],
                quoteText=citations[0]["quoteText"],
                score=citations[0]["score"],
            )
        ],
        is_out_of_scope=False,
        has_sufficient_evidence=True,
        model_name="mock-model",
        trace_id=trace,
    )

    with patch("app.api.chat.rag_answer", return_value=result):
        r = client.post(
            "/internal/rag/chat/answer",
            json=_chat_body(question="需求分析是什么？"),
            headers=HEADERS,
        )

    assert r.status_code == 200
    data = r.json()
    assert data["responseStatus"] == "SUCCESS"
    assert len(data["citations"]) >= 1
    assert "中文引用文本" in data["citations"][0]["quoteText"]
    # Ensure JSON can be encoded/decoded as UTF-8 without mojibake.
    reencoded = r.text.encode("utf-8").decode("utf-8")
    assert "中文引用文本" in reencoded
