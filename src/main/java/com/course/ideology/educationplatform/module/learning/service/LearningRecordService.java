package com.course.ideology.educationplatform.module.learning.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.module.chat.entity.ChatSession;
import com.course.ideology.educationplatform.module.chat.repository.ChatSessionRepository;
import com.course.ideology.educationplatform.module.course.entity.CourseSection;
import com.course.ideology.educationplatform.module.course.repository.CourseSectionRepository;
import com.course.ideology.educationplatform.module.learning.dto.LearningRecordView;
import com.course.ideology.educationplatform.module.learning.dto.LearningStatistics;
import com.course.ideology.educationplatform.module.learning.entity.LearningRecord;
import com.course.ideology.educationplatform.module.learning.repository.LearningRecordRepository;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.survey.entity.Survey;
import com.course.ideology.educationplatform.module.survey.repository.SurveyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LearningRecordService {

    private final LearningRecordRepository learningRecordRepository;
    private final KnowledgeDocumentRepository documentRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final SurveyRepository surveyRepository;
    private final CourseSectionRepository sectionRepository;

    private static final Map<String, String> ACTION_LABEL_MAP = new HashMap<>();
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    static {
        ACTION_LABEL_MAP.put("VIEW_DOCUMENT", "查看资源");
        ACTION_LABEL_MAP.put("CHAT_QUESTION", "智能问答");
        ACTION_LABEL_MAP.put("SUBMIT_SURVEY", "参与问卷");
        ACTION_LABEL_MAP.put("VIEW_SECTION", "章节学习");
    }

    @Transactional
    public LearningRecord createRecord(Long studentId, Long courseId, Long classGroupId,
                                       String actionType, String targetType, Long targetId,
                                       String requestId) {
        LearningRecord record = LearningRecord.builder()
                .studentId(studentId)
                .courseId(courseId)
                .classGroupId(classGroupId)
                .actionType(actionType)
                .targetType(targetType)
                .targetId(targetId)
                .requestId(requestId)
                .build();
        
        LearningRecord saved = learningRecordRepository.save(record);
        log.info("Learning record created: recordId={}, studentId={}, courseId={}, actionType={}", 
                saved.getId(), studentId, courseId, actionType);
        return saved;
    }

    public Page<LearningRecord> getStudentRecords(Long studentId, Long courseId, 
                                                   int page, int pageSize) {
        if (courseId == null) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Course ID is required");
        }
        
        Pageable pageable = PageRequest.of(page - 1, pageSize, 
                Sort.by(Sort.Direction.DESC, "createdAt"));
        
        Page<LearningRecord> result = learningRecordRepository.findByStudentIdAndCourseId(
                studentId, courseId, pageable);
        
        log.info("Retrieved {} learning records for studentId={}, courseId={}", 
                result.getTotalElements(), studentId, courseId);
        return result;
    }

    @Transactional
    public void recordChatQuestion(Long studentId, Long courseId, Long classGroupId,
                                   Long sessionId, String requestId) {
        createRecord(studentId, courseId, classGroupId, "CHAT_QUESTION", "CHAT_SESSION", 
                sessionId, requestId);
    }

    @Transactional
    public void recordDocumentView(Long studentId, Long courseId, Long classGroupId,
                                    Long documentId, String requestId) {
        if (isDuplicateRecord(studentId, "VIEW_DOCUMENT", documentId, requestId)) {
            log.debug("Duplicate document view record skipped: studentId={}, documentId={}, requestId={}", 
                    studentId, documentId, requestId);
            return;
        }
        createRecord(studentId, courseId, classGroupId, "VIEW_DOCUMENT", "DOCUMENT", 
                documentId, requestId);
    }

    @Transactional
    public void recordSurveySubmission(Long studentId, Long courseId, Long classGroupId,
                                        Long surveyId, String requestId) {
        createRecord(studentId, courseId, classGroupId, "SUBMIT_SURVEY", "SURVEY", 
                surveyId, requestId);
    }

    @Transactional
    public void recordSectionView(Long studentId, Long courseId, Long classGroupId,
                                   Long sectionId, String requestId) {
        createRecord(studentId, courseId, classGroupId, "VIEW_SECTION", "SECTION", 
                sectionId, requestId);
    }

    public Page<LearningRecordView> getStudentRecordViews(Long studentId, Long courseId, 
                                                           int page, int pageSize) {
        if (courseId == null) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Course ID is required");
        }
        
        Pageable pageable = PageRequest.of(page - 1, pageSize, 
                Sort.by(Sort.Direction.DESC, "createdAt"));
        
        Page<LearningRecord> records = learningRecordRepository.findByStudentIdAndCourseId(
                studentId, courseId, pageable);
        
        List<LearningRecordView> views = records.getContent().stream()
                .map(this::convertToView)
                .collect(Collectors.toList());
        
        return new org.springframework.data.domain.PageImpl<>(views, pageable, records.getTotalElements());
    }

    public LearningStatistics getLearningStatistics(Long studentId, Long courseId) {
        if (courseId == null) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Course ID is required");
        }
        
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime todayStart = now.toLocalDate().atStartOfDay();
        LocalDateTime weekStart = now.minusDays(7);
        
        List<LearningRecord> allRecords = learningRecordRepository.findByStudentIdAndCourseId(studentId, courseId);
        
        long todayCount = allRecords.stream()
                .filter(r -> r.getCreatedAt().isAfter(todayStart))
                .count();
        
        long thisWeekDocumentCount = allRecords.stream()
                .filter(r -> r.getCreatedAt().isAfter(weekStart) && "VIEW_DOCUMENT".equals(r.getActionType()))
                .count();
        
        long chatCount = allRecords.stream()
                .filter(r -> "CHAT_QUESTION".equals(r.getActionType()))
                .count();

        // Also count from chat_sessions as fallback
        if (chatCount == 0 && studentId != null) {
            List<ChatSession> chatSessions = chatSessionRepository.findByUserIdAndCourseId(studentId, courseId);
            chatCount = chatSessions.size();
        }
        
        String lastActivityTime = allRecords.stream()
                .map(LearningRecord::getCreatedAt)
                .max(LocalDateTime::compareTo)
                .map(t -> t.format(TIME_FORMATTER))
                .orElse(null);
        
        return LearningStatistics.builder()
                .courseId(courseId)
                .todayActivityCount(todayCount)
                .thisWeekDocumentViewCount(thisWeekDocumentCount)
                .chatQuestionCount(chatCount)
                .lastActivityTime(lastActivityTime)
                .totalRecords((long) allRecords.size())
                .build();
    }

    private boolean isDuplicateRecord(Long studentId, String actionType, Long targetId, String requestId) {
        if (requestId == null || requestId.isEmpty()) {
            return false;
        }
        LocalDateTime fiveSecondsAgo = LocalDateTime.now().minusSeconds(5);
        long count = learningRecordRepository.countRecentDuplicate(studentId, actionType, targetId, requestId, fiveSecondsAgo);
        return count > 0;
    }

    private LearningRecordView convertToView(LearningRecord record) {
        LearningRecordView.LearningRecordViewBuilder builder = LearningRecordView.builder()
                .id(record.getId())
                .studentId(record.getStudentId())
                .courseId(record.getCourseId())
                .actionType(record.getActionType())
                .actionLabel(ACTION_LABEL_MAP.getOrDefault(record.getActionType(), record.getActionType()))
                .targetType(record.getTargetType())
                .targetId(record.getTargetId())
                .actionTime(record.getCreatedAt())
                .requestId(record.getRequestId());
        
        String displayTitle = "";
        String sectionTitle = "";
        
        if ("VIEW_DOCUMENT".equals(record.getActionType())) {
            KnowledgeDocument doc = documentRepository.findById(record.getTargetId()).orElse(null);
            if (doc != null) {
                displayTitle = doc.getTitle() != null ? doc.getTitle() : doc.getFileName();
                CourseSection section = sectionRepository.findById(doc.getSectionId()).orElse(null);
                if (section != null) {
                    sectionTitle = section.getSectionTitle();
                }
            } else {
                displayTitle = "资源已删除";
            }
        } else if ("CHAT_QUESTION".equals(record.getActionType())) {
            ChatSession session = chatSessionRepository.findById(record.getTargetId()).orElse(null);
            if (session != null) {
                displayTitle = session.getSessionTitle() != null ? session.getSessionTitle() : "智能问答记录";
            } else {
                displayTitle = "会话已删除";
            }
        } else if ("SUBMIT_SURVEY".equals(record.getActionType())) {
            Survey survey = surveyRepository.findById(record.getTargetId()).orElse(null);
            if (survey != null) {
                displayTitle = survey.getTitle() != null ? survey.getTitle() : "问卷";
            } else {
                displayTitle = "问卷已删除";
            }
        } else if ("VIEW_SECTION".equals(record.getActionType())) {
            CourseSection section = sectionRepository.findById(record.getTargetId()).orElse(null);
            if (section != null) {
                displayTitle = section.getSectionTitle();
                sectionTitle = section.getSectionTitle();
            } else {
                displayTitle = "章节已删除";
            }
        }
        
        if (sectionTitle.isEmpty()) {
            sectionTitle = "未关联章节";
        }
        
        return builder
                .displayTitle(displayTitle)
                .sectionTitle(sectionTitle)
                .build();
    }
}