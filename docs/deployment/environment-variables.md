# Environment Variables

Canonical template: **`.env.example`** at the repository root. Never commit `.env`.

## Naming convention

Scripts and Spring use these groups:

| Group | Purpose |
|-------|---------|
| `SQLSERVER_*` | Database host, port, database name, user, password |
| `JWT_*` | Signing secret and token TTL |
| `FILE_STORAGE_ROOT` / paths under `storage/` | Upload and processed file roots |
| `AI_SERVICE_BASE_URL`, `AI_INTERNAL_KEY` | Java → Python internal API |
| `LLM_*`, `EMBEDDING_*` | AI service outbound model calls |
| `VITE_*` | Frontend build/runtime (browser-visible API base URL) |

Legacy names like `DB_HOST` may appear in older docs; **prefer `SQLSERVER_*`** for init scripts (`create-admin.ps1`, `import-demo-data.ps1`, `check-env.ps1`).

## Required for minimal local run

- `SQLSERVER_HOST`, `SQLSERVER_DB`, `SQLSERVER_USERNAME`, `SQLSERVER_PASSWORD`
- `JWT_SECRET` (long random string)
- `FILE_STORAGE_ROOT` (ASCII path recommended on Windows)
- `AI_SERVICE_BASE_URL`, `AI_INTERNAL_KEY` (must match Python `AI_INTERNAL_KEY`; Spring also accepts legacy `AI_SERVICE_INTERNAL_KEY` if `AI_INTERNAL_KEY` is unset)
- `VITE_API_BASE_URL` (e.g. `http://localhost:8080/api/v1`)

## AI service

- `LLM_API_KEY` — required for real LLM answers in production; optional for offline embedding-only scenarios.
- `PYTHONUTF8=1`, `PYTHONIOENCODING=utf-8` — **required on Windows**.

## Java / Maven tests

`mvn test` uses profile **`test`** with default **H2** in-memory URL (see `src/main/resources/application-test.yml`). To run tests against SQL Server instead:

```powershell
$env:SPRING_DATASOURCE_URL="jdbc:sqlserver://..."
$env:SPRING_DATASOURCE_DRIVER="com.microsoft.sqlserver.jdbc.SQLServerDriver"
$env:SPRING_JPA_HIBERNATE_DIALECT="org.hibernate.dialect.SQLServerDialect"
.\mvnw.cmd test
```

## Validation

```powershell
.\scripts\init\check-env.ps1
# Stricter (requires LLM key):
.\scripts\init\check-env.ps1 -StrictLlm
```
