# Chunk 57G — Cross-Cutting Audit and Final Report

## Scope and method

This report consolidates the audit-only work for chunks 57B–57G. It does not change application behavior. The audit used existing feature tests, gated Pest audit tests, gated frontend source tests, static source scans, MySQL test-database checks, route inventory, translation-key comparison, query logging, `EXPLAIN`, and normal frontend/backend validation commands.

The dedicated test database is `jananews_test` through `phpunit.xml`. The audit gate is `RUN_AUDIT_TESTS=1`. No application code was modified.

## Result counts

| Chunk | PASS | FAIL | NOT VERIFIED | Total |
| --- | ---: | ---: | ---: | ---: |
| 57B | 10 | 5 | 2 | 17 |
| 57C | 8 | 3 | 5 | 16 |
| 57D | 11 | 4 | 5 | 20 |
| 57E | 11 | 3 | 4 | 18 |
| 57F | 8 | 1 | 1 | 10 |
| 57G | 9 | 2 | 0 | 11 |
| **Overall** | **57** | **18** | **17** | **92** |

Findings: 20 total. Per module:

| Module | Findings |
| --- | --- |
| Documentation | F-1 |
| Articles | F-2, F-6 |
| Taxonomy | F-3, F-4, F-5 |
| Media | F-7, F-8, F-9 |
| Site presentation / homepage | F-10, F-11, F-12, F-13, F-14 |
| Engagement / newsletter | F-15, F-16, F-17, F-18 |
| Identity | F-19 |
| Cross-cutting i18n | F-20 |

## Complete operation matrix

