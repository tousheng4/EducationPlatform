package com.course.ideology.educationplatform.module.survey.repository;

import com.course.ideology.educationplatform.module.survey.entity.Survey;
import com.course.ideology.educationplatform.module.survey.enums.SurveyStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SurveyRepository extends JpaRepository<Survey, Long> {
    List<Survey> findByCourseIdAndStatus(Long courseId, SurveyStatus status);
    List<Survey> findByCourseId(Long courseId);
    List<Survey> findByCreatorId(Long creatorId);
}
