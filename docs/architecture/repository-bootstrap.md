# Repository Bootstrap Architecture

> Phase 2 — Architecture Decision Record  
> This document records all structural and technical decisions made during repository initialization.

---

## 1. Monorepo Structure (Adapted)

The project uses a **single-repository** layout. The original Phase 2 spec defined `apps/backend-java/`, `apps/frontend/`, `apps/ai-service-python/` as subdirectories. Due to the Spring Boot IntelliJ project being initialized at the repository root, the layout is adapted as follows:

| Phase 2 Spec Path | Actual Path | Notes |
|-------------------|-------------|-------|
| `apps/backend-java/` | `.` (root) | Spring Boot Maven project at root; `src/`, `pom.xml`, `mvnw.cmd` |
| `apps/frontend/` | `frontend/` | React + Vite project |
| `apps/ai-service-python/` | `ai-service/` | FastAPI Python service |

All other directories (`docs/`, `scripts/`, `infra/`, `sample_data/`, `storage/`, `tests/`) follow the spec exactly.

### Repository Root Layout

```
EducationPlatform/                    ← monorepo root = backend-java root
├── src/                              ← Spring Boot Java sources
├── pom.xml                           ← Maven build
├── mvnw.cmd / mvnw                   ← Maven wrapper
├── frontend/                         ← React frontend
├── ai-service/                       ← Python AI service
├── docs/                             ← Project documentation
├── infra/                            ← Infrastructure configs
├── scripts/                          ← Operational scripts
├── sample_data/                      ← Demo and test data
├── storage/                          ← Runtime file storage (git-ignored)
├── tests/                            ← Cross-service integration tests
├── .env.example                      ← Environment variable template
├── .editorconfig                     ← IDE encoding enforcement
├── .gitattributes                    ← Git encoding/line-ending rules
├── docker-compose.yml                ← Multi-service orchestration
└── README.md                         ← Entry point for developers
```

---

## 2. ORM Decision: JPA over MyBatis-Plus

**Decision:** Spring Data JPA is used instead of MyBatis-Plus.

**Reason:** The Phase 1 implementation was completed with 90+ Java files using Spring Data JPA. The project compiles cleanly. Migrating to MyBatis-Plus at Phase 2 would require rewriting all entities, repositories, and service layers — this is a Phase 2 constraint violation (Phase 2 should not rewrite Phase 1 working code).

**Impact:** SQL controllability concerns (Phase 2 spec reason for MyBatis-Plus) are mitigated by:
- Using `@Query` with JPQL or native SQL in JPA repositories for complex queries
- Using `EntityManager` for advanced queries when needed
- Named native queries for reporting and analytics

**Future:** If SQL controllability becomes a bottleneck in Phase 4+ (analytics, bulk operations), MyBatis-Plus can be added alongside JPA for specific mapper layers without full migration.

---

