package com.course.ideology.educationplatform.module.user.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.user.dto.CreateUserRequest;
import com.course.ideology.educationplatform.module.user.dto.UserDto;
import com.course.ideology.educationplatform.module.user.entity.RoleType;
import com.course.ideology.educationplatform.module.user.entity.UserStatus;
import com.course.ideology.educationplatform.module.user.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * User management endpoints. Restricted to SYS_ADMIN role.
 */
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<PageResult<UserDto>> listUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        RoleType roleType = parseRoleType(role);
        return ApiResponse.success(
                userService.listUsers(keyword, status, roleType, page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    private RoleType parseRoleType(String role) {
        if (role == null || role.trim().isEmpty() || "ALL".equalsIgnoreCase(role)) {
            return null;
        }
        try {
            return RoleType.valueOf(role.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid role type: " + role + ". Valid values: STUDENT, TEACHER, COURSE_ADMIN, SYS_ADMIN");
        }
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<UserDto> getUser(@PathVariable Long userId, HttpServletRequest request) {
        return ApiResponse.success(userService.getUser(userId), RequestIdUtil.getRequestId(request));
    }

    @PostMapping
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<UserDto> createUser(@Valid @RequestBody CreateUserRequest body,
                                           HttpServletRequest request) {
        return ApiResponse.success(userService.createUser(body), RequestIdUtil.getRequestId(request));
    }

    @PutMapping("/{userId}/disable")
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<Void> disableUser(@PathVariable Long userId, HttpServletRequest request) {
        userService.disableUser(userId);
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @PutMapping("/{userId}/enable")
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<Void> enableUser(@PathVariable Long userId, HttpServletRequest request) {
        userService.enableUser(userId);
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/{userId}/reset-password")
    @PreAuthorize("hasRole('SYS_ADMIN')")
    public ApiResponse<Void> resetPassword(@PathVariable Long userId,
                                            @RequestBody ResetPasswordRequest body,
                                            HttpServletRequest request) {
        userService.resetPassword(userId, body.getNewPassword());
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @Data
    static class ResetPasswordRequest {
        private String newPassword;
    }
}
