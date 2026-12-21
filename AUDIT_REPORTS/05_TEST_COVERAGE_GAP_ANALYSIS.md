# Test Coverage Gap Analysis

## Execution summary

| Suite                |       Discovered/Executed | Passed |      Failed | Assertions |
| -------------------- | ------------------------: | -----: | ----------: | ---------: |
| Pest PHP             |                       279 |    279 |           0 |      2,684 |
| Frontend Vite/Vitest |                        98 |     98 |           0 |          — |
| Playwright E2E + axe |                         7 |      7 |           0 |          — |
| Composer audit       | 33 advisories, 8 packages |      — | 33 findings |          — |
| npm production audit |                         0 |      0 |           0 |          — |

`phpunit.xml` uses `DB_CONNECTION=mysql` and `DB_DATABASE=jananews_test`. The test run was isolated from the developer database and all tests passed. No migration:fresh or destructive developer-database migration was executed.

## Existing PHP test areas

- Staff and reader authentication
- Password reset and verification
- Admin account and permission enforcement
- Direct article publishing and relationships
- Media uploads/chunks/variants/galleries/external video
- Categories, homepage, breaking news, notice strips
- Comments, newsletter, advertising, analytics
- Settings, audit, public SEO, public site behavior
- Password policy and Bangla formatting

## Existing frontend test areas

- Auth layouts and login behavior
- Chunk 56 login-background focal math and previews
- Public article body
- Public components
- Breaking ticker
- Several utility/component behaviors

## Missing or inadequate coverage

1. Playwright E2E coverage now exists for public pages, admin login, CMS sign-in, responsive layout, and WCAG baseline checks. Expanded Firefox/WebKit, visual snapshots, and every CMS mutation remain future coverage.
2. Limited live MySQL migration rollback/upgrade testing.
3. Queue worker success/failure/retry tests are not evidenced.
4. Scheduler execution and timezone edge cases are not evidenced in a real worker environment.
5. External mail providers, real SMTP delivery, and bounced/failed notification handling are not tested.
6. Real object storage/CDN/S3 behavior and storage failure rollback are not evidenced.
7. Full role-by-role permission matrix is only partially tested; route mutations should be verified against every permission.
8. Concurrent editing, slug races, media deletion races, and upload completion races need database-concurrency tests.
9. Security headers, HTTPS-only cookies, cache headers, X-Inertia behavior, and CDN caches need deployment tests.
10. Accessibility tooling (axe, Lighthouse, keyboard testing) is missing.
11. Real-world performance/load and N+1 query tests are missing.
12. Backup/restore and migration rollback drills are not represented.

## Test quality observations

The suite is substantial and meaningful for core domain logic, authorization, media, settings, and public behavior. It should not be interpreted as production readiness without browser, infrastructure, concurrency, and operations coverage.
