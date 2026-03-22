-- Demo users for development and testing
-- Encoding: UTF-8. Run with: sqlcmd -f 65001
-- Passwords (BCryptPasswordEncoder / Spring Security, cost 10):
--   teacher_demo      / Teacher@123456
--   student_demo      / Student@123456
--   course_admin_demo / Admin@123456
-- Run AFTER scripts/init/init-sqlserver.sql
-- Idempotent behavior: existing users are updated to canonical demo hashes.

USE [course_ideology_platform];
GO

-- Demo teacher account
MERGE dbo.users AS t
USING (SELECT 'teacher_demo' AS username) AS s
ON t.username = s.username
WHEN MATCHED THEN
    UPDATE SET
        real_name = N'王老师',
        email = 'teacher_demo@platform.local',
        password_hash = '$2a$10$.FppdF.D05N2hGVkTpiFxuTNuSy7KFlkcVyQyqxcDPqxda1fKLb1a',
        teacher_no = 'T_DEMO_001',
        student_no = NULL,
        status = 'ACTIVE',
        updated_at = GETDATE()
WHEN NOT MATCHED THEN
    INSERT (username, real_name, email, password_hash, teacher_no, status, created_at, updated_at)
    VALUES ('teacher_demo', N'王老师', 'teacher_demo@platform.local',
            '$2a$10$.FppdF.D05N2hGVkTpiFxuTNuSy7KFlkcVyQyqxcDPqxda1fKLb1a',
            'T_DEMO_001', 'ACTIVE', GETDATE(), GETDATE());

DECLARE @TeacherId BIGINT = (SELECT id FROM dbo.users WHERE username = 'teacher_demo');
IF @TeacherId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.user_roles WHERE user_id = @TeacherId AND role_type = 'TEACHER')
BEGIN
    INSERT INTO dbo.user_roles (user_id, role_type, created_at)
    VALUES (@TeacherId, 'TEACHER', GETDATE());
END
PRINT 'Demo teacher synced: teacher_demo / Teacher@123456';
GO

-- Demo student account
MERGE dbo.users AS t
USING (SELECT 'student_demo' AS username) AS s
ON t.username = s.username
WHEN MATCHED THEN
    UPDATE SET
        real_name = N'张同学',
        email = 'student_demo@platform.local',
        password_hash = '$2a$10$uhR9QXsKooCimHu0RqPi5eBkAMUOyD2eEkNuqqzkprCB/jb7weu6a',
        student_no = 'S_DEMO_001',
        teacher_no = NULL,
        status = 'ACTIVE',
        updated_at = GETDATE()
WHEN NOT MATCHED THEN
    INSERT (username, real_name, email, password_hash, student_no, status, created_at, updated_at)
    VALUES ('student_demo', N'张同学', 'student_demo@platform.local',
            '$2a$10$uhR9QXsKooCimHu0RqPi5eBkAMUOyD2eEkNuqqzkprCB/jb7weu6a',
            'S_DEMO_001', 'ACTIVE', GETDATE(), GETDATE());

DECLARE @StudentId BIGINT = (SELECT id FROM dbo.users WHERE username = 'student_demo');
IF @StudentId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.user_roles WHERE user_id = @StudentId AND role_type = 'STUDENT')
BEGIN
    INSERT INTO dbo.user_roles (user_id, role_type, created_at)
    VALUES (@StudentId, 'STUDENT', GETDATE());
END
PRINT 'Demo student synced: student_demo / Student@123456';
GO

-- Course admin account
MERGE dbo.users AS t
USING (SELECT 'course_admin_demo' AS username) AS s
ON t.username = s.username
WHEN MATCHED THEN
    UPDATE SET
        real_name = N'李管理员',
        email = 'course_admin_demo@platform.local',
        password_hash = '$2a$10$vGUypJUvxgW3d1xegKpYIe29BZguXEmJBYbYE.eCcH3maVGukm9ci',
        student_no = NULL,
        teacher_no = NULL,
        status = 'ACTIVE',
        updated_at = GETDATE()
WHEN NOT MATCHED THEN
    INSERT (username, real_name, email, password_hash, status, created_at, updated_at)
    VALUES ('course_admin_demo', N'李管理员', 'course_admin_demo@platform.local',
            '$2a$10$vGUypJUvxgW3d1xegKpYIe29BZguXEmJBYbYE.eCcH3maVGukm9ci',
            'ACTIVE', GETDATE(), GETDATE());

DECLARE @AdminId BIGINT = (SELECT id FROM dbo.users WHERE username = 'course_admin_demo');
IF @AdminId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.user_roles WHERE user_id = @AdminId AND role_type = 'COURSE_ADMIN')
BEGIN
    INSERT INTO dbo.user_roles (user_id, role_type, created_at)
    VALUES (@AdminId, 'COURSE_ADMIN', GETDATE());
END
PRINT 'Demo course admin synced: course_admin_demo / Admin@123456';
GO

PRINT '=== Demo users setup complete ===';
GO

