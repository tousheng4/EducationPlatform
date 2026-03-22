IF COL_LENGTH('knowledge_documents', 'file_path') IS NOT NULL
BEGIN
    EXEC sp_rename 'knowledge_documents.file_path', 'storage_path', 'COLUMN';
END
