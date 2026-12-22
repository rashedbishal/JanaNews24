# CRUD Audit Fix Status

Updated after sub-chunk **58G**. All changes remain uncommitted at the owner's request.

| Item  | Topic                                                      | Status             | Evidence / Tests                                                                                                                                                                                            | Commit                        |
| ----- | ---------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| F-1   | Stale workflow text in docs                                | **FIXED**          | `BUILD_PLAYBOOK.md` marks retired chunks superseded; `progress.md` separates removed workflow from current features; `ARCHITECTURE.md` and `Antigravity.md` describe current behavior                       | uncommitted per owner request |
| F-2   | Articles have no delete                                    | **FIXED (D1)**     | `ArticleDeleteAndSortTest` covers permission, archived-only soft delete, audit, restore, cache invalidation, 404, sitemap/RSS/search exclusion; `articles.delete` is sensitive and requires `articles.view` | uncommitted per owner request |
| F-3   | System-view categories can be converted                    | **FIXED**          | `CategoryIntegrityTest` (field-lock, metadata edit, create/convert block, update action guard, model guard); inverted `ContentCrudAuditTest`                                                                | uncommitted per owner request |
| F-4   | System-view categories can be deleted                      | **FIXED**          | `CategoryIntegrityTest` (delete refused, reorder nesting refused, model deleting guard, UI props, repair command); `categories-integrity.test.tsx`; inverted `ContentCrudAuditTest`                         | uncommitted per owner request |
| F-5   | Tag deletion not audited                                   | **FIXED**          | `TagAuditTest` covers create/update/delete audit rows and pivots; `SaveTag`/`DeleteTag` write old/new values                                                                                                | uncommitted per owner request |
| F-6   | Article index has no sort control                          | **FIXED**          | Whitelisted sort fields, stable `id DESC` tie-breaker, invalid fallback, 501-row EXPLAIN and complete pagination coverage; `ArticlesIndex` SSR checks sortable accessible headers                           | uncommitted per owner request |
| F-7   | Media delete ignores completed upload sessions             | **FIXED**          | `MediaLibraryTest` detaches completed sessions and status remains safe; inverted `MediaCrudAuditTest`; audit row records detached count                                                                     | uncommitted per owner request |
| F-8   | External video deletable while used by articles            | **FIXED**          | `MediaLibraryTest` and `MediaCrudAuditTest` reject live article usage with count/titles; external-video list disables delete while used                                                                     | uncommitted per owner request |
| F-9   | Variant job writes `1024_jpeg`                             | **FIXED**          | `MediaLibraryTest` verifies WebP-only variants and `media:purge-jpeg-variants`; `MediaImage` ignores legacy JPEG keys                                                                                       | uncommitted per owner request |
| F-10  | Category used by a homepage section can be deleted         | **FIXED**          | `CategoryIntegrityTest` (section-name refusal, `HomepageBuilder` skip + single warning log, admin `source_category_warning` prop); `SitePresentationCrudAuditTest`                                          | uncommitted per owner request |
| F-11  | Category delete leaves `home:v2` cache stale               | **FIXED**          | `HomepageBuilder::CACHE_KEY` & `NavigationBuilder::CACHE_KEY` used across models/listeners/actions; `CategoryIntegrityTest`; `SitePresentationCrudAuditTest`                                                | uncommitted per owner request |
| F-12  | Breaking-news message says 500 (rule is 120)               | **FIXED**          | `I18nValidationTest` verifies the 120-character rule and translated limit from `SaveBreakingNewsRequest::HEADLINE_MAX`                                                                                      | uncommitted per owner request |
| F-13  | `display.numerals` never exposed or used                   | **FIXED**          | Cached public setting, formatter hook, shared fixture and `I18nValidationTest` verify numeral selection and cache invalidation                                                                              | uncommitted per owner request |
| F-14  | Homepage invalidation test checks `home:v1`                | **FIXED**          | `HomepageAndBreakingNewsAdminTest` now uses `HomepageBuilder::CACHE_KEY`                                                                                                                                    | uncommitted per owner request |
| F-15  | Comment message says 5000 (rule is 1500)                   | **FIXED**          | `I18nValidationTest` verifies the 1500-character rule and translated limit from `StoreCommentRequest::BODY_MAX`                                                                                             | uncommitted per owner request |
| F-16  | Comment notifications reach staff without permission       | **FIXED**          | `NotificationRecipientTest` covers permitted, neighboring, none, super-admin, inactive and deleted users                                                                                                    | uncommitted per owner request |
| F-17  | Newsletter confirmation tokens never expire                | **FIXED**          | `NewsletterTokenTest` covers expiry, used/tampered/already-confirmed tokens, renewal, pruning and migration backfill                                                                                        | uncommitted per owner request |
| F-18  | Newsletter unsubscribe tokens reusable                     | **FIXED**          | `NewsletterTokenTest` covers GET-only confirmation, idempotent POST, already-unsubscribed response and token rotation                                                                                       | uncommitted per owner request |
| F-19  | Deactivating staff leaves session rows                     | **FIXED**          | `StaffSessionRevokerTest` covers deactivate/delete/reset, unrelated-session preservation and database driver                                                                                                | uncommitted per owner request |
| F-20  | Form Requests hard-code validation text                    | **FIXED**          | `I18nValidationTest` checks all Form Requests, recursive bilingual PHP key parity, non-empty translations, limits, and locale middleware behavior                                                           | uncommitted per owner request |
| NV-1  | Article correction HTTP and public visibility              | **FIXED**          | `CorrectionFeatureTest` covers create/validation/append-only/audit/CMS list, public-only visibility, Bangla date, RSS/JSON-LD non-leakage, and scheduled/archived rules                                     | uncommitted per owner request |
| NV-8  | Homepage section update/delete lifecycle                   | **FIXED**          | `HomepageAndBreakingNewsAdminTest` covers all editable fields, source/category validation, unique slug, cascade delete, audit/cache invalidation and permissions                                            | uncommitted per owner request |
| NV-9  | Empty homepage and every layout type                       | **FIXED**          | `HomepageAndBreakingNewsTest` plus `homepage-sections.test.tsx` cover empty/max/overflow/duplicate/window/state/image/title cases and all six layouts                                                       | uncommitted per owner request |
| NV-10 | Breaking-news update/delete lifecycle                      | **FIXED**          | `HomepageAndBreakingNewsAdminTest` covers article switching, duplicate prevention, headline limit, time window, archived/deleted behavior, delete/reorder, audit/cache/permission                           | uncommitted per owner request |
| NV-11 | Notice-strip status precedence                             | **FIXED**          | `NoticeStripTest` covers inactive/expired/scheduled/live precedence, exact boundaries, null dates, and live-only scope                                                                                      | uncommitted per owner request |
| NV-12 | Day-period settings are code-configured                    | **FIXED**          | `config/jananews.php` is the sole boundary source; stored setting is removed by migration; PHP/TypeScript formatters use shared public settings                                                             | uncommitted per owner request |
| NV-15 | Analytics query behavior at scale                          | **FIXED**          | `AnalyticsScaleTest` inserts 50,000 rows, measures 8 report queries and 3 aggregate-command statements, and verifies EXPLAIN index use for report, aggregation, and pruning                                 | uncommitted per owner request |
| NV-3  | Exhaustive media format matrix                             | STILL OPEN         | BMP and conditional AVIF/SVG/text checks added; animated GIF, EXIF rotation and PNG-alpha coverage remain                                                                                                   | uncommitted per owner request |
| NV-4  | Parallel chunk lost-update and adaptive retry              | **VERIFIED-OK**    | `ChunkedMediaUploadTest` runs concurrent PHP processes; `chunked-upload.test.ts` verifies 413 halving and resume math                                                                                       | uncommitted per owner request |
| NV-5  | Chunk upload 419 and 413 behavior                          | **VERIFIED-OK**    | `chunked-upload.test.ts` mocks one CSRF refresh/retry and 413 chunk-size halving                                                                                                                            | uncommitted per owner request |
| NV-6  | TipTap image/video/related references                      | **VERIFIED-OK**    | `DirectPostingTest` proves live media/video pivots; existing `ArticleBody` tests prove image/video/related rendering                                                                                        | uncommitted per owner request |
| NV-7  | Frontend media drag/drop, leave, error, broken image       | STILL OPEN         | `MediaImage` legacy JPEG-key test added; drag/drop, beforeunload, error boundary and picker interaction checks remain                                                                                       | uncommitted per owner request |
| NV-14 | Comments bulk with mixed or huge selections                | **FIXED**          | `CommentWorkflowTest` covers missing IDs all-or-nothing, 201/empty/string/invalid input, duplicates, concurrent state changes, and permission 403                                                           | uncommitted per owner request |
| NV-16 | Mutation audit coverage                                    | **VERIFIED-OK**    | `AuditCoverageTest` maps every mutating admin route to `config/audit.php`; `AUDIT_COVERAGE.md` records action/old-new coverage                                                                              | uncommitted per owner request |
| NV-17 | Password policy UI vs server rules                         | **VERIFIED-OK**    | `PasswordPolicyTest` compares description to applied rules and tests breach API failure behavior                                                                                                            | uncommitted per owner request |
| NV-2  | Article form/index/show/403/unsaved behaviour in a browser | PARTIALLY VERIFIED | Playwright covers login shell and 403 persistence, dirty warning, save-clears-warning, invalid public date, sorting, delete/restore and public 404; schedule/repost interactions remain incomplete          | uncommitted per owner request |
| NV-13 | Engagement UI in a browser, 419/500/offline                | **VERIFIED-OK**    | Playwright covers guest comment validation/pending state, newsletter subscribe, 200-selection limit, offline/500 recovery and page integrity                                                                | uncommitted per owner request |

