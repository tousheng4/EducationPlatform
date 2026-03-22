# Initialization scripts

All scripts live under **`scripts/init/`** and are documented here.

| Guide | Script |
|-------|--------|
| [check-env.md](check-env.md) | `check-env.ps1` |
| [init-sqlserver.md](init-sqlserver.md) | `init-sqlserver.sql` (+ numbered SQL helpers if present) |
| [create-admin.md](create-admin.md) | `create-admin.ps1` |
| [import-demo-data.md](import-demo-data.md) | `import-demo-data.ps1` |

**Order of operations**

1. Copy `.env.example` → `.env`, run `check-env.ps1`  
2. `init-sqlserver.sql` via `sqlcmd` (UTF-8 code page)  
3. `create-admin.ps1`  
4. `import-demo-data.ps1` (optional)  
5. `create-storage-dirs.ps1` if not already done  

**Encoding:** use `chcp 65001` and `sqlcmd -f 65001` on Windows when running SQL that contains Chinese literals.
