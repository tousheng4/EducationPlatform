package com.course.ideology.educationplatform.module.survey;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.survey.dto.SurveyStatisticsDto;
import com.course.ideology.educationplatform.module.survey.entity.Survey;
import com.course.ideology.educationplatform.module.survey.entity.SurveyQuestion;
import com.course.ideology.educationplatform.module.survey.entity.SurveySubmission;
import com.course.ideology.educationplatform.module.survey.enums.QuestionType;
import com.course.ideology.educationplatform.module.survey.enums.SurveyStatus;
import com.course.ideology.educationplatform.module.survey.repository.*;
import com.course.ideology.educationplatform.module.survey.service.SurveyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for SurveyService business rules.
 * - Non-PUBLISHED surveys must reject submissions.
 * - Duplicate submissions must be rejected.
 * - Anonymity snapshot is fixed at submission time.
 */
class SurveyServiceTest {

    @Mock private SurveyRepository surveyRepository;
    @Mock private SurveyQuestionRepository questionRepository;
    @Mock private SurveySubmissionRepository submissionRepository;
    @Mock private SurveyAnswerRepository answerRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private ObjectMapper objectMapper;
    @Mock private JdbcTemplate jdbcTemplate;

    @InjectMocks
    private SurveyService surveyService;

    private Survey draftSurvey;
    private Survey publishedSurvey;
    private Survey closedSurvey;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        draftSurvey = Survey.builder()
                .id(1L).courseId(100L).creatorId(5L)
                .title("Draft Survey").status(SurveyStatus.DRAFT)
                .isAnonymous(false).build();

        publishedSurvey = Survey.builder()
                .id(2L).courseId(100L).creatorId(5L)
                .title("Published Survey").status(SurveyStatus.PUBLISHED)
                .isAnonymous(true).build();

        closedSurvey = Survey.builder()
                .id(3L).courseId(100L).creatorId(5L)
                .title("Closed Survey").status(SurveyStatus.CLOSED)
                .isAnonymous(false).build();

        when(surveyRepository.findById(1L)).thenReturn(Optional.of(draftSurvey));
        when(surveyRepository.findById(2L)).thenReturn(Optional.of(publishedSurvey));
        when(surveyRepository.findById(3L)).thenReturn(Optional.of(closedSurvey));
        when(surveyRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(submissionRepository.save(any())).thenAnswer(i -> {
            SurveySubmission s = i.getArgument(0);
            return SurveySubmission.builder()
                    .id(99L).surveyId(s.getSurveyId()).submitterId(s.getSubmitterId())
                    .anonymousAtSubmission(s.getAnonymousAtSubmission()).build();
        });
        when(answerRepository.saveAll(any())).thenReturn(Collections.emptyList());
        doNothing().when(auditLogService).log(any(), anyString(), anyString(), any(), anyString(), anyString(), anyString());
        lenient().when(questionRepository.findBySurveyIdOrderBySortOrderAsc(anyLong())).thenReturn(Collections.emptyList());
    }

    // ----------------------------------------------------------------
    // publish
    // ----------------------------------------------------------------

    @Test
    void publish_draftSurvey_statusBecomesPublished() {
        Survey result = surveyService.publishSurvey(1L, 5L, "req-001");
        assertEquals(SurveyStatus.PUBLISHED, result.getStatus());
        assertNotNull(result.getPublishedAt());
    }

    @Test
    void publish_alreadyPublished_throwsStateConflict() {
        assertThrows(BusinessException.class,
                () -> surveyService.publishSurvey(2L, 5L, "req-002"));
    }

    // ----------------------------------------------------------------
    // close
    // ----------------------------------------------------------------

    @Test
    void close_publishedSurvey_statusBecomesClosed() {
        Survey result = surveyService.closeSurvey(2L, 5L, "req-003");
        assertEquals(SurveyStatus.CLOSED, result.getStatus());
        assertNotNull(result.getClosedAt());
    }

    @Test
    void close_draftSurvey_throwsStateConflict() {
        assertThrows(BusinessException.class,
                () -> surveyService.closeSurvey(1L, 5L, "req-004"));
    }

    // ----------------------------------------------------------------
    // submit
    // ----------------------------------------------------------------

    @Test
    void submit_publishedSurvey_succeeds() {
        when(submissionRepository.existsBySurveyIdAndSubmitterId(2L, 10L)).thenReturn(false);

        SurveySubmission sub = surveyService.submitSurvey(2L, 10L,
                List.of(), "req-005");

        assertNotNull(sub);
        assertEquals(2L, sub.getSurveyId());
        assertEquals(10L, sub.getSubmitterId());
    }

