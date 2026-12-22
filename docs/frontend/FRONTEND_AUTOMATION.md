# Frontend automation coverage

This document tracks which parts of the manual frontend checklist have an
automated safety net. It does not replace the manual checklist: real-device
rendering, subjective visual quality, physical screen-reader testing and final
production verification remain manual.

## Current automated suites

| Suite | Command | Coverage |
| --- | --- | --- |
| Unit/component | `npm run test` | Formatting, validation, reusable components, layouts, permissions and frontend utility behavior. |
| Integrated browser | `npm run test:e2e` | Public routes, navigation, search/pagination, reader authentication/profile/recovery forms, staff authentication, responsive overflow, CMS route access and login-background crop/preview controls. |
| Accessibility browser | `npm run test:e2e` | Automated axe checks on the homepage and admin login. |
| Gated audits | `RUN_AUDIT_TESTS=1 npm run test` | Additional source-level identity, content, media, engagement and presentation audits. |

Playwright uses the disposable `jananews_e2e` database by default. Create that
database before running browser tests, or provide another dedicated database
with `E2E_DB_DATABASE`. Do not point it at the manual test database because the
Playwright web server intentionally runs `migrate:fresh` and reseeds it.

## Coverage policy

- Automate deterministic behavior whenever it can be asserted reliably.
- Keep visual judgment and real-device/browser-matrix checks manual.
- Keep destructive, external-service and production-only checks manual unless a
  dedicated isolated fixture exists.
- Every manual checklist section should eventually link to either an automated
  test file or an explicit reason it remains manual-only.

## Implemented integrated coverage

`tests/e2e/frontend-coverage.spec.ts` currently covers:

- Public route smoke loading.
- Article navigation and browser Back.
- Search suggestions, result query retention and no-results state.
- Reader login validation, wrong-password handling, session persistence, logout
  protection, profile/password validation and registration/recovery required
  fields.
- Staff login protection and invalid-credential feedback.
- Authenticated CMS route matrix and login-background settings controls,
  including zoom controls, live preview image presence and removal of the
  obsolete reset-position control.
- Runtime page errors and failed non-asset requests.
- Horizontal overflow at phone, tablet, laptop and desktop widths.

## Coverage that remains manual or needs isolated fixtures

- Real-device/browser and screen-reader checks, browser zoom visual checks,
  motion preferences and subjective visual quality.
- Reader bookmark mutation and email verification/reset completion, because
  these require controlled accounts and/or an email inbox.
- Full staff permission matrix, inactive-user behavior and destructive CMS
  CRUD, because these need dedicated role fixtures and mutation isolation.
- Media uploads, resumable uploads, galleries, external videos, curation,
  comments, newsletter, analytics, advertising, notifications and audit-log
  mutations, because they need isolated storage, queue/scheduler and external
  service fixtures.
- Network failure/recovery, performance budgets and production CSP assertions;
  these should be added as separate controlled test jobs rather than run
  against the manual database.
