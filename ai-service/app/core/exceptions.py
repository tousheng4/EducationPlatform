# -*- coding: utf-8 -*-
"""
Application-level exceptions and error codes.
Error codes are prefixed AI_ to match the Java-Python contract.
"""

from fastapi import HTTPException


class AiServiceError(Exception):
    """Base class for all AI service errors."""
    def __init__(self, error_code: str, message: str, status_code: int = 500):
        self.error_code = error_code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class FileNotFoundError(AiServiceError):
    def __init__(self, path: str):
        super().__init__("AI_001", f"File not found at path: {path}", 400)


class UnsupportedFileTypeError(AiServiceError):
    def __init__(self, mime_type: str):
        super().__init__("AI_002", f"Unsupported file type: {mime_type}", 400)


class FileParseError(AiServiceError):
    def __init__(self, detail: str):
        super().__init__("AI_003", f"File parse error: {detail}", 500)


class EmbeddingModelError(AiServiceError):
    def __init__(self, detail: str):
        super().__init__("AI_004", f"Embedding model unavailable: {detail}", 503)


class LlmProviderError(AiServiceError):
    def __init__(self, detail: str):
        super().__init__("AI_005", f"LLM provider error: {detail}", 503)


class VectorIndexError(AiServiceError):
    def __init__(self, course_id: int):
        super().__init__("AI_006", f"Vector index not initialized for courseId={course_id}", 409)


class InvalidRequestError(AiServiceError):
    def __init__(self, detail: str):
        super().__init__("AI_008", f"Invalid request parameters: {detail}", 400)


class DuplicateRequestError(AiServiceError):
    def __init__(self, request_id: str):
        super().__init__("AI_009", f"Duplicate requestId: {request_id}", 409)


# Error code constants (for reference)
class ErrorCodes:
    FILE_NOT_FOUND = "AI_001"
    UNSUPPORTED_FILE_TYPE = "AI_002"
    FILE_PARSE_ERROR = "AI_003"
    EMBEDDING_MODEL_ERROR = "AI_004"
    LLM_PROVIDER_ERROR = "AI_005"
    VECTOR_INDEX_ERROR = "AI_006"
    REQUEST_TIMEOUT = "AI_007"
    INVALID_REQUEST = "AI_008"
    DUPLICATE_REQUEST = "AI_009"
