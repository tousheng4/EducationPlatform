package com.course.ideology.educationplatform.common.util;

import jakarta.servlet.http.HttpServletRequest;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * Utility for generating and extracting request trace IDs.
 */
public final class RequestIdUtil {

    private static final String REQUEST_ID_HEADER = "X-Request-Id";
    private static final String REQUEST_ID_ATTRIBUTE = "REQUEST_ID";
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private RequestIdUtil() {
    }

    /**
     * Generate a new request ID in format: req_YYYYMMDD_uuid8.
     */
    public static String generate() {
        String date = LocalDate.now().format(DATE_FMT);
        String short_uuid = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        return "req_" + date + "_" + short_uuid;
    }

    /**
     * Extract requestId from request attributes (set by RequestTraceFilter) or header, or generate new.
     * Attribute key matches what RequestTraceFilter sets via req.setAttribute(REQUEST_ID_HEADER, ...).
     */
    public static String getRequestId(HttpServletRequest request) {
        // RequestTraceFilter stores it under the header name as attribute key
        Object attr = request.getAttribute(REQUEST_ID_HEADER);
        if (attr != null) {
            return attr.toString();
        }
        Object legacyAttr = request.getAttribute(REQUEST_ID_ATTRIBUTE);
        if (legacyAttr != null) {
            return legacyAttr.toString();
        }
        String header = request.getHeader(REQUEST_ID_HEADER);
        if (header != null && !header.isBlank()) {
            return header;
        }
        return generate();
    }

    public static void setRequestId(HttpServletRequest request, String requestId) {
        request.setAttribute(REQUEST_ID_ATTRIBUTE, requestId);
    }
}
