package com.course.ideology.educationplatform.module.auth.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.security.AuthenticatedUser;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.auth.dto.LoginRequest;
import com.course.ideology.educationplatform.module.auth.dto.LoginResponse;
import com.course.ideology.educationplatform.module.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication endpoints: login, logout, current user info.
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request,
                                            HttpServletRequest httpRequest) {
        String requestId = RequestIdUtil.getRequestId(httpRequest);
        String ip = getClientIp(httpRequest);
        LoginResponse response = authService.login(request, requestId, ip);
        return ApiResponse.success(response, requestId);
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request) {
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    private String getClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    @GetMapping("/me")
    public ApiResponse<AuthenticatedUser> me(HttpServletRequest request) {
        AuthenticatedUser user = SecurityUtil.currentUser();
        return ApiResponse.success(user, RequestIdUtil.getRequestId(request));
    }
}
