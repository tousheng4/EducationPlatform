package com.course.ideology.educationplatform.integration.ai.dto;

import lombok.Data;

import java.util.List;

/**
 * Response from Python AI service after document processing.
 * processingStatus: SUCCESS | FAILED | EMPTY_CONTENT | PARSE_FAILED | EMBEDDING_TIMEOUT
 * Java-Python contract (FROZEN).
 */
@Data
public class DocumentProcessResponse {

    private boolean success;
    private String processingStatus;
    private String previewText;
    private String errorCode;
    private String errorMessage;
    private String traceId;
    private List<ChunkDto> chunks;

    @Data
    public static class ChunkDto {
        private Integer chunkNo;
        private Integer pageNo;
        private String chunkText;
        private String chunkSummary;
        private String vectorRef;
    }
}