| Chunk | Module / operation | Status | Finding |
| --- | --- | --- | --- |
| 57B | Articles — Read / list, filters, pagination | FAIL | F-6 |
| 57B | Articles — Create / post now and scheduled | PASS | — |
| 57B | Articles — Update / live edit and live pivots | PASS | — |
| 57B | Articles — Schedule / publish-now / scheduler | PASS | — |
| 57B | Articles — Archive / repost | PASS | — |
| 57B | Articles — Delete | FAIL | F-2 |
| 57B | Articles — Corrections create/list/public visibility | NOT VERIFIED | — |
| 57B | Articles — Frontend form/index/show/403/unsaved behavior | NOT VERIFIED | F-6 partial |
| 57B | Categories — Read / tree and list | PASS | — |
| 57B | Categories — Create | PASS | — |
| 57B | Categories — Update / system-view kind and route key | FAIL | F-3 |
| 57B | Categories — Delete | FAIL | F-4 |
| 57B | Categories — Reorder | PASS | — |
| 57B | Tags — Create/Update/Delete | FAIL | F-5 |
| 57B | Tags — Search endpoint | PASS | — |
| 57B | Contributors — Create/Update/Read | PASS | — |
| 57B | Contributors — Delete / published protection | PASS | — |
| 57C | Media — Library list/filter/picker | PASS | — |
| 57C | Media — Single-request upload and metadata | PASS | — |
| 57C | Media — Delete protection / completed upload session | FAIL | F-7 |
| 57C | Media — Exhaustive format matrix | NOT VERIFIED | — |
| 57C | Media — WebP conversion and duplicate detection | PASS | — |
| 57C | Media — Variant job | FAIL | F-9 |
| 57C | Media — Chunked upload core / ownership / idempotency / prune | PASS | — |
| 57C | Media — Chunked parallel lost-update / adaptive frontend retry | NOT VERIFIED | — |
| 57C | Media — Chunked CSRF 419 / 413 behavior | NOT VERIFIED | — |
| 57C | Galleries — Create/edit/delete/status/items/reorder | PASS | — |
| 57C | Galleries — Cross-gallery item IDOR | PASS | — |
| 57C | External videos — URL parsing and restore | PASS | — |
| 57C | External videos — Delete used by article | FAIL | F-8 |
| 57C | Editor media — TipTap image/video/related references | NOT VERIFIED | — |
| 57C | Frontend media — Upload math, picker modes and raw-path exposure | PASS | — |
| 57C | Frontend media — Drag/drop, leave-mid-upload, error boundary and broken-image behavior | NOT VERIFIED | — |
| 57D | Homepage — Sections create/reorder | PASS | — |
| 57D | Homepage — Section update/delete permission | NOT VERIFIED | — |
| 57D | Homepage — Category used by a section | FAIL | F-10 |
| 57D | Homepage — Items add/remove/reorder/feature/windows | PASS | — |
| 57D | Homepage — Cache invalidation | FAIL | F-11, F-14 |
| 57D | Homepage — Published-article search | PASS | — |
| 57D | Homepage — Empty homepage/public layouts | NOT VERIFIED | — |
| 57D | Breaking news — Create/update/delete/reorder | NOT VERIFIED | — |
| 57D | Breaking news — Headline validation message | FAIL | F-12 |
| 57D | Breaking news — Public ticker/page/cache | PASS | — |
| 57D | Notice strips — Create/update/toggle/delete/reorder/schema | PASS | — |
| 57D | Notice strips — Exact start/end boundaries and zero-live state | PASS | — |
| 57D | Notice strips — Status precedence for inactive past-end notices | NOT VERIFIED | — |
| 57D | Site settings — Every tab optional-empty save/audit | PASS | — |
| 57D | Site settings — `display.numerals` | FAIL | F-13 |
| 57D | Site settings — `display.day_periods` read-only key | NOT VERIFIED | — |
| 57D | Site settings — Login background resolver and preview | PASS | — |
| 57D | Site settings — Permissions and backup | PASS | — |
| 57D | Frontend presentation — Dhaka-to-UTC datetime conversion | PASS | — |
| 57D | Frontend presentation — Settings dirty/preview/focal UI | PASS | — |
| 57E | Comments — Public submit and validation | FAIL | F-15 |
| 57E | Comments — Moderation list/single/bulk | PASS | — |
| 57E | Comments — Moderator notifications | FAIL | F-16 |
| 57E | Comments — Public approved-only visibility | PASS | — |
| 57E | Newsletter — Subscribe/confirm/unsubscribe tokens | FAIL | F-17, F-18 |
| 57E | Newsletter — Admin list/filter/export | PASS | — |
| 57E | Advertising — CRUD, types, resolver and HTML sandbox | PASS | — |
| 57E | Advertising — Delete campaign/network cascade | PASS | — |
| 57E | Analytics — Beacon, aggregate, prune and report | PASS | — |
| 57E | Dashboard — Permission-aware widget counts | PASS | — |
| 57E | Notifications — List/summary/read/read-all/unknown types | PASS | — |
| 57E | Audit logs — Read/detail/append-only | PASS | — |
| 57E | Reader-side forms — Registration/login/profile/bookmarks/contact/comment | PASS | — |
| 57E | Frontend engagement — Static source checks | PASS | — |
| 57E | Frontend engagement — Full browser interaction and 419/500/offline handling | NOT VERIFIED | — |
| 57E | Comments — Bulk mixed IDs / huge selections | NOT VERIFIED | — |
| 57E | Analytics — Large-data query-count and EXPLAIN | NOT VERIFIED | — |
| 57E | Audit logs — Mutation coverage cross-check for every 57B-57D operation | NOT VERIFIED | — |
| 57F | Admin accounts — List/create/update/delete/reset/activate/deactivate | PASS | — |
| 57F | Admin accounts — Super-admin escalation and permission grants | PASS | — |
| 57F | Own profile/password — Update and mass-assignment protection | PASS | — |
| 57F | Staff login/sessions — Email/phone login, inactive, logout, locale and first Inertia response | PASS | — |
| 57F | Staff sessions — Deactivation removes database sessions | FAIL | F-19 |
| 57F | Permission sweep — Every admin route | PASS | — |
| 57F | Permission dependencies — Every permission prerequisite | PASS | — |
| 57F | Frontend access UX — Resolver, shell, auth props and error fallback | PASS | — |
| 57F | Nested-route IDOR — Galleries, homepage, placements, comments and chunks | PASS | — |
| 57F | Password policy — UI rules vs server rules | NOT VERIFIED | — |
| 57G | I18N — English/Bangla key parity and used/missing keys | PASS | — |
| 57G | I18N — Custom Form Request validation messages | FAIL | F-20 |
| 57G | Frontend health — Normal check/types/test/i18n/build | PASS | — |
| 57G | Backend health — Composer lint/types | PASS | — |
| 57G | Backend health — Full gated Audit suite | FAIL | F-3-F-19 |
| 57G | Performance — 501-row admin/public list counts and EXPLAIN | PASS | — |
| 57G | Data consistency — Removed columns, seed idempotency and schema references | PASS | — |
| 57G | Scheduled tasks/jobs — Registry and queue-job registration | PASS | — |
| 57G | Route/page correspondence — Inertia components and frontend files | PASS | — |
| 57G | Source health — any, ts-ignore, console.log, debug and hard-coded English | PASS | — |
| 57G | Report — Final report and manual script | PASS | — |

