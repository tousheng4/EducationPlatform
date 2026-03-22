# -*- coding: utf-8 -*-
"""
Health check endpoint for the AI service.
Called by Java backend SystemController to verify AI service availability.
"""

import os
from datetime import datetime, timezone
from fastapi import APIRouter
from fastapi.responses import JSONResponse

from ..core.config import settings

router = APIRouter()


@router.get("/health")
async def health_check():
    """
    Returns the health status of the AI service and its components.
    HTTP 200 = healthy or degraded (check 'status' field).
    HTTP 503 = service completely unavailable.
    """
    components = {}

    # Check LLM provider config
    components["llm_provider"] = "ok" if settings.llm_api_key else "unconfigured"

    # Check embedding config
    components["embedding_model"] = "ok" if settings.embedding_api_key else "unconfigured"

    # Check vector index directory
    vector_dir = settings.vector_index_dir
    if os.path.isdir(vector_dir):
        index_files = [f for f in os.listdir(vector_dir) if f.endswith(".index")]
        components["vector_index"] = "ok" if index_files else "uninitialized"
    else:
        components["vector_index"] = "directory_missing"

    # Check storage dirs
    components["upload_storage"] = "ok" if os.path.isdir(settings.upload_root) else "directory_missing"

    # Determine overall status
    critical_issues = [
        k for k, v in components.items()
        if v in ("directory_missing",)
    ]

    if critical_issues:
        overall_status = "degraded"
    else:
        overall_status = "ok"

    return {
        "status": overall_status,
        "version": "2.0.0-phase2",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "environment": settings.app_env,
        "components": components,
    }
