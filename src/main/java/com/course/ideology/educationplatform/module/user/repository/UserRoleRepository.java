package com.course.ideology.educationplatform.module.user.repository;

import com.course.ideology.educationplatform.module.user.entity.RoleType;
import com.course.ideology.educationplatform.module.user.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRoleRepository extends JpaRepository<UserRole, Long> {

    List<UserRole> findByUserId(Long userId);

    List<UserRole> findByUserIdIn(List<Long> userIds);

    void deleteByUserIdAndRoleType(Long userId, RoleType roleType);

    boolean existsByUserIdAndRoleType(Long userId, RoleType roleType);
}
