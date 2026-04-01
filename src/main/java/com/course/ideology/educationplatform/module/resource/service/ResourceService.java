package com.course.ideology.educationplatform.module.resource.service;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.config.StorageConfig;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeChunkRepository;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.review.repository.ReviewRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Resource upload, metadata management, and download control service.
 * Does NOT trigger AI processing directly - that is triggered by ReviewService on approval.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ResourceService {

    private final KnowledgeDocumentRepository documentRepository;
    private final KnowledgeChunkRepository chunkRepository;
    private final ReviewRecordRepository reviewRecordRepository;
    private final StorageConfig storageConfig;

    @Value("${app.storage.allowed-extensions}")
    private String allowedExtensions;

    @Value("${app.storage.max-file-size-mb}")
    private int maxFileSizeMb;

    @Transactional
    public KnowledgeDocument uploadDocument(MultipartFile file,
                                            String title,
                                            String sourceInfo,
                                            Long sectionId,
                                            Long courseId,
                                            Long uploaderId,
                                            Boolean allowDownload,
                                            String versionNo) throws IOException {
        log.info("Starting document upload: title={}, courseId={}, sectionId={}, uploaderId={}, fileSize={}", 
                title, courseId, sectionId, uploaderId, file.getSize());
        
        if (uploaderId == null) {
            log.error("Upload failed: uploaderId is null");
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "上传者ID不能为空");
        }
        
        if (courseId == null) {
            log.error("Upload failed: courseId is null");
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "课程ID不能为空");
        }
        
        if (sectionId == null) {
            log.error("Upload failed: sectionId is null");
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "章节ID不能为空");
        }
        
        if (title == null || title.trim().isEmpty()) {
            log.error("Upload failed: title is empty");
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "文件标题不能为空");
        }
        
        validateFile(file);
        log.debug("File validation passed");

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "unknown";
        
        String ext = extractExtension(originalName).toLowerCase();
        String storedFileName = UUID.randomUUID() + "." + ext;
        Path targetPath = storageConfig.getUploadPath().resolve(storedFileName);

        log.debug("Copying file to storage: targetPath={}", targetPath.toAbsolutePath());
        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            log.debug("File copied successfully");
        } catch (IOException e) {
            log.error("Failed to copy file to storage: targetPath={}, error={}", targetPath.toAbsolutePath(), e.getMessage());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "文件保存失败，请重试");
        }

        String mimeType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        KnowledgeDocument doc = KnowledgeDocument.builder()
                .courseId(courseId)
                .sectionId(sectionId)
                .title(title)
                .sourceInfo(sourceInfo)
                .uploaderId(uploaderId)
                .uploadedBy(uploaderId)
                .fileName(originalName)
                .fileExt(ext)
                .fileSize(file.getSize())
                .fileSizeBytes(file.getSize())
                .mimeType(mimeType)
                .filePath(targetPath.toString())
                .storagePath(targetPath.toString())
                .versionNo(versionNo != null ? versionNo : "1.0")
                .reviewStatus(ReviewStatus.PENDING)
                .processingStatus(ProcessingStatus.NOT_PROCESSED)
                .allowDownload(allowDownload != null ? allowDownload : true)
                .build();

        doc.setUploaderId(uploaderId);
        doc.setUploadedBy(uploaderId);

        log.debug("Saving document metadata to database: courseId={}, sectionId={}, uploaderId={}, fileName={}", 
                courseId, sectionId, uploaderId, originalName);
        try {
            documentRepository.save(doc);
        } catch (Exception e) {
            log.error("Failed to save document metadata: courseId={}, sectionId={}, uploaderId={}, error={}", 
                    courseId, sectionId, uploaderId, e.getMessage(), e);
            
            try {
                Files.deleteIfExists(targetPath);
                log.info("Disk rollback completed: deleted file at {}", targetPath.toAbsolutePath());
            } catch (IOException ioEx) {
                log.error("Failed to rollback disk file: targetPath={}, error={}", targetPath.toAbsolutePath(), ioEx.getMessage());
            }
            
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "文件元数据保存失败，请检查输入参数是否正确");
        }
        
        log.info("Document uploaded successfully: documentId={}, title={}, uploaderId={}, fileName={}, storagePath={}", 
                doc.getId(), title, uploaderId, originalName, targetPath.toAbsolutePath());
        return doc;
    }

    @Transactional(readOnly = true)
    public KnowledgeDocument getDocument(Long documentId) {
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Document not found: " + documentId));
    }

    @Transactional
    public void updateProcessingResult(Long documentId, ProcessingStatus status,
                                       String previewText, String errorReason) {
        KnowledgeDocument doc = getDocument(documentId);
        doc.setProcessingStatus(status);
        if (previewText != null) {
            doc.setPreviewText(previewText);
        }
        if (errorReason != null) {
            doc.setProcessingError(errorReason);
        }
        documentRepository.save(doc);
        log.info("Document processing status updated: documentId={}, status={}", documentId, status);
    }

    @Transactional
    public void toggleDownloadPermission(Long documentId, boolean allow) {
        KnowledgeDocument doc = getDocument(documentId);
        doc.setAllowDownload(allow);
        documentRepository.save(doc);
    }

    @Transactional
    public void updateVisibility(Long documentId, boolean isVisible) {
        KnowledgeDocument doc = getDocument(documentId);
        doc.setIsVisible(isVisible);
        documentRepository.save(doc);
        log.info("Document visibility updated: documentId={}, isVisible={}", documentId, isVisible);
    }

    @Transactional
    public void deleteDocument(Long documentId) {
        KnowledgeDocument doc = getDocument(documentId);
        
        try {
            Path filePath = Path.of(doc.getStoragePath());
            Files.deleteIfExists(filePath);
            log.info("Document file deleted: storagePath={}", doc.getStoragePath());
        } catch (IOException e) {
            log.warn("Failed to delete document file: documentId={}, storagePath={}, error={}", 
                    documentId, doc.getStoragePath(), e.getMessage());
        }
        
        chunkRepository.deleteByDocumentId(documentId);
        reviewRecordRepository.deleteByDocumentId(documentId);
        documentRepository.deleteById(documentId);
        log.info("Document deleted: documentId={}", documentId);
    }

    public boolean isStudentAccessible(KnowledgeDocument doc) {
        return doc.getReviewStatus() == ReviewStatus.APPROVED && doc.getIsVisible();
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "Uploaded file is empty");
        }

        long maxBytes = (long) maxFileSizeMb * 1024 * 1024;
        if (file.getSize() > maxBytes) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER,
                    "File size exceeds " + maxFileSizeMb + "MB limit");
        }

        String name = file.getOriginalFilename();
        if (name == null) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "File name is missing");
        }

        String ext = extractExtension(name).toLowerCase();
        List<String> allowed = Arrays.asList(allowedExtensions.split(","));
        if (!allowed.contains(ext)) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER,
                    "File type not allowed: " + ext + ". Allowed: " + allowedExtensions);
        }
    }

    private String extractExtension(String fileName) {
        int idx = fileName.lastIndexOf('.');
        if (idx < 0 || idx == fileName.length() - 1) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "File has no extension");
        }
        return fileName.substring(idx + 1);
    }
}
