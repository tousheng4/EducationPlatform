package com.course.ideology.educationplatform.module.system.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.system.dto.ApiStatusDto;
import com.course.ideology.educationplatform.module.system.service.SystemService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

/**
 * System health and status endpoints for the admin dashboard.
 * Checks: database, AI service connectivity, environment config.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/system")
@RequiredArgsConstructor
public class SystemController {

    private final JdbcTemplate jdbcTemplate;
    private final SystemService systemService;

    @Value("${app.ai-service.base-url}")
    private String aiServiceBaseUrl;

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health(HttpServletRequest request) {
        Map<String, Object> status = new HashMap<>();
        status.put("backend", "UP");
        status.put("database", checkDatabase());
        status.put("aiService", checkAiService());
        return ApiResponse.success(status, RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/status")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Map<String, Object>> detailedStatus(HttpServletRequest request) {
        Map<String, Object> status = new HashMap<>();
        status.put("backend", "UP");
        status.put("database", checkDatabase());
        status.put("aiService", checkAiService());
        status.put("aiServiceUrl", aiServiceBaseUrl);
        return ApiResponse.success(status, RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/api-status")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<java.util.List<ApiStatusDto>> apiStatus(HttpServletRequest request) {
        return ApiResponse.success(systemService.getApiStatus(), RequestIdUtil.getRequestId(request));
    }

    private String checkDatabase() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            return "UP";
        } catch (Exception ex) {
            log.error("Database health check failed: {}", ex.getMessage());
            return "DOWN";
        }
    }

    private String checkAiService() {
        try {
            // Lightweight ping - no auth needed, just check reachability
            java.net.URI uri = java.net.URI.create(aiServiceBaseUrl + "/health");
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(uri)
                    .timeout(java.time.Duration.ofSeconds(5))
                    .GET()
                    .build();
            java.net.http.HttpResponse<String> response = client.send(request,
                    java.net.http.HttpResponse.BodyHandlers.ofString());
            return response.statusCode() == 200 ? "UP" : "DEGRADED";
        } catch (Exception ex) {
            log.warn("AI service health check failed: {}", ex.getMessage());
            return "DOWN";
        }
    }
}
