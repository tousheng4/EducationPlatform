package com.course.ideology.educationplatform.module.user.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.module.user.dto.CreateUserRequest;
import com.course.ideology.educationplatform.module.user.dto.UserDto;
import com.course.ideology.educationplatform.module.user.entity.RoleType;
import com.course.ideology.educationplatform.module.user.entity.User;
import com.course.ideology.educationplatform.module.user.entity.UserRole;
import com.course.ideology.educationplatform.module.user.entity.UserStatus;
import com.course.ideology.educationplatform.module.user.repository.UserRepository;
import com.course.ideology.educationplatform.module.user.repository.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * User management service. All operations require SYS_ADMIN unless noted.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public PageResult<UserDto> listUsers(String keyword, UserStatus status, RoleType role, int page, int pageSize) {
        Page<User> userPage = userRepository.searchUsers(keyword, status, role, PageRequest.of(page - 1, pageSize));
        
        List<Long> userIds = userPage.getContent().stream()
                .map(User::getId)
                .collect(Collectors.toList());
        
        List<UserRole> userRoles = userIds.isEmpty() 
                ? List.of() 
                : userRoleRepository.findByUserIdIn(userIds);
        
        java.util.Map<Long, List<String>> userRolesMap = userRoles.stream()
                .collect(Collectors.groupingBy(
                        ur -> ur.getUser().getId(),
                        Collectors.mapping(ur -> ur.getRoleType().name(), Collectors.toList())
                ));
        
        List<UserDto> dtos = userPage.getContent().stream()
                .map(user -> toDto(user, userRolesMap.getOrDefault(user.getId(), List.of())))
                .collect(Collectors.toList());
        
        return PageResult.of(dtos, userPage.getTotalElements(), page, pageSize);
    }

    @Transactional(readOnly = true)
    public UserDto getUser(Long userId) {
        User user = findUserOrThrow(userId);
        return toDto(user);
    }

    @Transactional
    public UserDto createUser(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT, "Username already exists: " + request.getUsername());
        }

        User user = User.builder()
                .username(request.getUsername())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .realName(request.getRealName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .studentNo(request.getStudentNo())
                .teacherNo(request.getTeacherNo())
                .status(UserStatus.ACTIVE)
                .build();

        userRepository.save(user);

        UserRole userRole = UserRole.builder()
                .user(user)
                .roleType(request.getRole())
                .build();
        userRoleRepository.save(userRole);

        log.info("User created: userId={}, username={}, role={}", user.getId(), user.getUsername(), request.getRole());
        return toDto(user);
    }

    @Transactional
    public void disableUser(Long userId) {
        User user = findUserOrThrow(userId);
        user.setStatus(UserStatus.DISABLED);
        userRepository.save(user);
        log.info("User disabled: userId={}", userId);
    }

    @Transactional
    public void enableUser(Long userId) {
        User user = findUserOrThrow(userId);
        user.setStatus(UserStatus.ACTIVE);
        userRepository.save(user);
        log.info("User enabled: userId={}", userId);
    }

    @Transactional
    public void resetPassword(Long userId, String newPassword) {
        User user = findUserOrThrow(userId);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        log.info("Password reset: userId={}", userId);
    }

    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "User not found: " + userId));
    }

    private UserDto toDto(User user) {
        return toDto(user, user.getUserRoles().stream()
                .map(ur -> ur.getRoleType().name())
                .collect(Collectors.toList()));
    }

    private UserDto toDto(User user, List<String> roles) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setRealName(user.getRealName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setStudentNo(user.getStudentNo());
        dto.setTeacherNo(user.getTeacherNo());
        dto.setStatus(user.getStatus());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setLastLoginAt(user.getLastLoginAt());
        dto.setRoles(roles);
        return dto;
    }
}
