package com.course.ideology.educationplatform.module.review.entity;

import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Audit trail for resource review decisions.
 * comment uses NVARCHAR for Chinese reviewer notes.
 */
@Entity
@Table(name = "review_records", indexes = {
        @Index(name = "idx_review_document_id", columnList = "document_id"),
        @Index(name = "idx_review_reviewer_id", columnList = "reviewer_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "reviewer_id", nullable = false)
    private Long reviewerId;

    @Column(name = "decision", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private ReviewStatus decision;

    @Column(name = "action", nullable = true, length = 20)
    @Enumerated(EnumType.STRING)
    private ReviewStatus action;

    @Column(name = "comment", columnDefinition = "NVARCHAR(1000)")
    private String comment;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
