# JanaNews — CRUD audit fix plan for Antigravity Code (Chunk 58)

Source: docs/crud-audit/FINDINGS.md, MATRIX.md and REPORT.md (Chunk 57 audit: 20 findings F-1..F-20 and 17 NOT VERIFIED items).
Put this file at docs/crud-audit/FIX_PLAN.md and the project memory file at the repository root as Antigravity.md.

## How to run this plan

1. `git checkout -b fix/crud-audit-findings`, commit everything first.
2. Start Antigravity Code in the repository root. Run the ORIENTATION prompt (58-0). It changes nothing.
3. Then run 58A, 58B, 58C, 58D, 58E, 58F, 58G, each in a NEW Antigravity Code session. Paste only: "Read Antigravity.md, then docs/crud-audit/FIX_PLAN.md:
   the DECISIONS table, the SHARED RULES and the section for 58X. Execute only 58X." Commit after each sub-chunk and wait for your review.
4. Each sub-chunk updates docs/crud-audit/FIX_STATUS.md (finding -> status -> evidence). Nothing is "done" without a passing test.

## Coverage map (every finding and every not-verified item has a home)

| Item  | Topic                                                                       | Sub-chunk |
| ----- | --------------------------------------------------------------------------- | --------- |
| F-1   | Stale workflow text in docs                                                 | 58G       |
| F-2   | Articles have no delete                                                     | 58F       |
| F-3   | System-view categories can be converted                                     | 58A       |
| F-4   | System-view categories can be deleted                                       | 58A       |
| F-5   | Tag deletion not audited                                                    | 58C       |
| F-6   | Article index has no sort control                                           | 58F       |
| F-7   | Media delete ignores completed upload sessions                              | 58B       |
| F-8   | External video deletable while used by articles                             | 58B       |
| F-9   | Variant job writes 1024_jpeg                                                | 58B       |
| F-10  | Category used by a homepage section can be deleted                          | 58A       |
| F-11  | Category delete leaves home:v2 cache stale                                  | 58A       |
| F-12  | Breaking-news message says 500 (rule is 120)                                | 58E       |
| F-13  | display.numerals never exposed or used                                      | 58E       |
| F-14  | Homepage invalidation test checks home:v1                                   | 58A       |
| F-15  | Comment message says 5000 (rule is 1500)                                    | 58E       |
| F-16  | Comment notifications reach staff without permission                        | 58C       |
| F-17  | Newsletter confirmation tokens never expire                                 | 58D       |
| F-18  | Newsletter unsubscribe tokens reusable                                      | 58D       |
| F-19  | Deactivating staff leaves session rows                                      | 58C       |
| F-20  | 18 Form Requests hard-code Bangla messages                                  | 58E       |
| NV-1  | Article corrections HTTP + public visibility                                | 58F       |
| NV-2  | Article form/index/show/403/unsaved behaviour in a browser                  | 58G       |
| NV-3  | Exhaustive media format matrix (BMP, AVIF, SVG, animated GIF, rotated EXIF) | 58B       |
| NV-4  | Parallel chunk lost-update and adaptive retry                               | 58B       |
| NV-5  | Chunk upload 419 and 413 behaviour                                          | 58B       |
| NV-6  | TipTap image/video/related references and public render                     | 58B       |
| NV-7  | Drag-drop, leave-mid-upload, error boundary, broken images                  | 58B       |
| NV-8  | Homepage section update/delete lifecycle and permission                     | 58F       |
| NV-9  | Empty homepage and every layout type                                        | 58F       |
| NV-10 | Breaking news update/delete lifecycle                                       | 58F       |
| NV-11 | Notice strip status precedence for inactive past-end notices                | 58F       |
| NV-12 | display.day_periods read-only setting intent                                | 58E       |
| NV-13 | Engagement UI in a browser, 419/500/offline                                 | 58G       |
| NV-14 | Comments bulk with mixed or huge selections                                 | 58D       |
| NV-15 | Analytics large-data query count and EXPLAIN                                | 58F       |
| NV-16 | Audit rows for every mutation of 57B-57D                                    | 58C       |
| NV-17 | Password policy rules shown vs enforced                                     | 58C       |

Test inversion note (important): in the audit suite the tests for F-2, F-3, F-4, F-5 and F-6 currently PASS because they assert the buggy behaviour
(for example "allows deletion of an unused system-view category"). After the fix they will fail. Rewrite them to assert the CORRECT behaviour; do not
delete them. The 13 tests that currently FAIL (F-7, F-8, F-9, F-10, F-11, F-12, F-13, F-15, F-16, F-17, F-18, F-19, F-20) already assert the correct
behaviour and must turn green because of the fix, not because of a weaker assertion.

## DECISIONS (the owner edits the default in the right column if he disagrees, before running the plan)

