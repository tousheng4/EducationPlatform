# create-admin.ps1

**Path:** `scripts/init/create-admin.ps1`

## Purpose

Creates the default **`SYS_ADMIN`** user in SQL Server if it does not exist:

- Username: `admin`
- Password: `Admin@123456` (BCrypt hash embedded in script)

**Change the password immediately after first login.**

## Prerequisites

1. Database schema exists (`init-sqlserver.sql` completed).
2. `.env` at repo root with `SQLSERVER_HOST`, `SQLSERVER_PORT` (optional), `SQLSERVER_DB`, `SQLSERVER_USERNAME`, `SQLSERVER_PASSWORD`.

## Usage

```powershell
chcp 65001
cd <repo-root>
.\scripts\init\create-admin.ps1
```

The script writes a temporary UTF-8 SQL file and runs `sqlcmd -f 65001`.

## Unicode

Admin `real_name` is inserted with `N'...'` for `NVARCHAR` compatibility.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `sqlcmd` not found | Install SQL Server Command Line Utilities |
| Login failed for user | Check `SQLSERVER_PASSWORD` in `.env` |
| User already exists | Script skips insert; safe to re-run |
