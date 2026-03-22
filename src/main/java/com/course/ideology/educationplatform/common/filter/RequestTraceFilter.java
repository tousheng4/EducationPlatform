package com.course.ideology.educationplatform.common.filter;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

/**
 * Servlet filter that assigns a request-scoped trace ID.
 * The ID is sourced from the incoming X-Request-Id header if present,
 * otherwise a new UUID is generated.
 * The value is placed in MDC so that every log line in the request thread
 * automatically carries it, enabling cross-service log correlation.
 */
@Component
@Order(1)
public class RequestTraceFilter implements Filter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String MDC_KEY = "requestId";

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse,
                         FilterChain chain) throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) servletRequest;
        HttpServletResponse res = (HttpServletResponse) servletResponse;

        String requestId = req.getHeader(REQUEST_ID_HEADER);
        if (requestId == null || requestId.isBlank()) {
            requestId = UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        }

        MDC.put(MDC_KEY, requestId);
        req.setAttribute(REQUEST_ID_HEADER, requestId);
        res.setHeader(REQUEST_ID_HEADER, requestId);

        try {
            chain.doFilter(servletRequest, servletResponse);
        } finally {
            MDC.remove(MDC_KEY);
        }
    }
}
