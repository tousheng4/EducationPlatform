package com.course.ideology.educationplatform.common.security;

import lombok.Getter;

import java.util.List;

/**
 * Security principal stored in the authentication context.
 * Carries userId, username, and role list from the JWT claims.
 */
@Getter
public class AuthenticatedUser {

    private final Long userId;
    private final String username;
    private final List<String> roles;

    public AuthenticatedUser(Long userId, String username, List<String> roles) {
        this.userId = userId;
        this.username = username;
        this.roles = roles;
    }

    public boolean hasRole(String role) {
        return roles != null && roles.contains(role);
    }
}
