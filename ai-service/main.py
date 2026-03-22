# -*- coding: utf-8 -*-
"""
Education Platform AI Service — Phase 5 (RAG Integration)
Python 3.9+ / FastAPI

Endpoints:
  GET  /health                           — service health check
  POST /internal/rag/documents/process   — synchronous parse→chunk→embed→index
  POST /internal/rag/chat/answer         — full RAG Q&A pipeline

All Java→Python requests must carry X-Internal-Key header.
"""

import os
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.core.config import settings
from app.api.documents import router as documents_router
from app.api.chat import router as chat_router
from app.api.health import router as health_router


# ── Logging configuration ─────────────────────────────────────────────────────

logger.remove()
logger.add(
    sys.stdout,
    format=(
        "<green>{time:YYYY-MM-DD HH:mm:ss}</green> | "
        "<level>{level: <8}</level> | "
        "<cyan>{name}</cyan>:<cyan>{line}</cyan> | "
        "{message}"
    ),
    level=settings.log_level,
    colorize=True,
    enqueue=True,
)
logger.add(
    "logs/ai-service.log",
    rotation="50 MB",
    retention="14 days",
    encoding="utf-8",
    level=settings.log_level,
    enqueue=True,
)


# ── Startup / Shutdown ────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Validate required directories and optionally warm up embedding model."""
    for path in [
        settings.vector_index_dir,
        settings.upload_root,
        settings.processed_root,
    ]:
        os.makedirs(path, exist_ok=True)
        logger.info("Storage directory ensured: {}", path)

    os.makedirs("logs", exist_ok=True)

    # Warm up sentence-transformers model at startup to avoid cold-start latency
    if not settings.llm_api_key:
        logger.info("No LLM_API_KEY — using sentence-transformers for embeddings (offline mode).")
        try:
            from app.services.embedding_service import embed_text
            _ = embed_text("warmup")
            logger.info("Sentence-transformers model warmed up.")
        except Exception as exc:
            logger.warning("Embedding model warmup failed (non-fatal): {}", exc)
    else:
        logger.info("LLM_API_KEY configured — using API-based embeddings.")

    logger.info(
        "AI Service started: env={} llm_model={} vector_dir={}",
        settings.app_env, settings.llm_model, settings.vector_index_dir,
    )
    yield
    logger.info("AI Service shutting down.")


# ── Application ────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Course Ideology AI Service",
    description=(
        "RAG-based knowledge Q&A service for the Education Platform. "
        "All endpoints require X-Internal-Key authentication."
    ),
    version="5.0.0",
    docs_url="/docs" if settings.is_dev else None,
    redoc_url="/redoc" if settings.is_dev else None,
    lifespan=lifespan,
)

# Allow internal traffic from Java backend (same host or Docker network)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)

# ── Register routers ──────────────────────────────────────────────────────────
app.include_router(health_router)
app.include_router(documents_router)
app.include_router(chat_router)


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.is_dev,
        log_level=settings.log_level.lower(),
    )
