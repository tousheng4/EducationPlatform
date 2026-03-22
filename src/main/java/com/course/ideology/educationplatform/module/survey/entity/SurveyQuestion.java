package com.course.ideology.educationplatform.module.survey.entity;

import com.course.ideology.educationplatform.module.survey.enums.QuestionType;
import jakarta.persistence.*;
import lombok.*;

/**
 * Individual question within a survey.
 * question_text and options_json stored as NVARCHAR for Chinese content.
 * options_json stores a JSON object: choices (array), optional rating/text/yesNo config.
 */
@Entity
@Table(name = "survey_questions", indexes = {
        @Index(name = "idx_sq_survey_id", columnList = "survey_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SurveyQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "survey_id", nullable = false)
    private Long surveyId;

    @Column(name = "question_text", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String questionText;

    @Column(name = "question_description", columnDefinition = "NVARCHAR(MAX)")
    private String questionDescription;

    @Column(name = "question_type", nullable = false, length = 30)
    @Enumerated(EnumType.STRING)
    private QuestionType questionType;

    @Column(name = "options_json", columnDefinition = "NVARCHAR(MAX)")
    private String optionsJson;

    @Column(name = "is_required", nullable = false)
    @Builder.Default
    private Boolean isRequired = true;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;
}
