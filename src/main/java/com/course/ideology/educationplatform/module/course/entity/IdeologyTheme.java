package com.course.ideology.educationplatform.module.course.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Course ideology (thought-politics) theme tag.
 * theme_name uses NVARCHAR for Chinese theme names.
 */
@Entity
@Table(name = "ideology_themes", indexes = {
        @Index(name = "idx_ideology_course_id", columnList = "course_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IdeologyTheme {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", insertable = false, updatable = false)
    private Course course;

    @Column(name = "theme_name", nullable = false, columnDefinition = "NVARCHAR(100)")
    private String themeName;

    @Column(name = "description", columnDefinition = "NVARCHAR(500)")
    private String description;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
