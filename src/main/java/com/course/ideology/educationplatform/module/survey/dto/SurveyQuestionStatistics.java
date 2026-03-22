package com.course.ideology.educationplatform.module.survey.dto;

import lombok.Data;
import lombok.Builder;

import java.util.List;
import java.util.Map;

@Data
@Builder
public class SurveyQuestionStatistics {
    private Long questionId;
    private String questionText;
    private String questionType;
    private Integer totalAnswers;
    private Map<String, Long> optionCounts;
    private Map<String, Long> valueCounts;
    private List<String> textAnswers;
}
