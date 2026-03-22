package com.course.ideology.educationplatform.module.review;

import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessRequest;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessResponse;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeChunkRepository;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.review.service.DocumentProcessingOrchestrator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Document AI pipeline outcomes: success persists chunks; AI failure marks document FAILED.
 */
class DocumentProcessingOrchestratorTest {

    @Mock private KnowledgeDocumentRepository documentRepository;
    @Mock private KnowledgeChunkRepository chunkRepository;
    @Mock private AiServiceClient aiServiceClient;
    @Mock private AuditLogService auditLogService;

    @InjectMocks
    private DocumentProcessingOrchestrator orchestrator;

    private KnowledgeDocument doc;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        doc = KnowledgeDocument.builder()
                .id(7L)
                .courseId(1L)
                .sectionId(2L)
                .title("Doc")
                .fileName("a.pdf")
                .fileExt("pdf")
                .storagePath("/tmp/a.pdf")
                .versionNo("1.0")
                .reviewStatus(ReviewStatus.APPROVED)
                .processingStatus(ProcessingStatus.PROCESSING)
                .build();
        when(documentRepository.findById(7L)).thenReturn(Optional.of(doc));
        when(documentRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        doNothing().when(auditLogService).log(any(), anyString(), anyString(), any(), anyString(), anyString(), anyString());
    }

    @Test
    void processAsync_success_savesChunksAndMarksSuccess() {
        DocumentProcessResponse.ChunkDto chunk = new DocumentProcessResponse.ChunkDto();
        chunk.setChunkNo(1);
        chunk.setChunkText("evidence text");
        chunk.setVectorRef("course_1_doc_7_chunk_1");

        DocumentProcessResponse resp = new DocumentProcessResponse();
        resp.setSuccess(true);
        resp.setChunks(List.of(chunk));
        resp.setPreviewText("preview");
        resp.setTraceId("t1");

        when(aiServiceClient.processDocument(any(DocumentProcessRequest.class))).thenReturn(resp);
        when(chunkRepository.saveAll(anyList())).thenReturn(List.of());

        orchestrator.processAsync(7L, "req-orchestrator-1");

        verify(chunkRepository).deleteByDocumentId(7L);
        verify(chunkRepository).saveAll(anyList());
        assertEquals(ProcessingStatus.SUCCESS, doc.getProcessingStatus());
        assertNull(doc.getProcessingError());
    }

    @Test
    void processAsync_aiFailure_setsFailedAndError() {
        DocumentProcessResponse resp = new DocumentProcessResponse();
        resp.setSuccess(false);
        resp.setErrorCode("parse_failed");
        resp.setErrorMessage("cannot read file");
        resp.setTraceId("t2");

        when(aiServiceClient.processDocument(any())).thenReturn(resp);

        orchestrator.processAsync(7L, "req-orchestrator-2");

        assertEquals(ProcessingStatus.FAILED, doc.getProcessingStatus());
        assertNotNull(doc.getProcessingError());

        ArgumentCaptor<String> actionCaptor = ArgumentCaptor.forClass(String.class);
        verify(auditLogService).log(isNull(), actionCaptor.capture(), eq("DOCUMENT"), eq(7L),
                eq("req-orchestrator-2"), anyString(), eq("FAILED"));
        assertEquals("DOCUMENT_PROCESSING_FAILED", actionCaptor.getValue());
    }

    @Test
    void processAsync_propagatesRequestIdToClient() {
        DocumentProcessResponse resp = new DocumentProcessResponse();
        resp.setSuccess(false);
        resp.setErrorCode("x");
        resp.setTraceId("t3");
        when(aiServiceClient.processDocument(any())).thenReturn(resp);

        orchestrator.processAsync(7L, "rid-999");

        ArgumentCaptor<DocumentProcessRequest> cap = ArgumentCaptor.forClass(DocumentProcessRequest.class);
        verify(aiServiceClient).processDocument(cap.capture());
        assertEquals("rid-999", cap.getValue().getRequestId());
    }
}
