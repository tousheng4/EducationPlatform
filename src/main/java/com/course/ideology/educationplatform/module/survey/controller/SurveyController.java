package com.course.ideology.educationplatform.module.survey.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.module.survey.dto.SurveyQuestionCreateDto;
import com.course.ideology.educationplatform.module.survey.dto.SurveyStatisticsDto;
import com.course.ideology.educationplatform.module.survey.dto.SurveyAnswerDto;
import com.course.ideology.educationplatform.module.survey.entity.*;
import com.course.ideology.educationplatform.module.survey.enums.SurveyStatus;
import com.course.ideology.educationplatform.module.survey.repository.SurveyRepository;
import com.course.ideology.educationplatform.module.survey.service.SurveyService;
import com.course.ideology.educationplatform.module.learning.service.LearningRecordService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Survey management and submission endpoints.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/surveys")
@RequiredArgsConstructor
public class SurveyController {

    private final SurveyService surveyService;
    private final SurveyRepository surveyRepository;
    private final LearningRecordService learningRecordService;

    @GetMapping
    public ApiResponse<List<Survey>> listSurveys(@RequestParam Long courseId,
                                                  @RequestParam(required = false) String status,
                                                  HttpServletRequest request) {
        if (status != null && !status.isBlank()) {
            SurveyStatus surveyStatus;
            try {
                surveyStatus = SurveyStatus.valueOf(status);
            } catch (IllegalArgumentException ex) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Invalid survey status: " + status);
            }
            return ApiResponse.success(
                    surveyRepository.findByCourseIdAndStatus(courseId, surveyStatus),
                    RequestIdUtil.getRequestId(request));
        }
        return ApiResponse.success(
                surveyRepository.findByCourseId(courseId),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/{surveyId}")
    public ApiResponse<SurveyService.SurveyDetailView> getSurveyDetail(@PathVariable Long surveyId,
                                                                        HttpServletRequest request) {
        return ApiResponse.success(
                surveyService.getSurveyDetail(surveyId),
                RequestIdUtil.getRequestId(request));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Survey> createSurvey(@Valid @RequestBody CreateSurveyRequest body,
                                             HttpServletRequest request) {
        Long creatorId = SecurityUtil.currentUserId();
        List<SurveyQuestionCreateDto> drafts = body.getQuestions() == null
                ? List.of()
                : body.getQuestions();
        Survey survey = surveyService.createSurvey(body.getCourseId(), creatorId, body.getTitle(),
                body.getDescription(), body.getClassGroupId(), body.getIsAnonymous(), drafts);
        return ApiResponse.success(survey, RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/{surveyId}/publish")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Survey> publishSurvey(@PathVariable Long surveyId, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                surveyService.publishSurvey(surveyId, SecurityUtil.currentUserId(), requestId), requestId);
    }

    @PostMapping("/{surveyId}/close")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Survey> closeSurvey(@PathVariable Long surveyId, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                surveyService.closeSurvey(surveyId, SecurityUtil.currentUserId(), requestId), requestId);
    }

    @GetMapping("/{surveyId}/questions")
    public ApiResponse<List<SurveyQuestion>> getQuestions(@PathVariable Long surveyId,
                                                           HttpServletRequest request) {
        return ApiResponse.success(surveyService.getQuestions(surveyId), RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/{surveyId}/submission")
    public ApiResponse<SurveySubmission> getUserSubmission(@PathVariable Long surveyId,
                                                          HttpServletRequest request) {
        Long userId = SecurityUtil.currentUserId();
        return ApiResponse.success(
                surveyService.getUserSubmission(surveyId, userId),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/{surveyId}/submission/answers")
    public ApiResponse<List<SurveyAnswerDto>> getUserSubmissionAnswers(@PathVariable Long surveyId,
                                                                     HttpServletRequest request) {
        Long userId = SecurityUtil.currentUserId();
        return ApiResponse.success(
                surveyService.getUserSubmissionAnswers(surveyId, userId),
                RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/{surveyId}/submit")
    public ApiResponse<SurveySubmission> submitSurvey(@PathVariable Long surveyId,
                                                        @RequestBody SubmitSurveyRequest body,
                                                        HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        Long submitterId = SecurityUtil.currentUserId();
        SurveySubmission submission = surveyService.submitSurvey(surveyId, submitterId, body.getAnswers(), requestId);
        
        try {
            Survey survey = surveyRepository.findById(surveyId).orElse(null);
            if (survey != null) {
                learningRecordService.recordSurveySubmission(submitterId, survey.getCourseId(), 
                        survey.getClassGroupId(), surveyId, requestId);
            }
        } catch (Exception ex) {
            log.warn("Failed to record learning record for survey submission: surveyId={}, requestId={}", 
                    surveyId, requestId, ex);
        }
        
        return ApiResponse.success(submission, requestId);
    }

    @GetMapping("/{surveyId}/statistics")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<SurveyStatisticsDto> getStatistics(@PathVariable Long surveyId,
                                                           HttpServletRequest request) {
        boolean isAdmin = SecurityUtil.hasRole("SYS_ADMIN") || SecurityUtil.hasRole("COURSE_ADMIN");
        return ApiResponse.success(surveyService.getStatistics(surveyId, isAdmin), RequestIdUtil.getRequestId(request));
    }

    // --- Inner DTOs ---

    @Data
    static class CreateSurveyRequest {
        @NotNull
        private Long courseId;
        @NotNull
        private String title;
        private String description;
        private Long classGroupId;
        private Boolean isAnonymous;
        @Valid
        private List<SurveyQuestionCreateDto> questions;
    }

    @Data
    static class SubmitSurveyRequest {
        private List<SurveyService.SubmitAnswerItem> answers;
    }
}
