package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.CourseSection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseSectionRepository extends JpaRepository<CourseSection, Long> {
    List<CourseSection> findByCourseIdOrderBySortOrderAsc(Long courseId);
    boolean existsByCourseId(Long courseId);
}
