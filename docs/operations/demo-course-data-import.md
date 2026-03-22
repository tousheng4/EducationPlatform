# Demo Course Data Import (Phase 6)

This page explains how to import **demo course + demo users** and the required **sample resources/surveys** so the platform is demo-ready.

## What scripts/SQL are used
1. `scripts/init/init-sqlserver.sql`  
   - Creates schema (tables, constraints) for SQL Server.
2. `scripts/init/import-demo-data.ps1`  
   - Executes SQL seed scripts (demo users + demo course structure).
3. Additional sample data files (uploaded/processed through the UI/API)
   - Put Chinese `.txt` document samples into `sample_data/documents/*`
   - Upload them via `/api/v1/documents/upload`
   - Approve + trigger AI processing for demo.

## Expected demo assets
1. Demo course: `SE101` (and its sections/class groups)
2. Demo users: admin, teacher_demo, student_demo
3. Demo resource: at least one approved + SUCCESS processed document (for chat citations)
4. Demo survey (published anonymous): used for anonymous submit + stats masking regression

## Windows PowerShell usage
```powershell
pwsh -ExecutionPolicy Bypass -File .\scripts\init\import-demo-data.ps1
```

## Post-import verification
After importing demo data, run:
1. Backend health check: see `docs/deployment/health-and-troubleshooting.md`
2. Sample upload + processing smoke script: see `scripts/smoke/*`