| #   | Question                                                                                                              | Default used in the prompts                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Articles have no delete (F-2). Add one?                                                                               | YES: soft delete, only for ARCHIVED articles, new permission `articles.delete` (requires articles.view, marked sensitive), a "Deleted" filter tab with restore-to-archived. Deleted articles are never public (404). |
| D2  | Article list sorting (F-6)                                                                                            | YES: whitelisted sort by public date (default, desc), go-live time, last updated, created, title; direction asc/desc; id desc tie-breaker; kept in the URL.                                                          |
| D3  | JPEG variant (F-9)                                                                                                    | Stop generating `1024_jpeg`; add a dry-run-first command to delete existing `*_jpeg` variant files and keys.                                                                                                         |
| D4  | External video used by articles (F-8)                                                                                 | BLOCK deletion with a translated message and usage count.                                                                                                                                                            |
| D5  | Category used by a homepage section (F-10)                                                                            | BLOCK deletion and name the sections; also make HomepageBuilder skip a broken category section safely.                                                                                                               |
| D6  | Completed upload sessions when media is deleted (F-7)                                                                 | DETACH: set media_id to null on those sessions inside the delete transaction; do not block.                                                                                                                          |
| D7  | Newsletter confirmation lifetime (F-17)                                                                               | 7 days (config), expired/used/invalid links show one generic friendly page with HTTP 404; resubscribe issues a new token.                                                                                            |
| D8  | Unsubscribe link reuse (F-18)                                                                                         | A = idempotent: GET shows a confirmation page, POST unsubscribes, a repeat shows "already unsubscribed" (no second state change), the token is rotated on resubscribe. (B = strict single-use 404: see 58D.)         |
| D9  | Comment moderation recipients (F-16)                                                                                  | Users for whom hasPermission('comments.moderate') is true (super admins included), active and not soft-deleted. Same permission-based rule for every other notification (mapping in 58C).                            |
| D10 | display.numerals (F-13)                                                                                               | IMPLEMENT: 'bn' (default) or 'en' digits for public human-readable dates/numbers; ISO/machine values always ASCII.                                                                                                   |
| D11 | display.day_periods (NV-12)                                                                                           | NOT editable: move to config/jananews.php, remove the DB setting row and seed.                                                                                                                                       |
| D12 | Notice strip status precedence (NV-11)                                                                                | inactive (is_active false) > expired (ends_at <= now) > scheduled (starts_at > now) > live.                                                                                                                          |
| D13 | Validation message language (F-20)                                                                                    | Public requests use Bangla; admin requests follow the admin language (en/bn); all text lives in lang files, both languages.                                                                                          |
| D14 | Browser end-to-end testing (NV-2, NV-7, NV-13)                                                                        | Allowed to add Playwright as a DEV dependency and run it against a throwaway database. If the owner says no: write the manual script only.                                                                           |
| D15 | Include the earlier AUDIT_REPORTS issues (composer advisories, SQL backup in repo, CI gaps, docs links) in this round | NO, separate round.                                                                                                                                                                                                  |
| D16 | After fixing, keep the audit tests                                                                                    | YES: move deterministic ones into the normal suite (ungated), keep exploratory ones gated.                                                                                                                           |
| D17 | Repair existing bad data in the dev DB                                                                                | Provide dry-run repair/report commands; the owner runs them.                                                                                                                                                         |

## SHARED RULES (every sub-chunk obeys these)

1. Follow Antigravity.md hard safety rules: never touch JANANEWS24 with migrate/seed/write commands, no new packages, tests only on jananews_test (check phpunit.xml first).
2. Work in this order for each item: failing test -> fix -> checks. Convert the matching gated audit test (tests/Audit/_, resources/js/**audit**/_) to assert the
   correct behaviour. Run the single test, then the whole related file, then the normal suites.
3. Migrations: create them with a timestamp later than all existing; make them idempotent where they touch data (Schema::hasColumn guards, DB::table only);
   never run them on the dev database; write the exact commands for the owner into docs/crud-audit/FIX_STATUS.md.
4. Validation/notification/flash text: lang files in BOTH languages and both i18n dictionaries; numbers in messages come from the same constant as the rule.
5. Every new or changed admin mutation writes an audit row (AuditLogger) with actor and old/new values, inside the same transaction.
6. Any cache key is defined once as a constant and every writer/invalidator uses it.
7. Run at the end of the sub-chunk: composer lint, composer types:check, php artisan test, RUN_AUDIT_TESTS=1 php artisan test tests/Audit (report which audit tests
   still fail and why), npm run check, npm run types:check, npm run test, npm run i18n:check, npm run build:ssr.
8. Update docs/crud-audit/FIX_STATUS.md: one row per finding/NV item: FIXED / VERIFIED-OK / CHANGED-BY-DECISION / STILL OPEN, with the test names and the commit.
9. If a decision above turns out to be impossible or risky once you read the code, stop and ask; do not pick another behaviour silently.
10. Final reply of each sub-chunk: files changed, tests added, commands the owner must run on his database (backup first, then `php artisan migrate --path=...` for
    each new migration, then cache clear), anything you could not verify.

---

## 58-0 ORIENTATION PROMPT (read-only; paste first)

```
Read Antigravity.md. Then read docs/backend/ARCHITECTURE.md (note which parts are marked superseded), docs/backend/progress.md, and the three audit files
docs/crud-audit/FINDINGS.md, MATRIX.md and REPORT.md completely. Then read docs/crud-audit/FIX_PLAN.md (coverage map, DECISIONS, SHARED RULES).
Change NOTHING. Reply with:
1. In your own words, the current architecture in 12 lines (statuses and dates, access model, media, settings, i18n).
2. A table of the 20 findings: id, one-line problem, the exact files you would touch (open each file named in the findings and confirm it exists and that the
   cited line ranges still match; report any finding whose cited code has already changed), and your agreement or disagreement with the default decision.
3. For each of the 17 NOT VERIFIED items: how you would verify it and what could fail.
4. Anything in the plan that conflicts with the code you see, anything missing from the plan, and any question you need answered before starting 58A.
5. The list of existing tests (by file) that will be affected by the fixes.
```

---

## 58A — Taxonomy and homepage integrity (F-3, F-4, F-10, F-11, F-14)

