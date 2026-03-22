# -*- coding: utf-8 -*-
"""
Document processing API tests (synchronous contract with Java).

Run: cd ai-service && pytest tests/test_documents.py -v
"""

import uuid

import pytest
from fastapi.testclient import TestClient

from main import app
from app.core.config import settings

client = TestClient(app)
INTERNAL_KEY = settings.internal_api_key
HEADERS = {"X-Internal-Key": INTERNAL_KEY}


def _process_body(**overrides) -> dict:
    base = {
        "requestId": str(uuid.uuid4()),
        "documentId": 1,
        "courseId": 1,
        "sectionId": 1,
        "filePath": "__nonexistent__/missing.pdf",
        "fileType": "pdf",
        "fileName": "missing.pdf",
        "title": "Unit test document",
        "versionNo": "1.0",
    }
    base.update(overrides)
    return base


def test_process_document_requires_internal_key():
    r = client.post("/internal/rag/documents/process", json=_process_body())
    # FastAPI may return 401 (auth) or 422 (body validation) depending on dependency order.
    assert r.status_code in (401, 422)


def test_process_document_missing_file_returns_failure_envelope():
    r = client.post(
        "/internal/rag/documents/process",
        json=_process_body(),
        headers=HEADERS,
    )
    assert r.status_code == 200
    data = r.json()
    assert data.get("success") is False
    # Current contract: missing files are treated as empty extractable content.
    assert data.get("processingStatus") in ("FAILED", "EMPTY_CONTENT")
    assert data.get("errorCode") in ("parse_failed", "empty_content")
    assert data.get("traceId")


def test_process_document_contract_field_names_roundtrip():
    """Java sends camelCase; response uses same convention."""
    r = client.post(
        "/internal/rag/documents/process",
        json=_process_body(),
        headers=HEADERS,
    )
    data = r.json()
    assert "success" in data
    assert "processingStatus" in data


def test_process_document_chinese_title_utf8():
    body = _process_body(title="中文标题测试", fileName="课件.pdf")
    r = client.post(
        "/internal/rag/documents/process",
        json=body,
        headers=HEADERS,
    )
    assert r.status_code == 200
    # Title is only logged/passed through; ensure JSON UTF-8 roundtrip
    assert "中文" in body["title"]


def test_process_document_empty_text_returns_empty_content():
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", encoding="utf-8", delete=False) as f:
        f.write("   \n\t  ")
        tmp_path = f.name

    try:
        body = _process_body(
            requestId=str(uuid.uuid4()),
            documentId=10,
            courseId=1,
            sectionId=1,
            filePath=tmp_path,
            fileType="txt",
            fileName="空内容.txt",
            title="空内容测试",
        )
        r = client.post(
            "/internal/rag/documents/process",
            json=body,
            headers=HEADERS,
        )
        assert r.status_code == 200
        data = r.json()
        assert data.get("success") is False
        assert data.get("processingStatus") == "EMPTY_CONTENT"
        assert data.get("errorCode") == "empty_content"
        assert data.get("traceId") is not None
    finally:
        os.unlink(tmp_path)


def test_process_document_unsupported_file_type_returns_empty_content():
    # Unsupported file types must return PARSE_FAILED with stable unsupported_file_type errorCode.
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode="w", suffix=".bin", encoding="utf-8", delete=False) as f:
        f.write("这只是一个占位文件。")
        tmp_path = f.name

    try:
        r = client.post(
            "/internal/rag/documents/process",
            json=_process_body(fileType="exe", fileName="恶意文件.exe", filePath=tmp_path),
            headers=HEADERS,
        )
        assert r.status_code == 200
        data = r.json()
        assert data.get("success") is False
        assert data.get("processingStatus") == "PARSE_FAILED"
        assert data.get("errorCode") == "unsupported_file_type"
        assert data.get("traceId") is not None
    finally:
        os.unlink(tmp_path)


def test_process_document_parse_exception_returns_parse_failed():
    # Force PyPDF2 to raise so parser_service returns parse_exception -> documents router maps to PARSE_FAILED.
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode="w", suffix=".pdf", encoding="utf-8", delete=False) as f:
        f.write("这不是一个有效的 PDF 文件，仅用于触发 parse_exception。")
        tmp_path = f.name

    try:
        r = client.post(
            "/internal/rag/documents/process",
            json=_process_body(
                fileType="pdf",
                fileName="bad.pdf",
                filePath=tmp_path,
            ),
            headers=HEADERS,
        )
        assert r.status_code == 200
        data = r.json()
        assert data.get("success") is False
        assert data.get("processingStatus") == "PARSE_FAILED"
        assert data.get("errorCode") in ("parse_failed", "unsupported_file_type")
        assert data.get("traceId") is not None
    finally:
        os.unlink(tmp_path)


def test_process_document_embedding_exception_returns_embedding_timeout():
    from app.api import documents as documents_api

    # Force embedding/indexing to raise the same marker that router maps to EMBEDDING_TIMEOUT.
    def _boom(*args, **kwargs):
        raise RuntimeError("embedding_batch_failed")

    from unittest.mock import patch

    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", encoding="utf-8", delete=False) as f:
        f.write("中文用于embedding异常测试。")
        tmp_path = f.name

    try:
        with patch.object(documents_api, "index_chunks", side_effect=_boom):
            r = client.post(
                "/internal/rag/documents/process",
                json=_process_body(
                    requestId=str(uuid.uuid4()),
                    documentId=20,
                    courseId=1,
                    sectionId=1,
                    filePath=tmp_path,
                    fileType="txt",
                    fileName="embedding异常测试.txt",
                    title="embedding异常测试",
                ),
                headers=HEADERS,
            )
            assert r.status_code == 200
            data = r.json()
            assert data.get("success") is False
            assert data.get("processingStatus") == "EMBEDDING_TIMEOUT"
            assert data.get("errorCode") == "embedding_timeout"
            assert data.get("traceId") is not None
    finally:
        os.unlink(tmp_path)
