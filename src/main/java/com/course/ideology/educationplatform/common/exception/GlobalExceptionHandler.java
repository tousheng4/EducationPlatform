package com.course.ideology.educationplatform.common.exception;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.stream.Collectors;

/**
 * Centralized exception handler. Maps all exception types to structured ApiResponse.
 * Logging uses English messages to avoid encoding issues in log files.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ApiResponse<Void> handleBusinessException(BusinessException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.warn("Business exception: code={}, message={}, requestId={}", ex.getErrorCode().getCode(), ex.getMessage(), requestId);
        return ApiResponse.error(ex.getErrorCode().getCode(), ex.getMessage(), requestId);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        String details = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        log.warn("Validation failed: {}, requestId={}", details, requestId);
        return ApiResponse.error(ErrorCode.INVALID_PARAMETER.getCode(), details, requestId);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleConstraintViolation(ConstraintViolationException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.warn("Constraint violation: {}, requestId={}", ex.getMessage(), requestId);
        return ApiResponse.error(ErrorCode.INVALID_PARAMETER.getCode(), ex.getMessage(), requestId);
    }

    @ExceptionHandler(AuthenticationException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public ApiResponse<Void> handleAuthentication(AuthenticationException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.warn("Authentication failed: {}, requestId={}", ex.getMessage(), requestId);
        return ApiResponse.error(ErrorCode.UNAUTHORIZED.getCode(), ErrorCode.UNAUTHORIZED.getMessage(), requestId);
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ApiResponse<Void> handleAccessDenied(AccessDeniedException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.warn("Access denied: {}, requestId={}", ex.getMessage(), requestId);
        return ApiResponse.error(ErrorCode.FORBIDDEN.getCode(), ErrorCode.FORBIDDEN.getMessage(), requestId);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleMaxUploadSize(MaxUploadSizeExceededException ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.warn("Upload size exceeded, requestId={}", requestId);
        return ApiResponse.error(ErrorCode.INVALID_PARAMETER.getCode(), "文件大小超过允许的限制", requestId);
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ApiResponse<Void> handleGeneral(Exception ex, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        log.error("Unexpected error: requestId={}", requestId, ex);
        return ApiResponse.error(ErrorCode.INTERNAL_ERROR.getCode(), ErrorCode.INTERNAL_ERROR.getMessage(), requestId);
    }
}
