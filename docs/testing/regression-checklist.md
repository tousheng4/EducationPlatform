# Phase 6 Regression Checklist

This checklist is designed for a quick pre-demo verification before any release/deployment.

## Encoding / Chinese content (must never be garbled)
1. UTF-8 repo defaults: `README.md`, SQL scripts, PowerShell scripts, and sample data files are UTF-8.
2. Document preview text: upload a Chinese `.txt` and ensure `previewText` contains readable Chinese.
3. Chat citations: Chinese `quoteText` displays correctly in frontend (no mojibake).
4. File download headers: Chinese filenames download properly on Edge/Chrome (backend uses `filename*=UTF-8''`).

## Java backend contract
1. Auth: disabled user login returns stable `errorCode` and global envelope.
2. Review + processing: only documents with `reviewStatus=APPROVED` AND `processingStatus=SUCCESS` are retrievable by the student chain.
3. Survey: anonymous submit masks identity and stats do not leak submitter identity; anonymity follows **submission-time snapshot**.
4. Chat status machine:
   - `SUCCESS` returns answer + citations and persists `CitationRecord`
   - `NO_EVIDENCE` returns empty citations
   - `OUT_OF_SCOPE` returns the correct failure semantics
   - `FAILED` returns stable `errorCode` and message
5. requestId propagation:
   - `X-Request-Id` reaches `ApiResponse.requestId`
   - chat saves `requestId` into both user message and assistant message

## Python AI contract
1. `/health` returns service alive.
2. `documents/process`:
   - empty content -> `processingStatus=EMPTY_CONTENT` + `errorCode=empty_content`
   - parse failure -> `processingStatus=PARSE_FAILED`
   - embedding exception -> `processingStatus=EMBEDDING_TIMEOUT` + `errorCode=embedding_timeout`
3. `chat/answer`:
   - status determination includes `NO_EVIDENCE / OUT_OF_SCOPE / FAILED`
   - success citations contain Chinese `quoteText` and are JSON-safe

## Frontend contract
1. Three-role menu visibility: each role sees only the correct menu set.
2. Resource/survey/chat pages:
   - show proper loading + warn/error/success states
3. 403/404 routes:
   - unauthorized roles redirect to `/403`
   - missing route renders `Page404`