```
Execute ONLY sub-chunk 58A of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: app/Domains/Taxonomy/Http/Requests/Admin/CategorySaveRequest.php, app/Domains/Taxonomy/Actions/DeleteCategory.php (and the save/update/
reorder actions), app/Domains/Taxonomy/Http/Controllers/Admin/CategoryController.php (can_delete props), app/Domains/Taxonomy/Models/Category.php (cache flushing near
the end), app/Domains/Homepage/Services/HomepageBuilder.php, the homepage_sections migration (source_category_id uses nullOnDelete), the category seeder,
resources/js/pages/admin/categories/*, tests/Audit/ContentCrudAuditTest.php, tests/Audit/SitePresentationCrudAuditTest.php, tests/Feature/HomepageAndBreakingNewsAdminTest.php.

GOAL: system-view categories (kind = system_view with route_key: home, latest, breaking, photos, videos) are protected generated navigation entries; categories
used by homepage sections cannot silently disappear; the homepage cache is invalidated through its real key.

1. SYSTEM VIEW PROTECTION (F-3, F-4) — enforce in THREE layers (request, action, model), never only in the UI:
   a. CategorySaveRequest (update): when the existing category is a system view, `kind`, `route_key`, `parent_id` and `slug` must be unchanged. A changed value is a
      translated validation error on that field (not silently ignored). Allowed edits: name, English name, description, image, show_in_menu, display_order, is_active.
      Creating a new system view or turning an editorial category INTO a system view stays impossible (keep the existing rule). A system view cannot get children and
      cannot be assigned to articles (verify both, add tests).
   b. The update Action re-checks the same rule inside the transaction after locking the row (so a bug in the request cannot bypass it).
   c. Category model: a `saving` guard that throws a domain exception when a system view's kind/route_key/parent_id is dirty (allowed for seeders/repair command through an
      explicit static method or a scoped `withoutSystemGuard()` used only by the repair command).
   d. Reorder endpoint: system views may be reordered among top-level items but never nested under another category, and no category may be nested under a system view.
   e. DeleteCategory: refuse system views FIRST, inside the transaction after lockForUpdate, with a translated message (lang files, both languages), before the children/
      article checks. CategoryController sends `can_delete = false` and `is_system = true` for system views; the admin pages (resources/js/pages/admin/categories/*) show a
      read-only "System" badge, hide or disable Delete with a tooltip explaining why, and disable the kind/route_key/parent/slug inputs. Add i18n keys to en.ts and bn.ts.
   f. Check every other deletion or mutation path (bulk actions, tinker helpers, seeders that reset categories) cannot remove or convert system views.
2. HOMEPAGE-USED CATEGORIES (F-10): DeleteCategory also refuses a category referenced by homepage_sections.source_category_id (any section, active or not). The message
   names the sections (translated, max 3 names + "and N more"). Deactivating a category used by a section is allowed but the section must keep working:
   HomepageBuilder must treat a category section whose category is missing, inactive or soft-deleted as "skip this section safely" (no exception, log at warning once per request),
   in the admin homepage screen show a visible warning badge on such a section ("source category missing or inactive").
3. CACHE (F-11, F-14): define `HomepageBuilder::CACHE_KEY = 'home:v2'` (or reuse the existing constant if one exists) and use it everywhere: builder, Category flush logic
   (Category.php currently forgets only 'home:v1'), homepage section/item actions, article publish/archive/edit listeners, breaking-news actions. grep the whole repo for the strings
   'home:v1', 'home:v2', 'nav:main' and other literal cache keys and replace literals with constants (one place per key). Category create/update/delete/reorder/is_active changes must
   invalidate the homepage and navigation caches. Remove the dead 'home:v1' forget. Fix tests/Feature/HomepageAndBreakingNewsAdminTest.php to use the constant (F-14).
4. TESTS (convert the gated audit tests to correct-behaviour regression tests and move the deterministic ones into tests/Feature/CategoryIntegrityTest.php, ungated):
   system view update of kind/route_key/parent/slug rejected (each separately) and the DB row unchanged; allowed fields still editable; delete refused even when unused;
   reorder cannot nest; unused editorial category still deletable; category with children or articles still refused; category used by a homepage section refused with the
   section names in the message; HomepageBuilder skips a broken category section; deleting/updating a category removes the REAL homepage cache key; the model guard throws.
   Frontend test: system badge shown, delete hidden, protected inputs disabled.
5. DATA REPAIR (do not run it on the dev DB): artisan `categories:repair-system-views {--dry-run} {--apply}` (dry-run is the default). It reports and (with --apply) restores
   any of the five system views that are missing (recreate with the same name/route_key/order as CategorySeeder; if Category uses SoftDeletes, restore instead of recreate) or have
   the wrong kind/route_key. Extract the system-view definitions into one shared class used by both the seeder and the command. Also report homepage_sections with
   source_type = category and a null/missing source_category_id. Test the command on the test DB. Tell the owner the exact commands, with a note to run the dry run first.
```

---

## 58B — Media and video integrity, plus media verification (F-7, F-8, F-9, NV-3, NV-4, NV-5, NV-6, NV-7)

