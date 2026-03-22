# Common Issues & Troubleshooting (Phase 6)

## 1. Chinese text becomes garbled
Checklist:
1. Repo/editor saved in UTF-8.
2. PowerShell scripts call SQL Server via `sqlcmd -f 65001` and run `chcp 65001`.
3. SQL Server columns for Chinese data use Unicode friendly types (`NVARCHAR`).
4. Frontend reads JSON as UTF-8 (Axios defaults are fine).

Reference:
- `docs/sample-data/chinese-encoding.md`

## 2. AI service document processing stuck / FAILED
Checklist:
1. Confirm document review status is `APPROVED`.
2. Confirm document processing status is `SUCCESS` via:
   - `GET /api/v1/documents/{id}/preview`
3. If you see `EMBEDDING_TIMEOUT`:
   - Ensure embeddings model download is available (or switch to offline embedding mode).

## 3. Chat citations missing after SUCCESS
Checklist:
1. Backend contract says `SUCCESS` requires citations.
2. If you see `AI_RESPONSE_CONTRACT_INVALID`, verify Python `chat/answer` returns citations.

## 4. requestId/traceId mismatch
Expected behavior:
- Java requestId is visible via `ApiResponse.requestId`.
- AI service returns its own `traceId` in internal AI responses and logs it.
Use audit trace endpoint for correlation:
- `/api/v1/audit/trace/{requestId}`

