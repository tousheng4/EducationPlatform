# -*- coding: utf-8 -*-
"""
Application configuration loaded from environment variables.
All secrets must come from environment — never hardcode them.

Loads `.env` from (in order): repository root, then `ai-service/.env` (override).
Without this, variables only in a file are invisible — `os.getenv` only sees the process environment.
"""

import os
from functools import lru_cache
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

# Monorepo root (parent of `ai-service/`) then service-local overrides
_ai_service_root = Path(__file__).resolve().parents[2]
_repo_root = _ai_service_root.parent
load_dotenv(_repo_root / ".env")
load_dotenv(_ai_service_root / ".env", override=True)


def _clean_env_secret(value: str) -> str:
    """
    Normalize secrets from .env / OS env: trim whitespace, drop BOM, strip stray quotes.

    DeepSeek 401 messages like ``api key: ****c90" is invalid`` usually mean a literal ``"``
    was included (e.g. ``LLM_API_KEY="sk-...`` with an extra ``"`` on the line, or unbalanced quotes).
    """
    if not value:
        return ""
    v = value.strip()
    if v.startswith("\ufeff"):
        v = v.lstrip("\ufeff").strip()
    while len(v) >= 2 and v[0] in "\"'" and v[0] == v[-1]:
        v = v[1:-1].strip()
    v = v.strip('"').strip("'").strip()
    return v


def _resolved_llm_api_key() -> str:
    return _clean_env_secret(os.getenv("LLM_API_KEY") or os.getenv("DEEPSEEK_API_KEY") or "")


_RESOLVED_LLM_KEY = _resolved_llm_api_key()
_emb_raw = os.getenv("EMBEDDING_API_KEY")
_RESOLVED_EMBEDDING_KEY = _clean_env_secret(_emb_raw) if _emb_raw else _RESOLVED_LLM_KEY


class Settings:
    # Service identity
    app_name: str = os.getenv("APP_NAME", "course-ideology-ai-service")
    app_env: str = os.getenv("APP_ENV", "dev")
    log_level: str = os.getenv("LOG_LEVEL", "INFO")

    # Server
    host: str = os.getenv("AI_SERVICE_HOST", "0.0.0.0")
    port: int = int(os.getenv("AI_SERVICE_PORT", "8000"))

    # Internal API key (shared secret with Java backend)
    internal_api_key: str = os.getenv("AI_INTERNAL_KEY", "dev-internal-key-change-in-prod")

    # LLM provider (DeepSeek compatible OpenAI API)
    llm_base_url: str = os.getenv("LLM_BASE_URL", "https://api.deepseek.com/v1")
    llm_api_key: str = _RESOLVED_LLM_KEY
    llm_model: str = os.getenv("LLM_MODEL", "deepseek-chat")
    llm_timeout_s: float = float(os.getenv("MODEL_HTTP_TIMEOUT_MS", "60000")) / 1000

    # MiniMax LLM provider (Anthropic-compatible API)
    minimax_api_key: str = _clean_env_secret(os.getenv("MINIMAX_API_KEY", ""))
    minimax_base_url: str = os.getenv("MINIMAX_BASE_URL", "https://api.minimaxi.com/anthropic")
    minimax_model: str = os.getenv("MINIMAX_MODEL", "MiniMax-M2.7")

    # Embedding provider
    embedding_base_url: str = os.getenv("EMBEDDING_BASE_URL", os.getenv("LLM_BASE_URL", "https://api.deepseek.com/v1"))
    embedding_api_key: str = _RESOLVED_EMBEDDING_KEY
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
    # "local" to use sentence-transformers, "api" to use remote embedding API
    embedding_provider: str = os.getenv("EMBEDDING_PROVIDER", "local")

    # Storage paths
    upload_root: str = os.getenv("UPLOAD_ROOT_DIR", "./storage/uploads")
    processed_root: str = os.getenv("PROCESSED_ROOT_DIR", "./storage/processed")
    vector_index_dir: str = os.getenv("VECTOR_INDEX_DIR", "./storage/vector_index")
    preview_root: str = os.getenv("PREVIEW_ROOT_DIR", "./storage/previews")

    # HTTP proxy (for outbound LLM calls behind corporate proxy)
    http_proxy: Optional[str] = os.getenv("HTTP_PROXY") or None
    https_proxy: Optional[str] = os.getenv("HTTPS_PROXY") or None

    # Chunking defaults
    default_chunk_size: int = int(os.getenv("DEFAULT_CHUNK_SIZE", "512"))
    default_chunk_overlap: int = int(os.getenv("DEFAULT_CHUNK_OVERLAP", "64"))
    default_top_k: int = int(os.getenv("DEFAULT_TOP_K", "5"))

    # Retrieval thresholds
    min_evidence_score: float = float(os.getenv("MIN_EVIDENCE_SCORE", "0.30"))

    # Timeout settings (ms → s)
    ai_connect_timeout_s: float = float(os.getenv("AI_HTTP_CONNECT_TIMEOUT_MS", "3000")) / 1000
    ai_read_timeout_s: float = float(os.getenv("AI_HTTP_READ_TIMEOUT_MS", "30000")) / 1000

    @property
    def is_dev(self) -> bool:
        return self.app_env == "dev"

    @property
    def proxies(self) -> Optional[dict]:
        if self.http_proxy or self.https_proxy:
            return {
                "http://": self.http_proxy,
                "https://": self.https_proxy,
            }
        return None


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
