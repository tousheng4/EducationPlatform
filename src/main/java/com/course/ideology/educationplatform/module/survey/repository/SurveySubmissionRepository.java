package com.course.ideology.educationplatform.module.survey.repository;

import com.course.ideology.educationplatform.module.survey.entity.SurveySubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SurveySubmissionRepository extends JpaRepository<SurveySubmission, Long> {
    Optional<SurveySubmission> findBySurveyIdAndSubmitterId(Long surveyId, Long submitterId);
    List<SurveySubmission> findBySurveyId(Long surveyId);
    long countBySurveyId(Long surveyId);
    boolean existsBySurveyIdAndSubmitterId(Long surveyId, Long submitterId);

    @Query("SELECT s.id FROM SurveySubmission s WHERE s.surveyId = :surveyId")
    List<Long> findSubmissionIdsBySurveyId(@Param("surveyId") Long surveyId);
}
