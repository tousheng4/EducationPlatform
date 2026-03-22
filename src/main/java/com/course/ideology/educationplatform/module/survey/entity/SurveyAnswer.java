package com.course.ideology.educationplatform.module.survey.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Individual answer for one question in a submission.
 * answer_text uses NVARCHAR(MAX) to support open-ended Chinese text answers.
 */
@Entity
@Table(name = "survey_answers", indexes = {
        @Index(name = "idx_sa_submission_id", columnList = "submission_id"),
        @Index(name = "idx_sa_question_id", columnList = "question_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SurveyAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "submission_id", nullable = false)
    private Long submissionId;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(name = "answer_text", columnDefinition = "NVARCHAR(MAX)")
    private String answerText;
}
