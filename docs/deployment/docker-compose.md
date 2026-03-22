# Docker Compose Deployment

## Overview

`docker-compose.yml` at the repository root orchestrates SQL Server, the Java backend, the Python AI service, and optionally the frontend build/runtime, depending on your compose file variant.

## Before `docker-compose up`

1. Copy `.env.example` → `.env` and fill **all** secrets (`SQLSERVER_PASSWORD`, `JWT_SECRET`, `AI_INTERNAL_KEY`, `LLM_API_KEY` for real chat).
2. On Windows, use **LF or CRLF** consistently; ensure `.env` is saved as **UTF-8** (see [../sample-data/chinese-encoding.md](../sample-data/chinese-encoding.md)).
3. Run `.\scripts\init\check-env.ps1` from the host to validate variables (see [../init/check-env.md](../init/check-env.md)).

## Typical commands

```powershell
docker-compose up -d
docker-compose ps
docker-compose logs -f backend-java
docker-compose down
```

## Ports (default local)

| Service | Port |
|---------|------|
| SQL Server | 1433 |
| Java API | 8080 |
| AI service | 8000 |
| Frontend (if exposed) | 5173 |

Adjust mappings in compose if ports conflict.

## Volumes

Map host directories for **persistent** storage: uploads, processed files, FAISS index, logs. See [storage-and-backup.md](storage-and-backup.md).

## Internal networking

Java must reach AI at `AI_SERVICE_BASE_URL` **as seen from the Java container** (often `http://ai-service:8000`). The value in `.env` must match compose service names.

## Health

After startup:

```powershell
.\scripts\smoke\api-smoke.ps1
```

Or manually: `GET /actuator/health`, `GET /api/v1/system/health`, `GET /health` on AI.
