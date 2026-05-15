package com.course.ideology.educationplatform.module.chat.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.chat.dto.ChatMessageDto;
import com.course.ideology.educationplatform.module.chat.dto.ChatMessageResponse;
import com.course.ideology.educationplatform.module.chat.dto.TeacherChatSessionDto;
import com.course.ideology.educationplatform.module.chat.entity.ChatMessage;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.service.ChatService;
import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import com.course.ideology.educationplatform.module.citation.repository.CitationRecordRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Chat session and message endpoints.
 * Frontend must NEVER call Python AI service directly.
 */
@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final CitationRecordRepository citationRecordRepository;

    @PostMapping("/sessions")
    public ApiResponse<ChatSession> createSession(@RequestBody CreateSessionRequest body,
                                                   HttpServletRequest request) {
        Long userId = SecurityUtil.currentUserId();
        ChatSession session = chatService.createSession(userId, body.getCourseId(),
                body.getClassGroupId(), body.getTitle());
        return ApiResponse.success(session, RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/sessions")
    public ApiResponse<List<ChatSession>> getSessions(HttpServletRequest request) {
        return ApiResponse.success(
                chatService.getUserSessions(SecurityUtil.currentUserId()),
                RequestIdUtil.getRequestId(request));
    }

    /**
     * Teacher view: list all chat sessions for courses/classes they are assigned to.
     * Query param courseId is optional.
     */
    @GetMapping("/teacher/sessions")
    public ApiResponse<List<TeacherChatSessionDto>> getTeacherSessions(
            @RequestParam(required = false) Long courseId,
            HttpServletRequest request) {
        return ApiResponse.success(
                chatService.getTeacherChatSessions(SecurityUtil.currentUserId(), courseId),
                RequestIdUtil.getRequestId(request));
    }

    @PatchMapping("/sessions/{sessionId}")
    public ApiResponse<ChatSession> patchSession(@PathVariable Long sessionId,
                                                @Valid @RequestBody PatchSessionRequest body,
                                                HttpServletRequest request) {
        ChatSession updated = chatService.renameSession(sessionId, SecurityUtil.currentUserId(), body.getTitle());
        return ApiResponse.success(updated, RequestIdUtil.getRequestId(request));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ApiResponse<Void> deleteSession(@PathVariable Long sessionId, HttpServletRequest request) {
        chatService.deleteSession(sessionId, SecurityUtil.currentUserId());
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/sessions/{sessionId}/messages")
    public ApiResponse<List<ChatMessageDto>> getMessages(@PathVariable Long sessionId,
                                                       HttpServletRequest request) {
        return ApiResponse.success(
                chatService.getSessionMessages(sessionId, SecurityUtil.currentUserId()),
                RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/sessions/{sessionId}/messages")
    public ApiResponse<ChatMessageResponse> sendMessage(@PathVariable Long sessionId,
                                                         @Valid @RequestBody SendMessageRequest body,
                                                         HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        Long userId = SecurityUtil.currentUserId();
        ChatMessageResponse response = chatService.sendMessage(sessionId, userId, body.getMessage(), requestId);
        return ApiResponse.success(response, requestId);
    }

    @GetMapping("/messages/{assistantMessageId}/citations")
    public ApiResponse<List<CitationRecord>> getCitations(@PathVariable Long assistantMessageId,
                                                           HttpServletRequest request) {
        return ApiResponse.success(
                citationRecordRepository.findByMessageIdOrderByChunkNoAsc(assistantMessageId),
                RequestIdUtil.getRequestId(request));
    }

    @Data
    static class CreateSessionRequest {
        private Long courseId;
        private Long classGroupId;
        private String title;
    }

    @Data
    static class SendMessageRequest {
        @NotBlank(message = "Message cannot be blank")
        private String message;
    }

    @Data
    static class PatchSessionRequest {
        @NotBlank(message = "Title cannot be blank")
        @Size(max = 255)
        private String title;
    }
}
