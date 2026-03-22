# Health Checks and Troubleshooting

## Health endpoints

| Check | URL | Expected |
|-------|-----|----------|
| Java actuator | `GET /actuator/health` | `status: UP` |
| Java aggregated | `GET /api/v1/system/health` | `code: 0`, `data.database` / `data.aiService` reflect probes |
| Python AI | `GET /health` | `status`: `ok` or `degraded` with `components` |

`GET /api/v1/system/health` is **public** (no JWT) for load balancers; `GET /api/v1/system/status` requires admin roles.

## Request tracing

- Clients may send **`X-Request-Id`**. Java echoes it on `ApiResponse.requestId` and response header when filters run.
- AI chat/document requests carry `requestId` in JSON for log correlation with Java.

## Automated smoke

```powershell
.\scripts\smoke\api-smoke.ps1
```

## Common failures

| Symptom | Likely cause | Action |
|---------|----------------|--------|
| `40301` / Forbidden | Role or class scope (e.g. chat session for wrong `classGroupId`) | Verify teacher assignment / student enrollment |
| `40101` on API | Missing or expired JWT | Re-login; check `JWT_SECRET` unchanged across restarts |
| AI `401` | Wrong `X-Internal-Key` | Align `AI_INTERNAL_KEY` (Java) with Python settings |
| AI `500` / FAILED chat | LLM key missing, timeout, or RAG error | Check AI logs, `LLM_API_KEY`, network proxy |
| Garbled Chinese | Wrong encoding | `chcp 65001`, `sqlcmd -f 65001`, UTF-8 `.env`; see [../coding-guidelines/encoding-and-i18n.md](../coding-guidelines/encoding-and-i18n.md) |
| `mvn test` fails encoding | JVM not UTF-8 | Surefire sets `-Dfile.encoding=UTF-8` in `pom.xml`; run from updated repo |

## Logs

- Java: console + `logs/` per Logback (`logback-spring.xml`)
- AI: `logs/ai-service.log` (rotating)
- Enable `DEBUG` temporarily via `LOG_LEVEL` / `logging.level` for support windows only.
