package com.course.ideology.educationplatform.integration.ai.dto;

import lombok.Builder;
import lombok.Data;
import lombok.extern.jackson.Jacksonized;

import java.util.List;

/**
 * Request sent to Python AI service for RAG-based question answering.
 * history is capped at last N rounds to control cost.
 * Java-Python contract: field names must match Python FastAPI Pydantic schema.
 */
@Jacksonized
@Data
@Builder
public class ChatAnswerRequest {

    private String requestId;
    private Long sessionId;
    private Long userId;
    private Long courseId;
    private Long classGroupId;
    private String question;
    private List<HistoryMessage> history;

    @Data
    public static class HistoryMessage {
        private final String role;
        private final String content;
    }
}
