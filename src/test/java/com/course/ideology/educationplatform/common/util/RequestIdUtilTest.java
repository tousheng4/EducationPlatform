package com.course.ideology.educationplatform.common.util;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Request ID propagation: header and attribute precedence.
 */
class RequestIdUtilTest {

    @Test
    void getRequestId_prefersAttributeSetByTraceFilter() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("X-Request-Id", "from-header");
        req.setAttribute("X-Request-Id", "from-attribute");
        assertEquals("from-attribute", RequestIdUtil.getRequestId(req));
    }

    @Test
    void getRequestId_fallsBackToHeader() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("X-Request-Id", "client-trace");
        assertEquals("client-trace", RequestIdUtil.getRequestId(req));
    }

    @Test
    void getRequestId_generatesWhenMissing() {
        HttpServletRequest req = new MockHttpServletRequest();
        String id = RequestIdUtil.getRequestId(req);
        assertNotNull(id);
        assertTrue(id.startsWith("req_"));
    }

    @Test
    void generate_matchesExpectedPattern() {
        String id = RequestIdUtil.generate();
        assertTrue(id.matches("^req_\\d{8}_[0-9a-f]{8}$"), id);
    }
}
