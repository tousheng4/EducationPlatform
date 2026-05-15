package com.course.ideology.educationplatform.module.chat.repository;

import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {
    List<ChatSession> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ChatSession> findByUserIdAndCourseId(Long userId, Long courseId);

    List<ChatSession> findByCourseIdInOrderByCreatedAtDesc(List<Long> courseIds);
    List<ChatSession> findByCourseIdInAndClassGroupIdInOrderByCreatedAtDesc(List<Long> courseIds, List<Long> classGroupIds);
    List<ChatSession> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<ChatSession> findAllByOrderByCreatedAtDesc();
}
