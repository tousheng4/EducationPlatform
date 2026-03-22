# Integration Tests

Cross-service and “real infrastructure” checks beyond fast unit tests.

## Java

Most integration-style tests live under **`src/test/java/`** (Maven convention):

| Class | Notes |
|-------|--------|
| `EducationPlatformApplicationTests` | Full context load with `test` profile (default **H2**) |
| `AuthControllerTest` | `@WebMvcTest` + `GlobalExceptionHandler`; login envelope + `/auth/me` |
| `SystemControllerTest` | Public health + `X-Request-Id` echo |

Run:

```powershell
.\mvnw.cmd test
```

Use **`test`** profile (default for Surefire). To force SQL Server, override `SPRING_DATASOURCE_*` — see `docs/deployment/environment-variables.md`.

## Python (`ai-service/tests/`)

Requires venv with **`requirements.txt`** (includes `pytest`, `httpx` for `TestClient`):

```powershell
cd ai-service
pip install -r requirements.txt
pytest tests/ -v
```

Suggested subsets:

```powershell
pytest tests/test_health.py tests/test_documents.py tests/test_chat_contract.py -v
pytest tests/test_rag.py -v
```

## HTTP samples

`tests/api/http/*.http` — use VS Code REST Client or similar against a **running** backend/AI.

## Smoke (running services)

```powershell
.\scripts\smoke\api-smoke.ps1 -BackendBase "http://localhost:8080" -AiBase "http://localhost:8000"
```

## E2E

Browser-level automation: see **`tests/e2e/README.md`** (manual checklist until Playwright/Cypress is added).
