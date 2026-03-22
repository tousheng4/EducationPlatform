-- =============================================================================
-- Migration: Fix knowledge_documents column mapping (uploaded_by vs uploader_id)
-- Purpose: Ensure JPA entity field uploaderId maps to database column uploaded_by
-- 
-- This script handles three scenarios:
-- 1. Both uploaded_by and uploader_id exist: backfill uploaded_by from uploader_id
-- 2. Only uploader_id exists: rename to uploaded_by
-- 3. Only uploaded_by exists: no action needed
--
-- Run with: sqlcmd -S localhost,1433 -U sa -P "YourPassword" -d course_ideology_platform -f 65001 -i scripts\fix\migrate-knowledge-documents-columns.sql
-- =============================================================================

USE [course_ideology_platform];
GO

PRINT '--- Starting knowledge_documents column migration ---';

-- Check if both columns exist
DECLARE @hasUploadedBy BIT = 0;
DECLARE @hasUploaderId BIT = 0;

SELECT @hasUploadedBy = 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploaded_by';
SELECT @hasUploaderId = 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploader_id';

PRINT 'Column check: uploaded_by=' + CAST(@hasUploadedBy AS VARCHAR(1)) + ', uploader_id=' + CAST(@hasUploaderId AS VARCHAR(1));

-- Scenario 1: Both columns exist - backfill uploaded_by from uploader_id
IF @hasUploadedBy = 1 AND @hasUploaderId = 1
BEGIN
    PRINT 'Scenario 1: Both columns exist. Backfilling uploaded_by from uploader_id...';
    
    UPDATE dbo.knowledge_documents
    SET uploaded_by = uploader_id
    WHERE uploaded_by IS NULL AND uploader_id IS NOT NULL;
    
    PRINT 'Backfill completed. Rows updated: ' + CAST(@@ROWCOUNT AS VARCHAR(10));
    
    -- Drop the old uploader_id column if it exists
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploader_id')
    BEGIN
        PRINT 'Dropping old uploader_id column...';
        ALTER TABLE dbo.knowledge_documents DROP COLUMN uploader_id;
        PRINT 'Column uploader_id dropped.';
    END
END

-- Scenario 2: Only uploader_id exists - rename to uploaded_by
ELSE IF @hasUploadedBy = 0 AND @hasUploaderId = 1
BEGIN
    PRINT 'Scenario 2: Only uploader_id exists. Renaming to uploaded_by...';
    
    EXEC sp_rename 'dbo.knowledge_documents.uploader_id', 'uploaded_by', 'COLUMN';
    
    PRINT 'Column renamed from uploader_id to uploaded_by.';
END

-- Scenario 3: Only uploaded_by exists - no action needed
ELSE IF @hasUploadedBy = 1 AND @hasUploaderId = 0
BEGIN
    PRINT 'Scenario 3: Only uploaded_by exists. No migration needed.';
END

-- Scenario 4: Neither column exists - error
ELSE
BEGIN
    PRINT 'ERROR: Neither uploaded_by nor uploader_id column found in knowledge_documents table!';
    RAISERROR('Column mapping error: knowledge_documents table structure is invalid', 16, 1);
END

-- Verify the final state
DECLARE @finalHasUploadedBy BIT = 0;
SELECT @finalHasUploadedBy = 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploaded_by';

IF @finalHasUploadedBy = 1
BEGIN
    PRINT '--- Migration completed successfully. Column uploaded_by is now the primary uploader reference. ---';
END
ELSE
BEGIN
    PRINT 'ERROR: Migration failed. Column uploaded_by not found after migration.';
    RAISERROR('Migration failed: uploaded_by column not found', 16, 1);
END

GO
