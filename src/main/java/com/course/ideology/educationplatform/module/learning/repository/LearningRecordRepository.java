package com.course.ideology.educationplatform.module.learning.repository;

import com.course.ideology.educationplatform.module.learning.entity.LearningRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface LearningRecordRepository extends JpaRepository<LearningRecord, Long> {

    List<LearningRecord> findByStudentIdAndCourseId(Long studentId, Long courseId);

    Page<LearningRecord> findByStudentIdAndCourseId(Long studentId, Long courseId, Pageable pageable);

    @Query("SELECT l.targetId, COUNT(l) as cnt FROM LearningRecord l " +
           "WHERE l.courseId = :courseId AND l.actionType = :actionType " +
           "GROUP BY l.targetId ORDER BY cnt DESC")
    List<Object[]> countByTargetGrouped(@Param("courseId") Long courseId,
                                         @Param("actionType") String actionType);

    @Query("SELECT COUNT(l) FROM LearningRecord l " +
           "WHERE l.studentId = :studentId AND l.actionType = :actionType " +
           "AND l.targetId = :targetId AND l.requestId = :requestId " +
           "AND l.createdAt > :since")
    long countRecentDuplicate(@Param("studentId") Long studentId,
                              @Param("actionType") String actionType,
                              @Param("targetId") Long targetId,
                              @Param("requestId") String requestId,
                              @Param("since") LocalDateTime since);
}
