package com.course.ideology.educationplatform.module.user.dto;

import com.course.ideology.educationplatform.module.user.entity.RoleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Request payload for creating a new user (SYS_ADMIN only).
 */
@Data
public class CreateUserRequest {

    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
    private String username;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    @NotBlank(message = "Real name is required")
    @Size(max = 50, message = "Real name must not exceed 50 characters")
    private String realName;

    private String email;
    private String phone;
    private String studentNo;
    private String teacherNo;

    @NotNull(message = "Role is required")
    private RoleType role;
}
