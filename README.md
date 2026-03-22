# Course Ideology Platform (课程思政智能教学辅助平台)

> **Phase 6 — Testing, docs, scripts, and demo readiness**  
> Intelligent teaching assistance with AI Q&A, document RAG, surveys, and role-based workflows.

---

## Project summary

Monorepo: **Java (Spring Boot)** API, **Python (FastAPI)** AI/RAG service, **React (Vite + Ant Design)** frontend, **SQL Server** database. Optimized for **Windows Server** and **PowerShell** operations; all artifacts target **UTF-8**.

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + TypeScript + Vite + Ant Design 5 |
| Backend | Java 17 + Spring Boot 3.x + Spring Security + JPA |
| AI service | Python 3.9+ + FastAPI + FAISS + sentence-transformers / LLM API |
| Database | SQL Server 2019/2022 |
| Deployment | Windows Server / Docker Compose |

---

## Repository structure

```
EducationPlatform/
├── src/                          ← Spring Boot (root Maven project)
├── pom.xml, mvnw.cmd
├── frontend/                     ← React app
├── ai-service/                   ← FastAPI AI service
├── docs/
│   ├── api/                      ← Java ↔ Python contract
│   ├── architecture/
│   ├── coding-guidelines/        ← Encoding & i18n
│   ├── deployment/               ← Windows, Docker, env, health, backup
│   ├── init/                     ← init scripts usage
│   ├── sample-data/              ← Demo data & encoding notes
│   └── import_templates/
├── scripts/
│   ├── init/                     ← check-env, SQL init, admin, demo import
│   ├── dev/                      ← start-backend, start-ai, start-frontend
│   ├── smoke/                    ← api-smoke.ps1
│   └── windows/
├── sample_data/                  ← seed SQL, CSV templates, survey samples
├── storage/                      ← runtime (git-ignored)
├── tests/
│   ├── api/http/                 ← REST Client / curl-style samples
│   ├── integration/              ← How to run cross-service tests
│   └── e2e/                      ← Placeholder for browser E2E
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| JDK | 17+ |
| Python | 3.9+ |
| Node.js | 18+ |
| SQL Server | 2019/2022 (dev); tests default to **H2** — see below |
| Docker Desktop | optional |

---

## Environment setup

```powershell
git clone <repo-url>
cd EducationPlatform
Copy-Item .env.example .env
# Edit .env: SQLSERVER_*, JWT_SECRET, FILE_STORAGE_ROOT, AI_*, VITE_API_BASE_URL, LLM_API_KEY (prod)

.\scripts\init\create-storage-dirs.ps1
.\scripts\init\check-env.ps1
```

Details: `docs/deployment/environment-variables.md`, `docs/init/check-env.md`.

---

## Local development

**Terminal 1 — Java**

```powershell
.\scripts\dev\start-backend.ps1
# Health: http://localhost:8080/actuator/health
```

**Terminal 2 — AI**

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Health: http://localhost:8000/health
```

**Terminal 3 — Frontend**

```powershell
cd frontend
npm install
npm run dev
# http://localhost:5173
```

---

## Docker Compose

```powershell
docker-compose up -d
```

See `docs/deployment/docker-compose.md`.

---

## SQL Server initialization

```powershell
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "YourPassword" -f 65001 -i scripts\init\init-sqlserver.sql
```

See `docs/init/init-sqlserver.md`.

---

## Admin user

```powershell
.\scripts\init\create-admin.ps1
```

Default: **`admin` / `Admin@123456`** — change after first login. See `docs/init/create-admin.md`.

---

## Demo data import

```powershell
.\scripts\init\import-demo-data.ps1
```

See `docs/init/import-demo-data.md` and `docs/sample-data/overview.md`.

---

## Health checks

| Service | Endpoint | Expected |
|---------|----------|----------|
| Java | `GET /actuator/health` | `status: UP` |
| Java | `GET /api/v1/system/health` | `code: 0`, optional `requestId` |
| AI | `GET /health` | `status`: `ok` or `degraded` |

**Smoke script (PowerShell):**

```powershell
.\scripts\smoke\api-smoke.ps1
```

---

## Test execution

### Java (JUnit)

```powershell
# Requires UTF-8 JVM (configured in pom.xml surefire argLine)
.\mvnw.cmd test
```

Default **`test`** profile uses **H2** in-memory (`application-test.yml`) so CI does not require SQL Server. Override JDBC properties to point at SQL Server if needed (`docs/deployment/environment-variables.md`).

### Python (pytest)

```powershell
cd ai-service
pip install -r requirements.txt
pytest tests/ -v
```

### Frontend (Vitest)

```powershell
cd frontend
npm install
npm run test
```

### Integration / E2E

- `tests/integration/README.md` — conventions and commands  
- `tests/e2e/README.md` — manual checklist / future Playwright  

---

## Encoding and Chinese content

Rules summary: UTF-8 sources, `NVARCHAR` + `N'...'` in SQL, `sqlcmd -f 65001`, CSV UTF-8-BOM for Excel, Python `PYTHONUTF8=1`. Full guide: `docs/coding-guidelines/encoding-and-i18n.md`, `docs/sample-data/chinese-encoding.md`.

---

## API contract (Java ↔ Python)

`docs/api/java-python-contract.md` — document process, chat answer, statuses (`SUCCESS`, `NO_EVIDENCE`, `OUT_OF_SCOPE`, `FAILED`), citations.

---

## Deployment documentation

| Document | Content |
|----------|---------|
| `docs/deployment/windows-server.md` | Windows Server install |
| `docs/deployment/docker-compose.md` | Compose usage |
| `docs/deployment/environment-variables.md` | Env reference |
| `docs/deployment/storage-and-backup.md` | Files + DB backup |
| `docs/deployment/health-and-troubleshooting.md` | Health + common errors |
| `docs/deployment/quick-start.md` | Legacy quick reference |

---

## Phase 6 completion scope

- [x] Java unit/slice tests: auth, health, chat states, review/processing orchestrator, survey anonymity stats shape, course scope, global errors, requestId utilities  
- [x] Python tests: health, documents contract, chat status machine (mocked RAG), UTF-8 cases  
- [x] Frontend tests: login page, route guard, 403 page  
- [x] Smoke script: `scripts/smoke/api-smoke.ps1`  
- [x] Init scripts documented; `check-env.ps1` aligned with `.env.example`  
- [x] README + deployment/init/sample-data docs  
- [x] `logback-spring.xml` fix; Maven Surefire UTF-8; test profile H2 for portable builds  

**Formal sign-off checklist:** [docs/PHASE6-ACCEPTANCE.md](docs/PHASE6-ACCEPTANCE.md)

---

## Common issues

| Issue | Solution |
|-------|----------|
| `mvn test` encoding error | Use repo `pom.xml` surefire `argLine` (UTF-8) |
| Spring context / JDBC failure on test | Use default H2 test profile; or set SQL Server JDBC env vars |
| `sqlcmd` mojibake | `chcp 65001`, `-f 65001` |
| AI 401 | Match `AI_INTERNAL_KEY` / Python internal key |
| CORS / blank API | `VITE_API_BASE_URL` must point to `http://host:8080/api/v1` |
| Frontend tests fail | `cd frontend && npm install` |

---

## License / compliance

Use organization-approved licenses for sample documents and third-party models (LLM / embeddings).
