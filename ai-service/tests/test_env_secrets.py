# -*- coding: utf-8 -*-
"""Sanity checks for secret normalization from .env-style strings."""

from app.core.config import _clean_env_secret


def test_clean_env_secret_strips_balanced_double_quotes():
    assert _clean_env_secret('"sk-test"') == "sk-test"


def test_clean_env_secret_strips_trailing_stray_quote():
    assert _clean_env_secret('sk-test"') == "sk-test"


def test_clean_env_secret_strips_bom():
    assert _clean_env_secret("\ufeffsk-test") == "sk-test"
