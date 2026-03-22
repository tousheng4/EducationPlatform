package com.course.ideology.educationplatform.module.review.controller;

import com.course.ideology.educationplatform.common.response.ApiResponse;
import com.course.ideology.educationplatform.common.response.PageResult;
import com.course.ideology.educationplatform.common.security.SecurityUtil;
import com.course.ideology.educationplatform.common.util.RequestIdUtil;
import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import com.course.ideology.educationplatform.module.resource.repository.KnowledgeDocumentRepository;
import com.course.ideology.educationplatform.module.review.entity.ReviewRecord;
import com.course.ideology.educationplatform.module.review.service.ReviewService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Review endpoints for COURSE_ADMIN and SYS_ADMIN.
 */
@RestController
@RequestMapping("/api/v1/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final KnowledgeDocumentRepository documentRepository;

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<KnowledgeDocument>> listPending(
            @RequestParam Long courseId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        Page<KnowledgeDocument> result = documentRepository.findByCourseIdAndReviewStatus(
                courseId, ReviewStatus.PENDING, PageRequest.of(page - 1, pageSize));
        return ApiResponse.success(
                PageResult.of(result.getContent(), result.getTotalElements(), page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<PageResult<KnowledgeDocument>> listAll(
            @RequestParam Long courseId,
            @RequestParam(required = false) String reviewStatus,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            HttpServletRequest request) {
        Page<KnowledgeDocument> result;
        if (reviewStatus != null && !reviewStatus.isEmpty()) {
            result = documentRepository.findByCourseIdAndReviewStatus(
                    courseId, ReviewStatus.valueOf(reviewStatus), PageRequest.of(page - 1, pageSize));
        } else {
            result = documentRepository.findByCourseId(courseId, PageRequest.of(page - 1, pageSize));
        }
        return ApiResponse.success(
                PageResult.of(result.getContent(), result.getTotalElements(), page, pageSize),
                RequestIdUtil.getRequestId(request));
    }

    @PostMapping("/{documentId}/approve")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> approve(@PathVariable Long documentId,
                                     @RequestBody(required = false) ReviewDecisionRequest body,
                                     HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        Long reviewerId = SecurityUtil.currentUserId();
        String comment = body != null ? body.getComment() : null;
        reviewService.approveDocument(documentId, reviewerId, comment, requestId);
        return ApiResponse.success(null, requestId);
    }

    @PostMapping("/{documentId}/reject")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> reject(@PathVariable Long documentId,
                                    @RequestBody ReviewDecisionRequest body,
                                    HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        Long reviewerId = SecurityUtil.currentUserId();
        reviewService.rejectDocument(documentId, reviewerId, body.getComment(), requestId);
        return ApiResponse.success(null, requestId);
    }

    @PostMapping("/documents/{documentId}/reprocess")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<Void> reprocess(@PathVariable Long documentId, HttpServletRequest request) {
        String requestId = RequestIdUtil.getRequestId(request);
        reviewService.triggerReprocess(documentId, SecurityUtil.currentUserId(), requestId);
        return ApiResponse.success(null, requestId);
    }

    @GetMapping("/{documentId}/history")
    @PreAuthorize("hasAnyRole('COURSE_ADMIN','SYS_ADMIN')")
    public ApiResponse<List<ReviewRecord>> reviewHistory(@PathVariable Long documentId,
                                                          HttpServletRequest request) {
        return ApiResponse.success(reviewService.getReviewHistory(documentId), RequestIdUtil.getRequestId(request));
    }

    @Data
    static class ReviewDecisionRequest {
        private String comment;
    }
}
