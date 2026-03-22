# check-env.ps1

**Path:** `scripts/init/check-env.ps1`

## Purpose

Validates that required variables are present (from `.env` loaded into the process, or already set in the environment) **before** starting Java, Python, or the frontend build.

## Usage

```powershell
cd <repo-root>
.\scripts\init\check-env.ps1

# Also require LLM_API_KEY (production chat):
.\scripts\init\check-env.ps1 -StrictLlm
```

## Variables checked (non-strict)

Aligned with `.env.example`:

- `SQLSERVER_HOST`, `SQLSERVER_DB`, `SQLSERVER_USERNAME`, `SQLSERVER_PASSWORD`
- `JWT_SECRET`
- `FILE_STORAGE_ROOT`
- `AI_SERVICE_BASE_URL`, `AI_INTERNAL_KEY`
- `VITE_API_BASE_URL`

## Exit codes

- `0` — all required variables set  
- `1` — one or more missing  

## Encoding

Save `.env` as **UTF-8**. On Windows PowerShell 5.1, use `Get-Content -Encoding UTF8` when editing scripts that parse `.env` (the script uses UTF-8 for reads).
