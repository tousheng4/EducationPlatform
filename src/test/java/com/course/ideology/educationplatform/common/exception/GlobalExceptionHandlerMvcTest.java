package com.course.ideology.educationplatform.common.exception;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Validates GlobalExceptionHandler error payload shape and requestId echo.
 */
class GlobalExceptionHandlerMvcTest {

    @RestController
    static class ProbeController {
        @GetMapping("/probe/business")
        public ApiResponse<Void> business(HttpServletRequest request) {
            RequestIdUtil.setRequestId(request, RequestIdUtil.getRequestId(request));
            throw new BusinessException(ErrorCode.NOT_FOUND, "missing resource");
        }

        @GetMapping("/probe/generic")
        public String generic() {
            throw new IllegalStateException("boom");
        }
    }

    private final MockMvc mvc = MockMvcBuilders
            .standaloneSetup(new ProbeController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    @Test
    void businessException_returnsErrorCodeAndRequestId() throws Exception {
        mvc.perform(get("/probe/business")
                        .header("X-Request-Id", "trace-abc")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(40401))
                .andExpect(jsonPath("$.requestId").value("trace-abc"));
    }

    @Test
    void genericException_returnsInternalErrorWithRequestId() throws Exception {
        mvc.perform(get("/probe/generic")
                        .header("X-Request-Id", "trace-xyz")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value(ErrorCode.INTERNAL_ERROR.getCode()))
                .andExpect(jsonPath("$.requestId").value("trace-xyz"));
    }
}
