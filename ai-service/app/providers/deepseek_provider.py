# -*- coding: utf-8 -*-
"""
DeepSeek API provider (OpenAI-compatible).
Handles LLM chat completions and text embeddings.
Supports HTTP proxy configuration for environments behind a corporate proxy.
"""

from typing import List, Optional
from loguru import logger
from openai import OpenAI

from app.core.config import settings

_client: Optional[OpenAI] = None


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        kwargs = {
            "api_key": settings.llm_api_key,
            "base_url": settings.llm_base_url,
            "timeout": settings.llm_timeout_s,
        }

        if settings.proxies:
            try:
                import httpx
                kwargs["http_client"] = httpx.Client(proxies=settings.proxies)
                logger.info("DeepSeek client using HTTP proxy: {}", settings.http_proxy)
            except ImportError:
                logger.warning("httpx not installed; proxy setting ignored.")

        _client = OpenAI(**kwargs)
        logger.info("DeepSeek client initialized. base_url={}", settings.llm_base_url)
    return _client


def chat_completion(messages: List[dict], model: str = None) -> str:
    """
    Call DeepSeek chat completion API.
    messages: list of {"role": "user"|"assistant"|"system", "content": "..."}
    Returns the assistant's reply text.
    """
    model = model or settings.llm_model
    try:
        client = _get_client()
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.1,
            max_tokens=2048,
        )
        return response.choices[0].message.content
    except Exception as e:
        logger.error("DeepSeek chat completion failed: {}", str(e))
        raise


def get_embedding(text: str, model: str = None) -> List[float]:
    """
    Get text embedding vector from OpenAI-compatible embedding API.
    """
    model = model or settings.embedding_model
    try:
        client = _get_client()
        response = client.embeddings.create(
            model=model,
            input=text,
            encoding_format="float",
        )
        return response.data[0].embedding
    except Exception as e:
        logger.error("Embedding failed: text_len={}, error={}", len(text), str(e))
        raise
