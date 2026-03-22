package com.course.ideology.educationplatform.module.resource.repository;

import com.course.ideology.educationplatform.module.resource.entity.KnowledgeDocument;
import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface KnowledgeDocumentRepository extends JpaRepository<KnowledgeDocument, Long> {

    Page<KnowledgeDocument> findByCourseId(Long courseId, Pageable pageable);

    Page<KnowledgeDocument> findByCourseIdAndReviewStatus(Long courseId, ReviewStatus reviewStatus, Pageable pageable);

    Page<KnowledgeDocument> findByCourseIdAndSectionId(Long courseId, Long sectionId, Pageable pageable);

    Page<KnowledgeDocument> findByCourseIdAndSectionIdAndReviewStatus(Long courseId, Long sectionId, ReviewStatus reviewStatus, Pageable pageable);

    Page<KnowledgeDocument> findByCourseIdAndReviewStatusAndIsVisible(Long courseId, ReviewStatus reviewStatus, Boolean isVisible, Pageable pageable);

    Page<KnowledgeDocument> findByCourseIdAndSectionIdAndReviewStatusAndIsVisible(Long courseId, Long sectionId, ReviewStatus reviewStatus, Boolean isVisible, Pageable pageable);

    List<KnowledgeDocument> findByReviewStatusAndProcessingStatus(ReviewStatus reviewStatus, ProcessingStatus processingStatus);

    @Query("SELECT d FROM KnowledgeDocument d WHERE d.courseId = :courseId " +
           "AND d.reviewStatus = 'APPROVED' AND d.processingStatus = 'SUCCESS'")
    List<KnowledgeDocument> findActiveDocumentsByCourse(@Param("courseId") Long courseId);

    boolean existsByUploaderIdAndIdAndReviewStatus(Long uploaderId, Long id, ReviewStatus status);
}
