package com.course.ideology.educationplatform.module.chat;

import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.integration.ai.dto.ChatAnswerResponse;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.chat.dto.ChatMessageResponse;
import com.course.ideology.educationplatform.module.chat.entity.ChatMessage;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.enums.ChatResponseStatus;
import com.course.ideology.educationplatform.module.chat.repository.ChatMessageRepository;
import com.course.ideology.educationplatform.module.chat.repository.ChatSessionRepository;
import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import com.course.ideology.educationplatform.module.citation.repository.CitationRecordRepository;
import com.course.ideology.educationplatform.module.learning.repository.LearningRecordRepository;
import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import com.course.ideology.educationplatform.module.chat.service.ChatService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for ChatService business rules.
 * Key contract rules:
 * - SUCCESS with empty citations must be downgraded to FAILED.
 * - AI service exception must produce FAILED (not exception propagated).
 * - Cross-session access must throw BusinessException (CHAT_SESSION_NOT_OWNED).
 */
class ChatServiceTest {

    @Mock private ChatSessionRepository sessionRepository;
    @Mock private ChatMessageRepository messageRepository;
    @Mock private CitationRecordRepository citationRepository;
    @Mock private LearningRecordRepository learningRecordRepository;
    @Mock private AiServiceClient aiServiceClient;
    @Mock private AuditLogService auditLogService;
    @Mock private CourseService courseService;
    @Mock private KnowledgeDocumentRepository knowledgeDocumentRepository;

    @InjectMocks
    private ChatService chatService;

