package com.course.ideology.educationplatform.module.survey.repository;

import com.course.ideology.educationplatform.module.survey.entity.SurveyAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SurveyAnswerRepository extends JpaRepository<SurveyAnswer, Long> {
    List<SurveyAnswer> findBySubmissionId(Long submissionId);
    List<SurveyAnswer> findBySubmissionIdIn(List<Long> submissionIds);
    List<SurveyAnswer> findByQuestionId(Long questionId);
}
