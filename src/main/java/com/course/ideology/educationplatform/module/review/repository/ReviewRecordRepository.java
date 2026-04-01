package com.course.ideology.educationplatform.module.review.repository;

import com.course.ideology.educationplatform.module.review.entity.ReviewRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRecordRepository extends JpaRepository<ReviewRecord, Long> {
    List<ReviewRecord> findByDocumentIdOrderByCreatedAtDesc(Long documentId);
    void deleteByDocumentId(Long documentId);
}
