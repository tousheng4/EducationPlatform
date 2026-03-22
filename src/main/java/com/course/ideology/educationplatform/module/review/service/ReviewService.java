package com.course.ideology.educationplatform.module.review.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.review.entity.ReviewRecord;
import com.course.ideology.educationplatform.module.review.repository.ReviewRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Review service. Handles approve/reject decisions and triggers async AI processing on approval.
 * Idempotency: approving an already-APPROVED document returns state conflict without re-triggering processing.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final KnowledgeDocumentRepository documentRepository;
    private final ReviewRecordRepository reviewRecordRepository;
    private final DocumentProcessingOrchestrator processingOrchestrator;
    private final AuditLogService auditLogService;

    @Transactional
    public void approveDocument(Long documentId, Long reviewerId, String comment, String requestId) {
        KnowledgeDocument doc = findDocumentOrThrow(documentId);

        if (doc.getReviewStatus() == ReviewStatus.APPROVED) {
            throw new BusinessException(ErrorCode.DOCUMENT_REVIEW_STATE_INVALID,
                    "Document is already approved: " + documentId);
        }

        doc.setReviewStatus(ReviewStatus.APPROVED);
        doc.setReviewerId(reviewerId);
        doc.setReviewedAt(LocalDateTime.now());
        documentRepository.save(doc);

        saveReviewRecord(documentId, reviewerId, ReviewStatus.APPROVED, comment);
        auditLogService.log(reviewerId, "DOCUMENT_APPROVED", "DOCUMENT", documentId, requestId,
                "{\"documentId\":" + documentId + "}", "SUCCESS");

        processingOrchestrator.scheduleProcessing(doc, requestId);
        log.info("Document approved and processing scheduled: documentId={}, reviewerId={}", documentId, reviewerId);
    }

    @Transactional
    public void rejectDocument(Long documentId, Long reviewerId, String comment, String requestId) {
        KnowledgeDocument doc = findDocumentOrThrow(documentId);

        if (doc.getReviewStatus() == ReviewStatus.REJECTED) {
            throw new BusinessException(ErrorCode.DOCUMENT_REVIEW_STATE_INVALID,
                    "Document is already rejected: " + documentId);
        }

        doc.setReviewStatus(ReviewStatus.REJECTED);
        doc.setReviewerId(reviewerId);
        doc.setReviewedAt(LocalDateTime.now());
        documentRepository.save(doc);

        saveReviewRecord(documentId, reviewerId, ReviewStatus.REJECTED, comment);
        auditLogService.log(reviewerId, "DOCUMENT_REJECTED", "DOCUMENT", documentId, requestId,
                "{\"documentId\":" + documentId + ",\"comment\":\"" + (comment != null ? comment : "") + "\"}", "SUCCESS");
        log.info("Document rejected: documentId={}, reviewerId={}", documentId, reviewerId);
    }

    @Transactional
    public void triggerReprocess(Long documentId, Long requesterId, String requestId) {
        KnowledgeDocument doc = findDocumentOrThrow(documentId);

        if (doc.getReviewStatus() != ReviewStatus.APPROVED) {
            throw new BusinessException(ErrorCode.DOCUMENT_REVIEW_STATE_INVALID,
                    "Only approved documents can be reprocessed: " + documentId);
        }

        if (doc.getProcessingStatus() == ProcessingStatus.PROCESSING) {
            throw new BusinessException(ErrorCode.DOCUMENT_PROCESSING_STATE_INVALID,
                    "Document is already being processed: " + documentId);
        }

        doc.setProcessingStatus(ProcessingStatus.NOT_PROCESSED);
        doc.setProcessingError(null);
        documentRepository.save(doc);

        processingOrchestrator.scheduleProcessing(doc, requestId);
        auditLogService.log(requesterId, "DOCUMENT_REPROCESS", "DOCUMENT", documentId, requestId,
                "{\"documentId\":" + documentId + "}", "SUCCESS");
        log.info("Document reprocess triggered: documentId={}, requesterId={}", documentId, requesterId);
    }

    @Transactional(readOnly = true)
    public List<ReviewRecord> getReviewHistory(Long documentId) {
        return reviewRecordRepository.findByDocumentIdOrderByCreatedAtDesc(documentId);
    }

    private KnowledgeDocument findDocumentOrThrow(Long documentId) {
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Document not found: " + documentId));
    }

    private void saveReviewRecord(Long documentId, Long reviewerId, ReviewStatus decision, String comment) {
        ReviewRecord record = ReviewRecord.builder()
                .documentId(documentId)
                .reviewerId(reviewerId)
                .decision(decision)
                .action(decision)
                .comment(comment)
                .build();
        reviewRecordRepository.save(record);
    }
}
