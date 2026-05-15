package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.ClassGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClassGroupRepository extends JpaRepository<ClassGroup, Long> {
    List<ClassGroup> findByCourseId(Long courseId);
    List<ClassGroup> findByIdIn(List<Long> ids);
}