```
Execute ONLY sub-chunk 58B of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: app/Domains/Media/Actions/DeleteMedia.php, UpdateExternalVideo.php (the delete path near lines 69-91), app/Domains/Media/Jobs/GenerateImageVariants.php
(lines ~105-115 write '1024_jpeg'), the StoreUploadedMedia pipeline, the chunk upload actions/controllers and media_upload_sessions migration, Media model (url, urlForPath,
variantUrls), SaveArticleData / TipTapReferences (how article_media is written from the body), resources/js/lib/chunked-upload.ts, use-media-upload.ts, upload-rules.ts,
components/public/media-image.tsx, components/public/article-body.tsx, components/editor/*, tests/Audit/MediaCrudAuditTest.php, resources/js/__audit__/media-crud.test.ts,
tests/Feature/MediaLibraryTest.php, tests/Feature/ChunkedMediaUploadTest.php.

PART 1 — F-7 completed upload sessions (decision D6 = detach)
DeleteMedia: inside the delete transaction, for media_upload_sessions rows whose media_id equals the media being deleted, set media_id = NULL (keep the session row; it is
history). Audit row mentions how many sessions were detached. Keep every existing protection (articles, galleries, contributors, categories, site logo, login background,
ads, avatars, etc.). Also grep for ANY other column in migrations that stores a media id and confirm it is either protected or intentionally unprotected; list the result in the
reply and add missing ones. The upload-status endpoint must not crash when a session has media_id null. Test: delete succeeds, session detached, status endpoint safe.

PART 2 — F-8 external videos used by articles (decision D4 = block)
Deleting an external video that is used by ANY non-deleted article (article_media.external_video_id; this includes scheduled, published and archived articles) is refused with a
translated message that shows the usage count and up to 3 article titles. First verify that SaveArticleData writes article_media rows for videos embedded in the TipTap body (via
TipTapReferences) as well as videos picked elsewhere; if body-embedded videos are NOT in the pivot, fix that so protection is reliable and add a test. The admin external-videos
list shows a usage count per video and disables Delete when used. Re-resolving the same URL after deletion still restores the soft-deleted video (existing behaviour, keep).
Add a read-only command `media:report-orphans` that lists article_media rows pointing at soft-deleted external videos or media and completed upload sessions pointing to
soft-deleted media (SELECT only, no changes) so the owner can see existing damage.

PART 3 — F-9 WebP-only variants (decision D3)
GenerateImageVariants must write WebP variants only: remove the '1024_jpeg' key and file. grep for '_jpeg', 'jpeg' and '1024_jpeg' in app/ and resources/js/ and fix every consumer
(MediaImage srcset, OG image helpers, Media::variantUrls, resources). Add `media:purge-jpeg-variants {--dry-run} {--apply}` (dry-run default): for each media row whose variants JSON has
keys ending in _jpeg, delete the file ONLY if its path is inside the media disk and matches the variants naming pattern, then remove the key; idempotent; prints a summary.
Test: the job output has no jpeg key; failures in the job leave the main image usable; the command dry-run changes nothing and --apply removes only jpeg variants (use Storage::fake).

PART 4 — NOT VERIFIED items: prove or fix. For each, write the test (PHP or frontend), run it, and report PASS or a new finding (add it to FINDINGS.md as F-21...).
NV-3 Format matrix, using small real fixtures under tests/Fixtures/media: BMP (expected: accepted and converted to WebP), AVIF (accepted only if the installed driver can decode it; otherwise
  rejected with a clear message: write the test so it asserts whichever is true for the driver and reports which), SVG (rejected), animated GIF (kept animated only if the driver can
  write animated WebP, otherwise rejected with a clear message; report which), a JPEG with EXIF rotation (output orientation correct, EXIF/GPS stripped), a PNG with alpha (alpha kept),
  a 0-byte file, an image over the pixel cap, a PHP file renamed .jpg, text with an image header. All must return validation errors, never a 500, never leave a stray file or DB row.
NV-4 Parallel chunk uploads: read how received chunks are recorded. It must be a locked read-modify-write (transaction + lockForUpdate) or an atomic per-chunk row. Prove it with a stress
  test that sends N chunks concurrently using separate PHP processes (Symfony Process) against the test database; skip the test with a clear reason if proc_open is unavailable. If
  chunks can be lost, fix it. Also verify the frontend retry logic (backoff, halving the chunk size after a 413, resume skipping received chunks) with mocked fetch in a Vitest test.
NV-5 419 and 413: frontend tests with mocked fetch: 419 triggers exactly one CSRF refresh and retry; 413 halves the chunk size down to the minimum and restarts; repeated failure marks the file
  failed with Retry; no page crash. Document in docs how to reproduce 413 live (Nginx client_max_body_size).
NV-6 TipTap references: test that a body with an image node, a videoEmbed node and a relatedLink node is accepted, that the live pivots match, that the public ArticleBody renders image
  (with real variant URLs, never storage paths), video embed (privacy-friendly facade) and related link; that a relatedLink pointing to a non-public article renders as plain text with no link
  and no crash; a body referencing deleted media renders nothing and does not crash.
NV-7 Frontend media: component tests for drag-and-drop validation (PDF dropped on an image field is rejected before any request), leaving the page while an upload runs (beforeunload
  guard), the error boundary around the uploader/picker, MediaImage onError fallback (no endless broken image requests), picker type filtering. If D14 allows Playwright these also get one
  browser smoke test in 58G; otherwise they go in the manual script.
Convert the gated media audit tests to correct-behaviour regression tests and move the deterministic ones to tests/Feature.
```

---

## 58C — Audit completeness, sessions, notifications, password policy (F-5, F-16, F-19, NV-16, NV-17)

