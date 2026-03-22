package com.course.ideology.educationplatform.module.chat.entity;

import com.course.ideology.educationplatform.module.chat.enums.ChatResponseStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Individual message in a chat session.
 * role: "user" or "assistant".
 * response_status only applies to assistant messages.
 * message_text uses NVARCHAR(MAX) for Chinese content of any length.
 */
@Entity
@Table(name = "chat_messages", indexes = {
        @Index(name = "idx_cm_session_id", columnList = "session_id"),
        @Index(name = "idx_cm_response_status", columnList = "response_status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(name = "role", nullable = false, length = 20)
    private String role;

    @Column(name = "message_text", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String messageText;

    @Column(name = "response_status", length = 20)
    @Enumerated(EnumType.STRING)
    private ChatResponseStatus responseStatus;

    @Column(name = "error_code", length = 50)
    private String errorCode;

    @Column(name = "error_message", columnDefinition = "NVARCHAR(500)")
    private String errorMessage;

    @Column(name = "model_name", length = 100)
    private String modelName;

    @Column(name = "request_id", length = 100)
    private String requestId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
