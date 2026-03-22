# Sample Data Overview

## Layout

```
sample_data/
├── sql/           ← Executed by import-demo-data.ps1 (ordered *.sql)
├── csv/           ← Import templates (users, courses, etc.)
├── excel/         ← Notes for Excel-based imports
├── documents/     ← Place demo PDF/DOCX for manual upload tests
└── surveys/       ← Example survey JSON for structure reference
```

## Purpose

- **sql/** — Idempotent-friendly seeds (users, courses, class groups, sections).  
- **csv/** — UTF-8 templates; Excel users may need **UTF-8 BOM** (see [chinese-encoding.md](chinese-encoding.md)).  
- **documents/** — Small public-domain or internal-safe files for upload → review → AI pipeline demos.  
- **surveys/** — Reference for question JSON shape; actual storage is relational in SQL Server.

## Import order

1. Schema (`init-sqlserver.sql`)  
2. Admin (`create-admin.ps1`)  
3. Demo SQL (`import-demo-data.ps1`)  

## Demo flow

Use seeded teacher to upload a resource → admin approves → AI processes → student searches/chats. Exact steps depend on UI state and AI connectivity documented in the main README.
