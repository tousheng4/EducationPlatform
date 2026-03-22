-- 检查上传的文件是否存在于数据库中
SELECT 
    id,
    course_id,
    title,
    file_name,
    uploader_id,
    review_status,
    processing_status,
    created_at,
    storage_path
FROM knowledge_documents
ORDER BY created_at DESC
LIMIT 20;

-- 检查最近上传的文件详情
SELECT 
    COUNT(*) as total_documents,
    COUNT(CASE WHEN review_status = 'PENDING' THEN 1 END) as pending,
    COUNT(CASE WHEN review_status = 'APPROVED' THEN 1 END) as approved,
    COUNT(CASE WHEN review_status = 'REJECTED' THEN 1 END) as rejected
FROM knowledge_documents;

-- 检查特定课程的文件
SELECT 
    id,
    title,
    file_name,
    review_status,
    processing_status,
    created_at
FROM knowledge_documents
WHERE course_id = 1
ORDER BY created_at DESC;
