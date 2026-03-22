# Windows Server Deployment

This stack is validated on **Windows Server 2019/2022** with **PowerShell 5.1+** and **UTF-8** as the preferred code page for scripts and `sqlcmd`.

## 1. Prerequisites

| Component | Notes |
|-----------|--------|
| JDK 17 | Set `JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8` (system or service env). |
| SQL Server 2019/2022 | Mixed authentication; SA or dedicated login. |
| Python 3.9+ | Set `PYTHONUTF8=1`, `PYTHONIOENCODING=utf-8`. |
| Node.js 18+ | For building the frontend; production can serve static files from IIS/nginx. |

## 2. Directory layout on server

Use **ASCII-only paths** for JVM and Python working directories (avoid Chinese characters in `FILE_STORAGE_ROOT`).

Suggested:

```
D:\EducationPlatform\
├── storage\uploads
├── storage\processed
├── storage\vector_index
├── logs\
└── .env
```

## 3. Database

1. Run `scripts\init\init-sqlserver.sql` with UTF-8 (`chcp 65001`, `sqlcmd ... -f 65001`). See [../init/init-sqlserver.md](../init/init-sqlserver.md).
2. Run `create-admin.ps1`, then `import-demo-data.ps1` if needed.

## 4. Backend (Java)

Build:

```powershell
cd D:\EducationPlatform
.\mvnw.cmd -q -DskipTests package
```

Run (example — use a service wrapper in production):

```powershell
$env:SPRING_PROFILES_ACTIVE="prod"
java -Dfile.encoding=UTF-8 -jar target\EducationPlatform-0.0.1-SNAPSHOT.jar
```

Ensure `.env` or system environment exposes variables documented in [environment-variables.md](environment-variables.md).

## 5. AI service (Python)

```powershell
cd D:\EducationPlatform\ai-service
.\.venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

Bind `localhost` only if Java calls AI on the same machine; otherwise firewall rules must allow internal subnet traffic only.

## 6. Frontend

```powershell
cd D:\EducationPlatform\frontend
npm ci
npm run build
```

Serve `frontend\dist` with IIS static site or reverse proxy. Set `VITE_API_BASE_URL` at **build time** to the public API URL.

## 7. Smoke verification

From the repo:

```powershell
.\scripts\smoke\api-smoke.ps1 -BackendBase "http://localhost:8080" -AiBase "http://localhost:8000"
```

## 8. Time and locale

Use `TZ` consistent with your organization (e.g. `Asia/Shanghai` in `.env`). SQL Server and JVM should agree on timezone for audit timestamps.
