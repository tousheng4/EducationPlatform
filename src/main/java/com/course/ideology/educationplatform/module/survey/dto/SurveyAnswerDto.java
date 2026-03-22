package com.course.ideology.educationplatform.module.survey.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SurveyAnswerDto {
    private Long questionId;
    private String questionType;
    private String questionText;
    private List<Long> selectedOptionIds;
    private String textAnswer;
    private List<String> selectedOptionTexts;
}
