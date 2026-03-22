package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.IdeologyTheme;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IdeologyThemeRepository extends JpaRepository<IdeologyTheme, Long> {
    List<IdeologyTheme> findByCourseId(Long courseId);
}
