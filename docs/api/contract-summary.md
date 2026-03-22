# API Contract Summary (Phase 6)

This document summarizes the key contracts that Phase 6 tests assert. Error codes are numeric-stable at the frontend level through `ApiResponse.code` and `errorCode` fields.

## Common response envelope
All backend endpoints wrap responses with `ApiResponse<T>`:
- `success: true/false`
- `code: number` (0/2xx for success, stable contract for failures)
- `message: string`
- `requestId: string`
- `data: T`

## Internal AI service (Java <-> Python)
Java calls Python internal endpoints with `X-Internal-Key`:

1. `POST /internal/rag/health`
   - fields: service alive + version info

2. `POST /internal/rag/documents/process`
   - success path: `processingStatus=SUCCESS` + `previewText` + `chunks`
   - empty content: `processingStatus=EMPTY_CONTENT`, `errorCode=empty_content`
   - parse failed: `processingStatus=PARSE_FAILED`, `errorCode=parse_failed|unsupported_file_type`
   - embedding exception: `processingStatus=EMBEDDING_TIMEOUT`, `errorCode=embedding_timeout`

3. `POST /internal/rag/chat/answer`
   - status machine:
     - `responseStatus=SUCCESS`: `answer` + `citations>=1`
     - `GENERAL_ANSWER`: no KB citations; `answer` is general LLM text with **「非本课资料」**-style compliance disclaimer; `citations=[]`
     - `NO_EVIDENCE`: legacy; `citations=[]` (answer may be null)
     - `OUT_OF_SCOPE`: legacy API shape; `citations=[]`, `isOutOfScope=true`
     - `FAILED`: `errorCode` + `errorMessage`

## Chat message persistence expectations
For `ChatService.sendMessage`:
- On `SUCCESS`: `CitationRecord` is persisted and is retrievable by `/api/v1/chat/messages/{assistantMessageId}/citations`
- On `GENERAL_ANSWER`: assistant `messageText` stores the general answer; no `CitationRecord` rows
- On downgraded `FAILED`: citations are not persisted, but the assistant message remains with stable `errorCode`

