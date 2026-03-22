package com.course.ideology.educationplatform.module.course;

import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.course.repository.*;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * Teacher/student scope checks used for chat session creation (40301 when out of scope).
 */
class CourseServiceScopeTest {

    @Mock private CourseRepository courseRepository;
    @Mock private ClassGroupRepository classGroupRepository;
    @Mock private CourseSectionRepository sectionRepository;
    @Mock private IdeologyThemeRepository themeRepository;
    @Mock private TeacherCourseClassRepository teacherCourseClassRepository;
    @Mock private StudentClassRepository studentClassRepository;
    @Mock private AuditLogService auditLogService;

    @InjectMocks
    private CourseService courseService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void isTeacherInScope_falseWhenNotAssigned() {
        when(teacherCourseClassRepository.existsByTeacherIdAndCourseIdAndClassGroupId(1L, 10L, 20L))
                .thenReturn(false);
        assertFalse(courseService.isTeacherInScope(1L, 10L, 20L));
    }

    @Test
    void isTeacherInScope_trueWhenAssigned() {
        when(teacherCourseClassRepository.existsByTeacherIdAndCourseIdAndClassGroupId(1L, 10L, 20L))
                .thenReturn(true);
        assertTrue(courseService.isTeacherInScope(1L, 10L, 20L));
    }

    @Test
    void isStudentInClass_falseWhenNotEnrolled() {
        when(studentClassRepository.existsByStudentIdAndClassGroupId(5L, 99L)).thenReturn(false);
        assertFalse(courseService.isStudentInClass(5L, 99L));
    }

    @Test
    void isStudentInClass_trueWhenEnrolled() {
        when(studentClassRepository.existsByStudentIdAndClassGroupId(5L, 99L)).thenReturn(true);
        assertTrue(courseService.isStudentInClass(5L, 99L));
    }
}
