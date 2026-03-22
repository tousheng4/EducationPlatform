# import-demo-data.ps1

**Path:** `scripts/init/import-demo-data.ps1`

## Purpose

Runs all `*.sql` files under **`sample_data/sql/`** in name order via `sqlcmd` with UTF-8 (`-f 65001`). Used for **demo courses, users, and seed content** after admin creation.

## Prerequisites

1. `init-sqlserver.sql` applied.  
2. `create-admin.ps1` executed (order recommended).  
3. `.env` contains SQL Server connection variables (`SQLSERVER_*`).

## Usage

```powershell
chcp 65001
cd <repo-root>
.\scripts\init\import-demo-data.ps1
```

## Demo accounts (typical)

See SQL files under `sample_data/sql/` for exact passwords. README lists:

- `teacher_demo` / `Teacher@123456`  
- `student_demo` / `Student@123456`  
- Course **SE101** (中文名称见种子脚本)

## Empty folder

If `sample_data/sql/` has no `.sql` files, the script exits `0` with a warning.

## See also

- [../sample-data/overview.md](../sample-data/overview.md)  
- [../sample-data/chinese-encoding.md](../sample-data/chinese-encoding.md)  
