-- =============================================================================
-- EducationPlatform - Seed data: default admin user and course
-- SAVE AS UTF-8. Run with: sqlcmd -S ... -f 65001
-- Must stay in sync with scripts/init/init-sqlserver.sql (same BCrypt hashes).
-- Default admin: admin / Admin@123456 (BCryptPasswordEncoder, cost 10)
-- =============================================================================

USE course_ideology_platform;
GO

-- Default SYS_ADMIN (same hash as init-sqlserver.sql MERGE)
MERGE dbo.users AS t
USING (SELECT 'admin' AS username) AS s
ON t.username = s.username
WHEN MATCHED THEN
    UPDATE SET
        password_hash = '$2a$10$vGUypJUvxgW3d1xegKpYIe29BZguXEmJBYbYE.eCcH3maVGukm9ci',
        status        = 'ACTIVE',
        updated_at    = GETDATE()
WHEN NOT MATCHED THEN
    INSERT (username, password_hash, real_name, status, created_at, updated_at)
    VALUES ('admin',
            '$2a$10$vGUypJUvxgW3d1xegKpYIe29BZguXEmJBYbYE.eCcH3maVGukm9ci',
            N'System Admin',
            'ACTIVE',
            GETDATE(),
            GETDATE());

DECLARE @adminId BIGINT = (SELECT id FROM dbo.users WHERE username = 'admin');
IF @adminId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.user_roles WHERE user_id = @adminId AND role_type = 'SYS_ADMIN')
BEGIN
    INSERT INTO dbo.user_roles (user_id, role_type, created_at)
    VALUES (@adminId, 'SYS_ADMIN', GETDATE());
END
GO

-- Default course (columns must match init-sqlserver courses table)
IF NOT EXISTS (SELECT 1 FROM courses WHERE course_code = 'SE101')
BEGIN
    INSERT INTO courses (course_code, course_name, description, credit_hours, status, created_at, updated_at)
    VALUES ('SE101',
            N'软件工程导论',
            N'Introduction to Software Engineering with course ideology integration.',
            64,
            'ACTIVE',
            GETDATE(),
            GETDATE());
    PRINT 'Default course SE101 created.';
END
GO

PRINT 'Seed data applied successfully.';
GO
