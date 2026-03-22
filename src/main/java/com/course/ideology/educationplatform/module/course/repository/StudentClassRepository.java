package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.StudentClassRelation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentClassRepository extends JpaRepository<StudentClassRelation, Long> {

    Optional<StudentClassRelation> findByStudentIdAndCourseId(Long studentId, Long courseId);

    Optional<StudentClassRelation> findByStudentIdAndClassGroupId(Long studentId, Long classGroupId);

    boolean existsByStudentIdAndClassGroupId(Long studentId, Long classGroupId);

    List<StudentClassRelation> findByClassGroupId(Long classGroupId);

    List<StudentClassRelation> findByStudentId(Long studentId);
}
