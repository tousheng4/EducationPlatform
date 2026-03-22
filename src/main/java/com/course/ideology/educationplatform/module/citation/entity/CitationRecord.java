package com.course.ideology.educationplatform.module.citation.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Citation evidence record linked to a SUCCESS assistant message.
 * Contract: every SUCCESS message must have >= 1 CitationRecord.
 * quote_text uses NVARCHAR(MAX) for Chinese citation excerpts.
 */
@Entity
@Table(name = "citation_records", indexes = {
        @Index(name = "idx_citation_message_id", columnList = "message_id"),
        @Index(name = "idx_citation_document_id", columnList = "document_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CitationRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "message_id", nullable = false)
    private Long messageId;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "chunk_id")
    private Long chunkId;

    @Column(name = "document_title", columnDefinition = "NVARCHAR(255)")
    private String documentTitle;

    @Column(name = "section_title", columnDefinition = "NVARCHAR(255)")
    private String sectionTitle;

    @Column(name = "page_no")
    private Integer pageNo;

    @Column(name = "chunk_no")
    private Integer chunkNo;

    @Column(name = "quote_text", columnDefinition = "NVARCHAR(MAX)")
    private String quoteText;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
