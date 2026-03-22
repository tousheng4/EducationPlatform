package com.course.ideology.educationplatform.module.course.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.course.entity.*;
import com.course.ideology.educationplatform.module.course.repository.IdeologyThemeRepository;
import com.course.ideology.educationplatform.module.course.service.CourseService;
import com.course.ideology.educationplatform.module.learning.service.LearningRecordService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Course, class group, section, and ideology theme management endpoints.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;
    private final IdeologyThemeRepository ideologyThemeRepository;
    private final LearningRecordService learningRecordService;

    // ---- Course ----

    @GetMapping("/courses")
    public ApiResponse<List<Course>> listCourses(HttpServletRequest request) {
        return ApiResponse.success(courseService.listCourses(), RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/courses/{courseId}")
    public ApiResponse<Course> getCourse(@PathVariable Long courseId, HttpServletRequest request) {
        return ApiResponse.success(courseService.getCourse(courseId), RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/courses")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Course> createCourse(@Valid @RequestBody CreateCourseRequest body,
                                             HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.createCourse(body.getCourseCode(), body.getCourseName(),
                        body.getDescription(), SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    // ---- Section ----

    @GetMapping("/courses/{courseId}/sections")
    public ApiResponse<List<CourseSection>> listSections(@PathVariable Long courseId,
                                                          HttpServletRequest request) {
        return ApiResponse.success(courseService.listSections(courseId), RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/courses/{courseId}/sections")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<CourseSection> createSection(@PathVariable Long courseId,
                                                     @Valid @RequestBody CreateSectionRequest body,
                                                     HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.createSection(courseId, body.getParentId(), body.getSectionTitle(),
                        body.getSectionNo(), body.getSortOrder(), SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    // ---- ClassGroup ----

    @GetMapping("/courses/{courseId}/classes")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<List<ClassGroup>> listClasses(@PathVariable Long courseId, HttpServletRequest request) {
        return ApiResponse.success(courseService.listClassGroups(courseId), RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/class-groups")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<ClassGroup> createClassGroup(@Valid @RequestBody CreateClassGroupRequest body,
                                                     HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.createClassGroup(body.getCourseId(), body.getClassName(), body.getClassCode(),
                        body.getAcademicYear(), body.getSemester(), SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    // ---- IdeologyTheme ----

    @GetMapping("/courses/{courseId}/ideology-themes")
    public ApiResponse<List<IdeologyTheme>> listThemes(@PathVariable Long courseId, HttpServletRequest request) {
        return ApiResponse.success(ideologyThemeRepository.findByCourseId(courseId),
                RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/courses/{courseId}/ideology-themes")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<IdeologyTheme> createTheme(@PathVariable Long courseId,
                                                   @Valid @RequestBody CreateThemeRequest body,
                                                   HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.createTheme(courseId, body.getThemeName(), body.getDescription(),
                        SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    // ---- Relation management ----

    @PostMapping("/teacher-assignments")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<TeacherCourseClassRelation> assignTeacher(
            @Valid @RequestBody AssignTeacherRequest body, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.assignTeacher(body.getTeacherId(), body.getCourseId(),
                        body.getClassGroupId(), SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    @PostMapping("/student-enrollments")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<StudentClassRelation> enrollStudent(
            @Valid @RequestBody EnrollStudentRequest body, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        return ApiResponse.success(
                courseService.enrollStudent(body.getStudentId(), body.getClassGroupId(),
                        SecurityUtil.currentUserId(), requestId),
                requestId);
    }

    // ---- Inner DTOs ----

    @Data
    static class CreateCourseRequest {
        @NotBlank private String courseCode;
        @NotBlank private String courseName;
        private String description;
    }

    @Data
    static class CreateSectionRequest {
        @NotBlank private String sectionTitle;
        private Long parentId;
        private String sectionNo;
        private Integer sortOrder;
    }

    @Data
    static class CreateClassGroupRequest {
        @NotNull private Long courseId;
        @NotBlank private String className;
        private String classCode;
        private String academicYear;
        private String semester;
    }

    @Data
    static class CreateThemeRequest {
        @NotBlank private String themeName;
        private String description;
    }

    @Data
    static class AssignTeacherRequest {
        @NotNull private Long teacherId;
        @NotNull private Long courseId;
        @NotNull private Long classGroupId;
    }

    @Data
    static class EnrollStudentRequest {
        @NotNull private Long studentId;
        @NotNull private Long classGroupId;
    }
}