## What was not verified and why

The 17 NOT VERIFIED operations were not completed because they require browser interaction, a production-only environment, exhaustive external format/image matrices, or a broader cross-module mutation matrix:

- Article correction HTTP/public visibility, and full article frontend 403/unsaved behavior.
- Exhaustive BMP/AVIF/SVG/animated-GIF/rotated-EXIF media matrix, parallel chunk lost-update, browser retry, live CSRF 419/413 behavior, TipTap public render, and broken-image/browser upload behavior.
- Homepage section full update/delete lifecycle, empty homepage/all layouts, breaking-news full lifecycle, notice status precedence, and `display.day_periods` intent.
- Full engagement browser interaction/offline behavior, mixed/huge comment selections, 500+ analytics query/EXPLAIN, and complete audit-row mutation coverage.
- Production-only password-policy behavior.

## Verified working

- Direct article posting, live editing, scheduling, publishing, archiving/reposting, slug history and live pivots.
- Category create/read/reorder, tag create/update/search and contributor management.
- Media upload validation, WebP conversion/deduplication, metadata, picker, chunk core, gallery lifecycle and external-video parsing.
- Homepage item selection/windows/feature behavior, breaking ticker/cache, notice lifecycle/boundaries and site-settings save/audit.
- Comment moderation, approved-only public visibility, newsletter/admin export, advertising, analytics, dashboard, notifications, audit logs and reader forms.
- Staff login, route permission sweep, permission dependencies, frontend access resolver and nested-route IDOR checks.
- English/Bangla translation parity, normal frontend/backend checks, SSR build, 501-row list query bounds, seeder idempotency, schedule/job registry and route/page correspondence.

## Findings

### Documentation

### F-1 — Stale workflow code remains in progress documentation

- Module / operation: Documentation / Other: implementation drift
- Layer: backend
- What I did: Compared current article routes, state enum, migration and architecture override with workflow/revision text in build-progress documentation.
- Expected: Operational documentation should identify retired revision/review behavior and not present it as current.
- Actual: Build-playbook workflow instructions remain detailed while the authoritative architecture and current-status notes mark them superseded.
- Evidence: `ArticleStatus.php` has only scheduled/published/archived; the workflow-removal migration removes the schema; admin routes expose direct article operations.
- Who/what is affected: Future maintainers and auditors relying on stale documentation.

### Articles

### F-2 — Articles have no CMS delete operation

- Module / operation: Articles / Delete
- Layer: backend
- What I did: Searched the article route group and editorial controllers for a destroy/delete route, action or model method.
- Expected: A supported CMS delete operation should have an authorized route/action and guarded UI.
- Actual: No article destroy route or `DeleteArticle` action exists.
- Evidence: `routes/admin.php` has direct post/update/repost/publish/archive routes only; the gated route/file assertion passed.
- Who/what is affected: Editors needing article deletion; records can only be archived/reposted.

### F-6 — Article index has filters but no sorting control

