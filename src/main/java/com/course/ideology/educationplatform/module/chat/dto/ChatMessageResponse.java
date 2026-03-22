package com.course.ideology.educationplatform.module.chat.dto;

import com.course.ideology.educationplatform.module.chat.enums.ChatResponseStatus;
import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import lombok.Builder;
import lombok.Data;

import java.util.List;

/**
 * Structured response returned to frontend after processing a chat message.
 * Citations are only present when responseStatus == SUCCESS.
 * GENERAL_ANSWER returns a plain answer with no citations.
 */
@Data
@Builder
public class ChatMessageResponse {
    private Long assistantMessageId;
    private ChatResponseStatus responseStatus;
    private String answer;
    private String errorCode;
    private List<CitationRecord> citations;
}
