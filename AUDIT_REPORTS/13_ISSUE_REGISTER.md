# Issue Register and Priorities

This register is evidence-based and intentionally distinguishes confirmed
repository facts from conditional deployment risks. It is not a statement that
the audit is complete.

## Priorities

| ID | Priority | Status | Finding | Action |
|---|---|---|---|---|
| DEP-01 | P1 | Confirmed advisories; exploitability unverified | 33 Composer advisories (13 high, 16 medium, 4 low) in eight locked packages. | Triage affected ranges and prepare a reviewed lockfile remediation; rerun all checks. |
| SEC-01 | P1 conditional | File confirmed; data sensitivity unknown | Tracked 2.5 MB root SQL backup. | Have an authorized owner inspect it in a safe environment; if sensitive, remove from distribution and rotate exposed credentials. |
| SEC-02 | P2 conditional | Source confirmed; production exposure unverified | Fixed demo admin credential in local-only guarded seeder. | Preserve guard; verify production environment and seeding policies. |
| SEC-03 | P2 conditional | Not found in inspected app source; edge unknown | CSP/HSTS and related security headers not established. | Verify deployed edge responses and configure appropriate headers. |
| SEC-04 | P2 conditional | Config confirmed; production env unknown | Secure session cookie flag has no explicit secure default. | Verify `SESSION_SECURE_COOKIE=true` and HTTPS/proxy handling in production. |
| QA-01 | P2 | Confirmed | CI omits `npm run test` and `npm run build:ssr`. | Add frontend tests and SSR build to CI. |
| QA-02 | P2 conditional | Workflow confirmed; runner behavior unknown | CI does not explicitly provision/start MySQL before setup migration. | Declare an isolated MySQL service and test database explicitly. |
| DOC-01 | P3 | Confirmed | README/build-playbook use permission naming that differs from live routes/catalogue. | Update docs to current grants. |
| DOC-02 | P3 | Confirmed | Copilot instructions point to architecture docs at stale root paths. | Correct links to `docs/backend/`. |

## Counts

- Dependency advisory records: **33** (registry classifications: 13 high,
  16 medium, 4 low).
- Additional tracked findings: **8** (one conditional P1, five P2 findings —
  three conditional — and two P3 documentation issues).
- No critical vulnerability was established in this source-only review.
- Conditional risks are not proof of an exposed production system.

## Deliberately excluded from defect count

The frontend reference explicitly records the lack of a moving-content pause
button as an owner design decision; source says hover/focus and reduced-motion
handling are present. This audit records the deviation for accessibility
review, but does not count it as an unapproved defect.
