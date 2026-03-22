# Sample Documents

This directory holds sample/placeholder documents for development and demo purposes.

## Usage

Place sample PDF, Word, or PowerPoint files here to test the document upload and RAG processing pipeline.

## Suggested Sample Files

| Filename (English) | Content Description |
|-------------------|---------------------|
| `software-engineering-chapter1.pdf` | Chapter 1: Software Engineering Introduction |
| `craftsman-spirit-case-study.docx` | Ideology theme: Craftsman Spirit case study |
| `project-ethics-lecture.pptx` | Professional ethics lecture slides |

## Naming Convention

- Use English-only filenames for sample documents (avoid Chinese filenames in git)
- Actual uploaded files from users may have Chinese filenames (handled via RFC 5987)
- Sample documents should be copyright-free or self-created

## Test Scenarios

1. **Upload and review flow**: Upload a sample PDF → approve → verify AI processing
2. **Chinese content**: Document contains Chinese text → verify no garbling after parse
3. **Large file**: Test with a document near the 50MB limit
4. **Unsupported format**: Try uploading `.zip` → expect rejection

## Note

This directory is git-tracked (unlike `storage/`).
Keep files small (< 1MB) to avoid bloating the repository.
