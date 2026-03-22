package com.course.ideology.educationplatform.module.resource.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Text chunk extracted from a knowledge document by the AI service.
 * chunk_text uses NVARCHAR(MAX) to accommodate Chinese content of any length.
 */
@Entity
@Table(name = "knowledge_chunks", indexes = {
        @Index(name = "idx_chunk_document_id", columnList = "document_id"),
        @Index(name = "idx_chunk_course_id", columnList = "course_id"),
        @Index(name = "idx_chunk_section_id", columnList = "section_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KnowledgeChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "section_id", nullable = false)
    private Long sectionId;

    @Column(name = "chunk_no", nullable = false)
    private Integer chunkNo;

    @Column(name = "page_no")
    private Integer pageNo;

    @Column(name = "chunk_text", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String chunkText;

    @Column(name = "chunk_summary", columnDefinition = "NVARCHAR(500)")
    private String chunkSummary;

    @Column(name = "vector_ref", length = 255)
    private String vectorRef;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
