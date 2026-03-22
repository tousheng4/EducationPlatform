# Document Samples — Placement Rules

## Directory

**`sample_data/documents/`** — optional files for manual end-to-end testing (not automatically ingested unless you upload via the UI or a custom script).

## Recommended naming

- Use **ASCII filenames** for cross-platform tooling, or UTF-8 names if you verify Java `storagePath` + Windows + browser download (RFC 5987) end-to-end.  
- Supported types for AI processing typically include **pdf, docx, pptx, txt, md** (see AI service parser).

## Content

- Include **Chinese body text** in at least one sample to validate extraction, chunking, and citation quotes.  
- Avoid copyrighted material; use originals or clearly licensed text.

## Runtime location

After upload, binaries live under **`storage/uploads/`** (or compose volume). The database row stores `storage_path` and metadata; AI reads the path sent in `DocumentProcessRequest.filePath`.
