SELECT 
    id,
    title,
    file_name,
    file_path,
    storage_path,
    review_status,
    processing_status,
    created_at,
    uploaded_by,
    uploader_id
FROM knowledge_documents
ORDER BY created_at DESC;
