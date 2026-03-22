package com.course.ideology.educationplatform.module.resource.controller;

import com.course.ideology.educationplatform.common.exception.BusinessException;
import com.course.ideology.educationplatform.common.exception.ErrorCode;
import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.audit.service.AuditLogService;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.resource.service.ResourceService;
import com.course.ideology.educationplatform.module.learning.service.LearningRecordService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import lombok.extern.slf4j.Slf4j;

import java.io.File;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Resource upload, retrieval, preview, download, and list endpoints.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/documents")
@RequiredArgsConstructor
public class ResourceController {

    private final ResourceService resourceService;
    private final KnowledgeDocumentRepository documentRepository;
    private final AuditLogService auditLogService;
    private final LearningRecordService learningRecordService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<KnowledgeDocument> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam("title") String title,
            @RequestParam(value = "sourceInfo", required = false) String sourceInfo,
            @RequestParam("sectionId") Long sectionId,
            @RequestParam("courseId") Long courseId,
            @RequestParam(value = "allowDownload", defaultValue = "true") Boolean allowDownload,
            @RequestParam(value = "versionNo", defaultValue = "1.0") String versionNo,
            HttpServletRequest request) throws IOException {

        String requestId = RequestIdUtil.getRequestId(request);
        Long uploaderId;
        
        try {
            uploaderId = SecurityUtil.currentUserId();
        } catch (Exception e) {
            log.error("Failed to get current user ID: requestId={}, error={}", requestId, e.getMessage());
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "无法获取用户身份信息，请重新登录");
        }
        
        if (uploaderId == null) {
            log.error("User ID is null: requestId={}", requestId);
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "用户身份信息无效，请重新登录");
        }
        
        log.info("Upload request received: requestId={}, uploaderId={}, title={}, courseId={}, sectionId={}, fileName={}, fileSize={}", 
                requestId, uploaderId, title, courseId, sectionId, file.getOriginalFilename(), file.getSize());
        
        try {
            if (file.isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER, "上传的文件为空");
            }
            
            KnowledgeDocument doc = resourceService.uploadDocument(
                    file, title, sourceInfo, sectionId, courseId, uploaderId, allowDownload, versionNo);
            auditLogService.log(uploaderId, "DOCUMENT_UPLOADED", "DOCUMENT", doc.getId(), requestId,
                    "{\"courseId\":" + courseId + ",\"title\":\"" + title + "\"}", "SUCCESS");
            log.info("Upload completed successfully: requestId={}, documentId={}", requestId, doc.getId());
            return ApiResponse.success(doc, requestId);
        } catch (BusinessException be) {
            log.error("Upload validation failed: requestId={}, uploaderId={}, title={}, error={}", 
                    requestId, uploaderId, title, be.getMessage());
            auditLogService.log(uploaderId, "DOCUMENT_UPLOADED", "DOCUMENT", null, requestId,
                    "{\"courseId\":" + courseId + ",\"title\":\"" + title + "\",\"error\":\"" + be.getMessage() + "\"}", "FAILED");
            throw be;
        } catch (Exception e) {
            log.error("Upload failed: requestId={}, uploaderId={}, title={}, error={}", 
                    requestId, uploaderId, title, e.getMessage(), e);
            auditLogService.log(uploaderId, "DOCUMENT_UPLOADED", "DOCUMENT", null, requestId,
                    "{\"courseId\":" + courseId + ",\"title\":\"" + title + "\",\"error\":\"" + e.getMessage() + "\"}", "FAILED");
            
            String errorMsg = "文件上传失败";
            if (e.getMessage() != null && e.getMessage().contains("DataIntegrityViolationException")) {
                errorMsg = "文件上传失败：数据库约束错误，请检查输入参数";
            } else if (e.getMessage() != null && e.getMessage().contains("File type not allowed")) {
                errorMsg = "不支持的文件类型";
            } else if (e.getMessage() != null && e.getMessage().contains("File size exceeds")) {
                errorMsg = "文件大小超过限制";
            }
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, errorMsg);
        }
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN','STUDENT')")
    public ApiResponse<PageResult<KnowledgeDocument>> listDocuments(
            @RequestParam Long courseId,
            @RequestParam(required = false) Long sectionId,
            @RequestParam(required = false) String reviewStatus,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        log.info("Listing documents: courseId={}, sectionId={}, reviewStatus={}, page={}, pageSize={}", 
                courseId, sectionId, reviewStatus, page, pageSize);
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        Page<KnowledgeDocument> result;
        try {
            if (isStudent) {
                if (sectionId != null) {
                    log.debug("Student querying by courseId, sectionId with APPROVED and VISIBLE");
                    result = documentRepository.findByCourseIdAndSectionIdAndReviewStatusAndIsVisible(
                            courseId, sectionId, ReviewStatus.APPROVED, true, PageRequest.of(page - 1, pageSize));
                } else {
                    log.debug("Student querying by courseId with APPROVED and VISIBLE");
                    result = documentRepository.findByCourseIdAndReviewStatusAndIsVisible(
                            courseId, ReviewStatus.APPROVED, true, PageRequest.of(page - 1, pageSize));
                }
            } else {
                if (sectionId != null && reviewStatus != null && !reviewStatus.isEmpty()) {
                    log.debug("Querying by courseId, sectionId and reviewStatus: {}", reviewStatus);
                    ReviewStatus status = ReviewStatus.valueOf(reviewStatus.toUpperCase());
                    result = documentRepository.findByCourseIdAndSectionIdAndReviewStatus(
                            courseId, sectionId, status, PageRequest.of(page - 1, pageSize));
                } else if (sectionId != null) {
                    log.debug("Querying by courseId and sectionId");
                    result = documentRepository.findByCourseIdAndSectionId(courseId, sectionId,
                            PageRequest.of(page - 1, pageSize));
                } else if (reviewStatus != null && !reviewStatus.isEmpty()) {
                    log.debug("Querying by courseId and reviewStatus: {}", reviewStatus);
                    ReviewStatus status = ReviewStatus.valueOf(reviewStatus.toUpperCase());
                    result = documentRepository.findByCourseIdAndReviewStatus(courseId, status,
                            PageRequest.of(page - 1, pageSize));
                } else {
                    log.debug("Querying by courseId only");
                    result = documentRepository.findByCourseId(courseId, PageRequest.of(page - 1, pageSize));
                }
            }
            
            log.info("Found {} documents for courseId={}", result.getTotalElements(), courseId);
            return ApiResponse.success(
                    PageResult.of(result.getContent(), result.getTotalElements(), page, pageSize),
                    RequestIdUtil.getRequestId(request));
        } catch (IllegalArgumentException e) {
            log.error("Invalid reviewStatus value: {}", reviewStatus, e);
            return ApiResponse.success(
                    PageResult.of(java.util.Collections.emptyList(), 0L, page, pageSize),
                    RequestIdUtil.getRequestId(request));
        }
    }

    @GetMapping("/{documentId}")
    public ApiResponse<KnowledgeDocument> getDocument(@PathVariable Long documentId,
                                                       HttpServletRequest request) {
        KnowledgeDocument doc = resourceService.getDocument(documentId);
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent && !resourceService.isStudentAccessible(doc)) {
            log.warn("Student attempted to access non-accessible document: documentId={}, reviewStatus={}, isVisible={}", 
                    documentId, doc.getReviewStatus(), doc.getIsVisible());
            throw new BusinessException(ErrorCode.NOT_FOUND, "资源不存在或已下架");
        }
        
        return ApiResponse.success(doc, RequestIdUtil.getRequestId(request));
    }

    @GetMapping("/{documentId}/preview")
    public ApiResponse<Map<String, Object>> previewDocument(@PathVariable Long documentId,
                                                              HttpServletRequest request) {
        KnowledgeDocument doc = resourceService.getDocument(documentId);
        
        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent && !resourceService.isStudentAccessible(doc)) {
            log.warn("Student attempted to preview non-accessible document: documentId={}, reviewStatus={}, isVisible={}", 
                    documentId, doc.getReviewStatus(), doc.getIsVisible());
            throw new BusinessException(ErrorCode.NOT_FOUND, "资源不存在或已下架");
        }
        
        String requestId = RequestIdUtil.getRequestId(request);
        
        try {
            Long currentUserId = SecurityUtil.currentUserId();
            if (currentUserId != null) {
                learningRecordService.recordDocumentView(currentUserId, doc.getCourseId(), null, 
                        documentId, requestId);
            }
        } catch (Exception ex) {
            log.warn("Failed to record learning record for document preview: documentId={}, requestId={}", 
                    documentId, requestId, ex);
        }
        
        return ApiResponse.success(Map.of(
                "document", doc,
                "previewText", doc.getPreviewText() != null ? doc.getPreviewText() : ""
        ), requestId);
    }

    /**
     * Download a document file.
     * Respects allow_download flag and role permissions.
     * Students can only download APPROVED documents.
     * File name is RFC 5987 encoded to handle Chinese file names in browser.
     */
    @GetMapping("/{documentId}/download")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long documentId, 
                                                      HttpServletRequest request) throws IOException {
        KnowledgeDocument doc = resourceService.getDocument(documentId);

        boolean isStudent = SecurityUtil.hasRole("STUDENT") && !SecurityUtil.hasRole("TEACHER") 
                && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN");
        
        if (isStudent && !resourceService.isStudentAccessible(doc)) {
            log.warn("Student attempted to download non-accessible document: documentId={}, reviewStatus={}, isVisible={}", 
                    documentId, doc.getReviewStatus(), doc.getIsVisible());
            throw new BusinessException(ErrorCode.NOT_FOUND, "资源不存在或已下架");
        }

        if (!doc.getAllowDownload() && !SecurityUtil.hasRole("COURSE_ADMIN") && !SecurityUtil.hasRole("SYS_ADMIN")) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "Download is not permitted for this document");
        }

        String storagePath = doc.getStoragePath();
        File file;
        try {
            file = new File(storagePath).getCanonicalFile();
        } catch (IOException e) {
            log.error("Failed to resolve canonical path for document: documentId={}, storagePath={}", 
                    documentId, storagePath, e);
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "Failed to resolve file path");
        }
        
        log.info("Attempting to download document: documentId={}, storagePath={}, canonicalPath={}, exists={}, canRead={}, isFile={}", 
                documentId, storagePath, file.getAbsolutePath(), file.exists(), file.canRead(), file.isFile());
        
        if (!file.exists()) {
            log.error("File not found: storagePath={}, canonicalPath={}", storagePath, file.getAbsolutePath());
            throw new BusinessException(ErrorCode.NOT_FOUND, "File not found on storage: " + storagePath);
        }

        if (!file.isFile()) {
            log.error("Path is not a file: storagePath={}, canonicalPath={}", storagePath, file.getAbsolutePath());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "Storage path is not a valid file");
        }

        if (!file.canRead()) {
            log.error("File is not readable: storagePath={}, canonicalPath={}", storagePath, file.getAbsolutePath());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "File is not readable");
        }

        String requestId = RequestIdUtil.getRequestId(request);
        
        try {
            Long currentUserId = SecurityUtil.currentUserId();
            if (currentUserId != null) {
                learningRecordService.recordDocumentView(currentUserId, doc.getCourseId(), null, 
                        documentId, requestId);
            }
        } catch (Exception ex) {
            log.warn("Failed to record learning record for document download: documentId={}, requestId={}", 
                    documentId, requestId, ex);
        }

        String mimeType = doc.getMimeType() != null ? doc.getMimeType() : MediaType.APPLICATION_PDF_VALUE;
        
        String encodedFileName = URLEncoder.encode(doc.getFileName(), StandardCharsets.UTF_8)
                .replace("+", "%20");

        log.debug("Serving file: fileName={}, mimeType={}, fileSize={}", doc.getFileName(), mimeType, file.length());

        Resource resource = new FileSystemResource(file);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + encodedFileName + "\"; " +
                        "filename*=UTF-8''" + encodedFileName)
                .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(file.length()))
                .contentType(MediaType.parseMediaType(mimeType))
                .body(resource);
    }

    @PutMapping("/{documentId}/download-permission")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> setDownloadPermission(@PathVariable Long documentId,
                                                    @RequestParam boolean allow,
                                                    HttpServletRequest request) {
        resourceService.toggleDownloadPermission(documentId, allow);
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @PatchMapping("/{documentId}/visibility")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> updateVisibility(@PathVariable Long documentId,
                                              @RequestBody Map<String, Boolean> body,
                                              HttpServletRequest request) {
        Boolean isVisible = body.get("isVisible");
        if (isVisible == null) {
            throw new BusinessException(ErrorCode.INVALID_PARAMETER, "isVisible parameter is required");
        }
        resourceService.updateVisibility(documentId, isVisible);
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }

    @DeleteMapping("/{documentId}")
    @PreAuthorize("hasAnyRole('TEACHER','COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> deleteDocument(@PathVariable Long documentId,
                                            HttpServletRequest request) {
        resourceService.deleteDocument(documentId);
        return ApiResponse.success(null, RequestIdUtil.getRequestId(request));
    }
}
