package com.course.ideology.educationplatform.module.auth;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.common.exception.GlobalExceptionHandler;
import com.course.ideology.educationplatform.common.security.AuthenticatedUser;
import com.course.ideology.educationplatform.common.security.JwtTokenProvider;
import com.course.ideology.educationplatform.module.auth.controller.AuthController;
import com.course.ideology.educationplatform.module.auth.dto.LoginRequest;
import com.course.ideology.educationplatform.module.auth.dto.LoginResponse;
import com.course.ideology.educationplatform.module.auth.service.AuthService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Auth API: validation, business error envelope, and requestId propagation.
 */
@WebMvcTest(controllers = AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @MockBean
    private AuthService authService;

    /** Required because {@code JwtAuthenticationFilter} is a {@code @Component} on the slice classpath. */
    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void login_withInvalidCredentials_returnsBusinessErrorEnvelope() throws Exception {
        when(authService.login(any(LoginRequest.class), anyString(), anyString()))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "Invalid username or password"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Request-Id", "login-req-1")
                        .content("{\"username\":\"x\",\"password\":\"y\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(ErrorCode.UNAUTHORIZED.getCode()))
                .andExpect(jsonPath("$.requestId").value("login-req-1"));
    }

    @Test
    void login_withMissingFields_returnsValidationError() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"only\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(ErrorCode.INVALID_PARAMETER.getCode()));
    }

    @Test
    void getMe_withAuthenticatedUser_returnsProfile() throws Exception {
        AuthenticatedUser principal = new AuthenticatedUser(42L, "demo_user", List.of("STUDENT"));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("X-Request-Id", "me-req-1")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.username").value("demo_user"))
                .andExpect(jsonPath("$.requestId").value("me-req-1"));
    }
}
