# -*- coding: utf-8 -*-
"""
MiniMax API provider (Anthropic-compatible).
Handles LLM chat completions only (embeddings handled by separate provider).
"""

from typing import List, Optional
from loguru import logger
from anthropic import Anthropic

from app.core.config import settings

_client: Optional[Anthropic] = None


def _get_client() -> Anthropic:
    global _client
    if _client is None:
        kwargs = {
            "api_key": settings.minimax_api_key,
            "base_url": settings.minimax_base_url,
        }

        if settings.proxies:
            try:
                import httpx
                kwargs["http_client"] = httpx.Client(proxies=settings.proxies)
                logger.info("MiniMax client using HTTP proxy: {}", settings.http_proxy)
            except ImportError:
                logger.warning("httpx not installed; proxy setting ignored.")

        _client = Anthropic(**kwargs)
        logger.info("MiniMax client initialized. base_url={}", settings.minimax_base_url)
    return _client


def chat_completion(messages: List[dict], model: str = None) -> str:
    """
    Call MiniMax chat completion API (Anthropic-compatible).
    messages: list of {"role": "user"|"assistant"|"system", "content": "..."}
    Returns the assistant's reply text.
    """
    model = model or settings.minimax_model
    try:
        client = _get_client()

        # Convert messages format from OpenAI style to Anthropic style
        anthropic_messages = []
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "system":
                # Anthropic uses system parameter instead of system message
                continue
            elif role == "user":
                # MiniMax requires content as list with type/text format
                anthropic_messages.append({"role": "user", "content": [{"type": "text", "text": content}]})
            elif role == "assistant":
                anthropic_messages.append({"role": "assistant", "content": [{"type": "text", "text": content}]})

        # Get system prompt if exists
        system_prompt = None
        for msg in messages:
            if msg.get("role") == "system":
                system_prompt = msg.get("content", "")
                break

        response = client.messages.create(
            model=model,
            messages=anthropic_messages,
            system=system_prompt,
            temperature=1.0,  # MiniMax recommended: 1.0
            max_tokens=2048,
        )

        if not response.content:
            logger.error("MiniMax response has no content")
            raise ValueError("MiniMax response has no content")

        # Extract text from response content blocks
        answer_parts = []
        for block in response.content:
            if hasattr(block, 'text') and block.text:
                answer_parts.append(block.text)

        answer_text = "\n".join(answer_parts)
        logger.debug("MiniMax answer: len={}", len(answer_text))
        return answer_text
    except Exception as e:
        logger.error("MiniMax chat completion failed: {}", str(e))
        raise
