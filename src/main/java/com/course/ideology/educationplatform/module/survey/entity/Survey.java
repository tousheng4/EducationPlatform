package com.course.ideology.educationplatform.module.survey.entity;

import com.course.ideology.educationplatform.module.survey.enums.SurveyStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Survey definition. title and description use NVARCHAR for Chinese content.
 * anonymous_snapshot: policy at time of submission is fixed (true/false).
 */
@Entity
@Table(name = "surveys", indexes = {
        @Index(name = "idx_survey_course_id", columnList = "course_id"),
        @Index(name = "idx_survey_creator_id", columnList = "creator_id"),
        @Index(name = "idx_survey_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Survey {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "class_group_id")
    private Long classGroupId;

    @Column(name = "creator_id", nullable = false)
    private Long creatorId;

    @Column(name = "title", nullable = false, columnDefinition = "NVARCHAR(255)")
    private String title;

    @Column(name = "description", columnDefinition = "NVARCHAR(MAX)")
    private String description;

    @Column(name = "status", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private SurveyStatus status = SurveyStatus.DRAFT;

    /**
     * If true, submitter identity is hidden from teachers and course admins.
     * System admin retains tracing ability via DB.
     */
    @Column(name = "is_anonymous", nullable = false)
    @Builder.Default
    private Boolean isAnonymous = false;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
