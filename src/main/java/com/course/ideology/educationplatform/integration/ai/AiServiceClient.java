package com.course.ideology.educationplatform.integration.ai;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.integration.ai.dto.ChatAnswerRequest;
import com.course.ideology.educationplatform.integration.ai.dto.ChatAnswerResponse;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessRequest;
import com.course.ideology.educationplatform.integration.ai.dto.DocumentProcessResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpClient.Version;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Objects;

/**
 * HTTP client for Java <-> Python AI service communication.
 * Uses JDK HttpClient (no additional dependency).
 * All requests/responses are UTF-8 JSON.
 * Timeout and error handling enforced per contract.
 * <p>Each request uses HTTP/1.1: JDK HttpClient with HTTP/2 to uvicorn has produced empty bodies and FastAPI 422.
 */
@Slf4j
@Component
public class AiServiceClient {

    private final String baseUrl;
    private final String internalKey;
    private final long timeoutMs;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public AiServiceClient(
            @Value("${app.ai-service.base-url}") String baseUrl,
            @Value("${app.ai-service.internal-key}") String internalKey,
            @Value("${app.ai-service.timeout-ms}") long timeoutMs,
            ObjectMapper objectMapper) {
        String normalized = Objects.requireNonNull(baseUrl, "app.ai-service.base-url").trim();
        if (normalized.endsWith("/")) {
            normalized = normalized.substring(0, normalized.length() - 1);
        }
        this.baseUrl = normalized;
        this.internalKey = internalKey;
        this.timeoutMs = timeoutMs;
        this.objectMapper = objectMapper;
        // Do not follow 301/302: NORMAL would turn POST into GET and drop the JSON body (FastAPI then sees no body → 422).
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(timeoutMs))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    /**
     * Trigger document processing on the AI service.
     * Synchronous call - caller handles async wrapping.
     */
    public DocumentProcessResponse processDocument(DocumentProcessRequest request) {
        return post("/internal/rag/documents/process", request, DocumentProcessResponse.class);
    }

    /**
     * Call RAG-based chat answer endpoint.
     * Returns structured response with status, answer, and citations.
     */
    public ChatAnswerResponse answerQuestion(ChatAnswerRequest request) {
        return post("/internal/rag/chat/answer", request, ChatAnswerResponse.class);
    }

    private <T> T post(String path, Object body, Class<T> responseType) {
        try {
            String json = objectMapper.writeValueAsString(body);
            if (json == null || json.isBlank()) {
                log.error("AI service request body is empty after JSON serialization: path={}, bodyType={}", path,
                        body != null ? body.getClass().getName() : "null");
                throw new BusinessException(ErrorCode.AI_SERVICE_UNAVAILABLE,
                        "AI request serialization produced empty body");
            }
            URI uri = URI.create(baseUrl + path);
            int previewLen = Math.min(400, json.length());
            log.debug("AI service POST uri={} bodyLength={} bodyPreview={}", uri, json.length(),
                    json.substring(0, previewLen) + (json.length() > previewLen ? "..." : ""));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(uri)
                    .version(Version.HTTP_1_1)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .header("X-Internal-Key", internalKey)
                    .timeout(Duration.ofMillis(timeoutMs))
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

            if (response.statusCode() != 200) {
                log.error("AI service returned non-200: status={}, uri={}, path={}, body={}", response.statusCode(),
                        uri, path, response.body());
                throw new BusinessException(ErrorCode.AI_SERVICE_UNAVAILABLE,
                        "AI service returned status: " + response.statusCode());
            }

            return objectMapper.readValue(response.body(), responseType);

        } catch (BusinessException ex) {
            throw ex;
        } catch (IOException ex) {
            log.error("AI service IO error: path={}", path, ex);
            throw new BusinessException(ErrorCode.AI_SERVICE_UNAVAILABLE, "AI service connection failed: " + ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("AI service request interrupted: path={}", path);
            throw new BusinessException(ErrorCode.AI_SERVICE_UNAVAILABLE, "AI service request interrupted");
        }
    }
}
