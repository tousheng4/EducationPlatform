# -*- coding: utf-8 -*-
"""
Centralized logging configuration using loguru.
All log messages should be in English to avoid encoding issues in log files.
"""

import sys
from loguru import logger
from .config import settings


def configure_logging() -> None:
    """Configure loguru logger for the application."""
    logger.remove()  # Remove default handler

    log_format = (
        "<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | "
        "<level>{level: <8}</level> | "
        "<cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> | "
        "<level>{message}</level>"
    )

    # Console handler — UTF-8 encoded
    logger.add(
        sys.stdout,
        format=log_format,
        level=settings.log_level,
        colorize=True,
        encoding="utf-8",
    )

    # File handler in production
    if not settings.is_dev:
        logger.add(
            "logs/ai-service.log",
            format=log_format,
            level="INFO",
            rotation="100 MB",
            retention="30 days",
            compression="gz",
            encoding="utf-8",
        )

    logger.info("Logging configured. Level={}, Env={}", settings.log_level, settings.app_env)
