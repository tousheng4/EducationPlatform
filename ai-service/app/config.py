# -*- coding: utf-8 -*-
"""
AI service configuration loaded from environment variables.
All defaults are safe for local development.
"""
import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Service identity
    app_name: str = "EducationPlatform AI Service"
    internal_key: str = os.getenv("AI_INTERNAL_KEY", "dev-internal-key-change-in-prod")

    # DeepSeek API
    deepseek_api_key: str = os.getenv("DEEPSEEK_API_KEY", "")
    deepseek_api_base_url: str = os.getenv("DEEPSEEK_API_BASE_URL", "https://api.deepseek.com")
    deepseek_model: str = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

    # HTTP proxy (optional, for reaching DeepSeek API through a proxy)
    http_proxy_host: str = os.getenv("HTTP_PROXY_HOST", "")
    http_proxy_port: str = os.getenv("HTTP_PROXY_PORT", "")

    # Storage
    storage_root_path: str = os.getenv("STORAGE_ROOT_PATH", "./storage")

    # RAG retrieval settings
    retrieval_top_k: int = 5
    retrieval_min_score: float = 0.5  # Below this threshold -> NO_EVIDENCE

    # Context window: max history rounds passed to LLM
    max_history_rounds: int = 5

    # Timeouts
    llm_timeout_seconds: int = 60
    embedding_timeout_seconds: int = 30

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