- Module / operation: Articles / Read
- Layer: frontend
- What I did: Inspected article-index filters and ran the gated frontend source assertion.
- Expected: The article list should expose sorting if sorting is required.
- Actual: The index has scope/status/category/author/date/search filters, but no sort control; backend order is fixed.
- Evidence: Gated frontend source test passed; `ArticleController.php` uses publication/id descending order.
- Who/what is affected: Editors needing a field other than fixed publication/id order.

### Taxonomy

### F-3 — System-view categories can be converted or renamed

- Module / operation: Categories / Update
- Layer: both
- What I did: Created a system-view category and changed kind and route_key in the gated audit test.
- Expected: System views must remain protected generated navigation entries.
- Actual: The update accepted the kind change and removed route_key.
- Evidence: Gated test passed; `CategorySaveRequest.php` protects only changes into system-view state.
- Who/what is affected: Public navigation and generated routes.

### F-4 — Unused system-view categories can be deleted

- Module / operation: Categories / Delete
- Layer: backend
- What I did: Deleted an unused system-view category through the CMS route.
- Expected: System-view categories should be non-deletable.
- Actual: The category was removed successfully.
- Evidence: Gated test passed; `DeleteCategory.php` checks only children and article usage.
- Who/what is affected: Public navigation/menu integrity.

### F-5 — Tag deletion writes no audit row

- Module / operation: Tags / Delete
- Layer: backend
- What I did: Deleted a tag and queried audit_logs for `tag.deleted`.
- Expected: Every CMS mutation should create an audit row.
- Actual: The tag and pivots were deleted, but no audit row existed.
- Evidence: Gated test passed; `DeleteTag.php` contains no `AuditLogger` call.
- Who/what is affected: Audit completeness.

### Media

### F-7 — Completed upload sessions are not protected from media deletion

- Module / operation: Media / Delete
- Layer: backend
- What I did: Created a completed upload session referencing media, then deleted the media.
- Expected: A completed session reference should prevent deletion or be removed transactionally.
- Actual: Media was soft-deleted while the completed session still referenced it.
- Evidence: Gated test failed with missing errors; `DeleteMedia.php` does not query upload sessions.
- Who/what is affected: Upload-status integrity and media-library records.

### F-8 — External videos used by articles can be deleted

- Module / operation: External videos / Delete
- Layer: backend
- What I did: Attached an external video to an article and deleted the video.
- Expected: Article references should protect deletion or be removed transactionally.
- Actual: The video was soft-deleted while the article pivot still referenced it.
- Evidence: Gated test failed with missing errors; `UpdateExternalVideo.php` does not check article usage.
- Who/what is affected: Article video rendering.

### F-9 — Variant job writes a JPEG fallback despite WebP-only requirements

- Module / operation: Media / Variants
- Layer: backend
- What I did: Uploaded an image, ran `GenerateImageVariants`, and inspected variants.
- Expected: The variant job should produce WebP variants only.
- Actual: A `1024_jpeg` variant was created.
- Evidence: Gated test failed because the key existed; `GenerateImageVariants.php` explicitly writes it.
- Who/what is affected: Variant payloads and storage usage.

### Site presentation / homepage

### F-10 — Homepage-used categories can be deleted

- Module / operation: Homepage / Delete category used by section
- Layer: backend
- What I did: Created a category used by a homepage section and deleted it.
- Expected: Deletion should be refused or the section reset/removed transactionally.
- Actual: The category was removed successfully.
- Evidence: Gated test failed with missing errors; `DeleteCategory.php` ignores homepage-section usage.
- Who/what is affected: Category-based homepage sections.

### F-11 — Category deletion leaves the live homepage cache stale

- Module / operation: Homepage / Cache invalidation
- Layer: backend
- What I did: Put a value under `home:v2`, deleted a category, and checked the key.
- Expected: Category mutation should invalidate the live homepage cache key.
- Actual: `home:v2` remained present.
- Evidence: Gated test failed; `HomepageBuilder.php` uses `home:v2`, while `Category.php` forgets `home:v1`.
- Who/what is affected: Public homepage content after category changes.