```
Execute ONLY sub-chunk 58C of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: app/Domains/Taxonomy/Actions/DeleteTag.php (and the create/update tag actions), app/Domains/Audit/Services/AuditLogger.php, app/Domains/Identity/Actions/ManageAdminAccounts.php
(lines ~148-180), the EnsureStaffIsActive middleware, config/session.php and the session driver in use, app/Domains/Notifications/Actions/NotifyCommentModerators.php,
app/Domains/Notifications/Services/NotificationRecipientResolver.php and EVERY caller of activeStaff() or similar resolvers, app/Support/PasswordPolicy.php, the admin account/profile
requests, tests/Audit/IdentityAccessCrudAuditTest.php, EngagementBusinessCrudAuditTest.php, tests/Feature/AuditLoggerTest.php.

PART 1 — F-5 tag delete audit
DeleteTag writes audit action `tag.deleted` inside the transaction with old values (id, name, slug, number of articles that used it) and the actor. Check CreateTag/UpdateTag/any tag
merge action also audit. Add the translations of the action label (both dictionaries) and test the audit row (actor, old values) plus that pivots are removed.

PART 2 — NV-16 audit coverage for EVERY mutation (do this completely)
1. Produce a table (docs/crud-audit/AUDIT_COVERAGE.md): every admin route with method POST/PUT/PATCH/DELETE (read routes/admin.php and route:list), its controller/action, whether the code
   path writes an audit_logs row, the action name, and whether old/new values are recorded. Include the 57B-57D modules (articles, categories, tags, contributors, media, galleries,
   external videos, homepage, breaking news, notice strips, settings) and 57E/57F (comments moderation, ads, newsletter, admin accounts, profile).
2. Fix every gap with an audit row inside the same transaction. Routes that intentionally write none (locale switch, notification read, chunk upload part endpoints, view beacon,
   JSON lookups) go to an explicit exemption list in config/audit.php with a one-line reason.
3. Add a guard test: every mutating admin route is either mapped to an audit action in config/audit.php or in the exemption list; a new unmapped route fails the test. Add runtime tests for the
   routes that were missing audit rows.

PART 3 — F-19 sessions of deactivated or removed staff
Create a small service StaffSessionRevoker. When the session driver is `database` it deletes the rows in the sessions table for that user_id; for other drivers it logs a warning that only the
next-request check (EnsureStaffIsActive) applies. Call it, inside the same unit of work, in: ManageAdminAccounts::setActive(false), account deletion, and an admin-initiated password reset
for another admin. Do not revoke on a normal permission change (permissions apply on the next request already; keep that). Test with real sessions rows: deactivate removes them, activating
does not recreate them, an unrelated user's sessions stay, and the deactivated user is logged out on the next request even if the driver is not database.

PART 4 — F-16 notification recipients (decision D9)
Add NotificationRecipientResolver::withPermission(AdminPermission|string $permission): users who are active, not soft-deleted and for whom hasPermission() is true (super admins included).
NotifyCommentModerators uses comments.moderate. Then audit EVERY notification dispatch in the code base and map each to the permission that gates the related screen:
comment awaiting moderation -> comments.moderate; scheduled-publish failure -> articles.edit; any other notification type you find -> the permission of its screen, or "super admins
only" for system-level alerts. List the mapping in docs/crud-audit/FIX_STATUS.md. Remove or deprecate activeStaff() if nothing legitimate still uses it. Tests: user with the
permission, user with a neighbouring permission, user with none, super admin, inactive user, soft-deleted user, and "no recipients exist" (no crash).

PART 5 — NV-17 password policy
Write a table-driven test proving PasswordPolicy::describe() matches what PasswordPolicy::rules() really enforces for each described rule (min length, letters, mixed case, numbers,
symbols, uncompromised). Fake the uncompromised check with Http::fake against the Have I Been Pwned range endpoint, including the case where the API is unreachable (record in a comment and
in the reply what Laravel does then: fail open or closed). Verify the SAME policy is used by admin create, admin edit/reset, own password change, and the Fortify reset action, and that the
passwordRules prop reaches create and edit pages (add a test). Do not change the strictness; if rules and description disagree, fix the description or the rule and say which.

Convert the gated audit tests for F-5, F-16, F-19 to correct-behaviour regression tests and move them into tests/Feature (ungated).
```

---

## 58D — Newsletter tokens and comment bulk actions (F-17, F-18, NV-14)

```
Execute ONLY sub-chunk 58D of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: app/Domains/Engagement/Http/Controllers/Public/NewsletterController.php (confirm ~L31-43, unsubscribe ~L48-61), the newsletter_subscribers migration
(confirmation_token, unsubscribe_token, confirmed_at, consented_at, unsubscribed_at), the subscribe action/request, the admin newsletter list, the comments moderation controller and
bulk request/action, tests/Audit/EngagementBusinessCrudAuditTest.php, tests/Feature/NewsletterTest.php, CommentWorkflowTest.php.

PART 1 — F-17 confirmation token lifetime (decision D7)
1. Migration (create, do not run): add `confirmation_expires_at` dateTime nullable (index) to newsletter_subscribers. Data step with DB::table: for rows that are not confirmed and have a
   confirmation_token, set confirmation_expires_at = now + the configured lifetime (so pending links are not killed by the deploy).
2. config/newsletter.php: `confirmation_ttl_days` default 7. Subscribe (new subscriber OR resubscribe OR "resend") generates a fresh random token (>= 40 chars, use random_bytes/Str::random)
   and sets the expiry. Store only what is needed; compare tokens with hash_equals semantics (lookup by token then verify).
3. Confirm endpoint: valid + unexpired + not yet confirmed -> confirm, set confirmed_at, set is_active true, CLEAR confirmation_token and expiry (a used token can never work again), show the
   success page. Already confirmed -> friendly "already confirmed" success page with NO state change and no audit/notification. Expired, unknown or tampered -> ONE generic friendly page
   ("this link is invalid or has expired, subscribe again") with HTTP 404, identical for unknown and expired tokens (no enumeration). All texts in lang files (Bangla; public site is
   Bangla-only; also add English keys). Throttle the endpoints.
4. Command `newsletter:prune-pending` (daily in routes/console.php): deletes subscribers who never confirmed and whose confirmation expired more than 30 days ago (config). Test it.

PART 2 — F-18 unsubscribe link (decision D8 = A, idempotent)
1. GET /newsletter/unsubscribe/{token}: valid token -> render a confirmation page (no state change, so email scanners and link prefetchers cannot unsubscribe anyone). Unknown token -> the same generic
   404 page. POST /newsletter/unsubscribe/{token}: sets is_active false and unsubscribed_at once; a repeat POST or visit when already unsubscribed shows "you are already unsubscribed" with no second
   state change and no duplicate audit/notification row. CSRF protected, throttled.
2. The unsubscribe token is stable per subscriber but ROTATED whenever someone resubscribes (so an old link from a previous subscription period cannot unsubscribe the new one). A resubscribe after
   unsubscribing needs double opt-in again (new confirmation token).
3. Update the admin list/export only if they expose tokens (they must not).
(If the owner chose D8 = B, strict single-use: set unsubscribe_token to NULL after the first successful unsubscribe, return the generic 404 on reuse, generate a new token on resubscribe, and keep
the GET-confirm / POST-act flow.)
4. Rewrite the gated audit tests for F-17 and F-18 to the new rules and move them to tests/Feature/NewsletterTokenTest.php (ungated): expired token (use a travelTo), reused confirmation token,
   tampered token, already confirmed, resubscribe flow, GET unsubscribe does not change state, POST unsubscribes once, repeat is idempotent, rotation after resubscribe, throttling, pruning,
   migration backfill (on the test DB).

PART 3 — NV-14 comment bulk moderation with mixed or huge selections
1. Read the bulk request and action. Required behaviour: `ids` is a required array of distinct positive integers, maximum 200 (config/comments.php), `status` is one of the allowed bulk statuses.
   If ANY id does not exist the whole request fails with 422 and nothing changes (all-or-nothing, inside a transaction); more than 200 ids -> 422; an empty array -> 422; duplicates are collapsed.
   Update in chunks (whereIn with chunks of 500 at most) to stay under MySQL placeholder limits. One audit row per changed comment OR one summary row listing the ids (follow what the single action
   does); moderated_by/moderated_at set once; the moderators notification is not re-sent for unchanged items. Re-applying the same status is a no-op without error.
2. Tests: mixed existing and non-existent ids, 201 ids, empty, duplicates, string ids, status invalid, concurrent change of one comment between selection and submit, permission 403 for a user without
   comments.moderate. Frontend: the selection UI caps at 200 and shows a translated error from the 422; no crash.
```

