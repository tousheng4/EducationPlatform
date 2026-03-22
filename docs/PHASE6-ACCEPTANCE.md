# Phase 6 — Final acceptance checklist

Use this list to confirm “testable, deployable, demo-ready” closure.

## Tests

- [ ] **Java:** `.\mvnw.cmd test` completes (UTF-8 JVM via Surefire; default `test` profile uses H2)
- [ ] **Python:** `cd ai-service && pip install -r requirements.txt && pytest tests/ -v`
- [ ] **Frontend:** `cd frontend && npm install && npm run test`

## Scripts

- [ ] `.\scripts\init\check-env.ps1` exits 0 with a filled `.env`
- [ ] `sqlcmd` + `scripts\init\init-sqlserver.sql` succeeds with `-f 65001`
- [ ] `.\scripts\init\create-admin.ps1` creates `admin` (or reports already exists)
- [ ] `.\scripts\init\import-demo-data.ps1` runs `sample_data\sql\*.sql` without fatal errors
- [ ] With services up: `.\scripts\smoke\api-smoke.ps1` passes

## Documentation

- [ ] Root **README.md** describes start, test commands, and links to `docs/deployment/`, `docs/init/`, `docs/sample-data/`
- [ ] New developer can follow README alone for first successful local run

## Functional / encoding (manual)

- [ ] Chinese **course/resource/survey** text displays correctly in UI
- [ ] Chat **SUCCESS** shows citations; **NO_EVIDENCE** / **OUT_OF_SCOPE** / **FAILED** are distinguishable in UI
- [ ] **Teacher** not assigned to class cannot open chat session for that `classGroupId` (**40301**)
- [ ] Survey statistics JSON does not expose **submitter identity** in aggregate API (see `SurveyServiceTest`)

## Failure semantics

- [ ] Invalid login returns structured **error code** in JSON (not only HTTP status)
- [ ] AI unreachable → chat **FAILED** / documented error path with logs

---

If any item fails, see `docs/deployment/health-and-troubleshooting.md` and encoding guide under `docs/coding-guidelines/encoding-and-i18n.md`.
