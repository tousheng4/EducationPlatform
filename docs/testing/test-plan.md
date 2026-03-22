# Phase 6 Test Plan (Testing and Documentation Perfection)

This document defines the **Phase 6 minimum runnable tests** required to make the project **testable, deployable, initializable, demo-ready**.

## Goals (Phase 6 only)
1. Verify Java backend correctness for auth/permission, document processing status, survey submit + anonymous masking, chat status machine, citation consistency, global error codes, health endpoints, and requestId propagation.
2. Verify Python AI service contract for `/health`, `documents/process`, and `chat/answer` including empty/parse failure/timeout/embedding exception paths, and Chinese text extraction + encoding safety.
3. Verify frontend minimum coverage for login rendering, route guards, three-role menu visibility, and page status rendering for resource/survey/chat plus 403/404 and API failure states.
4. Verify at least one end-to-end smoke path via scripts.

## Test Environments
1. **Java unit/integration**: Spring Boot `test` profile using **H2** (fast feedback, deterministic).
2. **Python AI**: `pytest` on `ai-service/tests/*` (contract-level; some tests use FastAPI TestClient).
3. **Frontend**: `vitest` + `@testing-library/react` with `jsdom` and API mocks (deterministic, no network).
4. **Smoke** (optional runtime): PowerShell scripts that call running services (see `scripts/smoke/*`).

## What “minimum runnable” means
For Phase 6, each required module below must have at least one test that can run locally via the commands in `README.md`:
1. Java backend
   - Auth / permission basic unit tests
   - Resource review / processing status tests
   - Survey submit / anonymous masking tests (including submission-time snapshot)
   - Chat status machine tests: `SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED`
   - Citation consistency tests: `SUCCESS` must persist `CitationRecord`
   - Global exception / error code tests
   - Health endpoint tests
   - `requestId` propagation tests
2. Python AI service
   - `/health`
   - `documents/process` basics
   - `chat/answer` contract
   - Empty content / parse failure / embedding timeout / embedding exception tests
   - `NO_EVIDENCE / OUT_OF_SCOPE / FAILED` determination tests
   - Chinese text extraction + chunking + UTF-8 safe quote encoding tests
3. Frontend
   - Login page basic rendering
   - Route guards
   - Three-role menu visibility
   - Resource / survey / chat page basic status rendering
   - 403 / 404 / API failure state rendering

## Coverage mapping (Phase 6 required points)
| Module | Test Type | Required points |
|---|---|---|
| Java | Unit | Auth / disabled user + permission gates |
| Java | Unit/Repository | Document retrieval gating by `APPROVED` + `SUCCESS` |
| Java | Service | Survey submit anonymous masking (snapshot) + stats masking |
| Java | Service | Chat status machine + citation persistence contract |
| Java | MVC | Global error envelope + errorCode |
| Java | Controller | Health endpoints respond |
| Java | Unit | requestId propagation in saved chat messages |
| Python | Contract | `/health`, `documents/process`, `chat/answer` response fields |
| Python | Unit | Empty/parse_failed/embedding_timeout behavior |
| Python | Unit | Chinese quoteText is preserved and JSON-safe UTF-8 |
| Frontend | Component | Menu visibility per role |
| Frontend | Component | Status rendering per page (success/warn/error states) |

## Smoke tests
Runtime smoke tests are covered by PowerShell scripts under `scripts/smoke/*`.
The smoke scripts validate the main chains described in Phase 6 acceptance criteria.

