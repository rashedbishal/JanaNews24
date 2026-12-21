# Testing and CI

**Coverage: workflow/config review plus a safe frontend test run.**

## Test evidence

| Check | Result | Scope |
|---|---|---|
| `npm run test` | **Pass** | 27 files, 98 tests; run during this audit. |
| `npm audit` | **Pass** | 0 advisories reported. |
| `php artisan test` | Not run during audit | Test DB is configured as MySQL `jananews_test`; no test command was run because database writes/reset behavior is prohibited. A preceding task reported 279 passing PHP tests, not re-run here. |
| PHP lint/type checks | Not run during audit | Preceding task reported them passing; not re-run. |
| Browser/E2E | Not run | No deployed/test browser session was exercised. |

## Findings

### QA-01 — CI omits frontend tests and SSR build

`.github/workflows/tests.yml` invokes `composer setup` and `composer ci:check`.
The latter runs `npm run check`, TypeScript checks, and the PHP test script, but
does not run `npm run test` or `npm run build:ssr`. Consequently the local
frontend tests (including the current 98 tests) and SSR compilation are not
gates in this workflow.

### QA-02 — MySQL provisioning is implicit in CI

The workflow has no `services:` declaration or explicit MySQL startup/config
step, while `composer setup` invokes `php artisan migrate --force`. Whether
the selected GitHub-hosted runner image happens to provide a ready MySQL
service is not verified. Make the test database setup explicit and isolated
so the workflow is deterministic.

## Test-environment safety

`phpunit.xml` explicitly sets `DB_CONNECTION=mysql` and `DB_DATABASE=jananews_test`.
No migration or PHP test was run during this audit. Do not infer safety from the
test database name alone; confirm the runtime `.env.testing`/config and
disposable MySQL instance before running tests.

## Recommended CI gate

Keep the existing PHP checks, explicitly provision a disposable MySQL service,
and include frontend unit tests plus `npm run build:ssr`. Run migrations only
against the CI database.
