package com.course.ideology.educationplatform.module.chat.dto;

import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Chat session DTO for teacher view, including student real name.
 */
@Data
@Builder
public class TeacherChatSessionDto {
    private Long id;
    private Long userId;
    private String studentUsername;
    private String studentRealName;
    private Long courseId;
    private String courseName;
    private Long classGroupId;
    private String classGroupName;
    private String sessionTitle;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TeacherChatSessionDto fromEntity(ChatSession session,
                                                   String studentUsername,
                                                   String studentRealName,
                                                   String courseName,
                                                   String classGroupName) {
        return TeacherChatSessionDto.builder()
                .id(session.getId())
                .userId(session.getUserId())
                .studentUsername(studentUsername)
                .studentRealName(studentRealName)
                .courseId(session.getCourseId())
                .courseName(courseName)
                .classGroupId(session.getClassGroupId())
                .classGroupName(classGroupName)
                .sessionTitle(session.getSessionTitle())
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build();
    }
}