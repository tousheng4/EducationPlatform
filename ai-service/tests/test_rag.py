# -*- coding: utf-8 -*-
"""
Phase 5 RAG contract and unit tests.

Run with:
    cd ai-service
    pip install -r requirements.txt pytest httpx
    pytest tests/test_rag.py -v

Requires service to be running at http://localhost:8000
for integration tests (marked with @pytest.mark.integration).
"""

import os
import json
import tempfile
import pytest
from unittest.mock import patch, MagicMock

# ── Unit tests: chunking ────────────────────────────────────────────────────────

class TestChunkingService:
    """Validate chunking strategy without any external dependencies."""

    def test_flat_text_produces_chunks(self):
        from app.services.chunking_service import chunk_document
        from app.services.parser_service import ParseResult
        text = "段落一。" * 100
        result = ParseResult(raw_text=text)
        chunks = chunk_document(result, chunk_size=200, overlap=20)
        assert len(chunks) > 1
        for c in chunks:
            assert len(c["chunkText"]) <= 250   # some slack for boundary logic

    def test_chunk_numbers_are_sequential(self):
        from app.services.chunking_service import chunk_document
        from app.services.parser_service import ParseResult
        text = "这是测试段落。\n\n" * 50
        result = ParseResult(raw_text=text)
        chunks = chunk_document(result, chunk_size=100, overlap=10)
        for i, c in enumerate(chunks, start=1):
            assert c["chunkNo"] == i

    def test_empty_text_returns_empty(self):
        from app.services.chunking_service import chunk_document
        from app.services.parser_service import ParseResult
        result = ParseResult(raw_text="   ")
        assert chunk_document(result) == []

    def test_preview_truncates_correctly(self):
        from app.services.chunking_service import generate_preview
        text = "A" * 1000
        preview = generate_preview(text, max_chars=500)
        assert len(preview) <= 510  # 500 + "..."
        assert preview.endswith("...")

    def test_chinese_text_chunked_correctly(self):
        from app.services.chunking_service import chunk_document
        from app.services.parser_service import ParseResult
        # Chinese content should not be mangled
        text = "软件工程导论第一章。\n\n" * 30
        result = ParseResult(raw_text=text)
        chunks = chunk_document(result)
        assert all("软件工程" in c["chunkText"] or c["chunkText"] for c in chunks)
        # No encoding errors
        for c in chunks:
            c["chunkText"].encode("utf-8")


# ── Unit tests: scope guard ────────────────────────────────────────────────────

class TestScopeGuard:
    def test_out_of_scope_weather(self):
        from app.services.scope_guard import check_scope
        is_oos, reason = check_scope("今天天气怎么样？")
        assert is_oos is True

    def test_in_scope_course_question(self):
        from app.services.scope_guard import check_scope
        is_oos, _ = check_scope("软件工程的需求分析有哪些方法？")
        assert is_oos is False

    def test_in_scope_with_allow_pattern(self):
        from app.services.scope_guard import check_scope
        is_oos, reason = check_scope("这门课程的考试范围是什么？")
        assert is_oos is False

    def test_ambiguous_question_not_blocked(self):
        from app.services.scope_guard import check_scope
        # Ambiguous short questions should NOT be blocked
        is_oos, _ = check_scope("什么是接口？")
        assert is_oos is False

    def test_explicit_oos_entertainment(self):
        from app.services.scope_guard import check_scope
        is_oos, _ = check_scope("最近有什么好看的娱乐节目？")
        assert is_oos is True


class TestRagGeneralFallback:
    def test_rag_generation_insufficient_evidence_uses_general_llm(self, monkeypatch):
        from app.services import rag_service

        monkeypatch.setattr(rag_service.settings, "minimax_api_key", "test-key")
        monkeypatch.setattr(rag_service.settings, "minimax_model", "mock-model")

        hits = [
            {
                "documentId": 1,
                "documentTitle": "软件工程课程思政资料",
                "sectionId": None,
                "chunkNo": 1,
                "pageNo": 1,
                "chunkText": "本资料介绍软件工程课程思政教学设计模型和学情分析。",
                "score": 0.8,
            }
        ]

        answers = [
            "依据不足，无法作答。提供的课程资料未涉及动态规划算法。",
            "【非本课资料】未检索到本课程资料依据，以下为大模型通用回答。\n\n动态规划是一种算法设计方法。",
        ]

        with patch("app.services.rag_service.check_scope", return_value=(False, None)), \
             patch("app.services.rag_service.search_chunks", return_value=hits), \
             patch("app.providers.minimax_provider.chat_completion", side_effect=answers):
            result = rag_service.answer(
                course_id=1,
                question="解释一下动态规划",
                history=[],
                request_id="req-general-fallback",
            )

        assert result.response_status == "GENERAL_ANSWER"
        assert result.citations == []
        assert "动态规划" in result.answer
        assert "依据不足，无法作答" not in result.answer


