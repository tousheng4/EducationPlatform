-- =============================================================================
-- Flyway Migration V2.1: Converge knowledge_documents uploader columns
-- Purpose: Handle dual-column drift (uploaded_by vs uploader_id) and backfill data
--
-- This migration:
-- 1. Detects if both uploaded_by and uploader_id columns exist
-- 2. Backfills missing values to ensure data consistency
-- 3. Does NOT drop any column yet (safe convergence phase)
-- 4. Prepares for future single-column standardization
--
-- Next phase (V2.2): Drop the legacy column and update entity mapping
-- =============================================================================

-- Check if both columns exist and backfill data
DECLARE @hasUploadedBy BIT = 0;
DECLARE @hasUploaderId BIT = 0;

SELECT @hasUploadedBy = 1 FROM sys.columns 
WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploaded_by';

SELECT @hasUploaderId = 1 FROM sys.columns 
WHERE object_id = OBJECT_ID('dbo.knowledge_documents') AND name = 'uploader_id';

-- Scenario 1: Both columns exist - backfill to ensure consistency
IF @hasUploadedBy = 1 AND @hasUploaderId = 1
BEGIN
    -- Backfill uploaded_by from uploader_id where uploaded_by is NULL
    UPDATE dbo.knowledge_documents
    SET uploaded_by = uploader_id
    WHERE uploaded_by IS NULL AND uploader_id IS NOT NULL;
    
    -- Backfill uploader_id from uploaded_by where uploader_id is NULL
    UPDATE dbo.knowledge_documents
    SET uploader_id = uploaded_by
    WHERE uploader_id IS NULL AND uploaded_by IS NOT NULL;
END

-- Scenario 2: Only uploader_id exists - no action needed (entity will write to both)
-- Scenario 3: Only uploaded_by exists - no action needed (entity will write to both)
-- Scenario 4: Neither exists - this should not happen with current schema

-- Add NOT NULL constraints if they don't exist (safe to run multiple times)
-- This ensures future inserts will fail fast if both columns are missing
IF @hasUploadedBy = 1
BEGIN
    DECLARE @constraintName NVARCHAR(128);
    SELECT @constraintName = name FROM sys.default_constraints 
    WHERE parent_object_id = OBJECT_ID('dbo.knowledge_documents') 
    AND parent_column_id = (SELECT column_id FROM sys.columns 
                            WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
                            AND name = 'uploaded_by');
    
    IF @constraintName IS NULL
    BEGIN
        ALTER TABLE dbo.knowledge_documents 
        ALTER COLUMN uploaded_by BIGINT NOT NULL;
    END
END

IF @hasUploaderId = 1
BEGIN
    DECLARE @constraintName2 NVARCHAR(128);
    SELECT @constraintName2 = name FROM sys.default_constraints 
    WHERE parent_object_id = OBJECT_ID('dbo.knowledge_documents') 
    AND parent_column_id = (SELECT column_id FROM sys.columns 
                            WHERE object_id = OBJECT_ID('dbo.knowledge_documents') 
                            AND name = 'uploader_id');
    
    IF @constraintName2 IS NULL
    BEGIN
        ALTER TABLE dbo.knowledge_documents 
        ALTER COLUMN uploader_id BIGINT NOT NULL;
    END
END

-- Future phase (V2.2) should:
-- 1. Decide on single standard column (recommend: uploader_id for consistency with entity field name)
-- 2. Drop the legacy column (e.g., DROP COLUMN uploaded_by)
-- 3. Update KnowledgeDocument entity to map only to the standard column
-- 4. Remove dual-write logic from ResourceService.uploadDocument
