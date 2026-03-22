package com.course.ideology.educationplatform.module.auth.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

/**
 * Login response payload including JWT token and user info.
 */
@Data
@Builder
public class LoginResponse {

    private String token;
    private UserSummary user;

    @Data
    @Builder
    public static class UserSummary {
        private Long id;
        private String username;
        private String realName;
        private List<String> roles;
    }
}
