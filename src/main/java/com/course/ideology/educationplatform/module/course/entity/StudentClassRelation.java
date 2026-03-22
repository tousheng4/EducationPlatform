package com.course.ideology.educationplatform.module.course.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Binding between a student (user) and a class group.
 * A student belongs to exactly one class group per course in MVP.
 */
@Entity
@Table(name = "student_class_relations", indexes = {
        @Index(name = "idx_scr_student_id", columnList = "student_id"),
        @Index(name = "idx_scr_class_group_id", columnList = "class_group_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentClassRelation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "class_group_id", nullable = false)
    private Long classGroupId;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