## Migrations for owner to run (58A–58F)

Back up the database first. Run pending migrations in timestamp order; do not run them against a development database without owner approval:

```bash
php artisan migrate --path=database/migrations/2026_12_21_104752_create_pulse_tables.php
php artisan migrate --path=database/migrations/2026_12_22_000001_add_confirmation_expires_at_to_newsletter_subscribers.php
php artisan migrate --path=database/migrations/2026_12_22_000002_remove_day_periods_site_setting.php
php artisan migrate --path=database/migrations/2026_12_22_000003_add_soft_deletes_to_categories.php
php artisan migrate --path=database/migrations/2026_12_22_000004_add_analytics_breakdown_indexes.php
php artisan cache:clear
```

### 58F measurements

On the 50,000-row MySQL test database, the analytics report executed 8 queries and the scheduled `analytics:aggregate` command executed 3 (aggregation read, daily upsert, and raw-view prune). Before the two breakdown indexes, `by_device` and `by_referrer` used full scans; afterward both used covering range indexes. The aggregate and prune plans used the existing `viewed_at` index both before and after. No separate analytics prune command exists; pruning is part of `analytics:aggregate`.

Article-sort EXPLAIN was run for all five sort fields with 501 generated rows. MySQL chose table scans and filesort for this small dataset, so no additional sort indexes were added. Pagination consistency and the fixed `id DESC` tie-breaker are covered by tests.

