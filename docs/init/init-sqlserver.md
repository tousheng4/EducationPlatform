# init-sqlserver.sql

**Path:** `scripts/init/init-sqlserver.sql`

## Purpose

Single entry point to:

1. Create database `course_ideology_platform` if missing  
2. Create core tables (users, courses, documents, chat, surveys, audit, …)  
3. Create indexes  

Chinese-capable columns use **`NVARCHAR`**; literals in SQL should use **`N'...'`**.

## Usage (Windows)

```powershell
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "YourStrongPassword" -f 65001 -i scripts\init\init-sqlserver.sql
```

- **`-f 65001`** — UTF-8 code page for `sqlcmd` (reduces mojibake).  
- Adjust `-S`, `-U`, `-P` for your instance.

## Partial scripts

Numbered files under `scripts/init/` (`01_create_schema.sql`, etc.) may be referenced by older docs; **`init-sqlserver.sql`** is the canonical full script for Phase 6.

## Collation

The database is created with a SQL Server default collation; Unicode data still belongs in `NVARCHAR` columns.

## After schema

1. `create-admin.ps1`  
2. Optional: `import-demo-data.ps1`  
