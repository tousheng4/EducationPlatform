package com.course.ideology.educationplatform.module.learning.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.learning.dto.LearningRecordView;
import com.course.ideology.educationplatform.module.learning.dto.LearningStatistics;
import com.course.ideology.educationplatform.module.learning.entity.LearningRecord;
import com.course.ideology.educationplatform.module.learning.service.LearningRecordService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/learning")
@RequiredArgsConstructor
public class LearningRecordController {

    private final LearningRecordService learningRecordService;

    @GetMapping("/records")
    @PreAuthorize("hasAnyRole('STUDENT','TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<LearningRecord>> getStudentRecords(
            @RequestParam Long courseId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        
        Long currentUserId = SecurityUtil.currentUserId();
        String requestId = RequestIdUtil.getRequestId(request);
        
        Long targetStudentId = studentId;
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent) {
            targetStudentId = currentUserId;
        } else if (targetStudentId == null) {
            targetStudentId = currentUserId;
        }
        
        log.info("Fetching learning records: requestId={}, courseId={}, studentId={}, page={}, pageSize={}", 
                requestId, courseId, targetStudentId, page, pageSize);
        
        var result = learningRecordService.getStudentRecords(targetStudentId, courseId, page, pageSize);
        
        return ApiResponse.success(
                PageResult.of(result.getContent(), result.getTotalElements(), page, pageSize),
                requestId);
    }

    @GetMapping("/records/views")
    @PreAuthorize("hasAnyRole('STUDENT','TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<LearningRecordView>> getStudentRecordViews(
            @RequestParam Long courseId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        
        Long currentUserId = SecurityUtil.currentUserId();
        String requestId = RequestIdUtil.getRequestId(request);
        
        Long targetStudentId = studentId;
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent) {
            targetStudentId = currentUserId;
        } else if (targetStudentId == null) {
            targetStudentId = currentUserId;
        }
        
        log.info("Fetching learning record views: requestId={}, courseId={}, studentId={}, page={}, pageSize={}", 
                requestId, courseId, targetStudentId, page, pageSize);
        
        var result = learningRecordService.getStudentRecordViews(targetStudentId, courseId, page, pageSize);
        
        return ApiResponse.success(
                PageResult.of(result.getContent(), result.getTotalElements(), page, pageSize),
                requestId);
    }

    @GetMapping("/statistics")
    @PreAuthorize("hasAnyRole('STUDENT','TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<LearningStatistics> getLearningStatistics(
            @RequestParam Long courseId,
            @RequestParam(required = false) Long studentId,
            HttpServletRequest request) {
        
        Long currentUserId = SecurityUtil.currentUserId();
        String requestId = RequestIdUtil.getRequestId(request);
        
        Long targetStudentId = studentId;
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent) {
            targetStudentId = currentUserId;
        } else if (targetStudentId == null) {
            targetStudentId = currentUserId;
        }
        
        log.info("Fetching learning statistics: requestId={}, courseId={}, studentId={}", 
                requestId, courseId, targetStudentId);
        
        LearningStatistics stats = learningRecordService.getLearningStatistics(targetStudentId, courseId);
        
        return ApiResponse.success(stats, requestId);
    }
}