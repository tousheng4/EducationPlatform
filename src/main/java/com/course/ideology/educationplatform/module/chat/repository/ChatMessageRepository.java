package com.course.ideology.educationplatform.module.chat.repository;

import com.course.ideology.educationplatform.module.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(Long sessionId);

    long countBySessionIdAndRole(Long sessionId, String role);

    /**
     * Fetch last N messages for history context window passed to AI service.
     */
    List<ChatMessage> findTop10BySessionIdOrderByCreatedAtDesc(Long sessionId);
}
