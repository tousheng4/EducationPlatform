package com.course.ideology.educationplatform.module.survey.dto;

import lombok.Data;
import lombok.Builder;

import java.util.List;

@Data
@Builder
public class SurveyStatisticsDto {
    private Long surveyId;
    private Long totalSubmissions;
    private Boolean isAnonymous;
    private List<SurveyQuestionStatistics> questions;
}
