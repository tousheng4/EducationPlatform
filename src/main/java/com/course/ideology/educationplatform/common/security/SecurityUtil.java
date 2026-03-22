package com.course.ideology.educationplatform.common.security;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Utility for accessing the current authenticated user within a request context.
 */
public final class SecurityUtil {

    private SecurityUtil() {
    }

    /**
     * Get the current authenticated user. Throws if not authenticated.
     */
    public static AuthenticatedUser currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof AuthenticatedUser)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return (AuthenticatedUser) auth.getPrincipal();
    }

    /**
     * Get the current user ID. Throws if not authenticated.
     */
    public static Long currentUserId() {
        return currentUser().getUserId();
    }

    /**
     * Return true if current user has the given role string (e.g. "SYS_ADMIN").
     */
    public static boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }
}
