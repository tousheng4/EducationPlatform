# -*- coding: utf-8 -*-
"""
Health endpoint smoke tests.
Run with: pytest tests/test_health.py -v
"""

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_returns_200():
    response = client.get("/health")
    assert response.status_code == 200


def test_health_response_has_status():
    response = client.get("/health")
    data = response.json()
    assert "status" in data
    assert data["status"] in ("ok", "degraded", "error")


def test_health_response_has_components():
    response = client.get("/health")
    data = response.json()
    assert "components" in data
    assert isinstance(data["components"], dict)


def test_health_response_has_timestamp():
    response = client.get("/health")
    data = response.json()
    assert "timestamp" in data