## Repair / maintenance commands for owner (58A–58B)

Run dry-run first (read-only), then apply only if any system-view categories are missing or corrupted:

```bash
php artisan categories:repair-system-views
# If missing or mismatched system-view categories are reported (backup DB first):
php artisan categories:repair-system-views --apply
php artisan cache:clear
```

## Notification recipient mapping (58C)

| Notification                   | Recipient rule                                                             |
| ------------------------------ | -------------------------------------------------------------------------- |
| `CommentAwaitingModeration`    | Active, non-deleted staff with `comments.moderate`; super admins included. |
| `ScheduledPublishFailed`       | Active, non-deleted staff with `articles.edit`; super admins included.     |
| Reader verification/reset mail | Public reader account flow; no admin permission.                           |
| Newsletter confirmation mail   | Public subscriber flow; no admin permission.                               |

For 58B, inspect existing orphan references and purge legacy JPEG variants only after a backup:

```bash
php artisan media:report-orphans
php artisan media:purge-jpeg-variants
# Only after reviewing the dry-run report:
php artisan media:purge-jpeg-variants --apply
php artisan cache:clear
```

## Final status and owner actions (58G)

- **Fixed:** 28 findings (F-1–F-20, NV-1, NV-8–NV-12, NV-14, NV-15).
- **Verified OK:** 6 items (NV-4–NV-6, NV-16–NV-17).
- **Changed by decision:** 4 resolved items are included in the fixed/verified counts (F-2/D1 article delete; F-18/D8 idempotent unsubscribe; NV-11/D12 status precedence; NV-12/D11 code-configured day periods). D14 chose Playwright; D16 moved deterministic regressions into the default suites.
- **Still open/partial:** NV-2 (broader article browser interactions), NV-3 (animated GIF/EXIF rotation/PNG alpha), and NV-7 (drag/drop, beforeunload, error-boundary and picker browser interactions). All table commit entries are “uncommitted per owner request.”
- **Owner follow-up for every resolved row:** back up first, apply the pending migrations in order, review and run dry-run-first maintenance, then clear caches and restart runtime processes as below. No migration or repair was run against the owner's database.

Run these commands from the deployed application directory, with `DB_DATABASE` set to the intended database and MySQL credentials supplied through the approved secure mechanism. Apply each migration only if it is still pending:

```bash
mysqldump --single-transaction --routines --triggers --databases "$DB_DATABASE" > "jananews24-pre-58A-58F-$(date +%Y%m%d-%H%M%S).sql"

php artisan migrate --path=database/migrations/2026_12_21_104752_create_pulse_tables.php
php artisan migrate --path=database/migrations/2026_12_22_000001_add_confirmation_expires_at_to_newsletter_subscribers.php
php artisan migrate --path=database/migrations/2026_12_22_000002_remove_day_periods_site_setting.php
php artisan migrate --path=database/migrations/2026_12_22_000003_add_soft_deletes_to_categories.php
php artisan migrate --path=database/migrations/2026_12_22_000004_add_analytics_breakdown_indexes.php

php artisan categories:repair-system-views
# Review dry-run output; only if repairs are reported and approved:
php artisan categories:repair-system-views --apply
php artisan media:report-orphans
php artisan media:purge-jpeg-variants
# Review dry-run output and backup; only then apply:
php artisan media:purge-jpeg-variants --apply

php artisan cache:clear
php artisan optimize:clear
npm run build:ssr
php artisan queue:restart
# Restart the deployment's configured Inertia SSR service (service name is deployment-specific).
```

Final validation for this worktree: `composer lint`, `composer types:check`, `php artisan test` (389 tests, 4,549 assertions, 77.1 seconds; one risky test), `RUN_AUDIT_TESTS=1 php artisan test tests/Audit` (3 tests, 51 assertions, 7.4 seconds), `npm run check`, `npm run types:check`, `npm run test` (125 tests), `npm run build:ssr`, and `npm run e2e` (15 tests). See `REPORT.md` for details and the manual smoke list.
