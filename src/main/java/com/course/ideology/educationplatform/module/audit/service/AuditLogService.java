package com.course.ideology.educationplatform.module.audit.service;

import com.course.ideology.educationplatform.module.audit.entity.AuditLog;
import com.course.ideology.educationplatform.module.audit.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Audit log service. All write operations are async to avoid blocking main business flow.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    /**
     * Persist an audit log entry asynchronously.
     * All string values must be English to keep audit logs machine-readable.
     */
    @Async
    public void log(Long userId, String action, String targetType, Long targetId,
                    String requestId, String ipAddress, String detailJson, String result) {
        try {
            AuditLog entry = AuditLog.builder()
                    .userId(userId)
                    .action(action)
                    .targetType(targetType)
                    .targetId(targetId)
                    .requestId(requestId)
                    .ipAddress(ipAddress)
                    .detailJson(detailJson)
                    .result(result)
                    .build();
            auditLogRepository.save(entry);
        } catch (Exception ex) {
            log.error("Failed to write audit log: action={}, userId={}", action, userId, ex);
        }
    }

    @Async
    public void log(Long userId, String action, String targetType, Long targetId,
                    String requestId, String detailJson, String result) {
        log(userId, action, targetType, targetId, requestId, null, detailJson, result);
    }
}
