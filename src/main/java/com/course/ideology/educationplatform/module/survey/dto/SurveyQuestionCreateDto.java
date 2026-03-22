package com.course.ideology.educationplatform.module.survey.dto;

import com.course.ideology.educationplatform.module.survey.enums.QuestionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Question definition when creating a survey draft. Type-specific fields are optional;
 * the service applies defaults and validates per {@link QuestionType}.
 */
@Data
public class SurveyQuestionCreateDto {

    @NotBlank
    private String questionText;

    @NotNull
    private QuestionType questionType;

    private Boolean isRequired;

    /** 题目说明（选填） */
    private String description;

    /** 单选 / 多选：选项文案 */
    private List<String> options = new ArrayList<>();

    @Valid
    private RatingPayload rating;

    @Valid
    private TextPayload text;

    @Valid
    private YesNoLabelsPayload yesNoLabels;

    @Data
    public static class RatingPayload {
        private Integer min;
        private Integer max;
        private String minLabel;
        private String maxLabel;
    }

    @Data
    public static class TextPayload {
        private Integer maxLength;
        private String placeholder;
    }

    @Data
    public static class YesNoLabelsPayload {
        private String trueLabel;
        private String falseLabel;
    }
}
