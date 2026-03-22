# Quick Start Guide

> Local bring-up (updated through **Phase 6**).  
> For Windows Server / Docker / env details, see [README.md](README.md) in this folder.  
> Target: Get all three services running locally in under 15 minutes.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| JDK | 17+ | `java -version` |
| Maven | 3.8+ | or use `.\mvnw.cmd` wrapper |
| Python | 3.9+ | `python --version` |
| Node.js | 18+ | `node --version` |
| SQL Server | 2019/2022 | local or Docker |
| Docker Desktop | 4.x | optional, for Compose mode |

---

## Option A — Local Development (Recommended for Development)

### Step 1: Clone and configure

```powershell
git clone <repo-url>
cd EducationPlatform
Copy-Item .env.example .env
# Edit .env with your actual DB credentials and secrets
notepad .env
```

### Step 2: Initialize SQL Server

```powershell
# Run with UTF-8 (code page 65001) to avoid garbled Chinese output
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "YourPassword" -f 65001 -i scripts\init\init-sqlserver.sql
```

Or use the PowerShell helper:

```powershell
.\scripts\init\check-env.ps1
.\scripts\init\create-admin.ps1
```

### Step 3: Create storage directories

```powershell
.\scripts\init\create-storage-dirs.ps1
```

### Step 4: Start the Java backend

```powershell
.\scripts\dev\start-backend.ps1
# Or manually:
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev
```

Backend starts at: `http://localhost:8080`  
Health check: `http://localhost:8080/actuator/health`

### Step 5: Start the Python AI service

```powershell
.\scripts\dev\start-ai-service.ps1
# Or manually:
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

AI service starts at: `http://localhost:8000`  
Health check: `http://localhost:8000/health`

### Step 6: Start the frontend

```powershell
.\scripts\dev\start-frontend.ps1
# Or manually:
cd frontend
npm install
npm run dev
```

Frontend starts at: `http://localhost:5173`

---

## Option B — Docker Compose

```powershell
# Copy and edit env file first
Copy-Item .env.example .env
notepad .env

# Create required directories
.\scripts\init\create-storage-dirs.ps1

# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f backend-java
```

Services:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8080`
- AI Service: `http://localhost:8000`
- SQL Server: `localhost:1433`

---

## Verification Checklist

```powershell
# 1. Backend health
Invoke-RestMethod http://localhost:8080/actuator/health

# 2. Backend custom health
Invoke-RestMethod http://localhost:8080/api/v1/system/health

# 3. AI service health
Invoke-RestMethod http://localhost:8000/health

# 4. Frontend accessible
Start-Process http://localhost:5173
```

---

## Default Admin Account

After running `create-admin.ps1`:

- Username: `admin`
- Password: `Admin@123456`
- Role: `SYS_ADMIN`

**Change the password immediately after first login.**

---

## Common Issues

| Issue | Cause | Fix |
|-------|-------|-----|
| Chinese garbled in SQL | Wrong code page | Use `chcp 65001` before `sqlcmd` |
| `file.encoding` not UTF-8 | JVM default | Set `JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8` in `.env` |
| Port 1433 refused | SQL Server not running | Start SQL Server service or use Docker |
| `mvnw.cmd` not found | Wrong directory | Run from project root |
| Python `ModuleNotFoundError` | venv not activated | Activate venv first |
| CORS error in browser | Backend URL mismatch | Check `VITE_API_BASE_URL` in `.env` |

---

## Environment Variable Reference

See `.env.example` for the complete list. Key variables:

```
SQLSERVER_HOST, SQLSERVER_PORT, SQLSERVER_DB, SQLSERVER_USERNAME, SQLSERVER_PASSWORD
JWT_SECRET
AI_SERVICE_BASE_URL
VITE_API_BASE_URL
```
