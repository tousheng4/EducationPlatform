# Java ↔ Python AI Service Contract

> Version: 1.0 (Phase 2)  
> This document is the **binding contract** between the Java backend and Python AI service.  
> Both sides must implement exactly these interfaces. Do not deviate without updating this document.

---

## 1. Communication Basics

| Property | Value |
|----------|-------|
| Protocol | HTTP/1.1 |
| Base URL | `AI_SERVICE_BASE_URL` env var (default: `http://localhost:8000`) |
| Auth | `X-Internal-Key` header (shared secret, never exposed to frontend) |
| Content-Type | `application/json; charset=UTF-8` |
| Accept | `application/json` |
| Connect timeout | 3000 ms |
| Read timeout | 30000 ms (document process: 120000 ms) |
| Retry policy | 2 retries on 5xx, exponential backoff 1s/2s |
| Idempotency | `requestId` field used for deduplication |

---

## 2. API: Document Processing

### `POST /internal/rag/documents/process`

Java calls this after a document is approved for processing.

#### Request Body

```json
{
  "requestId": "string (UUID, for idempotency)",
  "resourceId": "long (KnowledgeDocument.id)",
  "storagePath": "string (absolute or relative path to uploaded file)",
  "fileName": "string (original filename, may contain Chinese)",
  "mimeType": "string (e.g. application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document)",
  "language": "string (ISO 639-1, e.g. zh, en)",
  "courseId": "long",
  "sectionId": "long (nullable)",
  "chunkSize": "int (optional, default 512)",
  "chunkOverlap": "int (optional, default 64)"
}
```

#### Response Body

```json
{
  "status": "string (ACCEPTED | FAILED)",
  "taskId": "string (UUID, AI-generated tracking ID)",
  "acceptedAt": "string (ISO-8601 datetime)",
  "estimatedChunks": "int (optional estimate)",
  "errorCode": "string (null on ACCEPTED)",
  "errorMessage": "string (null on ACCEPTED)"
}
```

#### Status Codes

| HTTP | Meaning |
|------|---------|
| 202 | Accepted — processing started async |
| 400 | Bad request — invalid params |
| 409 | Conflict — already processed (same requestId) |
| 500 | AI service internal error |
| 503 | AI service unavailable |

#### Java-side Behavior After Call

- `202 ACCEPTED` → Update `KnowledgeDocument.processingStatus = PROCESSING`, store `taskId`
- `409 CONFLICT` → Skip (already processed), log warning
- `4xx / 5xx / timeout` → Update `KnowledgeDocument.processingStatus = FAILED`, store error message

#### Processing Status Callback (Phase 5+)

In Phase 2, Java polls by checking `KnowledgeDocument.processingStatus` which AI updates via:

```
PUT /api/v1/internal/documents/{resourceId}/processing-status
Body: { "status": "SUCCESS|FAILED", "chunkCount": 42, "errorMessage": null }
```

_(This callback endpoint is implemented in Java backend; AI service calls it when processing completes.)_

---

## 3. API: Chat Answer

### `POST /internal/rag/chat/answer`

Java calls this when a student sends a chat message.

#### Request Body

```json
{
  "requestId": "string (UUID)",
  "courseId": "long",
  "userId": "long",
  "sessionId": "long",
  "question": "string (student's question text, may contain Chinese)",
  "historyMessages": [
    {
      "role": "string (user | assistant)",
      "content": "string"
    }
  ],
  "retrievalEnabled": "boolean (default true)",
  "topK": "int (optional, default 5)",
  "traceEnabled": "boolean (optional, default false)"
}
```

#### Response Body

```json
{
  "status": "string (SUCCESS | GENERAL_ANSWER | NO_EVIDENCE | OUT_OF_SCOPE | FAILED)",
  "answer": "string (answer text; null for NO_EVIDENCE/OUT_OF_SCOPE/FAILED unless noted)",
  "citations": [
    {
      "documentId": "long",
      "documentTitle": "string",
      "sectionTitle": "string (nullable)",
      "chunkIndex": "int",
      "quoteText": "string (excerpt, may contain Chinese)",
      "relevanceScore": "float (0.0–1.0)"
    }
  ],
  "outOfScope": "boolean",
  "noEvidence": "boolean",
  "traceId": "string (nullable, returned when traceEnabled=true)",
  "errorCode": "string (nullable)",
  "errorMessage": "string (nullable)"
}
```

#### Status Semantics (Strict Contract)

