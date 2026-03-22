# -*- coding: utf-8 -*-
"""
Pydantic request models for the AI service API.
Field names and aliases MUST match Java DTOs exactly.

Java source: integration.ai.dto.DocumentProcessRequest
Java source: integration.ai.dto.ChatAnswerRequest
Jackson serializes camelCase field names — Python receives them as-is.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class DocumentProcessRequest(BaseModel):
    """
    Request from Java backend to process a document for RAG indexing.
    Java DTO: DocumentProcessRequest.java
    All fields match Java camelCase field names via aliases.
    """
    request_id: str = Field(..., alias="requestId")
    document_id: int = Field(..., alias="documentId")
    course_id: int = Field(..., alias="courseId")
    section_id: Optional[int] = Field(None, alias="sectionId")
    file_path: str = Field(..., alias="filePath")
    file_type: str = Field(..., alias="fileType")
    file_name: str = Field(..., alias="fileName")
    title: str = Field(...)
    version_no: Optional[str] = Field(None, alias="versionNo")

    model_config = {"populate_by_name": True}


class HistoryMessage(BaseModel):
    """A single turn in the chat conversation history."""
    role: str          # "user" | "assistant"
    content: str


class ChatAnswerRequest(BaseModel):
    """
    Request from Java backend to answer a student question via RAG.
    Java DTO: ChatAnswerRequest.java
    """
    request_id: str = Field(..., alias="requestId")
    session_id: int = Field(..., alias="sessionId")
    user_id: int = Field(..., alias="userId")
    course_id: int = Field(..., alias="courseId")
    class_group_id: Optional[int] = Field(None, alias="classGroupId")
    question: str
    history: List[HistoryMessage] = Field(default_factory=list)

    model_config = {"populate_by_name": True}