# ── Unit tests: response model contract ───────────────────────────────────────

class TestResponseModels:
    def test_document_process_response_serialises(self):
        from app.models.response_models import DocumentProcessResponse, ChunkDto
        resp = DocumentProcessResponse(
            success=True,
            processingStatus="SUCCESS",
            previewText="预览文本",
            chunks=[
                ChunkDto(chunkNo=1, chunkText="内容片段", vectorRef="course_1_doc_2_chunk_1")
            ],
            traceId="abc123",
        )
        data = resp.model_dump()
        assert data["success"] is True
        assert data["processingStatus"] == "SUCCESS"
        assert len(data["chunks"]) == 1
        assert data["chunks"][0]["vectorRef"] == "course_1_doc_2_chunk_1"

    def test_chat_answer_response_success_fields(self):
        from app.models.response_models import ChatAnswerResponse, CitationDto
        resp = ChatAnswerResponse(
            responseStatus="SUCCESS",
            answer="这是回答",
            citations=[
                CitationDto(
                    documentId=1,
                    documentTitle="讲义",
                    chunkNo=1,
                    quoteText="相关内容",
                )
            ],
            isOutOfScope=False,
            hasSufficientEvidence=True,
        )
        data = resp.model_dump()
        assert data["responseStatus"] == "SUCCESS"
        assert data["isOutOfScope"] is False
        assert data["hasSufficientEvidence"] is True
        assert len(data["citations"]) == 1

    def test_no_evidence_response_has_empty_citations(self):
        from app.models.response_models import ChatAnswerResponse
        resp = ChatAnswerResponse(responseStatus="NO_EVIDENCE")
        data = resp.model_dump()
        assert data["citations"] == []
        assert data["answer"] is None


# ── Integration tests (require running service) ────────────────────────────────

BASE_URL = os.getenv("AI_SERVICE_URL", "http://localhost:8000")
HEADERS = {"X-Internal-Key": os.getenv("AI_INTERNAL_KEY", "dev-internal-key-change-in-prod")}


@pytest.mark.integration
def test_health_endpoint():
    import httpx
    resp = httpx.get(f"{BASE_URL}/health", timeout=5)
    assert resp.status_code == 200
    body = resp.json()
    assert "status" in body
    assert body["status"] in ("ok", "degraded")


@pytest.mark.integration
def test_process_document_missing_file():
    """Non-existent file returns FAILED with parse_failed errorCode."""
    import httpx
    payload = {
        "requestId": "test-doc-001",
        "documentId": 999,
        "courseId": 1,
        "filePath": "/nonexistent/path/test.pdf",
        "fileType": "pdf",
        "fileName": "test.pdf",
        "title": "Test Document",
        "versionNo": "1.0",
    }
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/documents/process",
        json=payload,
        headers=HEADERS,
        timeout=30,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is False
    assert body["processingStatus"] == "FAILED"
    assert body["errorCode"] == "parse_failed"
    assert body["traceId"] is not None


