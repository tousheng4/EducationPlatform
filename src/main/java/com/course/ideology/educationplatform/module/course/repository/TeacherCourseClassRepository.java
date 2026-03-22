package com.course.ideology.educationplatform.module.course.repository;

import com.course.ideology.educationplatform.module.course.entity.TeacherCourseClassRelation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TeacherCourseClassRepository extends JpaRepository<TeacherCourseClassRelation, Long> {

    List<TeacherCourseClassRelation> findByTeacherId(Long teacherId);

    List<TeacherCourseClassRelation> findByTeacherIdAndCourseId(Long teacherId, Long courseId);

    @Query("SELECT r.classGroupId FROM TeacherCourseClassRelation r WHERE r.teacherId = :teacherId AND r.courseId = :courseId")
    List<Long> findClassGroupIdsByTeacherAndCourse(@Param("teacherId") Long teacherId,
                                                   @Param("courseId") Long courseId);

    boolean existsByTeacherIdAndCourseIdAndClassGroupId(Long teacherId, Long courseId, Long classGroupId);
}
