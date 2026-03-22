-- =============================================================================
-- Flyway Migration V2.2: Ensure knowledge_documents text columns are NVARCHAR
-- Purpose: Fix filename encoding issues by ensuring Unicode support
--
-- This migration ensures file_name, title, and source_info columns support
-- Chinese and other Unicode characters properly.
-- =============================================================================

USE [course_ideology_platform];
GO

PRINT '--- Checking and fixing knowledge_documents text columns ---';

-- Check and fix file_name column
IF EXISTS (SELECT 1 FROM sys.columns 
           WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
           AND name = 'file_name'
           AND user_type_id = (SELECT user_type_id FROM sys.types WHERE name = 'varchar'))
BEGIN
    PRINT 'Converting file_name from VARCHAR to NVARCHAR...';
    ALTER TABLE dbo.knowledge_documents 
    ALTER COLUMN file_name NVARCHAR(255) NOT NULL;
    PRINT 'file_name column converted to NVARCHAR(255).';
END
ELSE
BEGIN
    PRINT 'file_name column is already NVARCHAR or does not exist.';
END

-- Check and fix title column
IF EXISTS (SELECT 1 FROM sys.columns 
           WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
           AND name = 'title'
           AND user_type_id = (SELECT user_type_id FROM sys.types WHERE name = 'varchar'))
BEGIN
    PRINT 'Converting title from VARCHAR to NVARCHAR...';
    ALTER TABLE dbo.knowledge_documents 
    ALTER COLUMN title NVARCHAR(255) NOT NULL;
    PRINT 'title column converted to NVARCHAR(255).';
END
ELSE
BEGIN
    PRINT 'title column is already NVARCHAR or does not exist.';
END

-- Check and fix source_info column
IF EXISTS (SELECT 1 FROM sys.columns 
           WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
           AND name = 'source_info'
           AND user_type_id = (SELECT user_type_id FROM sys.types WHERE name = 'varchar'))
BEGIN
    PRINT 'Converting source_info from VARCHAR to NVARCHAR...';
    ALTER TABLE dbo.knowledge_documents 
    ALTER COLUMN source_info NVARCHAR(500) NULL;
    PRINT 'source_info column converted to NVARCHAR(500).';
END
ELSE
BEGIN
    PRINT 'source_info column is already NVARCHAR or does not exist.';
END

PRINT '--- Unicode column migration completed ---';

GO
