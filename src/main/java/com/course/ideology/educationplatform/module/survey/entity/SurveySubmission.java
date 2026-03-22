package com.course.ideology.educationplatform.module.survey.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * One submission record per user per survey (MVP: one final submission only).
 * submitter_id is always stored for audit. Query layer applies anonymity mask for TEACHER/COURSE_ADMIN.
 * anonymous_at_submission snapshots the survey's is_anonymous at submission time.
 */
@Entity
@Table(name = "survey_submissions", indexes = {
        @Index(name = "idx_ss_survey_id", columnList = "survey_id"),
        @Index(name = "idx_ss_submitter_id", columnList = "submitter_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SurveySubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "survey_id", nullable = false)
    private Long surveyId;

    @Column(name = "submitter_id", nullable = false)
    private Long submitterId;

    /**
     * Snapshotted at submission time. Once saved, changing survey.is_anonymous has no effect.
     */
    @Column(name = "anonymous_at_submission", nullable = false)
    private Boolean anonymousAtSubmission;

    @CreationTimestamp
    @Column(name = "submitted_at", nullable = false, updatable = false)
    private LocalDateTime submittedAt;
}
