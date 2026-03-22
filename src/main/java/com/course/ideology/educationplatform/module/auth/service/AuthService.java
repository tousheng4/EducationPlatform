package com.course.ideology.educationplatform.module.auth.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.common.security.JwtTokenProvider;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.auth.dto.LoginRequest;
import com.course.ideology.educationplatform.module.auth.dto.LoginResponse;
import com.course.ideology.educationplatform.module.user.entity.User;
import com.course.ideology.educationplatform.module.user.entity.UserStatus;
import com.course.ideology.educationplatform.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Authentication service handling login and JWT issuance.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuditLogService auditLogService;

    @Transactional
    public LoginResponse login(LoginRequest request, String requestId, String ipAddress) {
        User user = userRepository.findByUsername(request.getUsername()).orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            auditLogService.log(null, "LOGIN_FAILED", "USER", null, requestId, ipAddress,
                    "{\"username\":\"" + request.getUsername() + "\",\"reason\":\"invalid_credentials\"}", "FAILED");
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Invalid username or password");
        }

        if (user.getStatus() == UserStatus.DISABLED) {
            auditLogService.log(user.getId(), "LOGIN_FAILED", "USER", user.getId(), requestId, ipAddress,
                    "{\"reason\":\"account_disabled\"}", "FAILED");
            throw new BusinessException(ErrorCode.USER_DISABLED, "Account is disabled");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        List<String> roles = user.getUserRoles().stream()
                .map(ur -> ur.getRoleType().name())
                .collect(Collectors.toList());

        String token = jwtTokenProvider.generateToken(user.getId(), user.getUsername(), roles);

        auditLogService.log(user.getId(), "LOGIN_SUCCESS", "USER", user.getId(), requestId, ipAddress,
                "{\"username\":\"" + user.getUsername() + "\"}", "SUCCESS");
        log.info("User login success: userId={}, username={}", user.getId(), user.getUsername());

        return LoginResponse.builder()
                .token(token)
                .user(LoginResponse.UserSummary.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .realName(user.getRealName())
                        .roles(roles)
                        .build())
                .build();
    }
}
