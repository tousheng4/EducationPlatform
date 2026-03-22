package com.course.ideology.educationplatform.module.review;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.review.repository.ReviewRecordRepository;
import com.course.ideology.educationplatform.module.review.service.DocumentProcessingOrchestrator;
import com.course.ideology.educationplatform.module.review.service.ReviewService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for ReviewService business rules.
 * - Already-approved document must not be re-approved.
 * - Only APPROVED documents can be reprocessed.
 * - PROCESSING documents must not be re-triggered.
 * - Review record must be written on approve/reject.
 */
class ReviewServiceTest {

    @Mock private KnowledgeDocumentRepository documentRepository;
    @Mock private ReviewRecordRepository reviewRecordRepository;
    @Mock private DocumentProcessingOrchestrator processingOrchestrator;
    @Mock private AuditLogService auditLogService;

    @InjectMocks
    private ReviewService reviewService;

    private KnowledgeDocument pendingDoc;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        pendingDoc = KnowledgeDocument.builder()
                .id(1L)
                .courseId(100L)
                .sectionId(1L)
                .title("Test Document")
                .uploaderId(5L)
                .fileName("test.pdf")
                .fileExt("pdf")
                .fileSize(1024L)
                .storagePath("/storage/test.pdf")
                .versionNo("1.0")
                .reviewStatus(ReviewStatus.PENDING)
                .processingStatus(ProcessingStatus.NOT_PROCESSED)
                .build();

        when(documentRepository.findById(1L)).thenReturn(Optional.of(pendingDoc));
        when(documentRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(reviewRecordRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        doNothing().when(auditLogService).log(any(), anyString(), anyString(), any(), anyString(), anyString(), anyString());
        doNothing().when(processingOrchestrator).scheduleProcessing(any(), anyString());
    }

    // ----------------------------------------------------------------
    // approveDocument
    // ----------------------------------------------------------------

    @Test
    void approve_pendingDocument_setsApprovedAndSchedulesProcessing() {
        reviewService.approveDocument(1L, 10L, "Looks good", "req-001");

        assertEquals(ReviewStatus.APPROVED, pendingDoc.getReviewStatus());
        assertEquals(10L, pendingDoc.getReviewerId());
        verify(processingOrchestrator).scheduleProcessing(eq(pendingDoc), eq("req-001"));
        verify(reviewRecordRepository).save(argThat(r -> r.getDecision() == ReviewStatus.APPROVED));
    }

    @Test
    void approve_alreadyApprovedDocument_throwsStateConflict() {
        pendingDoc.setReviewStatus(ReviewStatus.APPROVED);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> reviewService.approveDocument(1L, 10L, "again", "req-002"));
        assertEquals(41031, ex.getErrorCode().getCode());
        verify(processingOrchestrator, never()).scheduleProcessing(any(), any());
    }

    @Test
    void approve_auditLogWritten() {
        reviewService.approveDocument(1L, 10L, "ok", "req-003");

        verify(auditLogService).log(eq(10L), eq("DOCUMENT_APPROVED"), eq("DOCUMENT"),
                eq(1L), eq("req-003"), anyString(), eq("SUCCESS"));
    }

    // ----------------------------------------------------------------
    // rejectDocument
    // ----------------------------------------------------------------

    @Test
    void reject_pendingDocument_setsRejected() {
        reviewService.rejectDocument(1L, 10L, "Needs revision", "req-004");

        assertEquals(ReviewStatus.REJECTED, pendingDoc.getReviewStatus());
        verify(reviewRecordRepository).save(argThat(r -> r.getDecision() == ReviewStatus.REJECTED));
        verify(processingOrchestrator, never()).scheduleProcessing(any(), any());
    }

    @Test
    void reject_alreadyRejectedDocument_throwsStateConflict() {
        pendingDoc.setReviewStatus(ReviewStatus.REJECTED);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> reviewService.rejectDocument(1L, 10L, "again", "req-005"));
        assertEquals(41031, ex.getErrorCode().getCode());
    }

    // ----------------------------------------------------------------
    // triggerReprocess
    // ----------------------------------------------------------------

    @Test
    void reprocess_approvedAndNotProcessing_schedulesProcessing() {
        pendingDoc.setReviewStatus(ReviewStatus.APPROVED);
        pendingDoc.setProcessingStatus(ProcessingStatus.FAILED);

        reviewService.triggerReprocess(1L, 20L, "req-006");

        assertEquals(ProcessingStatus.NOT_PROCESSED, pendingDoc.getProcessingStatus());
        verify(processingOrchestrator).scheduleProcessing(eq(pendingDoc), eq("req-006"));
    }

    @Test
    void reprocess_notApprovedDocument_throwsStateConflict() {
        pendingDoc.setReviewStatus(ReviewStatus.PENDING);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> reviewService.triggerReprocess(1L, 20L, "req-007"));
        assertEquals(41031, ex.getErrorCode().getCode());
    }

    @Test
    void reprocess_alreadyProcessing_throwsStateConflict() {
        pendingDoc.setReviewStatus(ReviewStatus.APPROVED);
        pendingDoc.setProcessingStatus(ProcessingStatus.PROCESSING);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> reviewService.triggerReprocess(1L, 20L, "req-008"));
        assertEquals(41032, ex.getErrorCode().getCode());
    }
}
