package com.course.ideology.educationplatform.module.user.dto;

import com.course.ideology.educationplatform.module.user.entity.UserStatus;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * User data transfer object returned to callers.
 * Excludes password hash.
 */
@Data
public class UserDto {
    private Long id;
    private String username;
    private String realName;
    private String email;
    private String phone;
    private String studentNo;
    private String teacherNo;
    private UserStatus status;
    private List<String> roles;
    private LocalDateTime createdAt;
    private LocalDateTime lastLoginAt;
}
