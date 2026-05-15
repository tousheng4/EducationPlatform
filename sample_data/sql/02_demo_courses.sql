-- Demo course structure for development and testing
-- Encoding: UTF-8. Run with: sqlcmd -f 65001
-- Run AFTER 01_demo_users.sql

USE [course_ideology_platform];
GO

-- Demo course: Software Engineering Introduction
IF NOT EXISTS (SELECT 1 FROM courses WHERE course_code = 'SE101')
BEGIN
    INSERT INTO courses (course_code, course_name, description, status, created_at)
    VALUES ('SE101', N'软件工程导论', N'软件工程导论课程思政智能教学辅助平台示例课程', 'ACTIVE', GETDATE());

    DECLARE @CourseId BIGINT = SCOPE_IDENTITY();
    PRINT CONCAT('Course created with ID: ', @CourseId);

    -- Course sections
    INSERT INTO course_sections (course_id, section_title, sort_order, created_at) VALUES
    (@CourseId, N'第一章：软件工程概述',            1, GETDATE()),
    (@CourseId, N'第二章：软件需求分析',            2, GETDATE()),
    (@CourseId, N'第三章：软件设计原则',            3, GETDATE()),
    (@CourseId, N'第四章：软件测试方法',            4, GETDATE()),
    (@CourseId, N'第五章：软件项目管理',            5, GETDATE()),
    (@CourseId, N'课程思政：工程师职业道德与责任',  6, GETDATE());

    -- Ideology themes
    INSERT INTO ideology_themes (course_id, theme_name, description, sort_order, created_at) VALUES
    (@CourseId, N'工匠精神',   N'精益求精、追求卓越的职业精神',                        1, GETDATE()),
    (@CourseId, N'团队协作',   N'开放合作、共同进步的团队文化',                        2, GETDATE()),
    (@CourseId, N'职业道德',   N'诚信守责、遵纪守法的职业操守',                        3, GETDATE()),
    (@CourseId, N'创新意识',   N'面向未来、勇于探索的创新精神',                        4, GETDATE()),
    (@CourseId, N'社会责任',   N'以人为本、服务社会的工程伦理',                        5, GETDATE());

    -- Class group
    INSERT INTO class_groups (course_id, class_name, semester, created_at)
    VALUES (@CourseId, N'2024级计算机科学1班', '2024-2025-1', GETDATE());

    DECLARE @ClassId BIGINT = SCOPE_IDENTITY();

    -- Bind teacher to course-class
    DECLARE @TeacherId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'teacher_demo');
    IF @TeacherId IS NOT NULL
    BEGIN
        INSERT INTO teacher_course_class_relations (teacher_id, course_id, class_group_id, created_at)
        VALUES (@TeacherId, @CourseId, @ClassId, GETDATE());
    END

    -- Bind student to class
    DECLARE @StudentId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'student_demo');
    IF @StudentId IS NOT NULL
    BEGIN
        INSERT INTO student_class_relations (student_id, class_group_id, course_id, created_at)
        VALUES (@StudentId, @ClassId, @CourseId, GETDATE());
    END

    PRINT 'SE101 course structure created successfully.';
END
ELSE
    PRINT 'SE101 course already exists. Skipping.';

GO

PRINT '=== Demo course structure setup complete ===';
GO



USE [course_ideology_platform];
GO

DECLARE @CourseId BIGINT = (SELECT TOP 1 id FROM courses WHERE course_code = 'SE101');

IF @CourseId IS NOT NULL
  BEGIN
    -- 删除关系表
    DELETE FROM teacher_course_class_relations WHERE course_id = @CourseId;
    DELETE FROM student_class_relations WHERE course_id = @CourseId;

    -- 删除课程相关
    DELETE FROM course_sections WHERE course_id = @CourseId;
    DELETE FROM ideology_themes WHERE course_id = @CourseId;
    DELETE FROM class_groups WHERE course_id = @CourseId;

    -- 删除课程
    DELETE FROM courses WHERE id = @CourseId;

    PRINT 'SE101 course deleted successfully.';
  END
ELSE
  PRINT 'SE101 course not found.';
GO
