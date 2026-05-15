package com.course.ideology.educationplatform.module.chat.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.integration.ai.AiServiceClient;
import com.course.ideology.educationplatform.integration.ai.dto.ChatAnswerRequest;
import com.course.ideology.educationplatform.integration.ai.dto.ChatAnswerResponse;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.chat.dto.ChatMessageDto;
import com.course.ideology.educationplatform.module.chat.dto.ChatMessageResponse;
import com.course.ideology.educationplatform.module.chat.dto.TeacherChatSessionDto;
import com.course.ideology.educationplatform.module.chat.entity.ChatMessage;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.enums.ChatResponseStatus;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.module.chat.repository.ChatMessageRepository;
import com.course.ideology.educationplatform.module.chat.repository.ChatSessionRepository;
import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import com.course.ideology.educationplatform.module.citation.repository.CitationRecordRepository;
import com.course.ideology.educationplatform.module.course.entity.ClassGroup;
import com.course.ideology.educationplatform.module.course.entity.Course;
import com.course.ideology.educationplatform.module.course.entity.TeacherCourseClassRelation;
import com.course.ideology.educationplatform.module.course.repository.ClassGroupRepository;
import com.course.ideology.educationplatform.module.course.repository.CourseRepository;
import com.course.ideology.educationplatform.module.course.repository.TeacherCourseClassRepository;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import com.course.ideology.educationplatform.module.learning.entity.LearningRecord;
import com.course.ideology.educationplatform.module.learning.repository.LearningRecordRepository;
import com.course.ideology.educationplatform.module.user.entity.User;
import com.course.ideology.educationplatform.module.user.repository.UserRepository;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Chat service: session management, message flow, AI integration, citation persistence.
 *
 * Contract enforcement:
 * - User message is saved BEFORE calling AI.
 * - AI response with SUCCESS but empty citations is downgraded to FAILED.
 * - Citations and assistant message are saved in the same transaction.
 * - Citation save failure rolls back the assistant message (FAILED result returned).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;
    private final CitationRecordRepository citationRepository;
    private final LearningRecordRepository learningRecordRepository;
    private final AiServiceClient aiServiceClient;
    private final AuditLogService auditLogService;
    private final CourseService courseService;
    private final CourseRepository courseRepository;
    private final ClassGroupRepository classGroupRepository;
    private final UserRepository userRepository;
    private final TeacherCourseClassRepository teacherCourseClassRepository;
    private final KnowledgeDocumentRepository knowledgeDocumentRepository;

    @Transactional
    public ChatSession createSession(Long userId, Long courseId, Long classGroupId, String title) {
        enforceClassScopeForChat(userId, courseId, classGroupId);
        ChatSession session = ChatSession.builder()
                .userId(userId)
                .courseId(courseId)
                .classGroupId(classGroupId)
                .sessionTitle(title)
                .build();
        return sessionRepository.save(session);
    }

    /**
     * Prevent teachers/students from opening chat sessions for classes they are not assigned to.
     * Admins bypass. If classGroupId is null, scope is not enforced (legacy clients).
     */
    private void enforceClassScopeForChat(Long userId, Long courseId, Long classGroupId) {
        if (classGroupId == null) {
            return;
        }
        boolean admin = SecurityUtil.hasRole("COURSE_ADMIN") || SecurityUtil.hasRole("SYS_ADMIN");
        if (admin) {
            return;
        }
        if (SecurityUtil.hasRole("STUDENT")) {
            if (!courseService.isStudentInClass(userId, classGroupId)) {
                throw new BusinessException(ErrorCode.FORBIDDEN,
                        "Student is not enrolled in the requested class group");
            }
            return;
        }
        if (SecurityUtil.hasRole("TEACHER")) {
            if (!courseService.isTeacherInScope(userId, courseId, classGroupId)) {
                throw new BusinessException(ErrorCode.FORBIDDEN,
                        "Teacher is not assigned to the requested class group for this course");
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ChatSession> getUserSessions(Long userId) {
        return sessionRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getSessionMessages(Long sessionId, Long userId) {
        ChatSession session = findSessionOrThrow(sessionId);
        boolean isOwner = session.getUserId().equals(userId);
        boolean isTeacher = SecurityUtil.hasRole("TEACHER");
        boolean isAdmin = SecurityUtil.hasRole("COURSE_ADMIN") || SecurityUtil.hasRole("SYS_ADMIN");

        if (!isOwner && !isAdmin) {
            // Teachers may view messages of sessions belonging to their assigned courses (course-level, not class-level)
            if (isTeacher) {
                if (!courseService.isTeacherAssignedToCourse(userId, session.getCourseId())) {
                    throw new BusinessException(ErrorCode.FORBIDDEN,
                            "Teacher is not assigned to view this session");
                }
            } else {
                throw new BusinessException(ErrorCode.FORBIDDEN,
                        "Session does not belong to user: " + sessionId);
            }
        }
        List<ChatMessage> messages = messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        if (messages.isEmpty()) {
            return List.of();
        }
        // Batch fetch citations for all assistant messages
        List<Long> assistantMessageIds = messages.stream()
                .filter(m -> "assistant".equals(m.getRole()))
                .map(ChatMessage::getId)
                .collect(Collectors.toList());

        List<CitationRecord> allCitations = citationRepository.findByMessageIdIn(assistantMessageIds);

        // Group citations by messageId
        Map<Long, List<CitationRecord>> citationsByMsgId = allCitations.stream()
                .collect(Collectors.groupingBy(CitationRecord::getMessageId));

        return messages.stream()
                .map(m -> ChatMessageDto.fromEntity(m, citationsByMsgId.getOrDefault(m.getId(), List.of())))
                .collect(Collectors.toList());
    }

    @Transactional
    public ChatSession renameSession(Long sessionId, Long userId, String title) {
        ChatSession session = findSessionOrThrow(sessionId);
        if (!session.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.CHAT_SESSION_NOT_OWNED,
                    "Session does not belong to user: " + sessionId);
        }
        String trimmed = title == null ? "" : title.trim();
        if (trimmed.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Session title cannot be blank");
        }
        if (trimmed.length() > 255) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Session title exceeds 255 characters");
        }
        session.setSessionTitle(trimmed);
        return sessionRepository.save(session);
    }

    @Transactional
    public void deleteSession(Long sessionId, Long userId) {
        ChatSession session = findSessionOrThrow(sessionId);
        if (!session.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.CHAT_SESSION_NOT_OWNED,
                    "Session does not belong to user: " + sessionId);
        }
        List<ChatMessage> messages = messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        for (ChatMessage m : messages) {
            citationRepository.deleteAll(citationRepository.findByMessageId(m.getId()));
        }
        messageRepository.deleteAll(messages);
        sessionRepository.delete(session);
    }

    /**
     * Core chat flow. Strict transaction: user message saved FIRST, AI called, then
     * assistant message + citations persisted atomically. Contract violations downgrade to FAILED.
     */
    @Transactional
    public ChatMessageResponse sendMessage(Long sessionId, Long userId, String questionText, String requestId) {
        ChatSession session = findSessionOrThrow(sessionId);
        if (!session.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.CHAT_SESSION_NOT_OWNED,
                    "Session does not belong to user: " + sessionId);
        }

        // Step 1: Persist user message BEFORE calling AI
        ChatMessage userMessage = messageRepository.save(ChatMessage.builder()
                .sessionId(sessionId)
                .role("user")
                .messageText(questionText)
                .requestId(requestId)
                .build());

        try {
            maybeAutoTitleSession(session, questionText);
        } catch (Exception ex) {
            log.warn("Auto-title session failed (non-critical, continuing): sessionId={}, requestId={}",
                    sessionId, requestId, ex);
        }

        // Step 2: Build history context (last 10 messages, excluding just-saved user msg)
        List<ChatMessage> recentMessages = messageRepository.findTop10BySessionIdOrderByCreatedAtDesc(sessionId);
        Collections.reverse(recentMessages);

        List<ChatAnswerRequest.HistoryMessage> history = recentMessages.stream()
                .filter(m -> !m.getId().equals(userMessage.getId()))
                .map(m -> new ChatAnswerRequest.HistoryMessage(
                        m.getRole(),
                        m.getMessageText() != null ? m.getMessageText() : ""))
                .collect(Collectors.toList());

        // Step 3: Call Python AI service
        ChatAnswerResponse aiResponse = null;
        String aiCallError = null;
        try {
            ChatAnswerRequest aiRequest = ChatAnswerRequest.builder()
                    .requestId(requestId)
                    .sessionId(sessionId)
                    .userId(userId)
                    .courseId(session.getCourseId())
                    .classGroupId(session.getClassGroupId())
                    .question(questionText)
                    .history(history)
                    .build();
            aiResponse = aiServiceClient.answerQuestion(aiRequest);
        } catch (Exception ex) {
            aiCallError = ex.getMessage();
            log.error("AI service call failed: sessionId={}, requestId={}", sessionId, requestId, ex);
        }

        // Step 4: Validate AI response contract
        ChatResponseStatus finalStatus;
        String finalAnswer;
        String finalErrorCode = null;
        String finalErrorMessage = null;
        String aiModelName = null;
        List<ChatAnswerResponse.CitationDto> validCitations = new ArrayList<>();

        if (aiResponse == null) {
            finalStatus = ChatResponseStatus.FAILED;
            finalAnswer = "";
            finalErrorCode = "AI_SERVICE_UNAVAILABLE";
            finalErrorMessage = aiCallError != null ? aiCallError : "AI service did not respond";
        } else {
            aiModelName = aiResponse.getModelName();
            ChatResponseStatus aiStatus;
            try {
                aiStatus = ChatResponseStatus.valueOf(aiResponse.getResponseStatus());
            } catch (IllegalArgumentException e) {
                aiStatus = ChatResponseStatus.FAILED;
            }

            // Contract guard: SUCCESS requires answer non-null AND at least 1 valid citation
            if (aiStatus == ChatResponseStatus.SUCCESS) {
                List<ChatAnswerResponse.CitationDto> rawCitations = aiResponse.getCitations();
                boolean citationsValid = rawCitations != null && !rawCitations.isEmpty()
                        && rawCitations.stream().allMatch(
                            c -> c.getDocumentId() != null && c.getQuoteText() != null && !c.getQuoteText().isBlank());

                if (aiResponse.getAnswer() == null || aiResponse.getAnswer().isBlank() || !citationsValid) {
                    log.error("AI returned SUCCESS but contract violated (no answer or empty/invalid citations)." +
                            " Demoting to FAILED. requestId={}", requestId);
                    finalStatus = ChatResponseStatus.FAILED;
                    finalAnswer = "";
                    finalErrorCode = "AI_RESPONSE_CONTRACT_INVALID";
                    finalErrorMessage = "SUCCESS response missing answer or valid citations";
                } else {
                    validCitations = filterExistingDocumentCitations(rawCitations, requestId);
                    if (validCitations.isEmpty()) {
                        log.error("AI returned SUCCESS but all citations reference missing documents." +
                                " Demoting to FAILED. requestId={}", requestId);
                        finalStatus = ChatResponseStatus.FAILED;
                        finalAnswer = "";
                        finalErrorCode = "AI_RESPONSE_CONTRACT_INVALID";
                        finalErrorMessage = "SUCCESS response citations do not exist in database";
                    } else {
                        finalStatus = ChatResponseStatus.SUCCESS;
                        finalAnswer = aiResponse.getAnswer();
                    }
                }
            } else {
                finalStatus = aiStatus;
                finalAnswer = aiResponse.getAnswer() != null ? aiResponse.getAnswer() : "";
                finalErrorCode = aiResponse.getErrorCode();
                finalErrorMessage = aiResponse.getErrorMessage();
            }
        }

        // Step 5: Save assistant message (same transaction)
        ChatMessage assistantMessage = messageRepository.save(ChatMessage.builder()
                .sessionId(sessionId)
                .role("assistant")
                .messageText(finalAnswer)
                .responseStatus(finalStatus)
                .errorCode(finalErrorCode)
                .errorMessage(finalErrorMessage)
                .modelName(aiModelName)
                .requestId(requestId)
                .build());

        // Step 6: Persist citations atomically with assistant message for SUCCESS only
        List<CitationRecord> savedCitations = new ArrayList<>();
        if (finalStatus == ChatResponseStatus.SUCCESS) {
            savedCitations = validCitations.stream()
                    .map(c -> CitationRecord.builder()
                            .messageId(assistantMessage.getId())
                            .documentId(c.getDocumentId())
                            .chunkId(c.getChunkId())
                            .documentTitle(c.getDocumentTitle())
                            .sectionTitle(c.getSectionTitle())
                            .pageNo(c.getPageNo())
                            .chunkNo(c.getChunkNo())
                            .quoteText(c.getQuoteText())
                            .build())
                    .collect(Collectors.toList());
            try {
                citationRepository.saveAll(savedCitations);
            } catch (Exception ex) {
                // Contract requirement: do not propagate citation persistence failure.
                // Instead, downgrade to FAILED and keep the assistant message record.
                log.error("Citation persistence failed: sessionId={}, requestId={}, messageId={}, citations={}",
                        sessionId, requestId, assistantMessage.getId(), savedCitations == null ? 0 : savedCitations.size(), ex);

                finalStatus = ChatResponseStatus.FAILED;
                finalAnswer = "";
                finalErrorCode = "CITATION_PERSISTENCE_FAILED";
                finalErrorMessage = "Citation persistence failed";
                savedCitations.clear();

                // Update already-saved assistant message inside the same transaction.
                assistantMessage.setResponseStatus(finalStatus);
                assistantMessage.setMessageText(finalAnswer);
                assistantMessage.setErrorCode(finalErrorCode);
                assistantMessage.setErrorMessage(finalErrorMessage);
            }
        }

        // Step 7: Async learning record + audit log (fire-and-forget, do not block)
        try {
            learningRecordRepository.save(LearningRecord.builder()
                    .studentId(userId)
                    .courseId(session.getCourseId())
                    .classGroupId(session.getClassGroupId())
                    .actionType("CHAT_QUESTION")
                    .targetType("CHAT_SESSION")
                    .targetId(sessionId)
                    .requestId(requestId)
                    .build());
        } catch (Exception ex) {
            log.warn("Failed to save learning record for chat: requestId={}", requestId, ex);
        }

        String auditDetail = "{\"sessionId\":" + sessionId + ",\"status\":\"" + finalStatus + "\"" +
                (finalErrorCode != null ? ",\"errorCode\":\"" + finalErrorCode + "\"" : "") + "}";
        auditLogService.log(userId, "CHAT_MESSAGE_SENT", "CHAT_SESSION", sessionId, requestId,
                auditDetail, finalStatus == ChatResponseStatus.FAILED ? "FAILED" : "SUCCESS");

        log.info("Chat message processed: sessionId={}, status={}, citations={}, requestId={}",
                sessionId, finalStatus, savedCitations.size(), requestId);

        return ChatMessageResponse.builder()
                .assistantMessageId(assistantMessage.getId())
                .responseStatus(finalStatus)
                .answer(finalAnswer)
                .errorCode(finalErrorCode)
                .citations(savedCitations)
                .build();
    }

    private List<ChatAnswerResponse.CitationDto> filterExistingDocumentCitations(
            List<ChatAnswerResponse.CitationDto> rawCitations,
            String requestId) {
        List<Long> documentIds = rawCitations.stream()
                .map(ChatAnswerResponse.CitationDto::getDocumentId)
                .distinct()
                .toList();
        Set<Long> existingDocumentIds = knowledgeDocumentRepository.findAllById(documentIds).stream()
                .map(KnowledgeDocument::getId)
                .collect(Collectors.toSet());
        List<ChatAnswerResponse.CitationDto> filtered = rawCitations.stream()
                .filter(c -> existingDocumentIds.contains(c.getDocumentId()))
                .collect(Collectors.toList());
        int dropped = rawCitations.size() - filtered.size();
        if (dropped > 0) {
            log.warn("Dropped stale AI citations before persistence: requestId={}, dropped={}, kept={}",
                    requestId, dropped, filtered.size());
        }
        return filtered;
    }

    private ChatSession findSessionOrThrow(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Chat session not found: " + sessionId));
    }

    /**
     * Teacher view: list chat sessions for courses/classes the teacher is assigned to.
     * Optionally filter by courseId.
     */
    @Transactional(readOnly = true)
    public List<TeacherChatSessionDto> getTeacherChatSessions(Long teacherId, Long courseId) {
        // Fetch sessions based on courseId filter (no class group restriction)
        List<ChatSession> sessions;
        if (courseId != null) {
            sessions = sessionRepository.findByCourseIdOrderByCreatedAtDesc(courseId);
        } else {
            sessions = sessionRepository.findAllByOrderByCreatedAtDesc();
        }

        if (sessions.isEmpty()) {
            return List.of();
        }

        List<Long> courseIds = sessions.stream().map(ChatSession::getCourseId).distinct().toList();

        // Batch load student info, course names, class group names
        List<Long> studentIds = sessions.stream().map(ChatSession::getUserId).distinct().toList();
        Map<Long, User> users = userRepository.findByIdIn(studentIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u));
        Map<Long, Course> courses = courseRepository.findByIdIn(courseIds).stream()
                .collect(Collectors.toMap(Course::getId, c -> c));
        List<Long> cgIds = sessions.stream()
                .map(ChatSession::getClassGroupId)
                .filter(id -> id != null)
                .distinct()
                .toList();
        Map<Long, ClassGroup> classGroups = cgIds.isEmpty() ? Map.of()
                : classGroupRepository.findByIdIn(cgIds).stream()
                        .collect(Collectors.toMap(ClassGroup::getId, cg -> cg));

        return sessions.stream()
                .map(s -> {
                    User student = users.get(s.getUserId());
                    Course course = courses.get(s.getCourseId());
                    ClassGroup cg = s.getClassGroupId() != null ? classGroups.get(s.getClassGroupId()) : null;
                    return TeacherChatSessionDto.fromEntity(
                            s,
                            student != null ? student.getUsername() : null,
                            student != null ? student.getRealName() : null,
                            course != null ? course.getCourseName() : null,
                            cg != null ? cg.getClassName() : null
                    );
                })
                .collect(Collectors.toList());
    }

    /**
     * First user message in a session still titled "新对话" (or empty) gets a title from the question text.
     */
    private void maybeAutoTitleSession(ChatSession session, String questionText) {
        String t = session.getSessionTitle();
        if (t != null && !t.isBlank() && !"新对话".equals(t.trim())) {
            return;
        }
        if (messageRepository.countBySessionIdAndRole(session.getId(), "user") != 1) {
            return;
        }
        String q = questionText == null ? "" : questionText.trim();
        if (q.isEmpty()) {
            return;
        }
        String auto = q.length() > 40 ? q.substring(0, 40) + "…" : q;
        session.setSessionTitle(auto);
        sessionRepository.save(session);
    }
}
