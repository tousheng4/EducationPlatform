package com.course.ideology.educationplatform.module.chat;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.security.AuthenticatedUser;
import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.repository.ChatMessageRepository;
import com.course.ideology.educationplatform.module.chat.repository.ChatSessionRepository;
import com.course.ideology.educationplatform.module.chat.service.ChatService;
import com.course.ideology.educationplatform.module.citation.repository.CitationRecordRepository;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import com.course.ideology.educationplatform.module.learning.repository.LearningRecordRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Cross-class chat session creation must return FORBIDDEN (40301) when teacher is not assigned.
 */
class ChatServiceSessionScopeTest {

    @Mock private ChatSessionRepository sessionRepository;
    @Mock private ChatMessageRepository messageRepository;
    @Mock private CitationRecordRepository citationRepository;
    @Mock private LearningRecordRepository learningRecordRepository;
    @Mock private AiServiceClient aiServiceClient;
    @Mock private AuditLogService auditLogService;
    @Mock private CourseService courseService;

    @InjectMocks
    private ChatService chatService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createSession_teacherNotInClassGroup_forbidden40301() {
        AuthenticatedUser principal = new AuthenticatedUser(9L, "teacher", List.of("TEACHER"));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))));

        when(courseService.isTeacherInScope(9L, 100L, 200L)).thenReturn(false);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> chatService.createSession(9L, 100L, 200L, "Chat"));
        assertEquals(40301, ex.getErrorCode().getCode());
        verify(sessionRepository, never()).save(any());
    }

    @Test
    void createSession_teacherInScope_succeeds() {
        AuthenticatedUser principal = new AuthenticatedUser(9L, "teacher", List.of("TEACHER"));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))));

        when(courseService.isTeacherInScope(9L, 100L, 200L)).thenReturn(true);
        when(sessionRepository.save(any(ChatSession.class))).thenAnswer(inv -> {
            ChatSession s = inv.getArgument(0);
            return ChatSession.builder()
                    .id(1L)
                    .userId(s.getUserId())
                    .courseId(s.getCourseId())
                    .classGroupId(s.getClassGroupId())
                    .sessionTitle(s.getSessionTitle())
                    .build();
        });

        ChatSession session = chatService.createSession(9L, 100L, 200L, "OK");
        assertEquals(100L, session.getCourseId());
        verify(sessionRepository).save(any());
    }
}