---

## 58E — Validation messages, localisation and display settings (F-12, F-13, F-15, F-20, NV-12)

```
Execute ONLY sub-chunk 58E of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: tests/Audit/CrossCuttingAuditTest.php (the F-20 test lists the offending Form Requests), app/Domains/BreakingNews/Http/Requests/Admin/SaveBreakingNewsRequest.php
(max:120 but the message says 500), app/Domains/Engagement/Http/Requests/Public/StoreCommentRequest.php (max:1500 but the message says 5000), every file under app/**/Http/Requests,
the admin locale middleware (SetAdminLocale or equivalent), config/app.php locale settings, lang/, app/Domains/Settings/Services/PublicSiteSettings.php,
app/Domains/Settings/Http/Requests/Admin/UpdateSiteSettingsRequest.php (~L94), app/Domains/Settings/Support/SiteSettingValues.php (~L51), app/Support/Bangla/BanglaFormatter.php,
resources/js/lib/bangla.ts, tests/Fixtures/bangla-dates.json, the public layout and every public component that formats a date or number.

PART 1 — F-20 (and F-12, F-15): all validation text in lang files, numbers can never drift (decision D13)
1. Inventory EVERY Form Request in the project (not only the 18 listed by the test) and every place a validation message, attribute label or custom error is written inline.
2. Move all of it into lang files, both languages: lang/bn/validation.php and lang/en/validation.php (custom keys) or per-domain files lang/{bn,en}/requests.php, using one consistent
   key scheme (for example requests.comment.body.max). Messages that contain a number use the placeholder (:max, :min, :count), and the Form Request passes the value from a class constant that
   is also used in rules() (for example StoreCommentRequest::BODY_MAX = 1500, SaveBreakingNewsRequest::HEADLINE_MAX = 120). This fixes F-12 and F-15 structurally.
3. Locale policy: public requests (comments, newsletter, reader forms, contact) are validated in Bangla because the public site is Bangla-only; admin requests use the admin language chosen by
   the staff user (verify that the locale middleware runs BEFORE Form Request validation messages are resolved: add a test that an English-cookie admin gets English messages and a Bangla one gets
   Bangla). Public routes must never pick up the admin cookie (test).
4. Add a PHP test that lang/en and lang/bn have identical key sets (recursively) and that no value is empty. Add a static test that no Form Request contains Bengali characters, and a static test that
   compares numbers: for every request that defines a max/min rule with a constant, the lang message receives the same number via a placeholder (no digits typed inside lang values for limits).
5. Sweep the rest of the server side for hard-coded Bangla or English user-facing text: controllers' flash messages, Actions' exceptions, notifications, enum label() methods, mail templates.
   Move admin-facing text to lang files (both languages). Seeders, category names and Bangla public mail text for readers may stay Bangla; list what you left and why.
6. Make the gated F-20 test permanent (ungated) in tests/Feature/I18nValidationTest.php together with the tests for F-12 and F-15 (121 characters -> message contains 120; 1501 -> 1500).

PART 2 — F-13 display.numerals (decision D10 = implement)
1. PublicSiteSettings exposes `numerals` ('bn' default | 'en') inside the shared publicSite prop (cached with the other public settings; saving the setting invalidates that cache: test it).
2. Backend: BanglaFormatter reads the setting for HUMAN-READABLE output (SSR page text, titles/meta descriptions that contain dates, mail text). Machine values (ISO 8601 dates, sitemaps, JSON-LD,
   RSS pubDate, URLs, ids) always use ASCII digits regardless of the setting.
3. Frontend: resources/js/lib/bangla.ts functions accept the numerals option; add a hook (usePublicFormat) that reads publicSite.numerals; replace direct formatter calls in all public
   components (cards, article page, lists, comments, ticker, footer dates, relative times, counts, prices if any, the Bongabdo secondary date) with the hook. With 'en': digits are 0-9 while month
   names, weekday names and day-period words stay Bangla (example: "10 ডিসেম্বর 2026", "দুপুর 2:30"). The ADMIN UI is not affected (it uses the admin language).
4. Extend tests/Fixtures/bangla-dates.json with the 'en' numerals expectations; PHP and TypeScript must both pass the same fixture. Add a feature test: save display.numerals = en, load the public
   home and an article page, assert digits. Update the admin settings screen help text (both languages).

PART 3 — NV-12 display.day_periods (decision D11 = code config, not editable)
Move the day-period boundaries to config/jananews.php ('day_periods'), make BanglaFormatter and bangla.ts (fed through publicSite or a shared constant file generated from config) use that single source,
remove the `display.day_periods` row from SiteSettingSeeder and add a small data migration (DB::table delete, idempotent, down no-op) that removes the stored row. Verify no code still reads the
setting key. (If the owner chose "editable" instead, add the typed key, validation that the ranges cover 24 hours without overlap, and a settings UI; say so in the reply.)

Report: the list of Form Request files changed, the lang keys added, which hard-coded server strings remain and why.
```

