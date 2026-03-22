package com.course.ideology.educationplatform.module.course.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Chapter/section within a course. Supports hierarchical structure via parent_id.
 * section_title stored as NVARCHAR for Chinese support.
 */
@Entity
@Table(name = "course_sections", indexes = {
        @Index(name = "idx_sections_course_id", columnList = "course_id"),
        @Index(name = "idx_sections_parent_id", columnList = "parent_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseSection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", insertable = false, updatable = false)
    @JsonIgnore
    private Course course;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "section_title", nullable = false, columnDefinition = "NVARCHAR(255)")
    private String sectionTitle;

    @Column(name = "section_no", length = 20)
    private String sectionNo;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "description", columnDefinition = "NVARCHAR(MAX)")
    private String description;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
