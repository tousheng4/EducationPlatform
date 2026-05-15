package com.course.ideology.educationplatform.module.course.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.course.entity.*;
import com.course.ideology.educationplatform.module.course.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Course, class group, section, and ideology theme CRUD service.
 * Teacher-course-class assignment and student-class assignment management.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final ClassGroupRepository classGroupRepository;
    private final CourseSectionRepository sectionRepository;
    private final IdeologyThemeRepository themeRepository;
    private final TeacherCourseClassRepository teacherCourseClassRepository;
    private final StudentClassRepository studentClassRepository;
    private final AuditLogService auditLogService;

    // ---- Course ----

    @Transactional
    public Course createCourse(String courseCode, String courseName, String description,
                                Long operatorId, String requestId) {
        if (courseRepository.existsByCourseCode(courseCode)) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT, "Course code already exists: " + courseCode);
        }
        Course course = Course.builder()
                .courseCode(courseCode)
                .courseName(courseName)
                .description(description)
                .status(CourseStatus.ACTIVE)
                .build();
        course = courseRepository.save(course);
        auditLogService.log(operatorId, "COURSE_CREATED", "COURSE", course.getId(), requestId,
                "{\"courseCode\":\"" + courseCode + "\"}", "SUCCESS");
        log.info("Course created: courseId={}, code={}", course.getId(), courseCode);
        return course;
    }

    @Transactional(readOnly = true)
    public List<Course> listCourses() {
        return courseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Course getCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Course not found: " + courseId));
    }

    // ---- ClassGroup ----

    @Transactional
    public ClassGroup createClassGroup(Long courseId, String className, String classCode,
                                        String academicYear, String semester,
                                        Long operatorId, String requestId) {
        getCourse(courseId); // validate course exists
        ClassGroup group = ClassGroup.builder()
                .courseId(courseId)
                .className(className)
                .classCode(classCode)
                .academicYear(academicYear)
                .semester(semester)
                .build();
        group = classGroupRepository.save(group);
        auditLogService.log(operatorId, "CLASS_GROUP_CREATED", "CLASS_GROUP", group.getId(), requestId,
                "{\"courseId\":" + courseId + ",\"classCode\":\"" + classCode + "\"}", "SUCCESS");
        return group;
    }

    @Transactional(readOnly = true)
    public List<ClassGroup> listClassGroups(Long courseId) {
        return classGroupRepository.findByCourseId(courseId);
    }

    // ---- Section ----

    @Transactional
    public CourseSection createSection(Long courseId, Long parentId, String sectionTitle,
                                        String sectionNo, Integer sortOrder,
                                        Long operatorId, String requestId) {
        getCourse(courseId);
        CourseSection section = CourseSection.builder()
                .courseId(courseId)
                .parentId(parentId)
                .sectionTitle(sectionTitle)
                .sectionNo(sectionNo)
                .sortOrder(sortOrder != null ? sortOrder : 0)
                .build();
        section = sectionRepository.save(section);
        auditLogService.log(operatorId, "SECTION_CREATED", "SECTION", section.getId(), requestId,
                "{\"courseId\":" + courseId + "}", "SUCCESS");
        return section;
    }

    @Transactional(readOnly = true)
    public List<CourseSection> listSections(Long courseId) {
        return sectionRepository.findByCourseIdOrderBySortOrderAsc(courseId);
    }

    // ---- IdeologyTheme ----

    @Transactional
    public IdeologyTheme createTheme(Long courseId, String themeName, String description,
                                      Long operatorId, String requestId) {
        getCourse(courseId);
        IdeologyTheme theme = IdeologyTheme.builder()
                .courseId(courseId)
                .themeName(themeName)
                .description(description)
                .build();
        theme = themeRepository.save(theme);
        auditLogService.log(operatorId, "IDEOLOGY_THEME_CREATED", "IDEOLOGY_THEME", theme.getId(), requestId,
                "{\"courseId\":" + courseId + "}", "SUCCESS");
        return theme;
    }

    // ---- Relation management ----

    @Transactional
    public TeacherCourseClassRelation assignTeacher(Long teacherId, Long courseId, Long classGroupId,
                                                     Long operatorId, String requestId) {
        if (teacherCourseClassRepository.existsByTeacherIdAndCourseIdAndClassGroupId(teacherId, courseId, classGroupId)) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT,
                    "Teacher already assigned to this course-class: teacherId=" + teacherId);
        }
        TeacherCourseClassRelation rel = TeacherCourseClassRelation.builder()
                .teacherId(teacherId)
                .courseId(courseId)
                .classGroupId(classGroupId)
                .build();
        rel = teacherCourseClassRepository.save(rel);
        auditLogService.log(operatorId, "TEACHER_ASSIGNED", "RELATION", rel.getId(), requestId,
                "{\"teacherId\":" + teacherId + ",\"courseId\":" + courseId + ",\"classGroupId\":" + classGroupId + "}",
                "SUCCESS");
        return rel;
    }

    @Transactional
    public StudentClassRelation enrollStudent(Long studentId, Long classGroupId,
                                               Long operatorId, String requestId) {
        if (studentClassRepository.existsByStudentIdAndClassGroupId(studentId, classGroupId)) {
            throw new BusinessException(ErrorCode.STATE_CONFLICT,
                    "Student already enrolled in this class: studentId=" + studentId);
        }
        StudentClassRelation rel = StudentClassRelation.builder()
                .studentId(studentId)
                .classGroupId(classGroupId)
                .build();
        rel = studentClassRepository.save(rel);
        auditLogService.log(operatorId, "STUDENT_ENROLLED", "RELATION", rel.getId(), requestId,
                "{\"studentId\":" + studentId + ",\"classGroupId\":" + classGroupId + "}", "SUCCESS");
        return rel;
    }

    /**
     * Check whether a teacher is bound to the given course and class group.
     * Used for scope validation in resource/chat endpoints.
     */
    @Transactional(readOnly = true)
    public boolean isTeacherInScope(Long teacherId, Long courseId, Long classGroupId) {
        return teacherCourseClassRepository.existsByTeacherIdAndCourseIdAndClassGroupId(
                teacherId, courseId, classGroupId);
    }

    /**
     * Check whether a teacher is assigned to a given course (course-level, any class group).
     */
    @Transactional(readOnly = true)
    public boolean isTeacherAssignedToCourse(Long teacherId, Long courseId) {
        return !teacherCourseClassRepository.findByTeacherIdAndCourseId(teacherId, courseId).isEmpty();
    }

    /**
     * Check whether a student belongs to the given class group.
     */
    @Transactional(readOnly = true)
    public boolean isStudentInClass(Long studentId, Long classGroupId) {
        return studentClassRepository.existsByStudentIdAndClassGroupId(studentId, classGroupId);
    }
}
