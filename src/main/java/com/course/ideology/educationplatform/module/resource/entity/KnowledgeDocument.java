package com.course.ideology.educationplatform.module.resource.entity;

import com.course.ideology.educationplatform.module.resource.enums.ProcessingStatus;
import com.course.ideology.educationplatform.module.resource.enums.ReviewStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Knowledge document (uploaded course resource).
 * Separates file metadata (in DB) from actual file (in local storage).
 * title, file_name, source_info, preview_text use NVARCHAR for Chinese support.
 */
@Entity
@Table(name = "knowledge_documents", indexes = {
        @Index(name = "idx_kd_course_id", columnList = "course_id"),
        @Index(name = "idx_kd_section_id", columnList = "section_id"),
        @Index(name = "idx_kd_uploader_id", columnList = "uploaded_by"),
        @Index(name = "idx_kd_review_status", columnList = "review_status"),
        @Index(name = "idx_kd_processing_status", columnList = "processing_status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KnowledgeDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "section_id", nullable = false)
    private Long sectionId;

    @Column(name = "title", nullable = false, columnDefinition = "NVARCHAR(255)")
    private String title;

    @Column(name = "source_info", columnDefinition = "NVARCHAR(500)")
    private String sourceInfo;

    @Column(name = "uploaded_by", nullable = true)
    private Long uploadedBy;

    @Column(name = "uploader_id", nullable = true)
    private Long uploaderId;

    @Column(name = "file_name", nullable = false, columnDefinition = "NVARCHAR(255)")
    private String fileName;

    @Column(name = "file_ext", nullable = false, length = 20)
    private String fileExt;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(name = "file_size_bytes", nullable = false)
    private Long fileSizeBytes;

    @Column(name = "mime_type", length = 100)
    private String mimeType;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "storage_path", nullable = false, length = 500)
    private String storagePath;

    @Column(name = "processing_task_id", length = 100)
    private String processingTaskId;

    @Column(name = "version_no", nullable = false, length = 50)
    private String versionNo;

    @Column(name = "review_status", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ReviewStatus reviewStatus = ReviewStatus.PENDING;

    @Column(name = "processing_status", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ProcessingStatus processingStatus = ProcessingStatus.NOT_PROCESSED;

    @Column(name = "allow_download", nullable = false)
    @Builder.Default
    private Boolean allowDownload = true;

    @Column(name = "is_visible", nullable = false)
    @Builder.Default
    private Boolean isVisible = true;

    @Column(name = "preview_text", columnDefinition = "NVARCHAR(MAX)")
    private String previewText;

    @Column(name = "processing_error", columnDefinition = "NVARCHAR(MAX)")
    private String processingError;

    @Column(name = "reviewer_id")
    private Long reviewerId;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
