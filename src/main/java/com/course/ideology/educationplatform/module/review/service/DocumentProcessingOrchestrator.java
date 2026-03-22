package com.course.ideology.educationplatform.module.review.service;

import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessRequest;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessResponse;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeChunk;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeChunkRepository;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Orchestrates async document processing: calls Python AI service, persists chunks,
 * and updates document processing status.
 *
 * Runs in the documentProcessingExecutor thread pool.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentProcessingOrchestrator {

    private final KnowledgeDocumentRepository documentRepository;
    private final KnowledgeChunkRepository chunkRepository;
    private final AiServiceClient aiServiceClient;
    private final AuditLogService auditLogService;

    /**
     * Schedule async processing after document approval.
     * Sets status to PROCESSING before handing off to the async method.
     * requestId propagated from the approval action for cross-service tracing.
     */
    public void scheduleProcessing(KnowledgeDocument doc, String requestId) {
        doc.setProcessingStatus(ProcessingStatus.PROCESSING);
        documentRepository.save(doc);
        processAsync(doc.getId(), requestId != null ? requestId : UUID.randomUUID().toString());
    }

    @Async("documentProcessingExecutor")
    @Transactional
    public void processAsync(Long documentId, String requestId) {
        KnowledgeDocument doc = documentRepository.findById(documentId).orElse(null);
        if (doc == null) {
            log.error("Document not found for async processing: documentId={}", documentId);
            return;
        }

        log.info("Starting async document processing: documentId={}, requestId={}", documentId, requestId);

        try {
            DocumentProcessRequest request = DocumentProcessRequest.builder()
                    .requestId(requestId)
                    .documentId(doc.getId())
                    .courseId(doc.getCourseId())
                    .sectionId(doc.getSectionId())
                    .filePath(doc.getStoragePath())
                    .fileType(doc.getFileExt())
                    .fileName(doc.getFileName())
                    .title(doc.getTitle())
                    .versionNo(doc.getVersionNo())
                    .build();

            DocumentProcessResponse response = aiServiceClient.processDocument(request);

            if (response.isSuccess() && response.getChunks() != null) {
                // Idempotent: delete existing chunks before re-inserting on reprocess
                chunkRepository.deleteByDocumentId(documentId);

                List<KnowledgeChunk> chunks = response.getChunks().stream()
                        .map(c -> KnowledgeChunk.builder()
                                .documentId(documentId)
                                .courseId(doc.getCourseId())
                                .sectionId(doc.getSectionId())
                                .chunkNo(c.getChunkNo())
                                .pageNo(c.getPageNo())
                                .chunkText(c.getChunkText())
                                .chunkSummary(c.getChunkSummary())
                                .vectorRef(c.getVectorRef())
                                .build())
                        .collect(Collectors.toList());

                chunkRepository.saveAll(chunks);
                doc.setPreviewText(response.getPreviewText());
                doc.setProcessingStatus(ProcessingStatus.SUCCESS);
                doc.setProcessingError(null);
                log.info("Document processing succeeded: documentId={}, chunks={}, requestId={}",
                        documentId, chunks.size(), requestId);
                auditLogService.log(null, "DOCUMENT_PROCESSING_SUCCESS", "DOCUMENT", documentId, requestId,
                        "{\"chunks\":" + chunks.size() + "}", "SUCCESS");
            } else {
                String errorMsg = response.getErrorMessage() != null
                        ? response.getErrorMessage()
                        : (response.getErrorCode() != null ? response.getErrorCode() : "AI service returned failure");
                doc.setProcessingStatus(ProcessingStatus.FAILED);
                doc.setProcessingError(errorMsg);
                log.error("Document processing failed: documentId={}, reason={}, traceId={}",
                        documentId, errorMsg, response.getTraceId());
                auditLogService.log(null, "DOCUMENT_PROCESSING_FAILED", "DOCUMENT", documentId, requestId,
                        "{\"errorCode\":\"" + response.getErrorCode() + "\",\"traceId\":\"" + response.getTraceId() + "\"}", "FAILED");
            }

        } catch (Exception ex) {
            doc.setProcessingStatus(ProcessingStatus.FAILED);
            doc.setProcessingError("processing_exception: " + ex.getMessage());
            log.error("Document processing exception: documentId={}, requestId={}", documentId, requestId, ex);
            auditLogService.log(null, "DOCUMENT_PROCESSING_EXCEPTION", "DOCUMENT", documentId, requestId,
                    "{\"error\":\"" + ex.getMessage() + "\"}", "FAILED");
        }

        documentRepository.save(doc);
    }
}
