-- =============================================================================
-- Idempotent repair: admin + optional demo accounts + audit_logs compatibility
-- Encoding: UTF-8. Example:
--   sqlcmd -S localhost,1433 -U sa -P "123456" -f 65001 -i scripts\fix\repair-login-sqlserver.sql
-- BCrypt hashes match Spring Security BCryptPasswordEncoder (no {bcrypt} prefix).
-- =============================================================================

SET NOCOUNT ON;
GO

USE [course_ideology_platform];
GO

IF OBJECT_ID('dbo.audit_logs', 'U') IS NOT NULL AND COL_LENGTH('dbo.audit_logs', 'module') IS NULL
BEGIN
    ALTER TABLE dbo.audit_logs ADD module VARCHAR(50) NOT NULL
        CONSTRAINT DF_audit_logs_module_repair DEFAULT ('AUTH');
END
GO

IF OBJECT_ID('dbo.audit_logs', 'U') IS NOT NULL
   AND EXISTS (
        SELECT 1
        FROM sys.columns c
        INNER JOIN sys.types ty ON c.user_type_id = ty.user_type_id
        WHERE c.object_id = OBJECT_ID('dbo.audit_logs') AND c.name = 'target_id'
          AND ty.name IN ('varchar', 'nvarchar')
    )
BEGIN
    ALTER TABLE dbo.audit_logs ALTER COLUMN target_id BIGINT NULL;
END
GO

USE [course_ideology_platform];
GO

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

IF EXISTS (SELECT 1 FROM dbo.users WHERE username = 'teacher01')
BEGIN
    UPDATE dbo.users
    SET password_hash = '$2a$10$.FppdF.D05N2hGVkTpiFxuTNuSy7KFlkcVyQyqxcDPqxda1fKLb1a',
        status = 'ACTIVE',
        updated_at = GETDATE()
    WHERE username = 'teacher01';
END

IF EXISTS (SELECT 1 FROM dbo.users WHERE username = 'student01')
BEGIN
    UPDATE dbo.users
    SET password_hash = '$2a$10$uhR9QXsKooCimHu0RqPi5eBkAMUOyD2eEkNuqqzkprCB/jb7weu6a',
        status = 'ACTIVE',
        updated_at = GETDATE()
    WHERE username = 'student01';
END

PRINT N'[repair-login-sqlserver] done.';
GO
