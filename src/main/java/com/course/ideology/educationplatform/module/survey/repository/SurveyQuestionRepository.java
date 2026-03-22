package com.course.ideology.educationplatform.module.survey.repository;

import com.course.ideology.educationplatform.module.survey.entity.SurveyQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SurveyQuestionRepository extends JpaRepository<SurveyQuestion, Long> {
    List<SurveyQuestion> findBySurveyIdOrderBySortOrderAsc(Long surveyId);
}
