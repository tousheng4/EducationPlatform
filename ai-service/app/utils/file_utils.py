# -*- coding: utf-8 -*-
"""
File utility functions for safe path resolution and MIME type detection.
"""

import os
import mimetypes
from pathlib import Path
from typing import Optional


SUPPORTED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/markdown",
    "text/csv",
}


def resolve_storage_path(storage_path: str, storage_root: str) -> str:
    """
    Resolves a storage path to an absolute path.
    If storage_path is relative, it is joined with storage_root.
    Raises ValueError if the resolved path escapes the storage root (path traversal guard).
    """
    if os.path.isabs(storage_path):
        resolved = os.path.normpath(storage_path)
    else:
        resolved = os.path.normpath(os.path.join(storage_root, storage_path))

    root = os.path.normpath(os.path.abspath(storage_root))
    if not resolved.startswith(root):
        raise ValueError(f"Path traversal attempt detected: {storage_path}")

    return resolved


def is_supported_mime_type(mime_type: str) -> bool:
    """Check if the MIME type is supported for RAG processing."""
    return mime_type.strip().lower() in SUPPORTED_MIME_TYPES


def detect_mime_type(file_path: str) -> Optional[str]:
    """Detect MIME type from file extension."""
    mime_type, _ = mimetypes.guess_type(file_path)
    return mime_type


def safe_filename(filename: str) -> str:
    """
    Strips path separators from a filename to prevent directory traversal.
    Preserves Chinese characters (they are safe in Unicode filenames).
    """
    return Path(filename).name
