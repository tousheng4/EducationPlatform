package com.course.ideology.educationplatform.integration.ai.dto;

import lombok.Builder;
import lombok.Data;

/**
 * Request sent to Python AI service for document processing.
 * Java -> Python contract (FROZEN). Field names match Python FastAPI Pydantic schema.
 */
@Data
@Builder
public class DocumentProcessRequest {
    private String requestId;
    private Long documentId;
    private Long courseId;
    private Long sectionId;
    private String filePath;
    private String fileType;
    private String fileName;
    private String title;
    private String versionNo;
}