    private ChatSession session;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        session = ChatSession.builder()
                .id(10L)
                .userId(1L)
                .courseId(100L)
                .classGroupId(200L)
                .build();

        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));

        ChatMessage savedUserMsg = ChatMessage.builder().id(50L).sessionId(10L)
                .role("user").messageText("question").build();
        ChatMessage savedAssistantMsg = ChatMessage.builder().id(51L).sessionId(10L)
                .role("assistant").messageText("").build();

        when(messageRepository.save(any())).thenAnswer(inv -> {
            ChatMessage m = inv.getArgument(0);
            if (m.getId() == null) {
                if ("user".equals(m.getRole())) return savedUserMsg;
                return savedAssistantMsg;
            }
            return m;
        });
        when(messageRepository.findTop10BySessionIdOrderByCreatedAtDesc(10L))
                .thenReturn(Collections.emptyList());
        when(learningRecordRepository.save(any())).thenReturn(null);
        doNothing().when(auditLogService).log(any(), anyString(), anyString(), any(), anyString(), anyString(), anyString());
    }

    // ----------------------------------------------------------------
    // Test: SUCCESS with empty citations -> demoted to FAILED
    // ----------------------------------------------------------------
    @Test
    void sendMessage_successWithNoCitations_demotedToFailed() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("An answer without citation");
        aiResp.setCitations(Collections.emptyList());
        aiResp.setTraceId("trace-001");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-001");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        assertEquals("AI_RESPONSE_CONTRACT_INVALID", result.getErrorCode());
        assertTrue(result.getCitations().isEmpty());
        verify(citationRepository, never()).saveAll(any());
    }

    // ----------------------------------------------------------------
    // Test: SUCCESS with null citations -> demoted to FAILED
    // ----------------------------------------------------------------
    @Test
    void sendMessage_successWithNullCitations_demotedToFailed() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("answer text");
        aiResp.setCitations(null);

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-002");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        verify(citationRepository, never()).saveAll(any());
    }

    // ----------------------------------------------------------------
    // Test: SUCCESS with citation missing quoteText -> demoted to FAILED
    // ----------------------------------------------------------------
    @Test
    void sendMessage_successWithInvalidCitation_demotedToFailed() {
        ChatAnswerResponse.CitationDto badCitation = new ChatAnswerResponse.CitationDto();
        badCitation.setDocumentId(1L);
        badCitation.setQuoteText("   "); // blank

        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("some answer");
        aiResp.setCitations(List.of(badCitation));

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-003");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        verify(citationRepository, never()).saveAll(any());
    }

    // ----------------------------------------------------------------
    // Test: citationRepository.saveAll throws -> downgrade to FAILED
    // ----------------------------------------------------------------
    @Test
    void sendMessage_citationSaveAllThrows_returnsFailedWithContractErrorCode() {
        ChatAnswerResponse.CitationDto citation = new ChatAnswerResponse.CitationDto();
        citation.setDocumentId(10L);
        citation.setQuoteText("relevant text from the document");
        citation.setChunkId(5L);

        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("Proper answer backed by evidence");
        aiResp.setCitations(List.of(citation));
        aiResp.setModelName("gpt-4o");
        aiResp.setTraceId("trace-ok");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);
        when(knowledgeDocumentRepository.findAllById(List.of(10L)))
                .thenReturn(List.of(KnowledgeDocument.builder().id(10L).build()));
        when(citationRepository.saveAll(any())).thenThrow(new RuntimeException("db down"));

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-007");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        assertEquals("CITATION_PERSISTENCE_FAILED", result.getErrorCode());
        assertNotNull(result.getErrorCode());
        assertTrue(result.getCitations().isEmpty());
    }

    // ----------------------------------------------------------------
    // Test: requestId propagated into both user + assistant messages
    // ----------------------------------------------------------------
    @Test
    void sendMessage_propagatesRequestIdIntoSavedMessages() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("NO_EVIDENCE");
        aiResp.setAnswer("");
        aiResp.setCitations(Collections.emptyList());

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-rid-123");
        assertEquals(ChatResponseStatus.NO_EVIDENCE, result.getResponseStatus());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<ChatMessage> captor = ArgumentCaptor.forClass(ChatMessage.class);
        verify(messageRepository, times(2)).save(captor.capture());
        List<ChatMessage> savedArgs = captor.getAllValues();

        assertEquals("req-rid-123", savedArgs.get(0).getRequestId(), "user message must carry requestId");
        assertEquals("req-rid-123", savedArgs.get(1).getRequestId(), "assistant message must carry requestId");
    }

    // ----------------------------------------------------------------
    // Test: AI service throws exception -> FAILED with error code
    // ----------------------------------------------------------------
    @Test
    void sendMessage_aiServiceThrows_returnsFailed() {
        when(aiServiceClient.answerQuestion(any()))
                .thenThrow(new RuntimeException("Connection refused"));

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-004");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        assertEquals("AI_SERVICE_UNAVAILABLE", result.getErrorCode());
    }

    // ----------------------------------------------------------------
    // Test: valid SUCCESS with proper citation -> stored correctly
    // ----------------------------------------------------------------
    @Test
    void sendMessage_validSuccess_citationsSaved() {
        ChatAnswerResponse.CitationDto citation = new ChatAnswerResponse.CitationDto();
        citation.setDocumentId(10L);
        citation.setQuoteText("relevant text from the document");
        citation.setChunkId(5L);

        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("Proper answer backed by evidence");
        aiResp.setCitations(List.of(citation));
        aiResp.setModelName("gpt-4o");
        aiResp.setTraceId("trace-ok");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);
        when(knowledgeDocumentRepository.findAllById(List.of(10L)))
                .thenReturn(List.of(KnowledgeDocument.builder().id(10L).build()));
        when(citationRepository.saveAll(any())).thenReturn(List.of());

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-005");

        assertEquals(ChatResponseStatus.SUCCESS, result.getResponseStatus());
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<CitationRecord>> captor = ArgumentCaptor.forClass(List.class);
        verify(citationRepository).saveAll(captor.capture());
        List<CitationRecord> saved = captor.getValue();
        assertEquals(1, saved.size());
        assertEquals(10L, saved.get(0).getDocumentId());
    }

    @Test
    void sendMessage_successWithStaleDocumentCitation_savesOnlyExistingDocumentCitations() {
        ChatAnswerResponse.CitationDto staleCitation = new ChatAnswerResponse.CitationDto();
        staleCitation.setDocumentId(10047L);
        staleCitation.setQuoteText("stale text from an old vector index");
        staleCitation.setChunkNo(25);

        ChatAnswerResponse.CitationDto validCitation = new ChatAnswerResponse.CitationDto();
        validCitation.setDocumentId(10L);
        validCitation.setQuoteText("current document text");
        validCitation.setChunkNo(1);

        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("SUCCESS");
        aiResp.setAnswer("Answer backed by at least one current document");
        aiResp.setCitations(List.of(staleCitation, validCitation));
        aiResp.setTraceId("trace-stale");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);
        when(knowledgeDocumentRepository.findAllById(List.of(10047L, 10L)))
                .thenReturn(List.of(KnowledgeDocument.builder().id(10L).build()));
        when(citationRepository.saveAll(any())).thenReturn(List.of());

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-stale");

        assertEquals(ChatResponseStatus.SUCCESS, result.getResponseStatus());
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<CitationRecord>> captor = ArgumentCaptor.forClass(List.class);
        verify(citationRepository).saveAll(captor.capture());
        List<CitationRecord> saved = captor.getValue();
        assertEquals(1, saved.size());
        assertEquals(10L, saved.get(0).getDocumentId());
    }

    // ----------------------------------------------------------------
    // Test: NO_EVIDENCE is passed through correctly
    // ----------------------------------------------------------------
    @Test
    void sendMessage_outOfScope_passedThrough() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("OUT_OF_SCOPE");
        aiResp.setAnswer("");
        aiResp.setCitations(Collections.emptyList());

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "weather?", "req-oos");

        assertEquals(ChatResponseStatus.OUT_OF_SCOPE, result.getResponseStatus());
        verify(citationRepository, never()).saveAll(any());
    }

    @Test
    void sendMessage_failedFromAi_preservesErrorCode() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("FAILED");
        aiResp.setAnswer("");
        aiResp.setErrorCode("model_timeout");
        aiResp.setErrorMessage("upstream timeout");
        aiResp.setCitations(Collections.emptyList());
        aiResp.setTraceId("trace-fail");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-fail");

        assertEquals(ChatResponseStatus.FAILED, result.getResponseStatus());
        assertEquals("model_timeout", result.getErrorCode());
        verify(citationRepository, never()).saveAll(any());
    }

    @Test
    void sendMessage_noEvidence_storedCorrectly() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("NO_EVIDENCE");
        aiResp.setAnswer("");
        aiResp.setCitations(Collections.emptyList());

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "question", "req-006");

        assertEquals(ChatResponseStatus.NO_EVIDENCE, result.getResponseStatus());
        verify(citationRepository, never()).saveAll(any());
    }

    @Test
    void sendMessage_generalAnswer_passedThroughWithoutCitations() {
        ChatAnswerResponse aiResp = new ChatAnswerResponse();
        aiResp.setResponseStatus("GENERAL_ANSWER");
        aiResp.setAnswer("【说明】本回答未引用本课程知识库。通识参考内容。");
        aiResp.setCitations(Collections.emptyList());
        aiResp.setModelName("deepseek-chat");

        when(aiServiceClient.answerQuestion(any())).thenReturn(aiResp);

        ChatMessageResponse result = chatService.sendMessage(10L, 1L, "你好", "req-gen");

        assertEquals(ChatResponseStatus.GENERAL_ANSWER, result.getResponseStatus());
        assertEquals("【说明】本回答未引用本课程知识库。通识参考内容。", result.getAnswer());
        verify(citationRepository, never()).saveAll(any());
    }

    // ----------------------------------------------------------------
    // Test: cross-session access rejected
    // ----------------------------------------------------------------
    @Test
    void sendMessage_wrongUser_throwsForbidden() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> chatService.sendMessage(10L, 999L, "question", "req-007"));
        assertEquals(41041, ex.getErrorCode().getCode());
    }

    // ----------------------------------------------------------------
    // Test: session not found throws NOT_FOUND
    // ----------------------------------------------------------------
    @Test
    void sendMessage_sessionNotFound_throwsNotFound() {
        when(sessionRepository.findById(99L)).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> chatService.sendMessage(99L, 1L, "question", "req-008"));
        assertEquals(40401, ex.getErrorCode().getCode());
    }
}