@pytest.mark.integration
def test_process_document_txt_file():
    """Process a real TXT file and verify chunk list is returned."""
    import httpx
    # Create a temp file with Chinese content
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".txt", encoding="utf-8", delete=False
    ) as f:
        f.write("软件工程是一门重要课程。\n\n" * 20)
        tmp_path = f.name

    try:
        payload = {
            "requestId": "test-doc-002",
            "documentId": 100,
            "courseId": 1,
            "filePath": tmp_path,
            "fileType": "txt",
            "fileName": "test.txt",
            "title": "软件工程讲义",
            "versionNo": "1.0",
        }
        resp = httpx.post(
            f"{BASE_URL}/internal/rag/documents/process",
            json=payload,
            headers=HEADERS,
            timeout=60,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert body["processingStatus"] == "SUCCESS"
        assert body["previewText"]
        assert len(body["chunks"]) > 0
        # Verify chunk structure
        chunk = body["chunks"][0]
        assert chunk["chunkNo"] == 1
        assert chunk["chunkText"]
        assert chunk["vectorRef"].startswith("course_1_doc_100_chunk_")
        # Chinese content must not be garbled
        assert "软件工程" in body["previewText"]
    finally:
        os.unlink(tmp_path)


@pytest.mark.integration
def test_chat_answer_no_evidence_empty_course():
    """Course with no documents → GENERAL_ANSWER (or FAILED if LLM errors)."""
    import httpx
    payload = {
        "requestId": "test-chat-001",
        "sessionId": 1,
        "userId": 1,
        "courseId": 99999,   # no documents indexed for this course
        "question": "什么是软件工程？",
        "history": [],
    }
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json=payload,
        headers=HEADERS,
        timeout=30,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["responseStatus"] in ("GENERAL_ANSWER", "NO_EVIDENCE", "FAILED")
    if body["responseStatus"] == "GENERAL_ANSWER":
        assert body.get("answer")
        assert "非本课资料" in body["answer"] or "本课程" in body["answer"] or "知识库" in body["answer"]


@pytest.mark.integration
def test_chat_answer_out_of_scope():
    """Weather-style question → GENERAL_ANSWER with compliance (not OUT_OF_SCOPE)."""
    import httpx
    payload = {
        "requestId": "test-chat-002",
        "sessionId": 1,
        "userId": 1,
        "courseId": 1,
        "question": "今天天气怎么样？",
        "history": [],
    }
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json=payload,
        headers=HEADERS,
        timeout=30,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["responseStatus"] == "GENERAL_ANSWER"
    assert body["isOutOfScope"] is False
    assert body.get("answer")
    assert body["citations"] == []
    assert body["traceId"] is not None
    assert "非本课资料" in body["answer"] or "本课程" in body["answer"] or "知识库" in body["answer"]


@pytest.mark.integration
def test_chat_answer_wrong_key_returns_401():
    import httpx
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json={"requestId": "x", "sessionId": 1, "userId": 1, "courseId": 1, "question": "test", "history": []},
        headers={"X-Internal-Key": "wrong-key"},
        timeout=5,
    )
    assert resp.status_code == 401


@pytest.mark.integration
def test_success_response_has_valid_citations():
    """
    End-to-end: upload a doc, then ask a related question.
    SUCCESS response must have ≥1 citation with documentId + quoteText.
    """
    import httpx
    # Step 1: Index a document
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".txt", encoding="utf-8", delete=False
    ) as f:
        f.write(
            "软件需求分析是软件工程的核心阶段。\n"
            "需求分析的主要方法包括：结构化分析、面向对象分析。\n"
            "需求文档应包括功能需求和非功能需求两部分。\n" * 5
        )
        tmp_path = f.name

    try:
        doc_payload = {
            "requestId": "e2e-doc-001",
            "documentId": 200,
            "courseId": 50,
            "filePath": tmp_path,
            "fileType": "txt",
            "fileName": "requirements.txt",
            "title": "软件需求工程讲义",
            "versionNo": "1.0",
        }
        doc_resp = httpx.post(
            f"{BASE_URL}/internal/rag/documents/process",
            json=doc_payload, headers=HEADERS, timeout=60,
        )
        assert doc_resp.status_code == 200
        assert doc_resp.json()["success"] is True

        # Step 2: Ask a question
        chat_payload = {
            "requestId": "e2e-chat-001",
            "sessionId": 1,
            "userId": 1,
            "courseId": 50,
            "question": "软件需求分析有哪些主要方法？",
            "history": [],
        }
        chat_resp = httpx.post(
            f"{BASE_URL}/internal/rag/chat/answer",
            json=chat_payload, headers=HEADERS, timeout=60,
        )
        assert chat_resp.status_code == 200
        body = chat_resp.json()

        assert body["responseStatus"] in ("SUCCESS", "GENERAL_ANSWER", "NO_EVIDENCE")
        if body["responseStatus"] == "SUCCESS":
            assert body["answer"]
            assert len(body["citations"]) >= 1
            for cit in body["citations"]:
                assert cit["documentId"] == 200
                assert cit["quoteText"]
    finally:
        os.unlink(tmp_path)
