package com.course.ideology.educationplatform.module.user.repository;

import com.course.ideology.educationplatform.module.user.entity.RoleType;
import com.course.ideology.educationplatform.module.user.entity.User;
import com.course.ideology.educationplatform.module.user.entity.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByStudentNo(String studentNo);

    boolean existsByTeacherNo(String teacherNo);

    @Query("SELECT DISTINCT u FROM User u WHERE " +
           "(:keyword IS NULL OR u.username LIKE %:keyword% OR u.realName LIKE %:keyword%) " +
           "AND (:status IS NULL OR u.status = :status) " +
           "AND (:role IS NULL OR EXISTS (SELECT 1 FROM u.userRoles ur WHERE ur.roleType = :role))")
    Page<User> searchUsers(@Param("keyword") String keyword,
                           @Param("status") UserStatus status,
                           @Param("role") RoleType role,
                           Pageable pageable);

    List<User> findByIdIn(List<Long> ids);
}
