"""
Phase 3 contract tests for the AI service stub.
Run with: pytest test_contract.py -v
Requires the service to be running on http://localhost:8000
"""

import os

import pytest
import httpx

BASE_URL = "http://localhost:8000"
HEADERS = {"X-Internal-Key": os.getenv("AI_INTERNAL_KEY", "dev-internal-key-change-in-prod")}


def test_health():
    """Health endpoint must return 200 with status=UP."""
    resp = httpx.get(f"{BASE_URL}/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "UP"


def test_health_requires_no_auth():
    """Health endpoint must be publicly accessible."""
    resp = httpx.get(f"{BASE_URL}/health", headers={})
    assert resp.status_code == 200


def test_process_document_requires_internal_key():
    """Document process must reject missing or wrong key."""
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/documents/process",
        json={"document_id": 1, "course_id": 1, "file_path": "/x", "file_type": "pdf", "title": "T"},
        headers={"X-Internal-Key": "wrong-key"},
    )
    assert resp.status_code == 401


def test_process_document_file_not_found():
    """Missing file must return success=False, FAILED status."""
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/documents/process",
        json={
            "request_id": "test-req-001",
            "document_id": 999,
            "course_id": 1,
            "file_path": "/nonexistent/file.pdf",
            "file_type": "pdf",
            "file_name": "file.pdf",
            "title": "Test Doc",
            "version_no": "1.0",
        },
        headers=HEADERS,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is False
    assert body["processing_status"] == "FAILED"
    assert body["error_code"] == "FILE_NOT_FOUND"
    assert body["trace_id"] is not None


def test_chat_answer_requires_internal_key():
    """Chat answer must reject missing or wrong key."""
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json={"course_id": 1, "question": "hello"},
        headers={"X-Internal-Key": "bad"},
    )
    assert resp.status_code == 401


def test_chat_answer_contract_shape():
    """Chat answer response must include all required contract fields."""
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json={
            "request_id": "test-req-002",
            "session_id": 1,
            "user_id": 10,
            "course_id": 1,
            "class_group_id": 2,
            "question": "What is software engineering?",
            "history": [],
        },
        headers=HEADERS,
    )
    assert resp.status_code == 200
    body = resp.json()
    # All required contract fields must be present
    assert "response_status" in body
    assert "trace_id" in body
    assert body["trace_id"] is not None
    # Stub always returns NO_EVIDENCE (acceptable non-SUCCESS)
    assert body["response_status"] in ("SUCCESS", "NO_EVIDENCE", "OUT_OF_SCOPE", "FAILED")
    # If SUCCESS, citations must not be empty (Java contract)
    if body["response_status"] == "SUCCESS":
        assert body.get("citations") and len(body["citations"]) > 0
        for c in body["citations"]:
            assert c["document_id"] is not None
            assert c["quote_text"] is not None and len(c["quote_text"]) > 0


def test_chat_answer_history_accepted():
    """Chat answer must accept and not crash on non-empty history."""
    resp = httpx.post(
        f"{BASE_URL}/internal/rag/chat/answer",
        json={
            "request_id": "test-req-003",
            "course_id": 1,
            "question": "Follow-up question",
            "history": [
                {"role": "user", "content": "Previous question"},
                {"role": "assistant", "content": "Previous answer"},
            ],
        },
        headers=HEADERS,
    )
    assert resp.status_code == 200


def test_process_document_response_contract():
    """Process document success response must include required fields."""
    import tempfile, os
    # Create a real temp file so the stub finds it
    with tempfile.NamedTemporaryFile(suffix=".txt", delete=False) as f:
        f.write(b"sample content for testing")
        tmp_path = f.name

    try:
        resp = httpx.post(
            f"{BASE_URL}/internal/rag/documents/process",
            json={
                "request_id": "test-req-004",
                "document_id": 42,
                "course_id": 1,
                "file_path": tmp_path,
                "file_type": "txt",
                "file_name": "sample.txt",
                "title": "Sample Doc",
                "version_no": "1.0",
            },
            headers=HEADERS,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert body["processing_status"] == "SUCCESS"
        assert body["preview_text"] is not None
        assert isinstance(body["chunks"], list)
        assert len(body["chunks"]) > 0
        for chunk in body["chunks"]:
            assert chunk["chunk_no"] is not None
            assert chunk["chunk_text"] is not None
    finally:
        os.unlink(tmp_path)
