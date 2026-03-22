-- =============================================================================
-- EducationPlatform - Demo data for development and MVP demo
-- SAVE AS UTF-8. Run after 02_seed_roles.sql.
-- teacher01 / Teacher@123456  |  student01 / Student@123456
-- BCrypt hashes generated with Spring BCryptPasswordEncoder (same as backend).
-- =============================================================================

USE course_ideology_platform;
GO

DECLARE @courseId BIGINT;
SELECT @courseId = id FROM courses WHERE course_code = 'SE101';

-- Demo class group (schema aligned with init-sqlserver + JPA ClassGroup)
IF @courseId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM class_groups WHERE course_id = @courseId AND class_code = 'SE101-2024-01')
BEGIN
    INSERT INTO class_groups (course_id, class_name, class_code, academic_year, semester, max_students, created_at, updated_at)
    VALUES (@courseId, N'软件工程2024级1班', 'SE101-2024-01', '2024-2025', N'春季', 50, GETDATE(), GETDATE());
END
GO

DECLARE @courseId BIGINT;
SELECT @courseId = id FROM courses WHERE course_code = 'SE101';

-- Demo course sections
IF @courseId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM course_sections WHERE course_id = @courseId AND section_no = '01')
BEGIN
    INSERT INTO course_sections (course_id, parent_id, section_title, section_no, sort_order, created_at, updated_at)
    VALUES
        (@courseId, NULL, N'第1章 软件工程概述', '01', 1, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第2章 软件过程', '02', 2, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第3章 需求工程', '03', 3, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第4章 软件设计', '04', 4, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第5章 软件测试', '05', 5, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第6章 软件项目管理', '06', 6, GETDATE(), GETDATE()),
        (@courseId, NULL, N'第7章 软件工程职业道德', '07', 7, GETDATE(), GETDATE());
END
GO

DECLARE @courseId BIGINT;
SELECT @courseId = id FROM courses WHERE course_code = 'SE101';

-- Demo ideology themes
IF @courseId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM ideology_themes WHERE course_id = @courseId)
BEGIN
    INSERT INTO ideology_themes (course_id, theme_name, description, sort_order, created_at, updated_at)
    VALUES
        (@courseId, N'工程伦理', N'软件工程师的职业道德与社会责任', 1, GETDATE(), GETDATE()),
        (@courseId, N'团队协作', N'敏捷团队中的合作精神与集体主义', 2, GETDATE(), GETDATE()),
        (@courseId, N'工匠精神', N'代码质量、精益求精与持续改进', 3, GETDATE(), GETDATE()),
        (@courseId, N'社会责任', N'软件对社会的影响与工程师的责任担当', 4, GETDATE(), GETDATE()),
        (@courseId, N'诚信原则', N'软件测试、文档与报告的诚实性', 5, GETDATE(), GETDATE());
END
GO

-- Demo teacher (password: Teacher@123456)
IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'teacher01')
BEGIN
    DECLARE @courseId2 BIGINT;
    SELECT @courseId2 = id FROM courses WHERE course_code = 'SE101';
    DECLARE @classId BIGINT;
    SELECT @classId = id FROM class_groups WHERE class_code = 'SE101-2024-01';

    INSERT INTO users (username, password_hash, real_name, teacher_no, status, created_at, updated_at)
    VALUES ('teacher01',
            '$2a$10$.FppdF.D05N2hGVkTpiFxuTNuSy7KFlkcVyQyqxcDPqxda1fKLb1a',
            N'张老师', 'T001', 'ACTIVE', GETDATE(), GETDATE());
    DECLARE @teacherId BIGINT = SCOPE_IDENTITY();
    INSERT INTO user_roles (user_id, role_type, created_at) VALUES (@teacherId, 'TEACHER', GETDATE());
    IF @courseId2 IS NOT NULL AND @classId IS NOT NULL
        INSERT INTO teacher_course_class_relations (teacher_id, course_id, class_group_id, created_at)
        VALUES (@teacherId, @courseId2, @classId, GETDATE());
    PRINT 'Demo teacher created.';
END
GO

-- Demo student (password: Student@123456)
IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'student01')
BEGIN
    DECLARE @classId2 BIGINT;
    SELECT @classId2 = id FROM class_groups WHERE class_code = 'SE101-2024-01';
    DECLARE @cid BIGINT;
    SELECT @cid = id FROM courses WHERE course_code = 'SE101';

    INSERT INTO users (username, password_hash, real_name, student_no, status, created_at, updated_at)
    VALUES ('student01',
            '$2a$10$uhR9QXsKooCimHu0RqPi5eBkAMUOyD2eEkNuqqzkprCB/jb7weu6a',
            N'李同学', 'S20240001', 'ACTIVE', GETDATE(), GETDATE());
    DECLARE @studentId BIGINT = SCOPE_IDENTITY();
    INSERT INTO user_roles (user_id, role_type, created_at) VALUES (@studentId, 'STUDENT', GETDATE());
    IF @classId2 IS NOT NULL AND @cid IS NOT NULL
        INSERT INTO student_class_relations (student_id, class_group_id, course_id, enrolled_at, created_at)
        VALUES (@studentId, @classId2, @cid, GETDATE(), GETDATE());
    PRINT 'Demo student created.';
END
GO

PRINT 'Demo data applied successfully.';
GO