    @Test
    void submit_closedSurvey_throwsSurveyClosed() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> surveyService.submitSurvey(3L, 10L, List.of(), "req-006"));
        assertEquals(41021, ex.getErrorCode().getCode());
    }

    @Test
    void submit_draftSurvey_throwsSurveyClosed() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> surveyService.submitSurvey(1L, 10L, List.of(), "req-007"));
        assertEquals(41021, ex.getErrorCode().getCode());
    }

    @Test
    void submit_duplicateSubmission_throwsAlreadySubmitted() {
        when(submissionRepository.existsBySurveyIdAndSubmitterId(2L, 10L)).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> surveyService.submitSurvey(2L, 10L, List.of(), "req-008"));
        assertEquals(41022, ex.getErrorCode().getCode());
    }

    @Test
    void submit_anonymousSurvey_snapshotsAnonymityFlag() {
        when(submissionRepository.existsBySurveyIdAndSubmitterId(2L, 10L)).thenReturn(false);

        SurveySubmission sub = surveyService.submitSurvey(2L, 10L, List.of(), "req-009");

        // Anonymity snapshot must match survey.is_anonymous at submission time (true)
        assertTrue(sub.getAnonymousAtSubmission());
    }

    @Test
    void getStatistics_jsonNeverContainsSubmitterIdentity() throws JsonProcessingException {
        when(submissionRepository.countBySurveyId(2L)).thenReturn(2L);
        when(submissionRepository.findSubmissionIdsBySurveyId(2L)).thenReturn(List.of(10L, 11L));
        when(submissionRepository.findBySurveyId(2L)).thenReturn(List.of(
                SurveySubmission.builder().id(10L).surveyId(2L).submitterId(101L).anonymousAtSubmission(true).build(),
                SurveySubmission.builder().id(11L).surveyId(2L).submitterId(102L).anonymousAtSubmission(true).build()
        ));
        SurveyQuestion q = SurveyQuestion.builder()
                .id(200L)
                .surveyId(2L)
                .questionText("匿名问卷题目")
                .questionType(QuestionType.TEXT)
                .sortOrder(1)
                .build();
        when(questionRepository.findBySurveyIdOrderBySortOrderAsc(2L)).thenReturn(List.of(q));
        when(answerRepository.findBySubmissionIdIn(anyList())).thenReturn(Collections.emptyList());

        SurveyStatisticsDto stats = surveyService.getStatistics(2L, false);
        String json = new ObjectMapper().writeValueAsString(stats).toLowerCase();
        assertFalse(json.contains("submitter"), "statistics must not leak submitter id");
        assertFalse(json.contains("userid"), "statistics must not leak user id field names");
    }

    @Test
    void getStatistics_anonymousSnapshotNotFlippedByLaterSurveyFlagChange() throws JsonProcessingException {
        // Initial submission snapshot: anonymousAtSubmission=true
        when(submissionRepository.countBySurveyId(2L)).thenReturn(1L);
        when(submissionRepository.findSubmissionIdsBySurveyId(2L)).thenReturn(List.of(10L));
        when(submissionRepository.findBySurveyId(2L)).thenReturn(List.of(
                SurveySubmission.builder()
                        .id(10L)
                        .surveyId(2L)
                        .submitterId(999L)
                        .anonymousAtSubmission(true)
                        .build()
        ));

        // Later configuration change toggles survey.isAnonymous to false
        publishedSurvey.setIsAnonymous(false);
        SurveyQuestion q = SurveyQuestion.builder()
                .id(201L)
                .surveyId(2L)
                .questionText("匿名问卷题目")
                .questionType(QuestionType.TEXT)
                .sortOrder(1)
                .build();
        when(questionRepository.findBySurveyIdOrderBySortOrderAsc(2L)).thenReturn(List.of(q));
        when(answerRepository.findBySubmissionIdIn(anyList())).thenReturn(Collections.emptyList());

        SurveyStatisticsDto stats = surveyService.getStatistics(2L, false);
        assertEquals(true, stats.getIsAnonymous(), "isAnonymous must follow submission-time snapshot");

        String json = new ObjectMapper().writeValueAsString(stats).toLowerCase();
        assertFalse(json.contains("submitter"), "statistics must not leak submitter identity");
        assertFalse(json.contains("userid"), "statistics must not leak user id field names");
    }

    @Test
    void submit_nonAnonymousSurvey_snapshotIsFalse() {
        // Make survey 1 published but not anonymous
        draftSurvey.setStatus(SurveyStatus.PUBLISHED);
        draftSurvey.setIsAnonymous(false);
        when(submissionRepository.existsBySurveyIdAndSubmitterId(1L, 10L)).thenReturn(false);

        SurveySubmission sub = surveyService.submitSurvey(1L, 10L, List.of(), "req-010");

        assertFalse(sub.getAnonymousAtSubmission());
    }
}
