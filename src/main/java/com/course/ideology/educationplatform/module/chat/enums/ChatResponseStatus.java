package com.course.ideology.educationplatform.module.chat.enums;

/**
 * Chat message response status. Strictly enforced by ChatService contract validation.
 * SUCCESS requires at least 1 CitationRecord.
 * GENERAL_ANSWER: general LLM reply without KB citations; message must state it is not from course materials (enforced in AI prompt).
 * NO_EVIDENCE / OUT_OF_SCOPE: legacy; AI service may still return them for compatibility.
 * FAILED must be written to audit log with error details.
 */
public enum ChatResponseStatus {
    SUCCESS,
    /** General-knowledge LLM answer when RAG has no usable evidence; no citations persisted. */
    GENERAL_ANSWER,
    NO_EVIDENCE,
    OUT_OF_SCOPE,
    FAILED
}
