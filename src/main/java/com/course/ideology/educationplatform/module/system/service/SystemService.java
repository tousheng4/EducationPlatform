package com.course.ideology.educationplatform.module.system.service;

import com.course.ideology.educationplatform.module.system.dto.ApiStatusDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SystemService {

    private final JdbcTemplate jdbcTemplate;

    @Value("${app.ai-service.base-url}")
    private String aiServiceBaseUrl;

    public List<ApiStatusDto> getApiStatus() {
        List<ApiStatusDto> statuses = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        statuses.add(checkDbQuery(now, "/api/v1/auth/login", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/courses", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/documents/upload", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/documents", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/surveys", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/users", "SELECT 1"));
        statuses.add(checkDbQuery(now, "/api/v1/system/health", "SELECT 1"));
        statuses.add(checkRagHealth(now));

        return statuses;
    }

    private ApiStatusDto checkDbQuery(LocalDateTime now, String endpoint, String sql) {
        try {
            long startTime = System.currentTimeMillis();
            jdbcTemplate.queryForObject(sql, Integer.class);
            long latency = System.currentTimeMillis() - startTime;

            return ApiStatusDto.builder()
                    .endpoint(endpoint)
                    .status("UP")
                    .latencyMs(latency)
                    .lastChecked(now)
                    .build();
        } catch (Exception ex) {
            log.error("API check failed for {}: {}", endpoint, ex.getMessage());
            return ApiStatusDto.builder()
                    .endpoint(endpoint)
                    .status("DOWN")
                    .latencyMs(0L)
                    .lastChecked(now)
                    .errorMessage(ex.getMessage())
                    .build();
        }
    }

    private ApiStatusDto checkRagHealth(LocalDateTime now) {
        try {
            long startTime = System.currentTimeMillis();
            java.net.URI uri = java.net.URI.create(aiServiceBaseUrl + "/health");
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(uri)
                    .timeout(java.time.Duration.ofSeconds(5))
                    .GET()
                    .build();
            java.net.http.HttpResponse<String> response = client.send(request,
                    java.net.http.HttpResponse.BodyHandlers.ofString());
            long latency = System.currentTimeMillis() - startTime;

            String status = response.statusCode() == 200 ? "UP" : "DEGRADED";
            return ApiStatusDto.builder()
                    .endpoint("/internal/rag/health")
                    .status(status)
                    .latencyMs(latency)
                    .lastChecked(now)
                    .build();
        } catch (Exception ex) {
            log.warn("RAG health API check failed: {}", ex.getMessage());
            return ApiStatusDto.builder()
                    .endpoint("/internal/rag/health")
                    .status("DOWN")
                    .latencyMs(0L)
                    .lastChecked(now)
                    .errorMessage(ex.getMessage())
                    .build();
        }
    }
}