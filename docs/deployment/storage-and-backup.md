# Storage, Backup, and Restore (Minimal)

## What must persist

| Path / data | Owner | Notes |
|-------------|-------|--------|
| SQL Server database `course_ideology_platform` | DBA | All relational data, audit logs, chat, citations metadata |
| `storage/uploads/` | Java | Original uploaded documents |
| `storage/processed/` | AI / Java | Derived artifacts (if used) |
| `storage/vector_index/` | AI service | FAISS index files per course/document |
| `logs/` | All services | Operational troubleshooting |

## Backup (minimal procedure)

1. **Database**: Use SQL Server full backup (`.bak`) on a schedule; test restore on a non-production instance.
2. **Files**: Copy `storage/` tree and AI `vector_index` while services are **quiesced** or after stopping writers to avoid partial index state.
3. **Secrets**: Store `.env` or equivalent in a secret manager — not in git.

## Restore (minimal procedure)

1. Restore the database backup to a server with the same or compatible collation; re-run grants if login names differ.
2. Restore `storage/` to the same **relative** paths configured in `FILE_STORAGE_ROOT` or compose volumes.
3. If vector index is missing, re-trigger document processing from the admin UI (reprocess) so the AI service rebuilds embeddings.

## Windows paths

Prefer short ASCII paths (e.g. `D:\EduPlatform\storage`) to avoid MAX_PATH and encoding edge cases with legacy tools.
