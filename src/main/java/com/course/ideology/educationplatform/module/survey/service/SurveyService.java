package com.course.ideology.educationplatform.module.survey.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.survey.dto.SurveyQuestionCreateDto;
import com.course.ideology.educationplatform.module.survey.dto.SurveyQuestionStatistics;
import com.course.ideology.educationplatform.module.survey.dto.SurveyStatisticsDto;
import com.course.ideology.educationplatform.module.survey.dto.SurveyAnswerDto;
import com.course.ideology.educationplatform.module.survey.entity.*;
import com.course.ideology.educationplatform.module.survey.enums.QuestionType;
import com.course.ideology.educationplatform.module.survey.enums.SurveyStatus;
import com.course.ideology.educationplatform.module.survey.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;

/**
 * Survey lifecycle management: create, publish, close, submit, statistics.
 * Anonymity is enforced at query level - submitter_id is always stored.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SurveyService {

    private final SurveyRepository surveyRepository;
    private final SurveyQuestionRepository questionRepository;
    private final SurveySubmissionRepository submissionRepository;
    private final SurveyAnswerRepository answerRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;

    private final AtomicBoolean surveySchemaChecked = new AtomicBoolean(false);
    private final AtomicBoolean questionSchemaChecked = new AtomicBoolean(false);

    @lombok.Data
    @lombok.Builder
    public static class SurveyOptionView {
        private Long id;
        private String optionText;
        private Integer sortOrder;
    }

    @lombok.Data
    @lombok.Builder
    public static class SurveyQuestionView {
        private Long id;
        private Long surveyId;
        private String questionText;
        private String description;
        private Boolean isRequired;
        private QuestionType questionType;
        private Integer sortOrder;
        private List<SurveyOptionView> options;
        private Integer ratingMin;
        private Integer ratingMax;
        private String ratingMinLabel;
        private String ratingMaxLabel;
        private Integer textMaxLength;
        private String textPlaceholder;
    }

    @lombok.Data
    @lombok.Builder
    public static class SurveyDetailView {
        private Survey survey;
        private List<SurveyQuestionView> questions;
    }

    @lombok.Data
    @lombok.Builder
    public static class SubmitAnswerItem {
        private Long questionId;
        private List<Long> selectedOptionIds;
        private String textAnswer;
    }

    @Transactional
    public Survey createSurvey(Long courseId, Long creatorId, String title, String description,
                               Long classGroupId, Boolean isAnonymous,
                               List<SurveyQuestionCreateDto> questionDrafts) {
        ensureSurveyLegacyColumnCompatibility();
        ensureQuestionDescriptionColumn();
        Survey survey = Survey.builder()
                .courseId(courseId)
                .creatorId(creatorId)
                .classGroupId(classGroupId)
                .title(title)
                .description(description)
                .isAnonymous(isAnonymous != null ? isAnonymous : false)
                .status(SurveyStatus.DRAFT)
                .build();
        Survey saved = surveyRepository.save(survey);

        List<SurveyQuestionCreateDto> drafts = questionDrafts == null ? List.of() : questionDrafts;
        if (!drafts.isEmpty()) {
            List<SurveyQuestion> batch = new ArrayList<>();
            int order = 0;
            for (SurveyQuestionCreateDto d : drafts) {
                order++;
                validateQuestionDraft(d);
                batch.add(SurveyQuestion.builder()
                        .surveyId(saved.getId())
                        .questionText(d.getQuestionText().trim())
                        .questionDescription(blankToNull(d.getDescription()))
                        .questionType(d.getQuestionType())
                        .optionsJson(buildOptionsJson(d))
                        .isRequired(d.getIsRequired() == null || Boolean.TRUE.equals(d.getIsRequired()))
                        .sortOrder(order)
                        .build());
            }
            questionRepository.saveAll(batch);
        }
        return saved;
    }

    @Transactional
    public Survey publishSurvey(Long surveyId, Long operatorId, String requestId) {
        Survey survey = findOrThrow(surveyId);
        if (survey.getStatus() != SurveyStatus.DRAFT) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT, "Survey is not in DRAFT state: " + surveyId);
        }
        survey.setStatus(SurveyStatus.PUBLISHED);
        survey.setPublishedAt(LocalDateTime.now());
        Survey saved = surveyRepository.save(survey);
        auditLogService.log(operatorId, "SURVEY_PUBLISHED", "SURVEY", surveyId, requestId,
                "{\"surveyId\":" + surveyId + "}", "SUCCESS");
        log.info("Survey published: surveyId={}, operatorId={}", surveyId, operatorId);
        return saved;
    }

    @Transactional
    public Survey closeSurvey(Long surveyId, Long operatorId, String requestId) {
        Survey survey = findOrThrow(surveyId);
        if (survey.getStatus() != SurveyStatus.PUBLISHED) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT, "Survey is not in PUBLISHED state: " + surveyId);
        }
        survey.setStatus(SurveyStatus.CLOSED);
        survey.setClosedAt(LocalDateTime.now());
        Survey saved = surveyRepository.save(survey);
        auditLogService.log(operatorId, "SURVEY_CLOSED", "SURVEY", surveyId, requestId,
                "{\"surveyId\":" + surveyId + "}", "SUCCESS");
        log.info("Survey closed: surveyId={}, operatorId={}", surveyId, operatorId);
        return saved;
    }

    /**
     * Submit answers for a survey. One submission per user per survey (enforced).
     * Anonymity flag snapshot is frozen at submission time (is_anonymous_snapshot).
     * Viewer role determines whether userId is returned in query layer.
     */
    @Transactional
    public SurveySubmission submitSurvey(Long surveyId, Long submitterId,
                                         List<SubmitAnswerItem> answers, String requestId) {
        Survey survey = findOrThrow(surveyId);

        if (survey.getStatus() != SurveyStatus.PUBLISHED) {
            throw new BusinessException(ErrorCode.SURVEY_CLOSED,
                    "Survey is not accepting submissions: status=" + survey.getStatus());
        }

        if (submissionRepository.existsBySurveyIdAndSubmitterId(surveyId, submitterId)) {
            throw new BusinessException(ErrorCode.SURVEY_ALREADY_SUBMITTED,
                    "Duplicate submission for survey: " + surveyId);
        }

        SurveySubmission submission = SurveySubmission.builder()
                .surveyId(surveyId)
                .submitterId(submitterId)
                .anonymousAtSubmission(survey.getIsAnonymous())
                .build();
        submissionRepository.save(submission);

        List<SurveyQuestion> allQuestions = questionRepository.findBySurveyIdOrderBySortOrderAsc(surveyId);
        Map<Long, SurveyQuestion> questionMap = allQuestions.stream()
                .collect(Collectors.toMap(SurveyQuestion::getId, q -> q));

        if (answers == null) {
            answers = List.of();
        }

        for (SurveyQuestion q : allQuestions) {
            if (!Boolean.TRUE.equals(q.getIsRequired())) {
                continue;
            }
            SubmitAnswerItem item = answers.stream()
                    .filter(a -> q.getId().equals(a.getQuestionId()))
                    .findFirst()
                    .orElse(null);
            if (item == null || isAnswerEmpty(q, item)) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Missing required answer for question: " + q.getId());
            }
        }

        if (!answers.isEmpty()) {
            List<SurveyAnswer> answerEntities = answers.stream()
                    .map(e -> {
                        if (e.getQuestionId() == null || !questionMap.containsKey(e.getQuestionId())) {
                            throw new BusinessException(ErrorCode.INVALID_PARAMETER,
                                    "Question does not belong to survey: " + e.getQuestionId());
                        }
                        SurveyQuestion q = questionMap.get(e.getQuestionId());
                        if (isAnswerEmpty(q, e)) {
                            return null;
                        }
                        String answerText = normalizeAnswerText(q, e);
                        validateAnswerValue(q, answerText, e);
                        return SurveyAnswer.builder()
                                .submissionId(submission.getId())
                                .questionId(e.getQuestionId())
                                .answerText(answerText)
                                .build();
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());
            answerRepository.saveAll(answerEntities);
        }

        auditLogService.log(submitterId, "SURVEY_SUBMITTED", "SURVEY", surveyId, requestId,
                "{\"surveyId\":" + surveyId + ",\"submissionId\":" + submission.getId() + "}", "SUCCESS");
        log.info("Survey submitted: surveyId={}, submitterId={}, submissionId={}", surveyId, submitterId, submission.getId());
        return submission;
    }

    @Transactional(readOnly = true)
    public List<SurveyQuestion> getQuestions(Long surveyId) {
        return questionRepository.findBySurveyIdOrderBySortOrderAsc(surveyId);
    }

    @Transactional(readOnly = true)
    public SurveySubmission getUserSubmission(Long surveyId, Long userId) {
        return submissionRepository.findBySurveyIdAndSubmitterId(surveyId, userId).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<SurveyAnswerDto> getUserSubmissionAnswers(Long surveyId, Long userId) {
        SurveySubmission submission = submissionRepository.findBySurveyIdAndSubmitterId(surveyId, userId).orElse(null);
        if (submission == null) {
            return List.of();
        }

        List<SurveyQuestion> questions = questionRepository.findBySurveyIdOrderBySortOrderAsc(surveyId);
        List<SurveyAnswer> answers = answerRepository.findBySubmissionId(submission.getId());
        Map<Long, SurveyQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(SurveyQuestion::getId, q -> q));

        return answers.stream().map(answer -> {
            SurveyQuestion q = questionMap.get(answer.getQuestionId());
            if (q == null) {
                return null;
            }

            SurveyAnswerDto.SurveyAnswerDtoBuilder builder = SurveyAnswerDto.builder()
                    .questionId(answer.getQuestionId())
                    .questionType(q.getQuestionType().name())
                    .questionText(q.getQuestionText());

            QuestionType qt = q.getQuestionType();
            if (qt == QuestionType.TEXT || qt == QuestionType.RATING) {
                builder.textAnswer(answer.getAnswerText());
            } else {
                try {
                    List<Long> optionIds = objectMapper.readValue(answer.getAnswerText(), new TypeReference<List<Long>>() {});
                    builder.selectedOptionIds(optionIds);

                    ParsedQuestionPayload payload = parseQuestionPayload(q.getOptionsJson());
                    List<String> optionTexts = new ArrayList<>();
                    if (payload.getChoices() != null) {
                        for (SurveyOptionView opt : payload.getChoices()) {
                            if (optionIds.contains(opt.getId())) {
                                optionTexts.add(opt.getOptionText());
                            }
                        }
                    }
                    log.debug("Question {}: answerText={}, optionIds={}, optionTexts={}", 
                            answer.getQuestionId(), answer.getAnswerText(), optionIds, optionTexts);
                    builder.selectedOptionTexts(optionTexts);
                } catch (Exception e) {
                    log.warn("Failed to parse answer options for question {}: {}", answer.getQuestionId(), answer.getAnswerText(), e);
                }
            }
            return builder.build();
        }).filter(Objects::nonNull).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SurveyDetailView getSurveyDetail(Long surveyId) {
        Survey survey = findOrThrow(surveyId);
        List<SurveyQuestionView> questions = questionRepository.findBySurveyIdOrderBySortOrderAsc(surveyId).stream()
                .map(this::toQuestionView)
                .collect(Collectors.toList());
        return SurveyDetailView.builder()
                .survey(survey)
                .questions(questions)
                .build();
    }

    @Transactional(readOnly = true)
    public long countSubmissions(Long surveyId) {
        return submissionRepository.countBySurveyId(surveyId);
    }

    /**
     * Compute per-question answer statistics.
     * When the survey was created as anonymous, submitter identity is stripped from results.
     * The anonymity decision is based on is_anonymous_snapshot stored at submission time.
     */
    @Transactional(readOnly = true)
    @SuppressWarnings("unused")
    public SurveyStatisticsDto getStatistics(Long surveyId, boolean viewerIsAdmin) {
        Survey survey = findOrThrow(surveyId);
        List<SurveyQuestion> questions = questionRepository.findBySurveyIdOrderBySortOrderAsc(surveyId);
        long totalSubmissions = submissionRepository.countBySurveyId(surveyId);

        List<SurveySubmission> submissions = submissionRepository.findBySurveyId(surveyId);
        boolean isAnonymousSnapshot = submissions.isEmpty()
                ? Boolean.TRUE.equals(survey.getIsAnonymous())
                : submissions.stream().allMatch(s -> Boolean.TRUE.equals(s.getAnonymousAtSubmission()));

        List<SurveyQuestionStatistics> questionStats = questions.stream().map(q -> {
            List<SurveyAnswer> answers = answerRepository.findBySubmissionIdIn(
                    submissionRepository.findSubmissionIdsBySurveyId(surveyId));
            List<String> answersForQuestion = answers.stream()
                    .filter(a -> a.getQuestionId().equals(q.getId()))
                    .map(SurveyAnswer::getAnswerText)
                    .collect(Collectors.toList());

            QuestionType qt = q.getQuestionType();
            Map<String, Long> counts = new LinkedHashMap<>();
            answersForQuestion.forEach(a -> counts.merge(a, 1L, Long::sum));

            SurveyQuestionStatistics qStat = SurveyQuestionStatistics.builder()
                    .questionId(q.getId())
                    .questionText(q.getQuestionText())
                    .questionType(qt.name())
                    .totalAnswers(answersForQuestion.size())
                    .build();

            if (qt == QuestionType.SINGLE_CHOICE || qt == QuestionType.MULTIPLE_CHOICE || qt == QuestionType.BOOLEAN) {
                qStat.setOptionCounts(counts);
            } else if (qt == QuestionType.TEXT) {
                qStat.setValueCounts(counts);
                qStat.setTextAnswers(answersForQuestion);
            } else {
                qStat.setValueCounts(counts);
            }
            return qStat;
        }).collect(Collectors.toList());

        return SurveyStatisticsDto.builder()
                .surveyId(surveyId)
                .totalSubmissions(totalSubmissions)
                .isAnonymous(isAnonymousSnapshot)
                .questions(questionStats)
                .build();
    }

    private SurveyQuestionView toQuestionView(SurveyQuestion q) {
        ParsedQuestionPayload p = parseQuestionPayload(q.getOptionsJson());
        List<SurveyOptionView> opts = new ArrayList<>(p.getChoices());
        if (q.getQuestionType() == QuestionType.BOOLEAN && opts.isEmpty()) {
            opts = defaultBooleanOptions(p.getYesTrueLabel(), p.getYesFalseLabel());
        }
        return SurveyQuestionView.builder()
                .id(q.getId())
                .surveyId(q.getSurveyId())
                .questionText(q.getQuestionText())
                .description(q.getQuestionDescription())
                .isRequired(q.getIsRequired())
                .questionType(q.getQuestionType())
                .sortOrder(q.getSortOrder())
                .options(opts)
                .ratingMin(p.getRatingMin())
                .ratingMax(p.getRatingMax())
                .ratingMinLabel(p.getRatingMinLabel())
                .ratingMaxLabel(p.getRatingMaxLabel())
                .textMaxLength(p.getTextMaxLength())
                .textPlaceholder(p.getTextPlaceholder())
                .build();
    }

    private void validateQuestionDraft(SurveyQuestionCreateDto d) {
        QuestionType t = d.getQuestionType();
        if (t == QuestionType.SINGLE_CHOICE || t == QuestionType.MULTIPLE_CHOICE) {
            List<String> opts = d.getOptions() == null ? List.of() : d.getOptions();
            List<String> cleaned = opts.stream().map(String::trim).filter(s -> !s.isEmpty()).toList();
            if (cleaned.size() < 2) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Choice questions need at least 2 non-empty options");
            }
        }
        if (t == QuestionType.RATING) {
            int min = d.getRating() != null && d.getRating().getMin() != null ? d.getRating().getMin() : 1;
            int max = d.getRating() != null && d.getRating().getMax() != null ? d.getRating().getMax() : 5;
            if (min >= max || min < 0 || max > 100) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Invalid rating range");
            }
        }
        if (t == QuestionType.TEXT) {
            int maxLen = d.getText() != null && d.getText().getMaxLength() != null ? d.getText().getMaxLength() : 500;
            if (maxLen < 1 || maxLen > 20000) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "text.maxLength must be between 1 and 20000");
            }
        }
    }

    private String buildOptionsJson(SurveyQuestionCreateDto d) {
        try {
            Map<String, Object> root = new LinkedHashMap<>();
            QuestionType t = d.getQuestionType();
            if (t == QuestionType.SINGLE_CHOICE || t == QuestionType.MULTIPLE_CHOICE) {
                List<Map<String, Object>> choices = new ArrayList<>();
                int i = 1;
                List<String> optList = d.getOptions() == null ? List.of() : d.getOptions();
                for (String raw : optList) {
                    if (raw == null || raw.trim().isEmpty()) {
                        continue;
                    }
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", (long) i);
                    row.put("optionText", raw.trim());
                    row.put("sortOrder", i);
                    choices.add(row);
                    i++;
                }
                root.put("choices", choices);
            } else if (t == QuestionType.BOOLEAN) {
                String trueL = defaultStr(
                        d.getYesNoLabels() != null ? d.getYesNoLabels().getTrueLabel() : null, "是");
                String falseL = defaultStr(
                        d.getYesNoLabels() != null ? d.getYesNoLabels().getFalseLabel() : null, "否");
                Map<String, Object> yn = new LinkedHashMap<>();
                yn.put("trueLabel", trueL);
                yn.put("falseLabel", falseL);
                root.put("yesNo", yn);
                List<Map<String, Object>> choices = new ArrayList<>();
                Map<String, Object> a = new LinkedHashMap<>();
                a.put("id", 1L);
                a.put("optionText", trueL);
                a.put("sortOrder", 1);
                choices.add(a);
                Map<String, Object> b = new LinkedHashMap<>();
                b.put("id", 2L);
                b.put("optionText", falseL);
                b.put("sortOrder", 2);
                choices.add(b);
                root.put("choices", choices);
            } else if (t == QuestionType.RATING) {
                int min = d.getRating() != null && d.getRating().getMin() != null ? d.getRating().getMin() : 1;
                int max = d.getRating() != null && d.getRating().getMax() != null ? d.getRating().getMax() : 5;
                Map<String, Object> rating = new LinkedHashMap<>();
                rating.put("min", min);
                rating.put("max", max);
                rating.put("minLabel", blankToNull(d.getRating() != null ? d.getRating().getMinLabel() : null));
                rating.put("maxLabel", blankToNull(d.getRating() != null ? d.getRating().getMaxLabel() : null));
                root.put("rating", rating);
            } else if (t == QuestionType.TEXT) {
                int maxLen = d.getText() != null && d.getText().getMaxLength() != null ? d.getText().getMaxLength() : 500;
                Map<String, Object> text = new LinkedHashMap<>();
                text.put("maxLength", maxLen);
                text.put("placeholder", blankToNull(d.getText() != null ? d.getText().getPlaceholder() : null));
                root.put("text", text);
            }
            return objectMapper.writeValueAsString(root);
        } catch (Exception ex) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Failed to serialize question config");
        }
    }

    private Survey findOrThrow(Long surveyId) {
        return surveyRepository.findById(surveyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Survey not found: " + surveyId));
    }

    private boolean isAnswerEmpty(SurveyQuestion q, SubmitAnswerItem item) {
        QuestionType type = q.getQuestionType();
        if (type == QuestionType.TEXT || type == QuestionType.RATING) {
            return item.getTextAnswer() == null || item.getTextAnswer().trim().isEmpty();
        }
        List<Long> ids = item.getSelectedOptionIds() == null ? Collections.emptyList() : item.getSelectedOptionIds();
        return ids.isEmpty();
    }

    private void validateAnswerValue(SurveyQuestion q, String answerText, SubmitAnswerItem item) {
        QuestionType type = q.getQuestionType();
        ParsedQuestionPayload p = parseQuestionPayload(q.getOptionsJson());
        if (type == QuestionType.TEXT) {
            int max = p.getTextMaxLength() != null ? p.getTextMaxLength() : 500;
            if (answerText.length() > max) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Text answer exceeds max length: " + max);
            }
        }
        if (type == QuestionType.RATING) {
            int min = p.getRatingMin() != null ? p.getRatingMin() : 1;
            int max = p.getRatingMax() != null ? p.getRatingMax() : 5;
            try {
                int v = Integer.parseInt(answerText.trim());
                if (v < min || v > max) {
                    throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Rating out of range");
                }
            } catch (NumberFormatException ex) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Invalid rating value");
            }
        }
        if (type == QuestionType.SINGLE_CHOICE || type == QuestionType.BOOLEAN) {
            List<Long> ids = item.getSelectedOptionIds() == null ? List.of() : item.getSelectedOptionIds();
            if (ids.size() != 1) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Single choice expects exactly one option");
            }
        }
    }

    private String normalizeAnswerText(SurveyQuestion question, SubmitAnswerItem item) {
        QuestionType type = question.getQuestionType();
        if (type == QuestionType.TEXT || type == QuestionType.RATING) {
            return item.getTextAnswer() == null ? "" : item.getTextAnswer().trim();
        }
        List<Long> ids = item.getSelectedOptionIds() == null ? Collections.emptyList() : item.getSelectedOptionIds();
        try {
            return objectMapper.writeValueAsString(ids);
        } catch (Exception ex) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Invalid selectedOptionIds format");
        }
    }

    @lombok.Data
    private static class ParsedQuestionPayload {
        private List<SurveyOptionView> choices = new ArrayList<>();
        private Integer ratingMin;
        private Integer ratingMax;
        private String ratingMinLabel;
        private String ratingMaxLabel;
        private Integer textMaxLength;
        private String textPlaceholder;
        private String yesTrueLabel;
        private String yesFalseLabel;
    }

    private ParsedQuestionPayload parseQuestionPayload(String optionsJson) {
        ParsedQuestionPayload p = new ParsedQuestionPayload();
        if (optionsJson == null || optionsJson.isBlank()) {
            return p;
        }
        String trimmed = optionsJson.trim();
        if (trimmed.startsWith("[")) {
            p.setChoices(parseOptionsLegacyArray(optionsJson));
            return p;
        }
        try {
            Map<String, Object> root = objectMapper.readValue(optionsJson, new TypeReference<Map<String, Object>>() {});
            Object ch = root.get("choices");
            if (ch instanceof List<?> list) {
                p.setChoices(parseChoiceMaps(list));
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> rating = (Map<String, Object>) root.get("rating");
            if (rating != null) {
                p.setRatingMin(asInt(rating.get("min"), 1));
                p.setRatingMax(asInt(rating.get("max"), 5));
                p.setRatingMinLabel(asString(rating.get("minLabel")));
                p.setRatingMaxLabel(asString(rating.get("maxLabel")));
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> text = (Map<String, Object>) root.get("text");
            if (text != null) {
                p.setTextMaxLength(asInt(text.get("maxLength"), 500));
                p.setTextPlaceholder(asString(text.get("placeholder")));
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> yesNo = (Map<String, Object>) root.get("yesNo");
            if (yesNo != null) {
                p.setYesTrueLabel(asString(yesNo.get("trueLabel")));
                p.setYesFalseLabel(asString(yesNo.get("falseLabel")));
            }
        } catch (Exception ex) {
            p.setChoices(parseOptionsLegacyArray(optionsJson));
        }
        if (p.getTextMaxLength() == null) {
            p.setTextMaxLength(500);
        }
        if (p.getRatingMin() == null) {
            p.setRatingMin(1);
        }
        if (p.getRatingMax() == null) {
            p.setRatingMax(5);
        }
        return p;
    }

    private List<SurveyOptionView> parseChoiceMaps(List<?> list) {
        List<SurveyOptionView> result = new ArrayList<>();
        int i = 0;
        for (Object o : list) {
            i++;
            if (!(o instanceof Map<?, ?> x)) {
                continue;
            }
            Object text = x.get("optionText");
            Object id = x.get("id");
            Object order = x.get("sortOrder");
            result.add(SurveyOptionView.builder()
                    .id(id instanceof Number ? ((Number) id).longValue() : (long) i)
                    .optionText(text == null ? "" : String.valueOf(text))
                    .sortOrder(order instanceof Number ? ((Number) order).intValue() : i)
                    .build());
        }
        return result;
    }

    private List<SurveyOptionView> parseOptionsLegacyArray(String optionsJson) {
        if (optionsJson == null || optionsJson.isBlank()) {
            return Collections.emptyList();
        }
        try {
            List<Map<String, Object>> raw = objectMapper.readValue(optionsJson, new TypeReference<List<Map<String, Object>>>() {});
            return parseChoiceMaps(raw);
        } catch (Exception ex) {
            try {
                List<String> raw = objectMapper.readValue(optionsJson, new TypeReference<List<String>>() {});
                List<SurveyOptionView> result = new ArrayList<>();
                for (int i = 0; i < raw.size(); i++) {
                    result.add(SurveyOptionView.builder()
                            .id((long) (i + 1))
                            .optionText(raw.get(i))
                            .sortOrder(i + 1)
                            .build());
                }
                return result;
            } catch (Exception ignored) {
                log.warn("Failed to parse survey question options_json: {}", optionsJson);
                return Collections.emptyList();
            }
        }
    }

    private List<SurveyOptionView> defaultBooleanOptions(String trueLabel, String falseLabel) {
        String t = defaultStr(trueLabel, "是");
        String f = defaultStr(falseLabel, "否");
        return List.of(
                SurveyOptionView.builder().id(1L).optionText(t).sortOrder(1).build(),
                SurveyOptionView.builder().id(2L).optionText(f).sortOrder(2).build()
        );
    }

    private static String blankToNull(String s) {
        if (s == null || s.isBlank()) {
            return null;
        }
        return s.trim();
    }

    private static String defaultStr(String s, String def) {
        String t = blankToNull(s);
        return t == null ? def : t;
    }

    private static Integer asInt(Object o, int defaultVal) {
        if (o instanceof Number n) {
            return n.intValue();
        }
        if (o instanceof String s && !s.isBlank()) {
            try {
                return Integer.parseInt(s.trim());
            } catch (NumberFormatException ignored) {
                return defaultVal;
            }
        }
        return defaultVal;
    }

    private static String asString(Object o) {
        if (o == null) {
            return null;
        }
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? null : s;
    }

    /**
     * Runtime self-healing for historical DBs where surveys.created_by remains NOT NULL.
     * New code writes creator_id only, so we normalize legacy schema once per app lifecycle.
     */
    private void ensureSurveyLegacyColumnCompatibility() {
        if (surveySchemaChecked.get()) {
            return;
        }
        synchronized (surveySchemaChecked) {
            if (surveySchemaChecked.get()) {
                return;
            }
            try {
                Integer hasCreatedBy = jdbcTemplate.queryForObject(
                        "SELECT COUNT(1) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.surveys') AND name = 'created_by'",
                        Integer.class);
                Integer hasCreatorId = jdbcTemplate.queryForObject(
                        "SELECT COUNT(1) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.surveys') AND name = 'creator_id'",
                        Integer.class);

                if ((hasCreatedBy != null && hasCreatedBy > 0) && (hasCreatorId != null && hasCreatorId > 0)) {
                    jdbcTemplate.update(
                            "UPDATE dbo.surveys SET creator_id = created_by WHERE creator_id IS NULL AND created_by IS NOT NULL");
                    jdbcTemplate.execute("ALTER TABLE dbo.surveys ALTER COLUMN created_by BIGINT NULL");
                    log.warn("Applied runtime legacy compatibility for surveys.created_by column");
                }
            } catch (Exception ex) {
                log.warn("Failed to apply survey legacy schema compatibility fix", ex);
            } finally {
                surveySchemaChecked.set(true);
            }
        }
    }

    private void ensureQuestionDescriptionColumn() {
        if (questionSchemaChecked.get()) {
            return;
        }
        synchronized (questionSchemaChecked) {
            if (questionSchemaChecked.get()) {
                return;
            }
            try {
                Integer cnt = jdbcTemplate.queryForObject(
                        "SELECT COUNT(1) FROM sys.columns WHERE object_id = OBJECT_ID('dbo.survey_questions') AND name = 'question_description'",
                        Integer.class);
                if (cnt != null && cnt == 0) {
                    jdbcTemplate.execute("ALTER TABLE dbo.survey_questions ADD question_description NVARCHAR(MAX) NULL");
                    log.warn("Added survey_questions.question_description column (runtime migration)");
                }
            } catch (Exception ex) {
                log.warn("Failed to ensure survey_questions.question_description column", ex);
            } finally {
                questionSchemaChecked.set(true);
            }
        }
    }
}
