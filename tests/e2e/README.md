# End-to-End (E2E) Tests

This folder is reserved for **browser-level** or **full-stack** E2E automation (e.g. Playwright, Cypress).

## Current status (Phase 6)

No mandatory E2E runner is checked in. Recommended manual E2E checklist:

1. Login as admin → review queue visible  
2. Login as teacher → upload resource → status pending  
3. Login as admin → approve → wait for AI processing → student can open resource / chat  
4. Anonymous survey submit → teacher statistics **without** per-user identity in aggregates  
5. Teacher not assigned to class → create chat session with that `classGroupId` → **40301**  

## Suggested future layout

```
tests/e2e/
├── playwright.config.ts
├── specs/
│   ├── login.spec.ts
│   └── smoke.spec.ts
└── README.md
```

## Smoke alternative

Use **`scripts/smoke/api-smoke.ps1`** for HTTP-level checks without a browser.
