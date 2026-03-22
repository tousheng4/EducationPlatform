# API samples (HTTP)

Files under `tests/api/http/` are **manual** request examples (e.g. VS Code **REST Client** extension).

| File | Purpose |
|------|---------|
| `backend-health.http` | Actuator + optional authenticated calls once you paste a JWT |
| `ai-service.http` | AI `/health` and internal RAG routes (requires `X-Internal-Key`) |

**Do not** commit real passwords or API keys. Copy from `.env.example` locally.

For automated checks, prefer **`scripts/smoke/api-smoke.ps1`** after services are up.
