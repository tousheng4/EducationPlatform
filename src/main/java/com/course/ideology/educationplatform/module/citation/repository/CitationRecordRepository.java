package com.course.ideology.educationplatform.module.citation.repository;

import com.course.ideology.educationplatform.module.citation.entity.CitationRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CitationRecordRepository extends JpaRepository<CitationRecord, Long> {
    List<CitationRecord> findByMessageId(Long messageId);
    List<CitationRecord> findByMessageIdOrderByChunkNoAsc(Long messageId);
    List<CitationRecord> findByDocumentId(Long documentId);
    List<CitationRecord> findByMessageIdIn(List<Long> messageIds);
}