## 3. Service Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Browser                          │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP (port 5173 dev / 80 prod)
┌─────────────────────────▼───────────────────────────────────┐
│              Frontend (React + Vite + Ant Design)           │
│              frontend/                                       │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP REST /api/v1/* (port 8080)
┌─────────────────────────▼───────────────────────────────────┐
│         Java Backend (Spring Boot 3.x + JPA + Security)     │
│         src/  ← root                                         │
│   ┌─────────────────────────────────────────────────────┐   │
│   │  Auth → User → Course → Resource → Review → Chat   │   │
│   │  Survey → Audit → System → ImportExport             │   │
│   └─────────────────────────────────────────────────────┘   │
│         │ JDBC/JPA (port 1433)       │ HTTP (port 8000)     │
└─────────┼──────────────────────────────────────────────┘    │
          │                             │
┌─────────▼────────────┐  ┌────────────▼────────────────────┐
│   SQL Server 2022    │  │  Python AI Service (FastAPI)    │
│   Database           │  │  ai-service/                    │
│   port 1433          │  │  port 8000                      │
└──────────────────────┘  └─────────────────────────────────┘
```

### Communication Rules

1. **Frontend → Backend:** HTTP REST only. JWT Bearer token in Authorization header.
2. **Backend → AI Service:** HTTP Internal API only. Shared internal API key (`AI_INTERNAL_KEY`). No direct DB sharing.
3. **Backend → SQL Server:** JPA/JDBC only. Connection pool managed by HikariCP.
4. **AI Service → SQL Server:** Separate JDBC connection for chunk storage only (phase 5+). Phase 2: AI service is stateless.
5. **No direct library coupling** between any service pair.

---

## 4. Security Architecture

### Authentication
- JWT Bearer tokens issued by `/api/v1/auth/login`
- Token expiry: configurable via `JWT_EXPIRE_MINUTES` (default 120 min)
- Stateless — no session storage

### Authorization
- Role-based: `STUDENT`, `TEACHER`, `COURSE_ADMIN`, `SYS_ADMIN`
- Method-level security via `@PreAuthorize`
- Course/class scope checking in service layer (not just role check)

### Public Endpoints (no auth required)
- `POST /api/v1/auth/login`
- `GET /actuator/health`
- `GET /api/v1/system/health`

### Internal Endpoints
- AI service endpoints prefixed `/internal/rag/*`
- Protected by `X-Internal-Key` header (not JWT)

---

## 5. Package Structure (Java Backend)

```
com.course.ideology.educationplatform
├── EducationPlatformApplication.java
├── common/
│   ├── response/        ApiResponse, PageResult
│   ├── exception/       ErrorCode, BusinessException, GlobalExceptionHandler
│   ├── security/        JwtTokenProvider, JwtAuthFilter, AuthenticatedUser, SecurityUtil
│   └── util/            RequestIdUtil
├── config/
│   ├── SecurityConfig.java
│   ├── AsyncConfig.java
│   ├── WebMvcConfig.java
│   └── StorageConfig.java
├── module/
│   ├── auth/            AuthController, AuthService, LoginRequest/Response
│   ├── user/            User, UserRole, RoleType, UserStatus, UserService, UserController
│   ├── course/          Course, ClassGroup, CourseSection, IdeologyTheme, relations
│   ├── resource/        KnowledgeDocument, KnowledgeChunk, ResourceService, ResourceController
│   ├── review/          ReviewRecord, ReviewService, DocumentProcessingOrchestrator
│   ├── survey/          Survey, SurveyQuestion, SurveySubmission, SurveyAnswer
│   ├── chat/            ChatSession, ChatMessage, ChatService, ChatController
│   ├── citation/        CitationRecord
│   ├── learning/        LearningRecord
│   ├── audit/           AuditLog, AuditLogService
│   └── system/          SystemController
└── integration/
    └── ai/              AiServiceClient, DTOs
```

---

## 6. Configuration Layering

| File | Purpose |
|------|---------|
| `application.yml` | Base config, defaults, structural settings |
| `application-dev.yml` | Local dev overrides (show-sql, debug logging) |
| `application-test.yml` | Test profile (H2 in-memory or test DB) |
| `application-prod.yml` | Production (validate DDL, WARN logging, log file) |

Config priority: Environment Variables > Profile YAML > Base YAML

---

## 7. Storage Layout

```
storage/                    ← git-ignored, created by script
├── uploads/               ← raw uploaded files (awaiting review)
├── previews/              ← thumbnail/preview extracts
├── processed/             ← parsed/chunked text output
├── exports/               ← generated CSV/Excel exports
└── vector_index/          ← FAISS index files per course
```

All paths relative to `FILE_STORAGE_ROOT` environment variable.

---

## 8. Async Task Pattern

Document processing follows a lightweight async pattern (no message queue in Phase 2):

```
POST /api/v1/documents/upload
  → Save file to uploads/
  → Create KnowledgeDocument (status=NOT_PROCESSED)
  → Return 202 with documentId

POST /api/v1/reviews/{id}/approve
  → Update ReviewRecord
  → Update KnowledgeDocument (status=APPROVED)
  → @Async: call DocumentProcessingOrchestrator
      → Set status=PROCESSING
      → POST /internal/rag/documents/process to AI service
      → AI returns taskId (async accepted)
      → Poll or callback updates status=SUCCESS|FAILED
```

---

## 9. Phase 2 Completion Criteria (DoD)

- [x] Repository directory structure created and stable
- [x] `.env.example` covers all required variables
- [x] `.gitattributes` and `.editorconfig` enforced
- [x] Java backend compiles (`.\mvnw.cmd compile` exits 0)
- [x] Docker Compose file references correct service paths
- [x] SQL initialization scripts created
- [x] Storage directories created with `.gitkeep`
- [x] Python AI service has health endpoint
- [x] Frontend has routing shell and login page
- [x] Java ↔ Python contract documented and DTOs created
- [ ] End-to-end startup test: all three services start simultaneously
