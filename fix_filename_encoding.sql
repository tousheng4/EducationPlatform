-- Fix corrupted file names in knowledge_documents table
-- This script attempts to fix UTF-8 encoding issues in file names

-- First, let's check what we have
SELECT id, file_name, CAST(file_name AS VARBINARY(MAX)) as binary_name
FROM knowledge_documents
WHERE file_name LIKE '%缃%' OR file_name LIKE '%绋%' OR file_name LIKE '%嬪%'
ORDER BY id DESC;

-- For now, we'll just update the file names to use a generic pattern
-- since we can't reliably recover the original Chinese names from the corrupted data
UPDATE knowledge_documents
SET file_name = CONCAT('document_', id, '.', file_ext)
WHERE file_name LIKE '%缃%' OR file_name LIKE '%绋%' OR file_name LIKE '%嬪%'
   OR file_name LIKE '%簭%' OR file_name LIKE '%璁%' OR file_name LIKE '%捐%'
   OR file_name LIKE '%瀹%' OR file_name LIKE '%炶%' OR file_name LIKE '%璇%'
   OR file_name LIKE '%剧%' OR file_name LIKE '%▼%' OR file_name LIKE '%浠%'
   OR file_name LIKE '%诲%' OR file_name LIKE '%姟%';

-- Verify the update
SELECT id, file_name, file_ext
FROM knowledge_documents
WHERE id IN (SELECT id FROM knowledge_documents ORDER BY id DESC LIMIT 10);
