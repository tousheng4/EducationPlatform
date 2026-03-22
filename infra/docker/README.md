# Docker Infrastructure Notes

## Dockerfiles

| Service | Dockerfile Location |
|---------|---------------------|
| Java Backend | `Dockerfile.backend` (project root) |
| Python AI Service | `ai-service/Dockerfile` |
| Frontend | `frontend/Dockerfile` (to be added in Phase 4) |

## Docker Compose

The `docker-compose.yml` at project root orchestrates all services.

### Start all services:
```bash
docker-compose up -d
```

### Rebuild a specific service:
```bash
docker-compose build backend-java
docker-compose up -d backend-java
```

### View logs:
```bash
docker-compose logs -f backend-java
docker-compose logs -f ai-service-python
```

### Stop all:
```bash
docker-compose down
```

### Stop and remove volumes (DESTRUCTIVE — deletes DB data):
```bash
docker-compose down -v
```

## Volume Layout

| Volume | Purpose |
|--------|---------|
| `sqlserver-data` | SQL Server database files |
| `./storage` | Shared file storage (uploads, indexes) |
| `./logs` | Application log files |

## Windows Server Notes

- Ensure Docker Desktop is installed with WSL2 backend or use Docker Engine directly
- Run `scripts/windows/install-prerequisites.ps1` to verify prerequisites
- Use `scripts/windows/deploy-compose.ps1` for automated deployment
- Avoid paths with Chinese characters or spaces for volume mounts
