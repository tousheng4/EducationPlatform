package com.course.ideology.educationplatform.module.learning.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LearningRecordView {
    
    private Long id;
    
    private Long studentId;
    
    private Long courseId;
    
    private String actionType;
    
    private String actionLabel;
    
    private String targetType;
    
    private Long targetId;
    
    private String displayTitle;
    
    private String sectionTitle;
    
    private LocalDateTime actionTime;
    
    private String requestId;
}