package com.course.ideology.educationplatform.module.chat.dto;

import com.course.ideology.educationplatform.module.chat.entity.ChatMessage;
import com.course.ideology.educationplatform.module.chat.enums.ChatResponseStatus;
import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Chat message DTO with embedded citations for GET /messages endpoint.
 */
@Data
@Builder
public class ChatMessageDto {
    private Long id;
    private Long sessionId;
    private String role;
    private String messageText;
    private ChatResponseStatus responseStatus;
    private String errorCode;
    private String errorMessage;
    private String modelName;
    private String requestId;
    private LocalDateTime createdAt;
    private List<CitationRecord> citations;

    public static ChatMessageDto fromEntity(ChatMessage msg, List<CitationRecord> citations) {
        return ChatMessageDto.builder()
                .id(msg.getId())
                .sessionId(msg.getSessionId())
                .role(msg.getRole())
                .messageText(msg.getMessageText())
                .responseStatus(msg.getResponseStatus())
                .errorCode(msg.getErrorCode())
                .errorMessage(msg.getErrorMessage())
                .modelName(msg.getModelName())
                .requestId(msg.getRequestId())
                .createdAt(msg.getCreatedAt())
                .citations(citations)
                .build();
    }
}
