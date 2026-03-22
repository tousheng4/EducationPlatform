package com.course.ideology.educationplatform.module.audit.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.audit.entity.AuditLog;
import com.course.ideology.educationplatform.module.audit.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Audit log query endpoints. Restricted to COURSE_ADMIN and SYS_ADMIN.
 * Supports filtering by action, userId, result, and date range.
 * Any key chain path can be queried via requestId for cross-service correlation.
 */
@RestController
@RequestMapping("/api/v1/audit")
@RequiredArgsConstructor
public class AuditQueryController {

    private final AuditLogRepository auditLogRepository;

    @GetMapping("/operations")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<AuditLog>> queryOperations(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String result,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd HH:mm:ss") LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd HH:mm:ss") LocalDateTime to,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        Page<AuditLog> resultPage = auditLogRepository.searchLogs(
                action, userId, result, from, to, PageRequest.of(page - 1, pageSize));
        return ApiResponse.success(
                PageResult.of(resultPage.getContent(), resultPage.getTotalElements(), page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/errors")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<AuditLog>> queryErrors(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        Page<AuditLog> resultPage = auditLogRepository.searchLogs(
                null, null, "FAILED", null, null, PageRequest.of(page - 1, pageSize));
        return ApiResponse.success(
                PageResult.of(resultPage.getContent(), resultPage.getTotalElements(), page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/chat")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<AuditLog>> queryChatLogs(
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        Page<AuditLog> resultPage = auditLogRepository.searchLogs(
                "CHAT_MESSAGE_SENT", userId, null, null, null, PageRequest.of(page - 1, pageSize));
        return ApiResponse.success(
                PageResult.of(resultPage.getContent(), resultPage.getTotalElements(), page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/trace/{requestId}")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<List<AuditLog>> traceByRequestId(@PathVariable String requestId,
                                                          HttpServletRequest request) {
        return ApiResponse.success(
                auditLogRepository.findByRequestId(requestId),
                RequestIdUtil.getRequestId(request));
    }
}
