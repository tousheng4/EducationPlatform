-- =============================================================================
-- Flyway Migration V2.4: Add is_visible column to knowledge_documents
-- Purpose: Support teacher-side resource visibility control
--
-- This migration:
-- 1. Adds is_visible column to knowledge_documents table
-- 2. Sets default value to 1 (true) for all existing documents
-- 3. Makes column NOT NULL for consistency
-- =============================================================================

USE [course_ideology_platform];
GO

PRINT '--- Adding is_visible column to knowledge_documents ---';

-- Check if is_visible column exists
IF NOT EXISTS (SELECT 1 FROM sys.columns 
               WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
               AND name = 'is_visible')
BEGIN
    PRINT 'Adding is_visible column to knowledge_documents...';
    ALTER TABLE dbo.knowledge_documents 
    ADD is_visible BIT NOT NULL DEFAULT 1;
    PRINT 'Column is_visible added with default value 1 (true).';
END
ELSE
BEGIN
    PRINT 'Column is_visible already exists.';
END

PRINT '--- Migration V2.4 completed ---';