### F-12 — Breaking-news headline validation message reports the wrong limit

- Module / operation: Breaking news / Validation
- Layer: backend
- What I did: Submitted a 121-character headline override.
- Expected: The message should report the enforced 120-character limit.
- Actual: The message reported 500 characters.
- Evidence: Gated test failed; `SaveBreakingNewsRequest.php` enforces `max:120` but says 500.
- Who/what is affected: CMS editors receiving misleading guidance.

### F-13 — `display.numerals` is editable but never exposed or consumed

- Module / operation: Site settings / Display numerals
- Layer: both
- What I did: Saved `display.numerals = en` and fetched the public homepage.
- Expected: The editable setting should be exposed and affect public formatting.
- Actual: `publicSite.numerals` did not exist and no code reads `display.numerals`.
- Evidence: Gated test failed; settings request and defaults define it, but `PublicSiteSettings.php` does not read it.
- Who/what is affected: Public numeral formatting.

### F-14 — Existing homepage invalidation test checks a stale cache key

- Module / operation: Homepage / Test coverage
- Layer: backend
- What I did: Compared the existing invalidation test key with the builder key.
- Expected: Tests should assert invalidation of the live key.
- Actual: The test checks `home:v1`, while the builder uses `home:v2`.
- Evidence: `HomepageAndBreakingNewsAdminTest.php` uses `home:v1`; `HomepageBuilder.php` uses `home:v2`.
- Who/what is affected: Test confidence for homepage invalidation.

### Engagement / newsletter

### F-15 — Comment validation reports the wrong maximum body length

- Module / operation: Comments / Public submit validation
- Layer: backend
- What I did: Submitted a 1501-character comment.
- Expected: The message should report 1500 characters.
- Actual: The message reported 5000 characters.
- Evidence: Gated test failed; `StoreCommentRequest.php` enforces `max:1500` but says 5000.
- Who/what is affected: Guest and reader commenters.

### F-16 — Comment moderation notifications reach staff without permission

- Module / operation: Comments / Moderator notifications
- Layer: backend
- What I did: Ran the moderator notification action with one permitted and one unprivileged active staff user.
- Expected: Only staff with comment moderation permission should receive notifications.
- Actual: Both received notifications.
- Evidence: Gated test failed; `NotifyCommentModerators.php` uses `activeStaff()` and `NotificationRecipientResolver.php` returns every active staff user.
- Who/what is affected: Unprivileged staff and moderation notification privacy.

### F-17 — Newsletter confirmation tokens never expire

- Module / operation: Newsletter / Confirmation token
- Layer: backend
- What I did: Used a confirmation token whose consent timestamp was one year old.
- Expected: An expired token should be rejected.
- Actual: The old token confirmed the subscriber.
- Evidence: Gated test failed; `NewsletterController.php` queries only the token and the table has no expiry column.
- Who/what is affected: Newsletter subscribers and operators.

### F-18 — Newsletter unsubscribe tokens are reusable

- Module / operation: Newsletter / Unsubscribe token
- Layer: backend
- What I did: Used the same unsubscribe URL twice.
- Expected: A consumed token should be rejected on reuse.
- Actual: Both uses succeeded.
- Evidence: Gated test failed; `NewsletterController.php` does not consume or invalidate the token.
- Who/what is affected: Newsletter unsubscribe state.

### Identity

### F-19 — Deactivating a staff account leaves database session rows

- Module / operation: Identity / Deactivate
- Layer: backend
- What I did: Inserted a staff session row and called `setActive(false)`.
- Expected: Deactivation should remove all staff session rows.
- Actual: The account became inactive but the session row remained.
- Evidence: Gated test failed; `ManageAdminAccounts.php` updates activity/audit but does not delete sessions.
- Who/what is affected: Deactivated staff accounts.

### Cross-cutting i18n

### F-20 — Custom Form Request validation messages are not localized

