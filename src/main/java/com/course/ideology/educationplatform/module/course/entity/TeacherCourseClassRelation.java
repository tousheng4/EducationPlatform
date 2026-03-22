package com.course.ideology.educationplatform.module.course.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Binding between a teacher (user), course, and class group.
 * A teacher can be bound to multiple course-class combinations.
 */
@Entity
@Table(name = "teacher_course_class_relations", indexes = {
        @Index(name = "idx_tccr_teacher_id", columnList = "teacher_id"),
        @Index(name = "idx_tccr_course_id", columnList = "course_id"),
        @Index(name = "idx_tccr_class_group_id", columnList = "class_group_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeacherCourseClassRelation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "teacher_id", nullable = false)
    private Long teacherId;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "class_group_id", nullable = false)
    private Long classGroupId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
