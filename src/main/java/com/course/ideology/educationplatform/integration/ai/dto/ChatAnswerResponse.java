package com.course.ideology.educationplatform.integration.ai.dto;

import lombok.Data;

import java.util.List;

/**
 * Response from Python AI service for a chat question.
 * responseStatus: SUCCESS | GENERAL_ANSWER | NO_EVIDENCE | OUT_OF_SCOPE | FAILED
 *
 * Java-Python contract (FROZEN):
 * - responseStatus=SUCCESS requires: answer non-null, citations.size >= 1,
 *   each citation has documentId and quoteText non-null.
 * - Java MUST reject SUCCESS with empty citations (downgrade to FAILED).
 * - traceId must be passed through for cross-service log correlation.
 */
@Data
public class ChatAnswerResponse {

    private String responseStatus;
    private String answer;
    private List<CitationDto> citations;
    private boolean isOutOfScope;
    private boolean hasSufficientEvidence;
    private String modelName;
    private String errorCode;
    private String errorMessage;
    private String traceId;

    @Data
    public static class CitationDto {
        private Long documentId;
        private Long chunkId;
        private String documentTitle;
        private String sectionTitle;
        private Integer pageNo;
        private Integer chunkNo;
        private String quoteText;
    }
}
