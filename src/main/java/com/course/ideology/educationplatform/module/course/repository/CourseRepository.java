package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.Course;
import com.course.ideology.educationplatform.module.course.entity.CourseStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {
    Optional<Course> findByCourseCode(String courseCode);
    List<Course> findByStatus(CourseStatus status);
    boolean existsByCourseCode(String courseCode);
    List<Course> findByIdIn(List<Long> ids);
}
