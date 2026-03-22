package com.course.ideology.educationplatform.module.learning.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LearningStatistics {
    
    private Long courseId;
    
    private Long todayActivityCount;
    
    private Long thisWeekDocumentViewCount;
    
    private Long chatQuestionCount;
    
    private String lastActivityTime;
    
    private Long totalRecords;
}