- Module / operation: Cross-cutting / I18N validation
- Layer: backend
- What I did: Scanned Form Request files for Bengali custom validation text.
- Expected: Validation messages should use the active locale and have English/Bangla variants.
- Actual: 18 Form Request files contain hard-coded Bengali validation text.
- Evidence: Gated static test failed; examples include comment, newsletter, reader, article, category, breaking-news, homepage, notice-strip and settings requests.
- Who/what is affected: English-language staff and public users.

## Manual check script for the owner

1. Sign in as super admin and verify the admin shell, sidebar and permission labels in English and Bangla.
2. Create and edit an article, then verify scheduled/published/archived behavior and public visibility.
3. Attempt article deletion and confirm the current no-delete behavior is intentional.
4. Change a system-view category kind/route_key and delete it; verify F-3/F-4 behavior.
5. Delete a tag and inspect audit logs; verify F-5 behavior.
6. Upload JPG/PNG/GIF/BMP/WebP/AVIF/SVG/PDF and renamed PHP/text payloads; verify file-type and MIME behavior.
7. Start parallel chunk uploads, leave the page mid-upload, trigger 419/413, and verify cleanup/retry behavior.
8. Delete media referenced by completed sessions and external videos referenced by articles; verify F-7/F-8 behavior.
9. Run the variant job and inspect variants; verify F-9 behavior.
10. Create a category-based homepage section, delete the category, and reload the public homepage; verify F-10/F-11.
11. Submit a 121-character breaking-news headline and check the message; verify F-12.
12. Save `display.numerals`, then inspect public props and date/number formatting; verify F-13.
13. Submit a 1501-character comment and inspect the validation message; verify F-15.
14. Run comment moderator notifications with an unprivileged active staff account; verify F-16.
15. Use a one-year-old newsletter confirmation token and reuse an unsubscribe token; verify F-17/F-18.
16. Deactivate staff, then test the old database session; verify F-19.
17. Switch locale and submit public/admin forms; verify hard-coded validation messages from F-20.
18. Test deep links to forbidden pages, 403 fallback, mobile widths, dark mode and keyboard focal-pin controls.

## Exact commands to rerun audit checks

```bash
# Normal frontend checks
npm run check
npm run types:check
npm run test
npm run i18n:check
npm run build:ssr

# Normal backend checks
composer lint
composer types:check
php artisan test

# Complete gated PHP Audit suite
RUN_AUDIT_TESTS=1 php artisan test tests/Audit

# Individual gated PHP audit files
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/ContentCrudAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/MediaCrudAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/SitePresentationCrudAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/EngagementBusinessCrudAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/IdentityAccessCrudAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/CrossCuttingAuditTest.php
RUN_AUDIT_TESTS=1 php artisan test tests/Audit/AuditGateTest.php

# Gated frontend audit files
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/content-crud.test.tsx
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/media-crud.test.ts
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/site-presentation.test.ts
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/engagement-business.test.ts
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/identity-access.test.ts
RUN_AUDIT_TESTS=1 npm run test -- resources/js/__audit__/audit-gate.test.ts
```

## Audit test files in the current project

- `tests/Audit/ContentCrudAuditTest.php`
- `tests/Audit/MediaCrudAuditTest.php`
- `tests/Audit/SitePresentationCrudAuditTest.php`
- `tests/Audit/EngagementBusinessCrudAuditTest.php`
- `tests/Audit/IdentityAccessCrudAuditTest.php`
- `tests/Audit/CrossCuttingAuditTest.php`
- `tests/Audit/AuditGateTest.php`
- `resources/js/__audit__/content-crud.test.tsx`
- `resources/js/__audit__/media-crud.test.ts`
- `resources/js/__audit__/site-presentation.test.ts`
- `resources/js/__audit__/engagement-business.test.ts`
- `resources/js/__audit__/identity-access.test.ts`
- `resources/js/__audit__/audit-gate.test.ts`

## Report files

- [FINDINGS.md](./FINDINGS.md)
- [MATRIX.md](./MATRIX.md)
- [REPORT.md](./REPORT.md)
