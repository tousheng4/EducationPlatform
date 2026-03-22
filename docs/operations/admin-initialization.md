# Admin Initialization (Phase 6)

This page complements `docs/init/*` and explains the **practical** initialization flow on Windows Server / PowerShell.

## 1. Prerequisites
1. SQL Server instance is reachable.
2. The database user specified in `.env` has rights to create schema and seed demo data.
3. The storage root path is writable by the account running PowerShell.

## 2. create-admin.ps1
`docs/init/create-admin.md` is the authoritative usage doc.

Typical usage (PowerShell):
```powershell
pwsh -ExecutionPolicy Bypass -File .\scripts\init\create-admin.ps1 -AdminUsername "admin" -AdminPassword "Admin@123456"
```

Expected result:
1. An admin user exists with role `SYS_ADMIN` (and any additional roles required by the demo chain).
2. User display name (Chinese) is persisted as NVARCHAR and shows correctly in frontend.

## 3. check-env.ps1
Use `scripts/init/check-env.ps1` before running schema/init scripts:
```powershell
pwsh -ExecutionPolicy Bypass -File .\scripts\init\check-env.ps1
```

It verifies:
1. UTF-8 configuration
2. SQL Server connectivity
3. storage directories existence
4. required Python/Java ports