---

## 58F — Articles, homepage and notice-strip behaviour (F-2, F-6, NV-1, NV-8, NV-9, NV-10, NV-11, NV-15)

```
Execute ONLY sub-chunk 58F of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first.

FILES TO READ FIRST: routes/admin.php (article routes ~L330-365), app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php (index ~L30-55), the PostArticle/UpdateArticle/Archive/Repost actions,
app/Domains/Identity/Enums/AdminPermission.php and its translations/dependency map, the route-sweep and permission-dependency tests, resources/js/pages/admin/articles/index.tsx (~L60-95) and show.tsx,
app/Domains/Editorial corrections code (model, request, controller, public article page section), HomepageSection/Item controllers and actions, resources/js/pages/public homepage layouts,
BreakingNews controllers/actions, NoticeStrip model (status accessor) and pages, the analytics controller, aggregate command and indexes,
tests/Audit/ContentCrudAuditTest.php and resources/js/__audit__/content-crud.test.tsx.

PART 1 — F-2 article delete (decision D1)
1. New permission `articles.delete` in AdminPermission (module articles, requires articles.view, marked sensitive): add to the enum, the dependency map, translations (en/bn i18n and lang),
   the admin permission checklist (it appears automatically if it is generated from the enum: verify), seeds/demo data, and every test that enumerates permissions (route sweep, dependency test, enum integrity).
2. DELETE admin/articles/{article} (route name admin.articles.destroy, middleware permission:articles.delete) -> DeleteArticle Action: transaction + lockForUpdate; allowed ONLY when status = archived
   (otherwise a domain exception with a translated message "archive it first"); soft delete (articles already use SoftDeletes: verify); write audit `article.deleted` with id, title, slug, previous status;
   homepage_items and breaking_news for the article are already removed on archive but assert it; comments/analytics rows stay but are never shown publicly; clear caches (home, category/tag lists,
   sitemaps, RSS) through the existing ArticlePublished-style invalidation; public URL (/news/{id}/{slug}) returns 404 (and no 301 from slug history); sitemap, news sitemap, RSS and search exclude it.
3. Restore: POST admin/articles/{article}/restore-deleted (permission articles.delete) restores to archived (never straight to published), audit `article.restored`. The article index gets a "Deleted" tab
   (visible with the permission) listing soft-deleted articles with a Restore action; normal tabs and counts exclude them.
4. Every "is this record in use by articles" check (category, tag, contributor, media, external video, gallery cover, etc.) must IGNORE soft-deleted articles: find them all (grep whereHas('articles'),
   article_tags, article_media, article_categories counts) and add tests proving a soft-deleted article does not block deletion of a tag/category/media.
5. UI: Delete button only on archived rows and on the show page of an archived article, with ConfirmDialog; hidden without the permission; i18n in both dictionaries. Add backend tests (guest, reader,
   admin without permission 403, with permission success, non-archived refused, restore, public 404) and frontend tests. Rewrite the gated F-2 audit test ("has no article delete route") to assert the
   new correct behaviour.
(If the owner chose to keep archive-only: do not add the route; instead add a visible note in the article show/index help text and change the audit expectation to "intentionally no delete". Say which
you did.)

PART 2 — F-6 sorting (decision D2)
ArticleController index accepts `sort` in {published_at, go_live_at, updated_at, created_at, title} and `direction` in {asc, desc}; anything else falls back to the default (published_at desc);
secondary order is always id desc; the query uses a whitelist map (no raw user input in orderBy). Run EXPLAIN on each sort with 501+ generated rows and add an index only if a sort needs one (migration, not run).
Frontend: sortable column headers (button, aria-sort, keyboard operable) preserving the other filters and the URL; translated labels. Tests: each sort value, invalid values, stability, pagination
consistency (no duplicate or missing rows across pages), and the frontend source test inverted to assert the control exists.

PART 3 — NV-1 corrections
Write the missing tests and fix what fails: create a correction through the HTTP route (permission articles.correct, which requires articles.view), validation (note required, lengths), the append-only
rule (no update/delete route or model path), audit row, listing on the article show page, public visibility on the article page when is_public is true and hidden when false, correct Bangla date format,
no correction text leaks to the RSS/JSON-LD, behaviour for archived/scheduled articles.

PART 4 — NV-8 and NV-9 homepage
1. Section lifecycle tests: create, update (name, slug unique, layout, source type, category, max_items, active), delete (items cascade, audit, caches), reorder, with permission checks (403 without
   homepage.manage). Fix anything that fails (for example orphan items, stale cache, slug collisions, source_type category without a category).
2. Rendering tests for HomepageBuilder and the public page: no sections, sections with zero items, one item, exactly max_items, more items than max_items, an item whose article was archived or deleted,
   duplicate exclusion across sections, items outside their start/end window, articles without images or with missing media files, very long Bangla titles. Render EVERY layout_type with these
   cases through the Inertia/SSR test response (no exception, no empty broken markup). Fix defects.

PART 5 — NV-10 breaking news
Tests and fixes for update (headline override max from a constant, window, active flag, switching to another article), delete, reorder, archived/deleted article behaviour, duplicate entries for one
article, ticker cache invalidation, audit rows, permission, frontend form validation display.

PART 6 — NV-11 notice strip status (decision D12)
Implement the status accessor as: !is_active -> inactive; else ends_at <= now -> expired; else starts_at > now -> scheduled; else live. The admin list badge, filters and the live scope must use the same
single method. Unit tests for every combination including exact boundaries and null dates; the public scope (live only) is unchanged.

PART 7 — NV-15 analytics at scale
Generate 50,000 article_views rows in the test database (factory/bulk insert), then measure query counts and EXPLAIN for the analytics page queries, the `analytics:aggregate` command and the prune command. Fix
N+1 queries and add indexes only where EXPLAIN shows a full scan on large tables (migration, not run). Keep the privacy rule (no raw IPs). Report the numbers before and after.
```

