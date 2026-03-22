package com.course.ideology.educationplatform.common.exception;

import lombok.Getter;

/**
 * Application-wide error codes.
 * Numeric codes are stable contract with the frontend.
 */
@Getter
public enum ErrorCode {

    // Success
    SUCCESS(0, "success"),

    // Client errors — generic
    INVALID_PARAMETER(40001, "Invalid parameter"),
    UNAUTHORIZED(40101, "Unauthorized"),
    FORBIDDEN(40301, "Forbidden"),
    NOT_FOUND(40401, "Resource not found"),
    STATE_CONFLICT(40901, "State conflict"),
    BUSINESS_VALIDATION_FAILED(42201, "Business validation failed"),
    TOO_MANY_REQUESTS(42901, "Too many requests"),

    // Client errors — domain-specific
    USER_DISABLED(41011, "User account is disabled"),
    SURVEY_CLOSED(41021, "Survey is not accepting submissions"),
    SURVEY_ALREADY_SUBMITTED(41022, "Survey already submitted by this user"),
    DOCUMENT_REVIEW_STATE_INVALID(41031, "Document review state does not allow this operation"),
    DOCUMENT_PROCESSING_STATE_INVALID(41032, "Document processing state does not allow this operation"),
    DOWNLOAD_NOT_ALLOWED(41033, "Download is not permitted for this document"),
    CHAT_SESSION_NOT_OWNED(41041, "Chat session does not belong to current user"),
    CITATION_MISSING_FOR_SUCCESS(41042, "Successful answer must have at least one citation"),

    // Server errors
    INTERNAL_ERROR(50001, "Internal server error"),
    AI_SERVICE_UNAVAILABLE(50021, "AI service unavailable"),
    MODEL_INVOCATION_FAILED(50022, "Model invocation failed"),
    CITATION_PERSISTENCE_FAILED(50023, "Citation persistence failed"),
    DOCUMENT_PROCESSING_FAILED(50024, "Document processing failed"),
    AI_RESPONSE_CONTRACT_INVALID(50025, "AI service response violated contract");

    private final int code;
    private final String message;

    ErrorCode(int code, String message) {
        this.code = code;
        this.message = message;
    }
}