| Status | Meaning | `answer` | `citations` | Java Action |
|--------|---------|---------|-------------|-------------|
| `SUCCESS` | Answer generated with evidence | non-null, non-empty | non-empty (≥1) | Save message + citations |
| `GENERAL_ANSWER` | No usable KB evidence; general LLM answer with **「非本课资料」**-style compliance disclaimer | non-null | empty | Save message text; no citations |
| `NO_EVIDENCE` | Legacy / edge: no evidence path | optional | empty | Save message with status |
| `OUT_OF_SCOPE` | Legacy API: outside curriculum | optional | empty | Save message with status |
| `FAILED` | AI processing error | null | empty | Save message with status, log error |

**Java-side validation rule:** If AI returns `SUCCESS` but `citations` is empty or null, Java **must downgrade** status to `FAILED` and log an anomaly — unless the Python layer already remapped to `GENERAL_ANSWER` with an `answer`.

#### HTTP Status Codes

| HTTP | Meaning |
|------|---------|
| 200 | Response delivered (check `status` field for semantic result) |
| 400 | Bad request — invalid params |
| 503 | AI service unavailable |
| 504 | Timeout — Java should treat as FAILED and retry once |

---

## 4. API: Health Check

### `GET /health`

Python AI service self-health check.

#### Response Body

```json
{
  "status": "ok | degraded | error",
  "version": "string",
  "timestamp": "string (ISO-8601)",
  "components": {
    "embedding_model": "ok | error",
    "vector_index": "ok | uninitialized | error",
    "llm_provider": "ok | error"
  }
}
```

#### HTTP Status Codes

| HTTP | Meaning |
|------|---------|
| 200 | Service is healthy or degraded (check `status` field) |
| 503 | Service is completely down |

Java backend calls this from `SystemController` to report AI service status in the admin dashboard.

---

## 5. Error Code Reference

### AI Service Error Codes (returned in `errorCode` field)

| Code | Meaning |
|------|---------|
| `AI_001` | File not found at storagePath |
| `AI_002` | Unsupported file type |
| `AI_003` | File parse error |
| `AI_004` | Embedding model unavailable |
| `AI_005` | LLM provider error |
| `AI_006` | Vector index not initialized for course |
| `AI_007` | Request timeout |
| `AI_008` | Invalid request parameters |
| `AI_009` | Duplicate requestId (idempotency) |

---

## 6. Internal Auth

All `/internal/*` endpoints require:

```
X-Internal-Key: <value of AI_INTERNAL_KEY env var>
```

Java sends this header on every call to AI service.  
AI service validates it on every internal endpoint.  
If missing or invalid → `401 Unauthorized`.

**Do not use the same key as JWT secret.**

---

## 7. Timeout Budget

| Call | Connect | Read | Java Action on Timeout |
|------|---------|------|------------------------|
| `/health` | 2s | 5s | Mark AI service as down in status |
| `/documents/process` | 3s | 120s | Set processingStatus=FAILED, schedule retry |
| `/chat/answer` | 3s | 30s | Return FAILED status to user |

---

## 8. Java DTOs (Integration Layer)

Java DTOs are in `com.course.ideology.educationplatform.integration.ai.dto`:

- `DocumentProcessRequest` / `DocumentProcessResponse`
- `ChatAnswerRequest` / `ChatAnswerResponse`
- `ChatCitation` (nested in ChatAnswerResponse)

Python Pydantic schemas are in `ai-service/app/models/`:

- `request_models.py`: `DocumentProcessRequest`, `ChatAnswerRequest`
- `response_models.py`: `DocumentProcessResponse`, `ChatAnswerResponse`, `CitationItem`

Both sides must be kept in sync. When changing a field, update **both** the Java DTO and the Python schema, and update this document.

---

## 9. Testing the Contract

### Smoke Test (manual)

```powershell
# AI service health
Invoke-RestMethod -Uri http://localhost:8000/health -Method GET

# Document process (placeholder)
$body = @{
    requestId = [System.Guid]::NewGuid().ToString()
    resourceId = 1
    storagePath = "storage/uploads/test.pdf"
    fileName = "test.pdf"
    mimeType = "application/pdf"
    language = "zh"
    courseId = 1
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:8000/internal/rag/documents/process `
    -Method POST `
    -ContentType "application/json" `
    -Headers @{"X-Internal-Key" = "dev-internal-key"} `
    -Body $body
```

### HTTP Test Files

See `tests/api/http/ai-service.http` for ready-to-run HTTP request files.
