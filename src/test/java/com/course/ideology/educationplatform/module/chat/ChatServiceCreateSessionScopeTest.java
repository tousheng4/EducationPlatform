package com.course.ideology.educationplatform.module.chat;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.repository.ChatMessageRepository;
import com.course.ideology.educationplatform.module.chat.repository.ChatSessionRepository;
import com.course.ideology.educationplatform.module.chat.service.ChatService;
import com.course.ideology.educationplatform.module.citation.repository.CitationRecordRepository;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import com.course.ideology.educationplatform.module.learning.repository.LearningRecordRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Chat session creation: teacher/student must belong to class (40301 when not).
 */
@ExtendWith(MockitoExtension.class)
class ChatServiceCreateSessionScopeTest {

    @Mock private ChatSessionRepository sessionRepository;
    @Mock private ChatMessageRepository messageRepository;
    @Mock private CitationRecordRepository citationRepository;
    @Mock private LearningRecordRepository learningRecordRepository;
    @Mock private AiServiceClient aiServiceClient;
    @Mock private AuditLogService auditLogService;
    @Mock private CourseService courseService;

    @InjectMocks
    private ChatService chatService;

    @Test
    void createSession_teacherNotAssignedToClass_throws40301() {
        try (MockedStatic<SecurityUtil> sec = mockStatic(SecurityUtil.class)) {
            sec.when(() -> SecurityUtil.hasRole("COURSE_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("SYS_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("STUDENT")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("TEACHER")).thenReturn(true);

            when(courseService.isTeacherInScope(5L, 100L, 200L)).thenReturn(false);

            BusinessException ex = assertThrows(BusinessException.class,
                    () -> chatService.createSession(5L, 100L, 200L, "My session"));
            assertEquals(40301, ex.getErrorCode().getCode());
            verify(sessionRepository, never()).save(any());
        }
    }

    @Test
    void createSession_studentNotEnrolled_throws40301() {
        try (MockedStatic<SecurityUtil> sec = mockStatic(SecurityUtil.class)) {
            sec.when(() -> SecurityUtil.hasRole("COURSE_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("SYS_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("TEACHER")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("STUDENT")).thenReturn(true);

            when(courseService.isStudentInClass(7L, 300L)).thenReturn(false);

            BusinessException ex = assertThrows(BusinessException.class,
                    () -> chatService.createSession(7L, 100L, 300L, "S"));
            assertEquals(40301, ex.getErrorCode().getCode());
        }
    }

    @Test
    void createSession_teacherInScope_persistsSession() {
        try (MockedStatic<SecurityUtil> sec = mockStatic(SecurityUtil.class)) {
            sec.when(() -> SecurityUtil.hasRole("COURSE_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("SYS_ADMIN")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("STUDENT")).thenReturn(false);
            sec.when(() -> SecurityUtil.hasRole("TEACHER")).thenReturn(true);

            when(courseService.isTeacherInScope(5L, 100L, 200L)).thenReturn(true);
            when(sessionRepository.save(any(ChatSession.class))).thenAnswer(inv -> {
                ChatSession s = inv.getArgument(0);
                s.setId(999L);
                return s;
            });

            ChatSession created = chatService.createSession(5L, 100L, 200L, "OK");
            assertNotNull(created.getId());
            verify(sessionRepository).save(any(ChatSession.class));
        }
    }

    @Test
    void createSession_adminBypassesScopeCheck() {
        try (MockedStatic<SecurityUtil> sec = mockStatic(SecurityUtil.class)) {
            sec.when(() -> SecurityUtil.hasRole("COURSE_ADMIN")).thenReturn(true);

            when(sessionRepository.save(any(ChatSession.class))).thenAnswer(inv -> {
                ChatSession s = inv.getArgument(0);
                s.setId(1L);
                return s;
            });

            chatService.createSession(5L, 100L, 999L, "admin");
            verify(courseService, never()).isTeacherInScope(any(), any(), any());
            verify(courseService, never()).isStudentInClass(any(), any());
        }
    }

    @Test
    void createSession_nullClassGroupId_skipsScopeCheck() {
        try (MockedStatic<SecurityUtil> sec = mockStatic(SecurityUtil.class)) {
            sec.when(() -> SecurityUtil.hasRole("TEACHER")).thenReturn(true);

            when(sessionRepository.save(any(ChatSession.class))).thenAnswer(inv -> {
                ChatSession s = inv.getArgument(0);
                s.setId(2L);
                return s;
            });

            chatService.createSession(5L, 100L, null, "legacy");
            verify(courseService, never()).isTeacherInScope(any(), any(), any());
        }
    }
}
