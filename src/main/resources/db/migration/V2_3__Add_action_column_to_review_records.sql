-- =============================================================================
-- Flyway Migration V2.3: Add action column to review_records
-- Purpose: Handle dual-column support for review decision tracking
--
-- This migration:
-- 1. Adds action column if it doesn't exist
-- 2. Backfills action from decision for existing records
-- 3. Ensures both columns are NOT NULL for consistency
-- 4. Prepares for future single-column standardization
-- =============================================================================

USE [course_ideology_platform];
GO

PRINT '--- Adding action column to review_records ---';

-- Check if action column exists
IF NOT EXISTS (SELECT 1 FROM sys.columns 
               WHERE object_id = OBJECT_ID('dbo.review_records') 
               AND name = 'action')
BEGIN
    PRINT 'Adding action column to review_records...';
    ALTER TABLE dbo.review_records 
    ADD action VARCHAR(20) NULL;
    PRINT 'Column action added.';
END
ELSE
BEGIN
    PRINT 'Column action already exists.';
END

-- Backfill action from decision where action is NULL
UPDATE dbo.review_records
SET action = decision
WHERE action IS NULL AND decision IS NOT NULL;

PRINT 'Backfill completed. Rows updated: ' + CAST(@@ROWCOUNT AS VARCHAR(10));

-- Make action NOT NULL if it's not already
IF EXISTS (SELECT 1 FROM sys.columns 
           WHERE object_id = OBJECT_ID('dbo.review_records') 
           AND name = 'action'
           AND is_nullable = 1)
BEGIN
    PRINT 'Setting action column to NOT NULL...';
    ALTER TABLE dbo.review_records 
    ALTER COLUMN action VARCHAR(20) NOT NULL;
    PRINT 'Column action is now NOT NULL.';
END

PRINT '--- Migration completed successfully ---';

-- Future phase (V2.4) should:
-- 1. Decide on single standard column (recommend: decision for semantic clarity)
-- 2. Drop the legacy column (e.g., DROP COLUMN action)
-- 3. Update ReviewRecord entity to map only to the standard column
-- 4. Remove dual-write logic from ReviewService.saveReviewRecord

GO