---

## 58G — Documentation, regression conversion, browser verification, final report (F-1, NV-2, NV-13, D14, D16)

```
Execute ONLY sub-chunk 58G of docs/crud-audit/FIX_PLAN.md. Read Antigravity.md and the SHARED RULES first. All earlier sub-chunks must be committed.

PART 1 — F-1 documentation drift
1. docs/backend/BUILD_PLAYBOOK.md: the old article workflow chunks (revision, claim, approve, reopen, revision-publish; around lines 840-913 and any other review/claim/classification text) get a clear
   "SUPERSEDED — historical, do not implement" banner at the top of each affected chunk, and the index table at the top marks them superseded. Nothing is silently deleted.
2. docs/backend/progress.md: move the workflow/revision entries (around lines 190-210) out of the "implemented feature inventory" into a "Historical (removed)" section; add a section for Chunks 40-58 summarising
   what exists now. Update the current-status note at the top.
3. docs/backend/ARCHITECTURE.md: add the new behaviour (articles.delete, sorting, newsletter token rules, WebP-only variants, session revocation, notification permissions, numerals setting, validation
   localisation policy, system-view protection, audit coverage config). Replace every mention of `.github/copilot-instructions.md` with Antigravity.md (keep the Copilot file only if it still exists, marked deprecated).
4. Re-read Antigravity.md and update anything that changed (new permission, new commands: categories:repair-system-views, media:purge-jpeg-variants, media:report-orphans, newsletter:prune-pending).

PART 2 — keep the audit as regression tests (decision D16)
Move every deterministic audit test that now asserts correct behaviour out of the RUN_AUDIT_TESTS gate into the normal suite (tests/Feature/... for PHP, resources/js/... for frontend), keeping the gate only for
slow exploratory tests (the 501-row and 50,000-row performance tests). Delete no test. Run `php artisan test` and report the new test count and run time.

PART 3 — browser verification for NV-2 and NV-13 (and the browser parts of NV-7) (decision D14)
If Playwright is allowed: add it as a devDependency (ask the owner before running the browser download), configure it to use a THROWAWAY database (for example jananews_e2e) and a separate .env.e2e
through process environment variables only, with a seeded super admin and a limited admin; write smoke specs, each independent and deterministic:
 - admin shell renders (sidebar + navbar) immediately after login, for super admin and for a limited admin; a forbidden URL shows the 403 page and the shell stays;
 - article form: typing does not trigger the unsaved-changes warning; navigating away with edits does; saving clears it; the posting card (public date follows go-live until edited, public date after go-live is
   rejected, schedule needs a future time);
 - article index tabs, sorting, archive, repost, delete/restore (if D1 yes) and their toasts;
 - media upload: PDF rejected on an image field before any request, oversize rejected at init with the limit named, a small image becomes WebP, a mocked 419 and a mocked 413 recover;
 - engagement: guest comment submit shows pending message and validation errors per field, newsletter subscribe, comment moderation bulk (cap message), offline/500 handling shows an error and never a white screen;
 - English/Bangla toggle on the login page and inside the admin keeps layout and shows no missing keys.
Add an npm script e2e and document how to run it; do NOT add it to the default `npm run test`. If Playwright is not allowed: write the same list as docs/crud-audit/MANUAL_CHECKLIST.md with exact click paths and
expected results.

PART 4 — final verification and report
1. Run every check in SHARED RULES item 7 and the full gated suite. List any failing test and why.
2. Update docs/crud-audit/FIX_STATUS.md and docs/crud-audit/REPORT.md: for each F-number and NV item: final status, evidence (test names), commit hash, and what the owner still must do (migrations to run with --path in
   order, repair commands to run in dry-run first, cache clear, queue/SSR restart). Update MATRIX.md rows from FAIL/NOT VERIFIED to PASS where proven and add any new findings (F-21 and later) with the same block format.
3. Reply with: counts (fixed, verified OK, changed by decision, still open), the exact ordered command list for the owner's database (mysqldump backup; each new migration by file name with
   `php artisan migrate --path=...`; `categories:repair-system-views` dry run then apply; `media:report-orphans`; `media:purge-jpeg-variants` dry run then apply; `php artisan cache:clear`; `php artisan optimize:clear`;
   `npm run build:ssr`; restart queue workers and the SSR server), and a short manual smoke list.
```
