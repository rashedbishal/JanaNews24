# JanaNews24 Progress

**Updated:** 2026-12-20
**Current focus:** Chunk 53 (resumable chunked uploads and upload-limit diagnostics) is implemented. Chunks 35–38 remain production hardening, performance, CI/full-sweep, and deployment work. Sessions, queues and cache use MySQL-backed drivers; Redis is not required or configured by the application.

## Current status

Chunks 18–34, 39–44 are implemented. **Chunk 40 supersedes earlier RBAC/role/permission descriptions:** all active, verified staff have CMS access. **Chunk 41 supersedes the article review/revision implementation described in older progress entries:** articles now use direct posting and only `scheduled`, `published`, and `archived` states. Those older entries are retained as a historical record and must not be used to recreate retired workflow behavior. Chunk 42 adds optional contributor bylines and retires the staff-management UI/routes while retaining staff identity and security features. Chunk 43 hardens media uploads and converts images to WebP; Chunk 44 repairs the article editor toolbar and rich-text presentation. See the detailed records below. Chunks 18–28 are described in detail below; Chunk 29 adds photo-gallery and video publishing; Chunk 30 adds moderated public comments; Chunk 31 adds advertising management and public ad slots; Chunk 32 adds double-opt-in newsletter subscriptions and exports; Chunk 33 adds privacy-aware article analytics and daily aggregates; Chunk 34 adds the audit viewer, grouped settings, static pages, and contact form; Chunk 39 adds scheduled notice strips and an accessible public marquee. Chunks 35–38 remain production hardening, performance, CI/full-sweep, and deployment work; existing security, caching, and tests are useful foundations but those chunks are not recorded as complete here.

## Chunk 54 — Permission dependencies, password rules, bio limit, reader avatars

**Audit and data findings**

- Added a full permission dependency audit in [`chunk54-audit.md`](../chunk54-audit.md).
- Read-only database check: 0 users have bios over 500 Unicode characters; 6 readers have non-null avatar media IDs (`66,67,68,69,70,71`); 0 media rows have `uploaded_by_reader_id`; all 6 avatar backing paths were absent from the configured media disk.

**Permission dependencies**

- `AdminPermission::requires()` and `AdminPermission::withDependencies()` centralize transitive prerequisites.
- Admin account create/update and stored permission syncing normalize permissions; `User::hasPermission()` rejects historical half-working grants.
- Added a data backfill migration that is idempotent and deliberately non-destructive on down.
- Admin permission checklists auto-select prerequisites, disable prerequisites with selected dependents, and include Select/Clear-all controls.

**Password policy and bio**

- `App\Support\PasswordPolicy` centralizes the staff password rule object and serializable description.
- Admin create/reset/own-password UI uses the live checklist; reader password behavior remains unchanged.
- Staff-user bios use `User::BIO_MAX_LENGTH = 500` consistently in create, edit and own-profile validation. Existing over-limit values are not truncated.

**Reader avatar removal**

- Removed reader avatar relations, fillable fields, profile fields, shared props, media uploader relation and deletion-reference checks.
- Added migrations to drop `readers.avatar_media_id` and `media.uploaded_by_reader_id`. The media column migration is valid because 0 rows held it.
- Verified the full old-migration chain in a throwaway MySQL database; rollback restored both columns and remigration removed them. The throwaway database was dropped.

**Validation**

- `composer lint`, `composer types:check`, and affected identity/media PHP suites pass.
- Frontend changed-file lint/format, `npm run types:check`, 82 Vitest tests, i18n parity and SSR build pass.

## Chunk 52 — Admin layout missing after login

The full diagnosis and evidence are recorded in [`chunk52-audit.md`](../chunk52-audit.md). The Fortify redirect feature test follows the Inertia login redirect and confirms that the first dashboard page object has the same auth identity, role, permissions, flash, locale, and notification props as a full page load for super-admin, limited-admin, and zero-permission-admin users. It also checks the admin article screen and partial responses. These tests rule out missing shared auth props and asset-version conflicts in the exercised flow. A local browser login could not be completed with known credentials, so the exact original login-to-dashboard runtime failure was not independently reproduced.

**Fixes**

- Admin page resolution now attaches `AdminLayout` directly to the page component in both client and SSR resolvers based only on the page name; admin pages no longer fall back to the mutable layout cache.
- Admin shell rendering and permission checks degrade safely when auth or permissions are missing or malformed. The sidebar and navbar render independently of permission data.
- Added a content-level React error boundary with a localized reload fallback, without removing the surrounding shell.
- Public and reader shared props, root views, permission middleware, and direct-publishing behavior are unchanged.

**Files changed:** `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/app.tsx`, `resources/js/ssr.tsx`, `resources/js/hooks/use-admin-permissions.ts`, `resources/js/i18n/en.ts`, `resources/js/i18n/bn.ts`, `resources/js/layouts/admin-layout.tsx`, `resources/js/lib/layout-area.ts`, and `resources/js/lib/__tests__/layout-area.test.ts`.

**Files added:** `resources/js/components/admin/admin-page-error-boundary.tsx`, `resources/js/hooks/__tests__/use-admin-permissions.test.ts`, `resources/js/layouts/__tests__/admin-layout.test.tsx`, `tests/Feature/Auth/AdminInertiaLoginTest.php`, and `docs/chunk52-audit.md`. No files were deleted.

**Validation:** `composer lint`, `composer types:check`, `php artisan test` (259 tests, 2,539 assertions), `npm run types:check`, `npm run test` (78 tests), `npm run i18n:check`, and `npm run build:ssr` pass. Targeted frontend formatting/lint also passes. `npm run check` still fails on formatting in eight existing Markdown files (`docs/backend/chunk43-audit.md`, `docs/backend/chunk44-audit.md`, `docs/backend/posting-workflow-audit.md`, `docs/backend/progress.md`, `docs/backend/search-quality.md`, `docs/backend/staff-management-audit.md`, `docs/frontend/FRONTEND.md`, and `docs/remove-2fa-audit.md`); repository-wide lint/type checks and changed-source formatting pass. PHPStan and the SSR build emitted only existing optional extension/fontaine warnings. The authenticated browser confirms the shell appears on `/admin` and remains across dashboard → articles → browser Back. The duplicate `createRoot()` console warning remains, but the full-page shell renders and the warning was not shown to cause this symptom.

**Deliberately left:** A real browser sign-in with super-admin, limited-admin, and zero-permission accounts; the local browser login could not be completed with known credentials. The new Pest test exercises the Fortify Inertia redirect for all three account states. The unrelated duplicate-root console warning remains for separate diagnosis.

## Chunk 43 — Media upload hardening and WebP conversion

Completed a pre-change audit and reproduced the PDF upload failure before changing the implementation. The full audit is in [`chunk43-audit.md`](./chunk43-audit.md); it records the missing document-size setting, the malformed-image exception, upload entry points, media-ID references and a read-only database inventory. No developer data or media files were modified during that audit.

**Backend upload pipeline**

- `app/Domains/Media/Actions/StoreUploadedMedia.php` now accepts only explicit image or video uploads. It checks server-detected MIME, filename extension, expected type and per-type configured byte limits. PDFs are rejected before looking up a document setting. Checksums are based on original upload bytes, while stored byte size reflects processed output.
- `app/Domains/Media/Services/ImageSanitizer.php` checks image headers and dimensions before decoding; images larger than 12 million pixels and corrupt image content become validation errors. Valid images are synchronously re-encoded as WebP and metadata is stripped. GIF animation is retained through Imagick; GD handles other supported image formats. Encoding/runtime failures remain explicit errors.
- `MediaUploadRequest` and `MediaPickerRequest` enforce the expected upload/library type. The upload handler in `bootstrap/app.php` returns a localized 413 response for PHP `post_max_size` overflow; because the exception is raised by global middleware before route resolution, the handler identifies the POST media endpoint by path and method.
- Removed the obsolete document-upload limit from the site settings request, update action, controller and seeder.

**Media-reference correctness**

- Article content requests and `ArticleDataBuilder` reject missing, deleted or wrong-type featured/body media and restrict attached files to images or videos.
- Site logo settings, image-banner advertisements, category images and contributor profile images now validate that referenced media is an active image. Tests cover soft-deleted and wrong-type references.
- Existing live article pages continue rendering through the media model's current URL; legacy article-body image `src` values are updated during explicit legacy conversion.

**Frontend and legacy conversion**

- Added shared upload/type validation in `resources/js/lib/media-validation.ts` with focused unit tests. Both the admin media library and reusable media picker now submit an explicit `image` or `video` type, use matching file accept rules, reject empty/oversized batches and report upload errors in English and Bangla.
- Article attachment and reader profile flows use the appropriate image/video selection and client validation. Site settings no longer expose a document upload-size field.
- Added `app/Domains/Media/Actions/ConvertLegacyMediaToWebp.php` and the `media:convert-legacy-webp` Artisan command in `routes/console.php`. It defaults to a read-only dry run; `--apply` converts legacy image files, updates media metadata and stored TipTap image URLs transactionally, clears stale variants and dispatches variant generation. Original files are retained. The command has not been run against the developer database or production data.
- Added regression tests in `tests/Feature/Domains/Media/MediaLibraryTest.php` and reference-validation tests for editorial, taxonomy, contributor, advertising and settings forms.

**Safety and validation:** The PDF and malformed-image failures were reproduced before the fix. The conversion command was not run against real data, no migrations were run, and no package manifests or dependencies were changed. All final checks pass: `composer lint`, `composer types:check` (zero errors; PHP emits a non-fatal optional turbo-extension loading warning), `php artisan test` (188 tests, 1,889 assertions), `npm run check` (including i18n), `npm run types:check`, `npm run test` (23 tests) and `npm run build:ssr`. The build reports the existing optional `fontaine` package warning for optimized font fallbacks; both client and SSR bundles build successfully.

## Chunk 44 — TipTap toolbar, localization, and rich-text rendering

Completed the source audit before editor changes; the pre-fix findings and browser-access limitation are recorded in [`chunk44-audit.md`](./chunk44-audit.md). The article editor route redirected to staff login in the integrated browser, so a manual click-through of its toolbar was unavailable. Installed TipTap v3.35.2 types and implementation were checked directly; no dependency or schema changes were needed.

**Toolbar and editor behavior**

- Added `resources/js/components/editor/editor-toolbar.tsx`, a data-driven, localized toolbar with reactive active/available states from TipTap v3 `useEditorState`, accessible groups, pressed states for formatting toggles, tooltips, and mouse-down focus preservation. Undo/redo enablement now tracks editor transactions.
- Integrated it into `resources/js/components/editor/article-editor.tsx`. H2–H4, lists, quotes, bold, italic, undo and redo use the existing configured extensions. The image picker, video resolver, and related-article dialog remember and restore the editor selection before inserting their node.
- Replaced the link prompt with an accessible dialog. Selected text can be linked; a link can be inserted at a collapsed cursor, edited, or removed with the toolbar action. Bare domains normalize to HTTPS; links are limited to HTTP, HTTPS, and mailto, aligned with the server TipTap schema. Pasted HTML links are normalized or unwrapped when unsafe.
- Malformed or unsupported initial editor content now falls back to an empty document with a visible localized warning. The warning clears on user edits; editor initialization and toolbar/dialog-only interactions do not trigger document updates or the unsaved-changes guard.

**Localization, rendering, and regression coverage**

- Added matching English and Bangla translations for toolbar labels, groups, tooltips, accessible names, link/video/related-article dialogs, validation and resolver errors, placeholder, and word count. Added an optional localized close label to the shared dialog component for the editor dialogs.
- `resources/css/app.css` now styles the editable TipTap surface and public article body consistently: headings, paragraphs, nested lists, quotes, links, related links, empty-editor placeholder, and editor focus.
- `resources/js/components/public/article-body.tsx` keeps its allow-listed React renderer, but external HTTP(S) links now use `noopener noreferrer` while preserving `nofollow` for non-whitelisted domains. Mailto and same-site links no longer open new tabs. Admin article-show related-link labels use the selected admin locale.
- Added headless TipTap command and URL-normalization tests, public-renderer coverage for headings/lists/quotes/mailto links and external-link attributes, and a direct-post regression test proving rich structures persist and plain text is extracted correctly.
- The notice-strip editor and its restricted schema remain unchanged. No database schema, package manifest, or installed dependency was changed.

**Validation:** `composer lint`, `composer types:check` (zero errors; non-fatal PHPStan turbo-extension loading warning), `php artisan test` (189 tests, 1,891 assertions), `npm run check` (format, lint, and i18n), `npm run types:check`, `npm run test` (27 tests), and `npm run build:ssr` all pass. Both client and SSR bundles built; the build prints the existing optional `fontaine` warning. `git diff --check` passes.

## Chunk 41 — Direct article posting

Replaced the submit/claim/review/approve/revision model with direct publication. Staff create and edit live article content; they can publish immediately or schedule it, archive it, and repost an archived article. Published edits update the article and live relation pivots transactionally.

**Backend**

- Active article states are `scheduled`, `published`, and `archived`. `go_live_at` controls a scheduled post; `published_at` remains the public date used for display and ordering.
- Added transactional Actions for direct post, update, archived repost, and scheduled publication; retained transactional archive and due-publishing Actions. `ArticlePolicy` validates direct state transitions.
- Removed revision, workflow, claim, review queue, and autosave controllers/actions/models/requests/enums. Removed review-only settings and the overdue-review scheduler.
- Corrections now attach to articles instead of revisions. Historical database workflow notifications remain renderable; new review notifications are not dispatched.
- Added `2026_12_13_000003_remove_article_review_workflow.php`. It maps retired unpublished statuses to archived, backfills live pivots from snapshots where available, removes review settings, revision/workflow tables and obsolete columns. `down()` restores empty schema only and cannot recover dropped history.
- Updated article listing, public-date ordering, sitemap and video ordering, notification rendering, factories, seeders, route helpers and exception handling for the direct model.

**Frontend and tests**

- Replaced the draft/revision editor with an explicit-save direct article form and immediate publish/schedule controls. Removed review queue, revision pages, workflow panel and sidebar entry.
- Updated article status types, dashboard, translations, tests and direct posting page props to use live article relations.
- Added direct lifecycle regression tests, including scheduled publishing, repost/archive, persisted content and live pivots, and removed retired workflow test suites.

**Migration safety:** The 41E cleanup migration has not been run against the developer database. Migration tests use the isolated test database. Do not execute it against the configured developer database without explicit approval and a verified backup. Historical migration files are retained for migration history.

**Validation:** `composer lint`, `composer types:check`, `php artisan test` (177 tests / 1,821 assertions), `npm run check`, `npm run types:check`, and `npm run test` (18 tests) pass. PHPStan reports the non-fatal optional turbo-extension loading warning. Pest uses MySQL database `jananews_test`; no migration was run against the developer database.

## Chunk 40 — Single staff access level (historical implementation record)

Removed role/permission-based authorization without weakening the editorial workflow state machine. Admin routes require authenticated, active and verified staff; every such staff member can access the CMS modules. Article Policies and transactional Actions still validate the article status, current/pending revision pointers, and claim state before transitions. Form requests and domain validations continue to validate their own data.

**Backend changes**

- `routes/admin.php`: removed permission middleware and the role-management route group; retained staff authentication, active-account and verification middleware.
- `app/Domains/Editorial/Policies/ArticlePolicy.php`: removed permission and ownership gates while retaining status/revision/claim preconditions for each editorial operation.
- Editorial actions and requests under `app/Domains/Editorial/Actions/` and `app/Domains/Editorial/Http/Requests/Admin/`: removed permission checks, preserving transactions, locks, transition validation, snapshots and audit/workflow writes.
- `app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php`, `ReviewQueueController.php`, and `DashboardController.php`: show workflow controls and dashboard/review data to active staff without permission-derived filtering.
- `app/Domains/Identity/Http/Controllers/Admin/UserController.php` and user Form Requests: removed role assignment, role filters and role props while retaining user management and activation.
- Media, homepage, notice-strip, and notification services/controllers now rely on the staff boundary rather than per-module permission checks; notification recipients are active staff.
- `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/types/auth.ts`, and `AppServiceProvider`: removed the shared `auth.permissions` prop and permission infrastructure registration.
- Deleted role/permission models, resolver, actions, controller/request, seeders, role pages, `can` helper and permission gate component. Added `database/migrations/2026_12_13_000001_drop_rbac_tables.php` to remove legacy RBAC tables and recreate them on rollback. The migration has not been run against the developer database.
- Removed the now-orphaned `Auditable` model trait after its only application consumer (the deleted Role model) was removed; domain audit records continue through explicit `AuditLogger` calls inside their actions/controllers.
- The obsolete Notice Strip permission migration is retained as a no-op to keep migration history compatible without referring to deleted RBAC classes.

**Frontend and tests**

- The admin sidebar now presents modules without permission filtering. User create/edit/list no longer contain role selectors or role columns. Role management pages and links were removed.
- Updated feature tests across identity, editorial, notifications, media, homepage, taxonomy, contributors, analytics, advertising, engagement, settings, notice strips, locale and demo seeding for the single-access model; removed RBAC-only suites.
- Fixed the stale Notice Strip test helper syntax discovered by the first Pest run.

**Documentation**

- Updated `.github/copilot-instructions.md`, `docs/ARCHITECTURE.md`, and this report to establish the single-access model. Updated `docs/BUILD_PLAYBOOK.md` with the same override and retired its RBAC seed, policy, and staff-management instructions.

**Validation:** `composer lint`, `composer types:check`, `php artisan test` (207 tests / 2,119 assertions), `npm run check`, `npm run types:check`, and `npm run test` (18 tests) pass. PHPStan reports a non-fatal startup warning that the optional turbo extension cannot dynamically load in this environment. No migrations were run against the configured database.

Chunk 18 added **30 source/test files and modified 9 existing files**. Chunk 19 added **14 source/test files and modified 6 existing files**. Chunk 20 added **17 new source/frontend files and modified 14 existing code/test files**, plus this progress report. Chunk 21 added **18 source/frontend/test files and modified 11 existing code/test files**. Chunk 22 added **14 source/frontend/test files, modified 17 existing source/config files, and updated this progress report**. Chunk 23 added **10 source/frontend files, modified 11 existing source/test files, and updated this progress report**. Chunk 24 added **8 source/frontend/test files, modified 15 existing source/test files, removed the superseded editorial homepage controller, and updated this progress report**. Chunk 25 added **25 backend/frontend/test files and modified 14 existing source/config files**, plus this progress report. Chunk 26 added **17 new source/test files and modified 8 existing code files**, plus this progress report. Chunk 27 added **7 source/frontend/test files and modified 4 existing code files**, plus the README search configuration note and the search-quality report. Chunk 28 added **8 source/test/support/schema files, modified 8 existing code files, updated README, and removed the static robots.txt file**. These counts describe the editorial workflow and subsequent chunk worktree changes, not all previous project chunks, whose files were already present before those changes.

## Project context and completed work to date

JanaNews24 is being built as one Laravel application with a public Bangla newspaper and a staff CMS under `/admin`. The authoritative project and implementation references are [Architecture](./ARCHITECTURE.md) and [Build Playbook](./BUILD_PLAYBOOK.md). The implementation follows the project’s fixed Laravel/Inertia/React/TypeScript stack and its separation between staff and reader accounts.

The conversation and project checkpoints describe the following preceding work as completed:

1. **Database foundations:** MySQL migrations for staff identity, readers, media, contributors, roles, permissions, and their relationships.
2. **Staff identity and access:** staff authentication, initial system administrator setup, user/role management, permissions, and account activation controls.
3. **Reusable admin UI:** shared page, table, filter, form, status, pagination, permission, dialog, toaster, and sortable-list components, plus a local-only UI-kit demo.
4. **Bangla and taxonomy foundations:** Bangla formatting/calendar utilities and category/tag management.
5. **Contributor and media foundations:** contributor management, media upload/library/picker support, and related validation and reference handling.
6. **Article content tooling:** TipTap editing and schema/plain-text/reference utilities, together with a safe public article-body renderer.
7. **Article drafts:** transactional article creation with an initial draft revision; in-place editing/autosave of the working revision; snapshots for article relationships; slug transliteration; and draft authorization.
8. **Editorial workflow:** the transition system described below.
9. **Publishing lifecycle:** publish, schedule, unschedule, due-time publication, archive, restore, and approval invalidation.
10. **Published article revisions:** edit through immutable revisions; detect/classify minor or material changes; review or immediately publish according to permission; inspect revision history and compare snapshots; create corrections and display public corrections.
11. **Dashboard and notifications:** permission-specific dashboard summaries, database notification delivery and reading, a 60-second bell refresh, overdue-review reminders, and batched comment-moderation alerts.
12. **Public portal shell and SSR:** public-only cached navigation/site settings, responsive public layout, SEO metadata and JSON-LD, self-hosted font subsets, Bangla error pages, and anonymous public caching.
13. **Public article and listing pages:** canonical article routes, article content and metadata, 20-item latest/category/tag/location/contributor listings, SSR React pages, and publication-aware cache invalidation.
14. **Homepage and breaking ticker:** curated, ordered homepage sections with source-specific selection, layout-specific mobile-first rendering, shared live breaking headlines, a breaking-news page, and publication/configuration cache invalidation.
15. **Search and related articles:** MySQL ngram full-text search across public articles with category/date filters, one-character title fallback, Bangla result highlighting, and a 30-sentence quality fixture; article pages show pinned and automatically ranked related public stories.
16. **SEO sitemaps and feeds (Chunk 28):** cached monthly/article/category/contributor sitemaps, a 48-hour Google News sitemap, latest/category RSS 2.0 feeds, database-configured robots rules, and consistent Organization/WebSite/NewsArticle JSON-LD.

These are historical project milestones, not a fresh audit of every earlier file in this report-writing task. The article draft/review/revision milestones (items 7–10) are superseded by Chunk 41. The current workflow checks are listed under [Validation](#validation).

## Editorial workflow behavior implemented (historical; superseded by Chunk 41)

Each workflow action locks the article row in a database transaction, checks whether the transition is allowed, authorizes the actor against the locked article, applies the state changes, writes one `article_workflows` row, and schedules notifications after commit. The row lock protects transitions such as claiming from concurrent updates.

The shared state machine guards the allowed source article statuses. Invalid transitions raise `ArticleWorkflowException`; the application renders that as an Inertia flash error or a JSON `409` response. Workflow requests check the relevant coarse permission, while the action re-checks the full policy under the article lock.

Implemented transitions:

| Action           | Behavior                                                                                                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Submit           | Requires a valid working draft, slug, active editorial category, and active author contributor. Marks the revision pending and sets the pending pointer.                   |
| Withdraw         | Returns an unclaimed pending revision to draft; only the submitter or an `edit_any` user may withdraw it.                                                                  |
| Claim            | Assigns an eligible editor and sets claim/deadline timestamps using `editorial.default_review_hours`.                                                                      |
| Release          | Clears the claim and returns an unpublished article to the waiting queue.                                                                                                  |
| Reassign         | Transfers a claim to an active user with `articles.claim`; records an audit event.                                                                                         |
| Request revision | Requires remarks, marks the submitted revision rejected, clones a new working draft, clears the claim, and records the workflow.                                           |
| Approve          | Requires the claimant and `articles.approve`; blocks the article author and any user linked to a contributor in the submitted byline. Records approval and an audit event. |
| Reject           | Requires remarks and approval permission; clears the pending revision and claim and records an audit event.                                                                |
| Reopen           | Clones the rejected revision as a new draft for an `articles.edit_any` user.                                                                                               |

For revisions to an already published article, workflow actions preserve the article’s published status while updating the pending revision and review pointers. Publishing those approved revisions and replacing live pivots is implemented in the following Chunk 19 section.

## Publishing lifecycle implemented (Chunk 19; historical; superseded by Chunk 41)

`PublishRevision` is the sole application action that copies a revision’s content columns into the live `articles` row and replaces the live article pivots. It locks the article and revision, checks approval/pointer/status and manual actor permission, validates the snapshot references and geography, then performs content copy, pivot replacement, revision status/pointer updates, slug history, workflow and audit inserts in one transaction. Any exception rolls the entire transaction back.

The action handles first publication, subsequent approved revisions, scheduled publication (scheduler actor is `null`) and restoration of archived published content. On subsequent publication, the previous published revision becomes superseded, the article’s content-updated timestamp is set, and a slug-history row is added if the slug changed. Restoring from archive rehydrates the existing published revision and its pivots without creating a second published revision.

Scheduling stores an approved revision with its scheduled timestamp and updates the article’s schedule/status. The `scheduled_at` form value is explicitly interpreted as Asia/Dhaka local time and converted to UTC. The `articles:publish-due` command runs every minute with overlap protection, locks due article rows using MySQL `FOR UPDATE SKIP LOCKED`, and invokes the same publish action. A failure is logged and the scheduling editor is notified; the failing article remains unchanged.

Archiving removes homepage placements, deactivates breaking-news rows, clears active claim/schedule state, and records workflow/audit entries in a transaction. Restoring requires both archive and publish permissions and restores content from `published_version_id`. Approval invalidation converts an approved/scheduled unpublished revision to superseded, clones a fresh draft, clears approval/schedule pointers, and records the transition.

### New publishing files — 14

**Actions — 7**

- `app/Domains/Editorial/Actions/PublishRevision.php` — transactional content/pivot publication, revision superseding, slug history, workflow/audit, and restoration from the published snapshot.
- `app/Domains/Editorial/Actions/ScheduleRevision.php` — validates a future Dhaka-local datetime, converts it to UTC, and schedules the approved pending revision.
- `app/Domains/Editorial/Actions/UnscheduleRevision.php` — clears schedule values and returns unpublished scheduled items to approved.
- `app/Domains/Editorial/Actions/PublishDueArticles.php` — claims due article rows safely and runs scheduled publications with per-item logging and editor notification on failure.
- `app/Domains/Editorial/Actions/ArchiveArticle.php` — archives permitted states and removes homepage/breaking-news placement atomically.
- `app/Domains/Editorial/Actions/RestoreArticle.php` — delegates restoration to `PublishRevision`, retaining one authoritative live-content writer.
- `app/Domains/Editorial/Actions/InvalidateApproval.php` — supersedes an un-published approval and clones a new editable draft.

**Event, listener, job — 3**

- `app/Domains/Editorial/Events/ArticlePublished.php` — post-commit event carrying article, revision and actor identifiers.
- `app/Domains/Editorial/Listeners/HandleArticlePublished.php` — clears article/homepage/category/navigation cache entries, notifies the article author, and queues sitemap refresh work.
- `app/Domains/Editorial/Jobs/RefreshArticleSitemap.php` — queued sitemap cache invalidation job. The sitemap generator itself is not present yet, so the job invalidates the future `sitemap:articles` cache key rather than generating XML.

**HTTP, UI, tests — 4**

- `app/Domains/Editorial/Http/Controllers/Admin/ArticlePublishController.php` — thin controller methods for publish, schedule, unschedule, archive, restore and invalidate-approval.
- `app/Domains/Editorial/Http/Requests/Admin/ArticlePublishRequest.php` — route-specific permission checks and Dhaka datetime input validation.
- `resources/js/components/admin/article-publication-panel.tsx` — publication/schedule/archive/restore controls, local Dhaka datetime input, warning and confirmation dialogs.
- `tests/Feature/Domains/Editorial/ArticlePublishingTest.php` — verifies content fields and all pivot types, rollback after a forced post-pivot failure, superseding/slug history, scheduling/unscheduling and due publication, scheduled-failure preservation/notification, archive cleanup/restore, and approval invalidation. It includes `assertArticleInvariants()` to check draft/published revision limits and published pointers.

### Existing files modified for publishing — 6

- `app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php` — supplies permission- and state-dependent publication controls to the article show page.
- `app/Domains/Editorial/Models/Article.php` — documents the scheduled timestamp type; its existing `scopePublicVisible` remains the central public-visibility scope.
- `app/Providers/AppServiceProvider.php` — registers the `ArticlePublished` listener.
- `resources/js/pages/admin/articles/show.tsx` — renders the publication control panel alongside workflow information.
- `routes/admin.php` — registers the six publication lifecycle endpoints.
- `routes/console.php` — registers `articles:publish-due` and its every-minute, without-overlap schedule.

Wayfinder route/action helpers were regenerated for the new endpoints. No migration or dependency changes were needed.

## Workflow files created

The **30 newly created implementation/test files** are grouped below.

### Actions — 11 files

- `app/Domains/Editorial/Actions/ArticleWorkflowAction.php` — shared transactional runner: locks the article, checks the state machine, authorizes the actor, saves the transition, records workflow history, and schedules a notification after commit.
- `app/Domains/Editorial/Actions/CloneRevisionAsDraft.php` — clones revision content and snapshots into a new draft revision, increments its version, sets its base revision and editor, and clears workflow/classification timestamps.
- `app/Domains/Editorial/Actions/SubmitRevision.php` — validates submission prerequisites and moves the current draft into review.
- `app/Domains/Editorial/Actions/WithdrawSubmission.php` — withdraws an unclaimed pending revision.
- `app/Domains/Editorial/Actions/ClaimArticle.php` — claims a pending review and calculates its review deadline from settings.
- `app/Domains/Editorial/Actions/ReleaseClaim.php` — clears an editor’s claim and returns an unpublished item to pending review.
- `app/Domains/Editorial/Actions/ReassignClaim.php` — assigns a claimed review to another eligible editor and logs the reassignment.
- `app/Domains/Editorial/Actions/RequestRevision.php` — records required remarks, rejects the submitted revision, creates a replacement draft, and clears review pointers/claim data.
- `app/Domains/Editorial/Actions/ApproveRevision.php` — approves the pending revision, stores approver/timestamp data, clears the claim, and logs the approval.
- `app/Domains/Editorial/Actions/RejectRevision.php` — rejects a pending revision with required remarks, clears the pending pointer/claim, and logs the rejection.
- `app/Domains/Editorial/Actions/ReopenArticle.php` — opens a rejected item as a new draft revision.

### Exception, state machine, and notification — 4 files

- `app/Domains/Editorial/Exceptions/ArticleWorkflowException.php` — domain error for invalid transitions and invalid workflow revision pointers.
- `app/Domains/Editorial/Services/ArticleStateMachine.php` — maps each action to allowed source article statuses, including the published-revision cases.
- `app/Domains/Editorial/Services/ArticleWorkflowNotifier.php` — schedules database notifications after commit for relevant authors, claim-capable staff, or the new assignee.
- `app/Domains/Editorial/Notifications/ArticleWorkflowNotification.php` — database-channel notification payload for an article workflow event.

### Controllers and requests — 12 files

- `app/Domains/Editorial/Http/Controllers/Admin/ArticleWorkflowController.php` — thin controller methods for the nine workflow endpoints.
- `app/Domains/Editorial/Http/Controllers/Admin/ReviewQueueController.php` — paginated review queue with waiting, mine, all-claimed, and overdue tabs, gated by permissions.
- `app/Domains/Editorial/Http/Requests/Admin/ArticleWorkflowRequest.php` — shared staff/permission check for workflow form requests; full policy authorization is performed again by the action against the locked article.
- `app/Domains/Editorial/Http/Requests/Admin/SubmitRevisionRequest.php` — request authorization and validation for submitting a revision.
- `app/Domains/Editorial/Http/Requests/Admin/WithdrawSubmissionRequest.php` — request authorization and validation for withdrawing.
- `app/Domains/Editorial/Http/Requests/Admin/ClaimArticleRequest.php` — request authorization and validation for claiming.
- `app/Domains/Editorial/Http/Requests/Admin/ReleaseClaimRequest.php` — request authorization and remarks validation for releasing.
- `app/Domains/Editorial/Http/Requests/Admin/ReassignClaimRequest.php` — validates the active target user and verifies the target can claim articles.
- `app/Domains/Editorial/Http/Requests/Admin/RequestRevisionRequest.php` — requires non-empty revision-request remarks.
- `app/Domains/Editorial/Http/Requests/Admin/ApproveRevisionRequest.php` — request authorization and optional approval remarks validation.
- `app/Domains/Editorial/Http/Requests/Admin/RejectRevisionRequest.php` — requires rejection remarks.
- `app/Domains/Editorial/Http/Requests/Admin/ReopenArticleRequest.php` — request authorization for reopening a rejected article.

### Frontend and tests — 3 files

- `resources/js/components/admin/article-workflow-panel.tsx` — Bangla workflow status, claimant/deadline/remarks, and permission-driven action buttons with remarks and reassignment inputs.
- `resources/js/pages/admin/review/index.tsx` — review queue tabs, paginated article list, deadlines, claimant/author labels, and links to article review.
- `tests/Feature/Domains/Editorial/ArticleWorkflowTest.php` — feature tests for transition paths, refusal cases, ownership/byline restrictions, review deadlines, claim conflicts, audit/workflow records, published-article behavior, and invalid-transition flash handling.

## Existing files modified for workflow integration — 9 files

- `app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php` — adds workflow props to article screens, selects the pending revision for review display, and computes claim/editor/permission/remarks data for the UI.
- `app/Domains/Editorial/Models/Article.php` — adds typed PHPDoc metadata for claim and review deadline timestamps.
- `app/Domains/Editorial/Models/ArticleRevision.php` — adds typed PHPDoc metadata for the submission timestamp.
- `app/Domains/Editorial/Policies/ArticlePolicy.php` — adds workflow authorization rules, including submitter-only withdrawal, claimant requirements, approval restrictions, review visibility, and reopen rules.
- `bootstrap/app.php` — renders workflow domain errors as a flash error for web requests or a `409` JSON response.
- `resources/js/layouts/admin-layout.tsx` — adds a permission-gated link to the editorial review queue.
- `resources/js/pages/admin/articles/edit.tsx` — adds the workflow panel to the article edit screen.
- `resources/js/pages/admin/articles/show.tsx` — adds the workflow panel to the article review/show screen.
- `routes/admin.php` — registers the review queue and nine workflow routes. The form requests and actions enforce authorization so invalid transitions can reach the domain error handler.

## Published article revision work implemented (Chunk 20)

Published articles are edited only through a working revision. `StartPublishedEdit` locks the article, refuses to start while a pending revision exists, reuses an existing draft when present, or clones the published snapshot. The clone helper now selects the next version number after the article's highest revision, so rejected or superseded revisions cannot cause duplicate version numbers.

`SaveWorkingDraft` retains its existing safety rule: for a published article it updates only the draft revision and its snapshots; it does not mirror content into live article columns. Slugs remain editable in that draft, and the draft request no longer rejects a slug merely because another article uses it, matching the architecture rule that article IDs—not slugs—are the permanent identity.

`DetectMaterialChange` uses normalized token similarity for headlines, primary-category ID comparison, and word-level Levenshtein distance for body text. The strict thresholds are headline similarity `< 0.8`, category changed, and body difference ratio `> editorial.material_body_threshold` (default `0.15`). The body comparison uses a banded calculation capped at the configured threshold to avoid building a full edit-distance matrix for long article text.

`ClassifyChange` locks and rechecks the published article and its draft. A flagged material edit cannot be downgraded to minor without `articles.classify_override`. An unflagged minor edit by a user with `articles.edit_published` is approved and published inside the classification transaction through the existing `PublishRevision` action; its workflow action is `minor_edit_published`, the prior published revision becomes superseded, content timestamps and slug history are updated, and the publication event remains after-commit. A minor edit without that permission and every material edit enter review while the article and all live content remain published.

Revision history shows paginated versions and the article workflow timeline. Revision snapshots render read-only. The compare endpoint compares headline/summary/metadata, category/tag/author snapshots, and generates word-level add/remove segments for body text. Corrections are append-only, default to the current published revision, can be public or internal, and require `articles.correct`.

The public article route follows the architecture's ID-based identity: `/news/{id}/{slug?}` reads only `Article::scopePublicVisible`, redirects absent or stale slugs to the current canonical slug with HTTP 301, and includes only `publicCorrections` in its Inertia props. This is the minimal article view needed for correction display; the shared public layout, navigation, full SEO/social metadata and other public indexes remain in the planned public portal chunks.

### New Chunk 20 files — 17

**Actions — 3**

- `app/Domains/Editorial/Actions/StartPublishedEdit.php` — locks an article, enforces published-edit authorization and pending-revision exclusion, reuses a working draft or clones the published revision.
- `app/Domains/Editorial/Actions/ClassifyChange.php` — records classification, flags and remarks; enforces override permissions; sends revisions into review or calls the sole live-content writer for eligible minor edits.
- `app/Domains/Editorial/Actions/CreateCorrection.php` — transactionally creates append-only correction records and validates revision ownership.

**Controllers — 4**

- `app/Domains/Editorial/Http/Controllers/Admin/PublishedEditController.php` — starts published edits, returns classification preview data, and accepts classification.
- `app/Domains/Editorial/Http/Controllers/Admin/ArticleRevisionController.php` — renders revision history, read-only snapshots, workflow timeline, and comparison results.
- `app/Domains/Editorial/Http/Controllers/Admin/CorrectionController.php` — creates authorized corrections through its Form Request and Action.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — serves the minimal SSR article page from the public-visible read model and canonicalizes old/missing slugs.

**Requests and services — 4**

- `app/Domains/Editorial/Http/Requests/Admin/ClassifyChangeRequest.php` — validates change type and required classification remarks.
- `app/Domains/Editorial/Http/Requests/Admin/CreateCorrectionRequest.php` — validates correction content and an optional revision belonging to the current article.
- `app/Domains/Editorial/Services/DetectMaterialChange.php` — applies the headline, category and body thresholds.
- `app/Domains/Editorial/Services/ArticleRevisionComparator.php` — prepares field/snapshot differences and word-level body segments.

**New frontend files — 6**

- `resources/js/components/admin/article-correction-form.tsx` — provides the append-only correction form with public/internal selection.
- `resources/js/components/public/article-corrections.tsx` — renders correction notes and text changes with Asia/Dhaka dates.
- `resources/js/pages/admin/articles/revisions/index.tsx` — revision table, comparison selection and workflow timeline.
- `resources/js/pages/admin/articles/revisions/show.tsx` — read-only revision snapshot.
- `resources/js/pages/admin/articles/revisions/compare.tsx` — side-by-side metadata, snapshot and word-level body comparison.
- `resources/js/pages/public/article.tsx` — SSR article content with the public corrections section.

### Existing files modified for Chunk 20 — 14

- `app/Domains/Editorial/Actions/CloneRevisionAsDraft.php` — chooses the next article-wide revision number.
- `app/Domains/Editorial/Actions/PublishRevision.php` — adds the narrowly authorized immediate minor-edit publish entry point, workflow remarks/action, and content-updated timestamp handling.
- `app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php` — exposes published-edit availability and correction records while retaining live/draft separation.
- `app/Domains/Editorial/Http/Requests/Admin/SaveArticleDraftRequest.php` — does not require globally unique slugs.
- `app/Domains/Editorial/Models/Article.php` — adds the public corrections relationship and timestamp types.
- `app/Domains/Editorial/Models/ArticleRevision.php` — adds datetime property types for revision history data.
- `app/Domains/Editorial/Models/ArticleWorkflow.php` and `Correction.php` — add datetime property types used by the timeline and corrections.
- `app/Domains/Editorial/Policies/ArticlePolicy.php` — authorizes starting/classifying published edits, draft updates, correction creation and revision-history reads.
- `resources/js/components/admin/article-draft-form.tsx` — adds save-before-classify, automatic material-change preview and the classification dialog.
- `resources/js/pages/admin/articles/show.tsx` — adds published edit, history and correction entry points and displays staff-visible correction records.
- `routes/admin.php` and `routes/public.php` — register published edit/classification/history/compare/correction endpoints and the canonical public article route.
- `tests/Feature/Domains/Editorial/ArticlePublishingTest.php` — adds classification, publish/review, override, strict thresholds, rejection preservation, history comparison, correction and public canonicalization tests.
  Wayfinder helpers were regenerated for the added routes. No migrations or package changes were needed.

## Dashboard and internal notifications implemented (Chunk 21)

The admin dashboard is now backed by `DashboardController`; each widget is included only when the authenticated staff user has its required permission. Reporter widgets count that user's drafts and returned articles. Editorial widgets show waiting, personally claimed, and overdue reviews. Publishers see approved revisions awaiting publication, scheduled revisions, and today's publication count using Dhaka-local day boundaries converted to UTC. Comment moderators see pending-comment totals. Analytics users receive the intentionally empty top-articles placeholder until Chunk 33.

Workflow notifications use Laravel's database channel and are dispatched from the existing after-commit workflow hook. Submission alerts go to active `articles.claim` holders; claims, revision requests, approvals, and rejections reach the author as specified. Approval also notifies active `articles.publish` holders while the article is not yet published. Publish events notify the author. A failed scheduled publish notifies the scheduling actor recorded in `article_workflows` and active publishers. The failure notification remains logged if notification delivery itself fails.

The notification center paginates the current staff user's own notifications, supports marking one or all as read, and scopes reads by the authenticated user. The admin header bell shows unread count and recent unread items; it refreshes only the `notifications` Inertia prop every 60 seconds. Notification URLs are restricted to internal `/admin/` destinations before being passed to the client.

Overdue reviews are checked hourly and notify active `articles.reassign` holders. Pending comments created in the preceding 15 minutes are batched into one alert per active `comments.moderate` holder every 15 minutes. The comment notification has no destination yet; its moderation page and originating public comment flow remain in the planned comments chunk.

### New Chunk 21 files — 18

**Dashboard, notifications and recipients — 5**

- `app/Domains/Editorial/Http/Controllers/Admin/DashboardController.php` — assembles only permission-authorized dashboard widgets and their counts/lists.
- `app/Domains/Notifications/Http/Controllers/Admin/NotificationController.php` — paginates personal notifications and safely marks one or all read.
- `app/Domains/Notifications/NewsroomNotification.php` — shared database-channel payload, localized display fields and internal article destination.
- `app/Domains/Notifications/Services/NotificationRecipientResolver.php` — resolves active staff holders of one or more permissions.
- `app/Domains/Notifications/Actions/NotifyOverdueReviews.php` — hourly scan and notification dispatch for overdue claimed reviews.

**Notification types and batching — 10**

- `app/Domains/Notifications/ArticleSubmitted.php` — alerts review claimants about new submissions.
- `app/Domains/Notifications/ArticleClaimed.php` — tells the author that review has started.
- `app/Domains/Notifications/RevisionRequested.php` — sends the author the revision request and remarks.
- `app/Domains/Notifications/ArticleApproved.php` — informs the author and, before publication, publishers.
- `app/Domains/Notifications/ArticleRejected.php` — informs the author of rejection and remarks.
- `app/Domains/Notifications/ArticlePublished.php` — informs the author after publication commits.
- `app/Domains/Notifications/ScheduledPublishFailed.php` — alerts the scheduling actor and publishers when due publication fails.
- `app/Domains/Notifications/ReviewOverdue.php` — alerts reassignment-permission holders about an expired review deadline.
- `app/Domains/Notifications/CommentAwaitingModeration.php` — batched pending-comment summary for moderators.
- `app/Domains/Notifications/Actions/NotifyCommentModerators.php` — aggregates pending comments from the last 15 minutes.

**Frontend and tests — 3**

- `resources/js/pages/admin/notifications/index.tsx` — personal notification list, pagination, read actions and read-all control.
- `resources/js/types/notifications.ts` — shared notification item and bell summary types.
- `tests/Feature/Domains/Notifications/DashboardNotificationTest.php` — checks workflow recipient targeting, remark delivery, dashboard widget visibility, notification ownership, overdue reminders and moderator batching.

### Existing files modified for Chunk 21 — 11

- `app/Domains/Editorial/Actions/PublishDueArticles.php` — resolves the scheduler from the schedule workflow and notifies the scheduler plus active publishers on failure.
- `app/Domains/Editorial/Listeners/HandleArticlePublished.php` — sends the typed author publication notice.
- `app/Domains/Editorial/Models/ArticleRevision.php` — documents the scheduled timestamp type used by dashboard data.
- `app/Domains/Editorial/Services/ArticleWorkflowNotifier.php` — dispatches typed submission, claim, revision-request, approval and rejection notifications after commit.
- `app/Http/Middleware/HandleInertiaRequests.php` — shares only the current staff user's unread count and latest five unread notifications.
- `routes/admin.php` — registers dashboard and notification list/read/read-all endpoints.
- `routes/console.php` — registers hourly overdue-review and every-15-minute comment-notification commands.
- `resources/js/layouts/admin-layout.tsx` — adds the notification bell, recent unread dropdown and 60-second partial reload.
- `resources/js/pages/admin/dashboard.tsx` — renders only the permission-specific dashboard widgets.
- `resources/js/types/index.ts` — exports notification UI types.
- `tests/Feature/Domains/Editorial/ArticlePublishingTest.php` — verifies publish and scheduled-failure notification recipients.

Wayfinder helpers were regenerated with form helpers enabled. No migrations, package changes, or SQLite-specific code were added.

## Super-admin permission correction

The normal `RolePermissionSeeder` previously gave `super_admin` only user, role, settings, audit-log and analytics permissions, while only the local `DemoSeeder` expanded that role. The regular seeder now assigns every permission in `Permission::NAMES`, matching the expected full administrative access. It also clears each affected role's cached user permissions after syncing, so an already-running staff account does not keep a stale permission list.

The configured local database was updated with `php artisan db:seed --class=RolePermissionSeeder`; verification reported **30 of 30** permissions on the `super_admin` role. The feature tests now assert this full role matrix and verify that reseeding refreshes a cached super-admin permission set.

The admin sidebar's News item now links to the existing article index and is shown to users with `articles.create`, `articles.edit_own`, or `articles.edit_any`. The index controller already enforced that same permission set on the server; a feature test now verifies allowed users can open it and unrelated staff receive 403.

## Historical validation — RBAC and dashboard work

The following checks passed after the RBAC follow-up:

- `composer lint` — passed.
- `composer types:check` — passed with zero PHPStan errors. PHP printed a non-fatal warning that the optional PHPStan turbo extension could not be loaded in this runtime.
- `php artisan test --compact` — **137 tests, 878 assertions passed**.
- `npm run test` — **3 test files and 5 tests passed**.
- `npm run check` — all frontend formatting and lint checks passed.
- `npm run types:check` — passed.
- `npm run build` and `npm run build:ssr` — both completed successfully. Vite printed a non-fatal notice that optional `fontaine` is not installed.
- `php artisan route:list --path=admin/notifications` — confirms the notification list, read, and read-all routes.
- `php artisan schedule:list` — confirms due publishing every minute, overdue review reminders hourly, and comment moderation alerts every 15 minutes.
- `git diff --check` — passed.

## Public portal shell and SSR implemented (Chunk 22)

Public routes now receive an ordered, cached navigation tree and a limited set of public site settings; those values are not shared on admin pages. Navigation includes active, menu-visible system-view entries and editorial categories in display order. The public shell supplies Bangla date formatting, responsive navigation and mobile drawer, breaking-news slot, static footer links, and the Bangla copyright year. Server-provided SEO data is rendered through a reusable head component with canonical, Open Graph, Twitter, and JSON-LD metadata.

The home, public article and configured static pages provide metadata from the server. Bangla 404 and 500 Inertia pages are present. Hind Siliguri is bundled locally with Bengali/Latin subsets, swap display, and preload support. Public GET/HEAD responses get configurable short-lived caching only when anonymous and free of response cookies; authenticated, flashed, cookie-bearing and error responses are private/no-store. Standard Laravel CSRF middleware remains enabled, with request-only sessions for anonymous public reads so those cacheable responses do not need to set session/XSRF cookies.

The existing SSR entry was missing its `renderToString` callback, which meant the SSR server did not produce server-rendered page HTML. That entry was corrected and the response was checked over HTTP against the production SSR server for rendered Bangla content, metadata, JSON-LD, navigation and hydration data. The Vite `public/hot` development marker can route requests away from production SSR during this check; it was temporarily moved and restored, and existing development servers were left running.

### New Chunk 22 files — 14

- `app/Domains/Editorial/Http/Controllers/Public/HomeController.php` — assembles server-side homepage content and SEO props.
- `app/Domains/Settings/Http/Controllers/Public/PublicPageController.php` — serves the allow-listed informational pages with server-provided SEO.
- `app/Domains/Settings/Services/PublicSiteSettings.php` — exposes the small branding, footer, social and calendar settings subset needed publicly.
- `app/Domains/Taxonomy/Services/NavigationBuilder.php` — caches and assembles the active, ordered, menu-visible system-view/editorial navigation tree.
- `app/Http/Middleware/PublicCacheHeaders.php` — sets safe cache headers for eligible public-route responses.
- `app/Http/Middleware/StartSessionForPublicRequests.php` — provides request-only sessions to anonymous public GET/HEAD requests while retaining the standard CSRF middleware.
- `app/Support/Http/PublicRequestState.php` — tracks the anonymous request-only session state for cache/cookie handling.
- `resources/js/components/public/seo-head.tsx` — renders server-provided title, canonical, social metadata and JSON-LD.
- `resources/js/layouts/public-layout.tsx` — responsive Bangla public shell, category navigation, mobile menu, ticker slot and footer.
- `resources/js/pages/public/static-page.tsx` — renders configured informational pages.
- `resources/js/pages/public/errors/404.tsx` — Bangla not-found page.
- `resources/js/pages/public/errors/500.tsx` — Bangla server-error page.
- `resources/js/types/public.ts` — public navigation, settings and SEO prop types.
- `tests/Feature/PublicSiteTest.php` — covers navigation ordering/system-view links, SEO, static pages, error handling and public cache behavior.

### Existing files modified for Chunk 22 — 17

- `.env.example` — documents the public cache lifetime setting.
- `README.md` — documents SSR operation/supervision and public caching/session behavior.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — provides article SEO and canonical props.
- `app/Domains/Settings/Models/SiteSetting.php` — adds/uses public-setting access and cache invalidation behavior.
- `app/Http/Middleware/HandleInertiaRequests.php` — shares navigation and public settings only on public routes.
- `app/Support/Bangla/BanglaFormatter.php` — provides Bangla date/year formatting for the public shell.
- `bootstrap/app.php` — registers public cache/session middleware and renders Bangla Inertia error responses.
- `config/cache.php` — defines the configurable public response-cache lifetime.
- `resources/css/app.css` — configures local Bangla font faces and typography.
- `resources/js/app.tsx` — maps public page layouts and SEO/public props.
- `resources/js/pages/public/article.tsx` — adds server SEO head to article pages.
- `resources/js/pages/public/home.tsx` — adds the public layout and SEO to the homepage.
- `resources/js/ssr.tsx` — registers the public layout and the required React SSR render callback.
- `resources/js/types/ui.ts` — extends shared UI/Inertia props for public settings and navigation.
- `resources/views/app.blade.php` — preloads the local font assets.
- `routes/public.php` — registers the homepage, article and static-page public routes.
- `vite.config.ts` — configures locally bundled Bengali/Latin font subsets.

### Chunk 22 validation

- `composer test` — passed: 142 tests, 956 assertions.
- `npm run check` — passed.
- `npm run types:check` — passed.
- `npm run build:ssr` — passed.
- Lighthouse SEO audit of `http://127.0.0.1:8000/` — **100/100**.
- HTTP SSR verification confirmed rendered Bangla page text, title template, description, canonical, Open Graph, JSON-LD and hydration data; anonymous response caching was present and `Set-Cookie` was absent.
- Generated font CSS contains the Bengali Unicode range and uses local build assets.
- The optional `fontaine` optimization warning is non-fatal.

## Public article and listing pages implemented (Chunk 23)

The public article route now caches published article data for five minutes and rejects anything outside `Article::scopePublicVisible`. Missing and stale slugs redirect with HTTP 301 to the canonical route. Article props include the primary-category breadcrumb chain, linked contributor bylines, published/updated dates, featured image caption and credit, sponsored label, tags, location links, and public corrections. The Open Graph image uses the 1200-pixel media variant when available. JSON-LD emits both `NewsArticle` and `BreadcrumbList`. The page adds Facebook, WhatsApp, X and copy-link sharing, and leaves explicit related-article, comments and advertising slots for their later chunks.

Public listing controllers now serve `/latest`, `/category/{slug}`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, and `/contributor/{slug}`. All listing queries use the public-visible scope, select only card fields, eager-load category/media/first byline data, sort newest-first, and paginate 20 items. Category listings include the selected editorial category, active editorial descendants, and secondary-category matches; their direct subcategories are rendered as chips. Tag, location and active contributor pages use their corresponding live relationships. Shared listing and article card components render these results using generated Wayfinder routes.

List payloads are cached for 60 seconds with page-specific keys and a cache-version namespace. Publishing increments the namespace and forgets the article cache; archiving also invalidates the article and list caches, and adding a public correction invalidates the relevant article cache. A discovered paginator mutation bug was avoided by mapping cached paginator items into a response payload without mutating the cached paginator.

The browser check exposed a server/client hydration mismatch from Sonner's notification region. Its render is now deferred until after hydration, preventing the public SSR page from hydrating against a different notification tree.

### New Chunk 23 files — 10

- `app/Domains/Editorial/Services/PublicArticleCache.php` — manages five-minute article cache entries, 60-second page-keyed list entries, and list-version invalidation.
- `app/Domains/Editorial/Services/PublicArticleListings.php` — queries and paginates public articles with selected columns and eagerly loaded card relationships.
- `app/Domains/Editorial/Services/PublicListingPage.php` — composes shared listing SEO, breadcrumbs, article data and optional profile/category props.
- `app/Domains/Editorial/Http/Controllers/Public/LatestController.php` — serves the newest published articles.
- `app/Domains/Taxonomy/Http/Controllers/Public/CategoryController.php` — serves category trees, descendant/secondary-category articles and subcategory chips.
- `app/Domains/Taxonomy/Http/Controllers/Public/TagController.php` — serves published articles linked to a tag.
- `app/Domains/Geography/Http/Controllers/Public/LocationController.php` — serves published articles for a division or district.
- `app/Domains/Contributors/Http/Controllers/Public/ContributorController.php` — serves active contributor profiles and their published articles.
- `resources/js/components/public/article-list.tsx` — renders reusable article cards and localized pagination.
- `resources/js/pages/public/listing.tsx` — renders SEO, breadcrumbs, category chips, contributor profile data and the shared article list.

### Existing files modified for Chunk 23 — 11

- `app/Domains/Editorial/Actions/ArchiveArticle.php` — invalidates public article/list caches after the archive transaction commits.
- `app/Domains/Editorial/Actions/CreateCorrection.php` — forgets the article cache after a public correction is saved.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — adds article caching, public relationships, 1200px OG imagery, breadcrumbs and both structured-data types.
- `app/Domains/Editorial/Listeners/HandleArticlePublished.php` — invalidates public article/list caches after publication.
- `app/Domains/Editorial/Models/Article.php` — adds a first-byline relation for listing cards.
- `app/Domains/Media/Models/Media.php` — adds a typed width-variant existence check.
- `resources/js/app.tsx` — defers Sonner's notification region until after hydration.
- `resources/js/pages/public/article.tsx` — renders breadcrumbs, contributor links, sharing, tags, locations and future content slots.
- `routes/public.php` — registers latest, category, tag, division, district and contributor routes.
- `tests/Feature/Domains/Editorial/ArticlePublishingTest.php` — verifies article/list cache invalidation after publication and archival.
- `tests/Feature/PublicSiteTest.php` — verifies visibility, redirects, structured-data shape and image variant, category descendants/secondary matches, and all listing routes.

### Chunk 23 validation

- `composer lint` and `composer types:check` — passed; PHPStan reported zero errors.
- `php artisan test` — passed: 146 tests, 1,078 assertions.
- `npm run check` and `npm run types:check` — passed.
- `npm run build:ssr` — passed.
- Targeted public/publishing tests — passed: 24 tests, 354 assertions.
- `git diff --check` — passed.
- Optional PHPStan turbo-extension and Vite `fontaine` warnings remain non-fatal environment notices.

## Homepage rendering and breaking ticker implemented (Chunk 24)

The public homepage now uses `HomepageBuilder` to cache the built result under `home:v1` for 60 seconds. Active sections are ordered by display order and ID. Manual sections include only live homepage placements whose article is publicly visible and whose inclusive start/end window contains the current time. Latest sections query the newest publicly visible articles. Category sections put live pinned placements first, then fill from the active editorial source category and its active editorial descendants, including articles matched through primary or secondary category relationships. Every section is capped at `max_items`; duplicate article IDs are removed across the page, including articles already shown in the lead section. Card queries select only required fields and eager-load category, media, and first byline data.

The homepage controller now belongs to the Homepage domain and passes built sections alongside its server-rendered SEO data. The React homepage renders `lead` (one feature plus up to four compact articles), `grid-4`, `list`, `category-block`, and `ticker-list` layouts. The existing seeded `grid` layout value is supported as a compatible four-column grid. Empty homepage configurations show an explicit Bangla empty state.

`BreakingNewsBuilder` caches live ticker items for 30 seconds. It filters inactive entries, entries outside their time window, and entries whose articles are not publicly visible; then orders the results and uses `headline_override` or the article headline. The shared `breakingNews` Inertia prop is available on every public route. The public layout displays a responsive horizontally scrollable ticker only when it has entries; each headline links to its canonical article route. `GET /breaking` renders the current items with article imagery and summaries and advertises a 30-second public response cache lifetime.

Cache invalidation now covers article publication and archival, homepage section/item model changes, category changes affecting category-based sections, and breaking-news model changes. Archive invalidation explicitly clears both homepage and ticker caches because its breaking-entry deactivation is a bulk update and bypasses model events.

### New Chunk 24 files — 8

- `app/Domains/Homepage/Services/HomepageBuilder.php` — assembles cached homepage sections, source-specific article selections, category descendants, deduplication and item limits.
- `app/Domains/BreakingNews/Services/BreakingNewsBuilder.php` — builds cached live ticker/listing payloads and article links.
- `app/Domains/Homepage/Http/Controllers/Public/HomeController.php` — serves homepage SEO props and the built section data.
- `app/Domains/BreakingNews/Http/Controllers/Public/BreakingController.php` — serves the current breaking-news page.
- `resources/js/components/public/breaking-ticker.tsx` — renders the shared ticker or hides it when there are no live entries.
- `resources/js/components/public/homepage-sections.tsx` — renders the configured section layouts with generated Wayfinder article/category links.
- `resources/js/pages/public/breaking.tsx` — renders breaking headlines, article images and summaries.
- `tests/Feature/HomepageAndBreakingNewsTest.php` — tests category pins/tree results, source ordering, caps, deduplication, scheduled windows, live ticker filtering, headline fallback and public sharing.

### Existing files modified for Chunk 24 — 15

- `app/Domains/BreakingNews/Models/BreakingNews.php` — invalidates the ticker cache when a breaking-news record is saved or deleted.
- `app/Domains/Editorial/Actions/ArchiveArticle.php` — clears homepage and breaking caches after archiving.
- `app/Domains/Editorial/Listeners/HandleArticlePublished.php` — clears homepage and breaking caches after publication.
- `app/Domains/Editorial/Services/PublicArticleListings.php` — shares the selected-card-fields query setup and card serializer with homepage and ticker builders.
- `app/Domains/Homepage/Models/HomepageItem.php` — invalidates the homepage cache when placements change.
- `app/Domains/Homepage/Models/HomepageSection.php` — invalidates the homepage cache when section configuration changes.
- `app/Domains/Taxonomy/Models/Category.php` — invalidates homepage data when a category tree or active category changes.
- `app/Http/Middleware/HandleInertiaRequests.php` — shares live breaking ticker props on every public route.
- `app/Http/Middleware/PublicCacheHeaders.php` — sets the breaking page response cache lifetime to 30 seconds.
- `resources/js/components/public/article-list.tsx` — reuses the shared public article-card type.
- `resources/js/layouts/public-layout.tsx` — renders the live ticker within the public shell.
- `resources/js/pages/public/home.tsx` — replaces placeholder homepage copy with configured sections.
- `resources/js/types/public.ts` — defines homepage, article-card and breaking-news prop shapes.
- `routes/public.php` — routes the homepage through its Homepage controller and adds `GET /breaking`.
- `tests/Feature/Domains/Editorial/ArticlePublishingTest.php` — verifies archiving removes entries from both cached public views.

The former `app/Domains/Editorial/Http/Controllers/Public/HomeController.php` was removed after the public route moved to the Homepage domain. Wayfinder's generated route helpers are regenerated from the route definitions and were verified by the frontend build.

### Chunk 24 validation

- `composer lint` and `composer types:check` — passed; PHPStan reported zero errors.
- `php artisan test` — passed: 149 tests, 1,160 assertions.
- Targeted homepage, ticker and publishing tests — passed: 20 tests, 277 assertions.
- `npm run check` and `npm run types:check` — passed.
- `npm run build:ssr` — passed.
- `git diff --check` — passed.
- The optional PHPStan turbo-extension and Vite `fontaine` warnings remain non-fatal environment notices.

## Chunk 25 — reader accounts and bookmarks

Reader identity is separate from staff identity: Fortify remains on the `web` guard and staff `users` broker, while public readers use the `reader` session guard, `readers` provider and `readers` password broker backed by `reader_password_reset_tokens`. Reader routes stay under `/account`; reader-only authentication does not grant `/admin` access or replace the staff session. Reader logout removes only the reader guard's authentication state.

Registration and login use Bangla validation feedback and rate limits. Registration sends the custom reader email-verification notification and signs the reader into the reader guard. Signed verification links validate the reader ID and email hash. Password reset requests use the reader broker and return a non-enumerating status; reset notifications and email verification notifications are reader-specific. Profile updates cover name, phone and the existing media ID for the avatar; password changes require the current password.

Only verified readers can bookmark articles. The bookmark endpoints verify that the article is publicly visible, use the unique reader/article relationship for repeat-safe saves, and remove only the current reader's bookmark. Bookmark listing omits articles that are no longer public. Public article data includes the signed-in reader's saved-state flag, and the article page offers a save/remove button or directs guests/unverified readers to login/verification. Public and account pages receive the minimal reader summary through shared Inertia props, and reader pages use the public layout. Reader UI includes registration, login, verification notice/resend, forgot/reset password, profile/password update and saved-article pages.

### Chunk 25 files added

- `app/Http/Middleware/EnsureReaderIsVerified.php` — redirects unverified readers from bookmark actions to the reader verification notice.
- `app/Domains/Readers/Notifications/ReaderVerifyEmail.php` and `ReaderPasswordReset.php` — reader-specific verification and reset email content/actions.
- `app/Domains/Readers/Http/Requests/ReaderRegisterRequest.php`, `ReaderLoginRequest.php`, `ReaderForgotPasswordRequest.php`, `ReaderResetPasswordRequest.php`, `ReaderProfileUpdateRequest.php`, and `ReaderPasswordUpdateRequest.php` — reader form validation and authorization.
- `app/Domains/Readers/Http/Controllers/Public/ReaderAuthController.php` — register, login and reader-only logout.
- `app/Domains/Readers/Http/Controllers/Public/ReaderVerificationController.php` — verification notice, signed verification and resend.
- `app/Domains/Readers/Http/Controllers/Public/ReaderPasswordController.php` — reader password reset-link and reset-token flows.
- `app/Domains/Readers/Http/Controllers/Public/ReaderAccountController.php` — reader profile and password changes.
- `app/Domains/Readers/Http/Controllers/Public/ReaderBookmarksController.php` — paginated reader bookmark listing filtered to public articles.
- `app/Domains/Engagement/Http/Controllers/Public/BookmarkController.php` — repeat-safe bookmark creation and reader-scoped deletion.
- `resources/js/components/reader/page-shell.tsx` — shared reader page container.
- `resources/js/components/public/article-bookmark-button.tsx` — public article save/remove and guest/verification prompts.
- `resources/js/pages/reader/register.tsx`, `login.tsx`, `verify-email.tsx`, `forgot-password.tsx`, `reset-password.tsx`, `profile.tsx`, and `bookmarks.tsx` — Bangla reader account screens.
- `tests/Feature/Domains/Readers/ReaderAccountTest.php` — registration/notification, guard separation/logout, staff login isolation, verification-gated bookmarks, bookmark uniqueness/removal and shared reader props.

### Chunk 25 existing files updated

- `config/auth.php` — registers reader guard/provider/password broker without changing staff defaults.
- `bootstrap/app.php` — reader-aware guest/authenticated redirects and preserves the other guard at reader logout.
- `app/Domains/Readers/Models/Reader.php` — email verification contract and custom notification dispatch.
- `routes/reader.php` and `routes/public.php` — reader account routes and verified-reader bookmark endpoints with throttles.
- `app/Http/Middleware/HandleInertiaRequests.php` — shares navigation/site/ticker/reader data on public and reader routes.
- `resources/js/app.tsx` and `resources/js/ssr.tsx` — assign reader pages to the public layout in client rendering and SSR.
- `resources/js/layouts/public-layout.tsx` — reader login/register links and account/bookmark/logout navigation.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — includes per-reader bookmark state without caching personalized data.
- `resources/js/pages/public/article.tsx` — renders the bookmark control on article pages.
- `resources/js/types/public.ts` and `resources/js/types/ui.ts` — describe reader summary props.
- `app/Http/Middleware/PublicCacheHeaders.php` — marks all reader account responses private and non-cacheable.
- Wayfinder helpers were regenerated with `php artisan wayfinder:generate --with-form`. Reader controller endpoint methods use distinct names so generated form helper names do not collide with GET action names.

### Chunk 25 validation

- Reader feature tests — passed: 8 tests, 92 assertions.
- Full `php artisan test` — passed: 157 tests, 1,252 assertions.
- `composer lint` and `composer types:check` — passed; PHPStan reported zero errors.
- `npm run check` and `npm run types:check` — passed.
- `npm run build:ssr` — passed for both client and SSR bundles.
- `git diff --check` — passed.
- Non-fatal local notices remain for the optional PHPStan turbo extension and Vite's optional `fontaine` font fallback package.

## Chunk 26 — homepage curation and breaking-news CMS

The admin CMS now manages homepage sections, placements, and breaking-news entries. Each part of the CMS is protected by its own server-side permission (`homepage.manage` or `breaking_news.manage`). The shared published-article search endpoint accepts either permission, so a breaking-news-only manager can select stories without receiving homepage-management access.

Homepage section management supports create, edit, delete, activate/deactivate, source selection (`manual`, `latest`, or `category`), category selection, layout selection, maximum item count, and drag-and-drop ordering. Homepage items can be added from currently published articles, marked featured, scheduled with start/end times in Dhaka time, reordered within a section, or removed. Category and manual source restrictions are enforced by the manager; all article publication state is checked again inside the transaction.

Breaking-news management supports published-story search and selection, optional headline overrides, active state, Dhaka-time start/end scheduling, drag-and-drop ordering, editing and deletion. An existing item may be disabled if its article is later archived or unpublished, but it cannot be activated again until a published article is selected. This preserves the published-only rule while allowing editors to clean up stale ticker entries.

All management mutations run through transactional action classes. They lock the relevant section/item/article rows, validate the full reorder set and article eligibility, write append-only audit entries, and clear the associated homepage or ticker cache after successful changes. Only one homepage placement per section can be featured; featured items are prioritized within selected manual/category placements and the public homepage highlights a featured item only when it is actually included in the rendered section.

### Chunk 26 files added — 17

**Actions**

- `app/Domains/Homepage/Actions/ManageHomepageSections.php` — transactional homepage section save/delete/reorder, audit logging, and cache invalidation.
- `app/Domains/Homepage/Actions/ManageHomepageItems.php` — published-only placement creation; item edit/delete/reorder; featured-item exclusivity; time-window validation; auditing and cache invalidation.
- `app/Domains/BreakingNews/Actions/ManageBreakingNews.php` — published-only breaking entry creation/replacement, schedule validation, stale-entry deactivation, delete/reorder, audit logging, and ticker cache invalidation.

**Controllers and requests**

- `app/Domains/Homepage/Http/Controllers/Admin/HomepageController.php` — supplies sections, items, categories, layout choices and source choices to the Inertia page.
- `app/Domains/Homepage/Http/Controllers/Admin/HomepageSectionController.php` — handles section create/update/delete/reorder.
- `app/Domains/Homepage/Http/Controllers/Admin/HomepageItemController.php` — handles story placement, featured/schedule updates, deletion and per-section reorder.
- `app/Domains/Homepage/Http/Controllers/Admin/PublishedArticleSearchController.php` — permission-checks and returns a bounded list of currently public stories for either CMS.
- `app/Domains/BreakingNews/Http/Controllers/Admin/BreakingNewsController.php` — provides breaking-entry listing and mutation endpoints.
- `app/Domains/Homepage/Http/Requests/Admin/SaveHomepageSectionRequest.php` — validates section names/slugs, source/layout/category and item caps.
- `app/Domains/Homepage/Http/Requests/Admin/SaveHomepageItemRequest.php` — validates article selection and placement updates.
- `app/Domains/Homepage/Http/Requests/Admin/ReorderHomepageRequest.php` — validates complete section/item reorder payloads.
- `app/Domains/BreakingNews/Http/Requests/Admin/SaveBreakingNewsRequest.php` — validates published story selection, unique article use, headline and schedule fields.
- `app/Domains/BreakingNews/Http/Requests/Admin/ReorderBreakingNewsRequest.php` — validates breaking-entry ordering payloads.

**Frontend and tests**

- `resources/js/components/admin/published-article-search.tsx` — reusable permission-aware async search/selection UI with response validation and surfaced request errors.
- `resources/js/pages/admin/homepage/index.tsx` — section/item management interface, featured toggles, Dhaka-time placement windows, published-story addition and sorting.
- `resources/js/pages/admin/breaking-news/index.tsx` — breaking ticker management interface with published-story selection, headline override, active state, Dhaka-time windows, editing and sorting.
- `tests/Feature/HomepageAndBreakingNewsAdminTest.php` — verifies permission separation, shared published-only search, published-only creation, disabled stale-entry handling, audit entries, reorder persistence and cache invalidation.

### Existing files updated for Chunk 26 — 8

- `routes/admin.php` — registers homepage and breaking-news management routes under their distinct permission gates and the shared article-search endpoint.
- `resources/js/layouts/admin-layout.tsx` — shows Home Page and Breaking News navigation only to staff with their corresponding permissions.
- `app/Domains/Homepage/Services/HomepageBuilder.php` — prioritizes featured placements and exposes a featured article only when it is included in the section result.
- `resources/js/components/public/homepage-sections.tsx` — highlights featured stories and uses them as the lead where applicable.
- `resources/js/types/public.ts` — adds the featured article identifier to the homepage section payload type.
- `app/Domains/BreakingNews/Models/BreakingNews.php`, `app/Domains/Homepage/Models/HomepageItem.php`, and `app/Domains/Homepage/Models/HomepageSection.php` — add explicit model-property typing used by the CMS and static analysis.

The existing public homepage/breaking-news feature test file also gained a focused assertion that a featured manual placement is prioritized and remains inside the configured item cap. Wayfinder route helpers are generated by the project's Vite integration during builds and were type-checked with the new pages.

### Chunk 26 validation

- Full `php artisan test` — passed: **162 tests, 1,315 assertions**.
- `composer lint` and `composer types:check` — passed; PHPStan reported zero errors.
- `npm run check` and `npm run types:check` — passed.
- `npm run build:ssr` — passed for client and SSR bundles.
- `git diff --check` — passed.
- Non-fatal local notices remain for the optional PHPStan turbo extension and Vite's optional `fontaine` font fallback package.

## Chunk 27 — Bangla search and related articles

The public `GET /search` page searches only publicly visible articles. `ArticleSearch` sanitizes user-supplied Boolean syntax, requires all sanitized terms in MySQL Boolean full-text mode, applies editorial-category and Asia/Dhaka date filters, ranks by relevance and publication date, and uses title `LIKE` for a one-character query. Results include plain-text snippets and Bangla highlighting. The route is throttled and the controller validates all filters.

Article pages now render pinned `relatedLink` targets first when those targets are public, followed by automatic recommendations based on shared tags and primary category. Recommendations favor stories published within the last 30 days, exclude the source article and unpublished content, and are cached for ten minutes with a maximum of six items.

### Chunk 27 files added — 7

- `app/Domains/Editorial/Services/ArticleSearch.php` — sanitized MySQL ngram full-text queries, filters, relevance ordering and snippets.
- `app/Domains/Editorial/Services/RelatedArticles.php` — pinned and automatically ranked related-public-article selection with ten-minute caching.
- `app/Domains/Editorial/Http/Controllers/Public/SearchController.php` — validates search inputs and builds the Inertia search-page payload.
- `resources/js/components/public/related-articles.tsx` — renders related article cards.
- `resources/js/pages/public/search.tsx` — Bangla search form, filters, highlighted results and pagination.
- `tests/Fixtures/bangla-search-sentences.php` — 30 authored Bangla fixture sentences over ten topic queries.
- `tests/Unit/ArticleSearchTest.php` — MySQL full-text quality, public-only behavior, one-character fallback, filters and related-article tests.

### Existing code files updated for Chunk 27 — 4

- `routes/public.php` — adds the throttled public search route.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — loads and supplies related article cards.
- `app/Domains/Editorial/Models/Article.php` — adds explicit type declarations for search-selected article fields.
- `resources/js/pages/public/article.tsx` — renders the related articles section.

### Documentation updated for Chunk 27 — 2

- `README.md` — documents MySQL `ngram_token_size=2` and when to rebuild full-text indexes.
- `docs/search-quality.md` — records expected and observed fixture hit counts.

An initial quality-test failure exposed a bigram collision: the traffic sentence's word “প্রধান” shares ngrams with the “ধান” query. The unrelated fixture wording was changed to “ব্যস্ত” so the test measures intended topic hits rather than this artificial collision.

### Chunk 27 validation

- `php artisan test --compact tests/Unit/ArticleSearchTest.php` — passed: 5 tests, 216 assertions.
- `php artisan test` — passed: **167 tests, 1,531 assertions**.
- `composer lint` — passed.
- `composer types:check` — passed with zero PHPStan errors; the optional turbo extension emitted a non-fatal local warning.
- `npm run build:ssr` — passed for client and SSR bundles; Wayfinder route types were generated.
- `npm run check` — passed: formatting and lint checks.
- `npm run types:check` — passed.
- `git diff --check` — passed.
- The Vite build emitted the existing optional `fontaine` fallback notice; it did not prevent successful builds.

## Chunk 28 — SEO sitemaps, feeds and structured data

The SEO controllers live under the Settings domain. The cached sitemap index lists monthly article maps, category and contributor maps, and the news map. Article maps include only publicly visible articles; category and contributor maps include only active editorial categories and contributor profiles. The Google News map includes only articles with a publication time in the previous 48 hours and emits the configured publication name with `bn` language.

RSS 2.0 supports the latest 50 public articles and active editorial category feeds, preserving the full summary and adding a featured-image enclosure when present. `/robots.txt` reads `robots.rules`, always disallows `/admin`, `/account`, and `/search`, and appends the absolute sitemap URL. The former static `public/robots.txt` was removed so production web servers pass the path to the dynamic, settings-backed controller.

The homepage JSON-LD now includes Organization and WebSite nodes, publisher linkage, and SearchAction. NewsArticle authors are modeled as Person or Organization according to contributor type, with staff and site-organization fallbacks; publisher organization and logo are included. Sitemap/feed caches share a versioned cache service, invalidated after `ArticlePublished`, archive, category/contributor changes, and site-setting updates.

### Chunk 28 files added — 8

- `app/Domains/Settings/Http/Controllers/Public/Seo/SitemapController.php` — sitemap index, monthly article maps, taxonomy/contributor maps, and Google News sitemap responses.
- `app/Domains/Settings/Http/Controllers/Public/Seo/FeedController.php` — cached latest/category RSS 2.0 feeds with summaries and image enclosures.
- `app/Domains/Settings/Http/Controllers/Public/Seo/RobotsController.php` — settings-backed robots directives with required disallows and sitemap URL.
- `app/Domains/Settings/Services/SitemapBuilder.php` — builds sitemap XML from public article and active profile records.
- `app/Domains/Settings/Services/PublicSeoCache.php` — versioned cache shared by sitemaps and feeds.
- `app/Support/XmlResponse.php` — XML escaping and response headers.
- `tests/Feature/PublicSeoTest.php` — sitemap/feed/robots/structured-data and cache-invalidation coverage.
- `tests/Fixtures/sitemap-test.xsd` — local sitemap protocol schema used to validate generated sitemap XML in tests.

### Chunk 28 existing files updated — 8

- `routes/public.php` — registers sitemap, news sitemap, RSS, and robots routes.
- `app/Domains/Editorial/Jobs/RefreshArticleSitemap.php` — invalidates versioned SEO caches after publication.
- `app/Domains/Editorial/Actions/ArchiveArticle.php` — invalidates SEO caches when an article is archived.
- `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` — emits agency Organization authors and a complete publisher fallback.
- `app/Domains/Homepage/Http/Controllers/Public/HomeController.php` — emits Organization and WebSite/SearchAction JSON-LD.
- `app/Domains/Taxonomy/Models/Category.php`, `app/Domains/Contributors/Models/Contributor.php`, and `app/Domains/Settings/Models/SiteSetting.php` — invalidate SEO caches when related public metadata changes.
- `README.md` — documents public SEO endpoints.
- `public/robots.txt` — removed so `/robots.txt` is dynamically served from site settings.

### Chunk 28 validation

- `php artisan test --compact tests/Feature/PublicSeoTest.php` — passed: **7 tests, 86 assertions**, including sitemap schema validation.
- `php artisan test` — passed: **174 tests, 1,617 assertions**.
- `composer lint` and `composer types:check` — passed; PHPStan reported zero errors.
- `npm run check` and `npm run types:check` — passed.
- `npm run build:ssr` — passed for client and SSR bundles; Wayfinder route types were regenerated.
- `git diff --check` — passed.
- Existing non-fatal notices: optional PHPStan turbo extension and Vite `fontaine` fallback package.

## Current stopping point and next work

Chunks 1–34 and 39 have implementation in the repository; the latest full validation completed after Chunk 39. The Notice Strip schema and permission migrations were applied individually to the configured database. `migrate:fresh` was deliberately not run because it would erase existing data. The last read-only migration-status check showed the gallery uniqueness migration and the two article-view aggregate/index migrations still pending; apply pending migrations deliberately before relying on those database features.

Continue with the unfinished production-phase work in Chunks 35–38. Review this report against the current code after each new chunk; planned Playbook requirements are not proof that a feature has shipped.

## Progress update — implementation inventory through 2026-12-13

This section extends the historical chunk notes above. It is an inventory of code currently present, not a claim that every optional item in the Architecture or Build Playbook is complete. Paths and class names below use the repository's actual structure.

### Completed feature inventory

| Chunk / area                                    | Implemented behavior                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01–05: project and database foundations         | Laravel 13/Inertia React starter structure; MySQL migrations for staff identity, separate reader identity, media, contributors, RBAC, taxonomy/geography, articles/revisions/workflow, galleries/videos, homepage, breaking news, engagement, advertising, notifications, audit, settings and analytics. Starter sessions, password-reset, cache and queue infrastructure remain. |
| 06–10: models, seeders, authentication and RBAC | Domain enums/models/relationships, role and permission seeders, staff Fortify login/verification/password/2FA, active-user and verified-email middleware, user creation/edit/status controls, role permission editing, audit logging, and permission resolution/cache invalidation. The local demo seeder is guarded to local environments.                                       |
| 11–17: editorial foundations                    | Shared admin UI primitives; Bangla date/number/calendar/transliteration utilities; category/tag and contributor CMS; media upload/library/picker and image processing; TipTap schema/plain-text/reference utilities; safe article renderer; article drafts, relationship snapshots, autosave, slug generation, and the reusable unsaved-changes guard.                            |
| 18–20: editorial workflow and publishing        | Transactional state-machine transitions; review queue and claims; approval/rejection/revision request; immutable revisions; publish/schedule/archive/restore; live pivot replacement; slug history; published-article editing/classification; revision comparison; corrections; workflow and audit history.                                                                       |
| 21: newsroom dashboard and notifications        | Permission-aware dashboard summaries, notification bell/list/read actions, review-overdue and comment-moderation notification jobs, recipient resolution, and scheduled checks.                                                                                                                                                                                                   |
| 22–25: public portal and readers                | SSR public layout, cached navigation/site settings, SEO metadata, self-hosted Bangla fonts, public error/static pages, article/listing/category/tag/location/contributor pages, homepage and breaking ticker, separate reader guard/auth/verification/password reset/profile/bookmarks.                                                                                           |
| 26–28: public CMS and discovery                 | Homepage section/item curation; breaking-news management; Bangla full-text search and related stories; XML sitemap index/monthly maps/Google News map, RSS, dynamic robots rules, and structured data.                                                                                                                                                                            |
| 29: galleries and video                         | Permission-gated gallery/editorial workflows; media-backed gallery items, captions, covers, ordering, publish/archive; canonical photo pages and lightbox; approved external video embeds deferred until interaction and self-hosted video with poster/`preload="none"`.                                                                                                          |
| 30: comments                                    | Guest and verified-reader submissions, honeypot/rate limiting, pending-by-default moderation, approved-only public display, two-level replies, article/site comment switches, bulk moderation, audit records, and moderator notifications. Public comments are escaped plain text.                                                                                                |
| 31: advertising                                 | Campaign, creative, network and placement management; active-window resolver with five-minute cache; configured page slots, reserved dimensions, sandboxed HTML creatives, conditional network script loading, and sponsored labels.                                                                                                                                              |
| 32: newsletter                                  | Double opt-in, consent timestamp, confirmation/unsubscribe tokens, duplicate-safe resubscribe, throttling, admin filtering and CSV export with spreadsheet-formula protection. Campaign sending is explicitly out of scope.                                                                                                                                                       |
| 33: analytics                                   | Origin-checked/throttled article-view beacon; bot and repeat-view filtering; daily-salted visitor hash without raw IP/UA storage; queued recording; admin reports by period/category/device/referrer/author; daily aggregation and configurable raw retention.                                                                                                                    |
| 34: system administration                       | Read-only audit log search/detail with Dhaka-date filters; transactional grouped site settings and cache invalidation; editable public informational pages; throttled honeypot contact form and mail.                                                                                                                                                                             |
| 39: Notice Strip                                | Scheduled, ordered notices with strict inline TipTap profile, safe links, status/toggle/reorder/delete, audited transactional management, MySQL-backed live-list cache, public-only lazy Inertia prop, SSR-visible text, and accessible animated/reduced-motion marquee. `notice_strips.manage` is granted to `super_admin`.                                                      |

### Feature file map for Chunks 29–34 and 39

These are the feature-specific files added or substantially wired for the later chunks. The domain inventory below lists the complete current model/controller class names; earlier chunk files and their responsibilities are documented in the preceding sections of this report.

- **Chunk 29 — galleries/video:** `app/Domains/Media/Actions/{SaveGallery,ManageGalleryItems,ChangeGalleryStatus,UpdateExternalVideo}.php` handle gallery persistence, item management, publication/archive state, and external-video updates. Admin controllers are `GalleryController`, `GalleryItemsController`, `GalleryStatusController`, `ExternalVideoController`, and `ExternalVideoResolveController`; public controllers are `GalleryController` and `VideoController`. Form Requests validate gallery, item, reorder, external-video, picker and media inputs. Frontend pages live in `resources/js/pages/admin/{galleries,external-videos}/` and `pages/public/{galleries,gallery,video}.tsx`; `video-facade.tsx` and `self-hosted-video.tsx` provide deferred embeds and native playback. Coverage is in `GalleryTest.php`, `VideoListingTest.php`, and `ExternalVideoResolveTest.php`.
- **Chunk 30 — comments:** `SubmitComment` validates enabled/allowed articles and creates pending comments; `ModerateComments` applies audited status changes. `CommentsEnabled` centralizes the global setting. Public `CommentController` and admin `CommentModerationController` serve the post and moderation routes; `StoreCommentRequest` validates submissions. The reader-facing `article-comments.tsx`, admin `comments/index.tsx`, and `CommentWorkflowTest.php` cover display, submission and moderation.
- **Chunk 31 — advertising:** `ManageAdvertising` owns campaign/network/creative/placement changes; `AdResolver` filters and caches active placements. `AdvertisingController` serves the CMS, while `config/ads.php` defines slots. Public `ad-slot.tsx` reserves/render slots; `pages/admin/advertising/index.tsx` is the manager. `AdvertisingTest.php` and `ad-slot.test.tsx` cover resolution and rendering.
- **Chunk 32 — newsletter:** `SubscribeToNewsletter` handles idempotent opt-in state; `NewsletterController` serves subscribe/confirm/unsubscribe, `NewsletterSubscriberController` lists/exports, `SubscribeToNewsletterRequest` validates, and `NewsletterConfirmation` sends confirmation mail. `newsletter-signup.tsx`, `pages/admin/newsletter/index.tsx`, and `NewsletterTest.php` are the UI and test anchors.
- **Chunk 33 — analytics:** `ViewBeaconController` validates the public beacon; `VerifyBeaconOrigin` protects its origin; `RecordArticleView` queues privacy-filtered events; `AggregateArticleViews` rolls up daily counts; `AnalyticsReport` builds the admin report; `AnalyticsController` renders it. `config/analytics.php`, the aggregate/index migrations, `pages/admin/analytics/index.tsx`, and `AnalyticsTest.php` complete this feature.
- **Chunk 34 — audit/settings/pages/contact:** `AuditLogController` and `AuditLogIndexRequest` expose read-only log filtering. `UpdateSiteSettings` and `SiteSettingController` validate, persist, audit and invalidate settings caches. `PageController` renders configured pages; `ContactController` and `ContactRequest` process the form; `ContactMessage` and `resources/views/emails/contact-message.blade.php` send it. Admin screens are `pages/admin/{audit-logs,settings}/`; `SiteSettingsAndAuditTest.php` covers persistence and access.
- **Chunk 39 — Notice Strip:** `NoticeStrip`/`NoticeSpeed`/`NoticeStripStatus` define storage and state; `NoticeStripSchema` validates the one-paragraph inline-only JSON document; `NoticeStripLiveList` resolves/caches public messages; `ManageNoticeStrips` performs transactional, audited save/toggle/delete/reorder. `NoticeStripPolicy`, `SaveNoticeStripRequest`, `ToggleNoticeStripRequest`, `ReorderNoticeStripsRequest`, and `NoticeStripController` enforce and expose the admin workflow. The admin editor/form/status badge and three `pages/admin/notice-strips/` pages implement the CMS; public `notice-strip.tsx`, `use-notice-marquee.ts`, and `lib/notice-marquee.ts` implement rendering and motion behavior. Migrations `2026_12_12_000005` and `000006`, `NoticeStripTest.php`, and the two frontend tests cover schema, permissions, cache, dates, rendering and marquee helpers.

### Cross-cutting fixes and operational follow-ups

- Corrected the homepage admin 500 caused by an Eloquent relationship using `homepage_section_id` while the table uses `section_id`; both sides now specify the correct key and the admin index has regression coverage.
- Corrected sidebar access to the implemented News module. The menu points to `/admin/articles` and is shown only when the user has an article create/edit permission; backend route authorization remains authoritative.
- Fixed stale Super Admin permission cache entries by invalidating per-user cached permissions after role/permission changes. The sidebar is permission-filtered, so stale cached data had hidden otherwise-granted modules.
- Added the admin-only English/Bangla locale preference, middleware, toggle, dictionaries and formatting. The `ui_locale` migration was applied. Known limitation: some custom server-side validation, flash, workflow and policy messages remain Bangla when English is selected.
- Fixed category/latest listing 500s caused by caching serialized paginator objects while class unserialization is disabled. The cache now stores plain card data and totals and reconstructs pagination per request.
- Fixed false unsaved-change prompts: the notification poll and media upload no longer use page-level Inertia visits; the reusable guard checks dirty persisted fields and only blocks actual navigation to a different path, with unload protection and an in-app confirm.
- Fixed a missing public media symlink with `php artisan storage:link`; removed Eloquent-model caching from article detail/related-story paths after that exposed another serialization issue.
- Diagnosed published-article 403 behavior: a list title previously linked to the direct edit route, while published revisions require starting a new working revision. The supported path is article details → Start editing; do not treat the 403 as a publishing-permission failure.
- Fixed the notifications-page 500 caused by the shared bell summary colliding with the page's paginated `notifications` prop. Shared data is now `notificationFeed`.
- Applied only the two Notice Strip migrations to the configured database after finding them pending; verified the `notice_strips.manage` pivot for `super_admin`. No destructive fresh migration was run.
- TypeScript diagnostics reported for correction translation keys and a PHP test syntax diagnostic were checked against current files; dictionary parity, PHP syntax lint and targeted tests passed. These were stale editor diagnostics, not current compiler/parser failures.

### Backend domain/file structure and model inventory

The backend is organized under `app/Domains/{Module}`. Each domain uses only the needed folders from `Actions`, `Enums`, `Events`, `Exceptions`, `Http/Controllers/{Admin,Public}`, `Http/Requests/{Admin,Public,Reader}`, `Jobs`, `Listeners`, `Models`, `Notifications`, `Policies`, `Services`, and `Support`. Shared cross-domain code is under `app/Support`; HTTP middleware and starter-kit settings/auth controllers remain under `app/Http`; Fortify customization stays under `app/Actions/Fortify` and providers.

| Domain        | Eloquent models                                                                                        | Admin controllers                                                                                                                                                                                                                                           | Public/reader controllers                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Identity      | `Permission`, `Role`, `RolePermission`, `User`, `UserRole`                                             | `LocaleController`, `RoleController`, `UserController`, `UserStatusController`                                                                                                                                                                              | —                                                                                                                                          |
| Readers       | `Reader`                                                                                               | —                                                                                                                                                                                                                                                           | `ReaderAccountController`, `ReaderAuthController`, `ReaderBookmarksController`, `ReaderPasswordController`, `ReaderVerificationController` |
| Contributors  | `Contributor`                                                                                          | `ContributorController`, `ContributorSearchController`                                                                                                                                                                                                      | `ContributorController`                                                                                                                    |
| Editorial     | `Article`, `ArticleLocation`, `ArticleRevision`, `ArticleSlugHistory`, `ArticleWorkflow`, `Correction` | `ArticleAutosaveController`, `ArticleController`, `ArticlePublishController`, `ArticleRevisionController`, `ArticleWorkflowController`, `CorrectionController`, `DashboardController`, `PublishedEditController`, `ReviewQueueController`, `SlugController` | `ArticleController`, `LatestController`, `SearchController`                                                                                |
| Taxonomy      | `ArticleCategory`, `Category`, `Tag`                                                                   | `CategoryController`, `CategoryOrderController`, `CategoryTreeController`, `TagController`, `TagSearchController`                                                                                                                                           | `CategoryController`, `TagController`                                                                                                      |
| Geography     | `District`, `Division`, `Upazila`                                                                      | —                                                                                                                                                                                                                                                           | `LocationController`                                                                                                                       |
| Media         | `ExternalVideo`, `Gallery`, `GalleryItem`, `Media`                                                     | `ExternalVideoController`, `ExternalVideoResolveController`, `GalleryController`, `GalleryItemsController`, `GalleryStatusController`, `MediaController`, `MediaPickerController`                                                                           | `GalleryController`, `VideoController`                                                                                                     |
| Homepage      | `HomepageItem`, `HomepageSection`                                                                      | `HomepageController`, `HomepageItemController`, `HomepageSectionController`, `PublishedArticleSearchController`                                                                                                                                             | `HomeController`                                                                                                                           |
| BreakingNews  | `BreakingNews`                                                                                         | `BreakingNewsController`                                                                                                                                                                                                                                    | `BreakingController`                                                                                                                       |
| NoticeStrip   | `NoticeStrip`                                                                                          | `NoticeStripController`                                                                                                                                                                                                                                     | Public list is exposed by `NoticeStripLiveList` as a lazy shared prop; there is no separate public controller.                             |
| Engagement    | `Bookmark`, `Comment`, `NewsletterSubscriber`                                                          | `CommentModerationController`, `NewsletterSubscriberController`                                                                                                                                                                                             | `BookmarkController`, `CommentController`, `NewsletterController`                                                                          |
| Advertising   | `AdCampaign`, `AdNetwork`, `AdPlacement`, `Advertisement`                                              | `AdvertisingController`                                                                                                                                                                                                                                     | `AdResolver` serves slot data; there is no standalone ad controller.                                                                       |
| Analytics     | `ArticleView`, `ArticleViewDaily`                                                                      | `AnalyticsController`                                                                                                                                                                                                                                       | `ViewBeaconController`                                                                                                                     |
| Notifications | Uses Laravel's polymorphic `notifications` table; no domain-owned Eloquent notification model          | `NotificationController`                                                                                                                                                                                                                                    | Notification classes and recipient/bell services are in the domain.                                                                        |
| Audit         | `AuditLog`                                                                                             | `AuditLogController`                                                                                                                                                                                                                                        | —                                                                                                                                          |
| Settings      | `SiteSetting`                                                                                          | `SiteSettingController`                                                                                                                                                                                                                                     | `ContactController`, `PageController`, `FeedController`, `RobotsController`, `SitemapController`                                           |

Outside the domain folders, the starter/profile HTTP controllers are `App\Http\Controllers\Controller`, `App\Http\Controllers\Settings\ProfileController`, and `App\Http\Controllers\Settings\SecurityController`. Fortify owns its package-provided authentication endpoints; customizations remain in the project's Fortify actions/provider.

Important shared backend files include:

- `app/Support/Bangla/` — `BanglaFormatter` and `BongabdoCalendar`.
- `app/Support/Slug/BanglaTransliterator.php` — Bangla slug conversion.
- `app/Support/TipTap/` — schema validation, plain-text extraction, and reference extraction.
- `app/Support/Policies/Policy.php`, `app/Support/Http/PublicRequestState.php`, and `app/Support/XmlResponse.php` — shared policy, request-state and XML response helpers.
- `app/Http/Middleware/` — public session/cache behavior, Inertia shared props, staff/reader active/verified checks, appearance, and admin locale.
- `app/Providers/AppServiceProvider.php`, `bootstrap/app.php`, `routes/console.php` — service/policy registration, route loading/middleware, exception rendering, and scheduled work.

### Route structure and route families

`bootstrap/app.php` loads the separate route files. Route names and prefixes are: `admin.*` at `/admin`, `public.*` at the site root, and `reader.*` at `/account`. `routes/web.php` is intentionally empty; `routes/console.php` contains scheduled commands. The detailed implementation lives in `routes/admin.php`, `routes/public.php`, and `routes/reader.php`.

| Route family                       | Paths and operations                                                                                                                                                                                                                                                               | Authorization / main controllers                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Admin dashboard and account        | `/admin`; `/admin/locale`; `/admin/settings/profile`, `/security`, `/appearance`, password update                                                                                                                                                                                  | Staff-active/verified middleware; locale preference; starter profile/security controllers.                                 |
| Staff and RBAC                     | `/admin/users` create/list/edit/update and activate/deactivate; `/admin/roles` list/edit/update                                                                                                                                                                                    | `users.manage`, `roles.manage`; `UserController`, `UserStatusController`, `RoleController`.                                |
| Articles                           | `/admin/articles` list/create/store/show/edit/update; autosave; start-edit/classification; revision list/show/compare; corrections; submit/withdraw/claim/release/reassign/request-revision/approve/reject/reopen; publish/schedule/unschedule/archive/restore/invalidate-approval | Article policies plus specific `articles.*` abilities; Article, workflow, publishing, revision and correction controllers. |
| Taxonomy and contributors          | `/admin/categories` CRUD/reorder/tree; `/admin/tags` CRUD/search; `/admin/contributors` CRUD/search                                                                                                                                                                                | Module permissions; category/tag/contributor controllers and lookup endpoints.                                             |
| Media and video                    | `/admin/media` list/upload/update/delete; media picker; gallery CRUD, item add/update/remove/reorder, publish/archive; external video CRUD and resolve                                                                                                                             | `media.*`, `galleries.manage`, `videos.manage`; Media and Gallery controllers.                                             |
| Homepage and breaking news         | `/admin/homepage`; homepage section/item create/update/delete/reorder; published-article search; `/admin/breaking-news` CRUD/reorder                                                                                                                                               | `homepage.manage`, `breaking_news.manage`.                                                                                 |
| Notice strips                      | `/admin/notice-strips` index/create/store/edit/update/toggle/delete/reorder                                                                                                                                                                                                        | `notice_strips.manage`; all writes use `ManageNoticeStrips`.                                                               |
| Engagement, ads, analytics         | `/admin/comments` filter/update/bulk; `/admin/newsletter` list/export; `/admin/advertising` and campaign/network/ad/placement writes; `/admin/analytics`                                                                                                                           | `comments.moderate`, `settings.manage`, `advertisements.manage`, `analytics.view`.                                         |
| Audit and settings                 | `/admin/audit-logs` list/detail; `/admin/settings` read/update; `/admin/notifications` list/summary/read/read-all; local-only `/_kit` demo                                                                                                                                         | `audit_logs.view`, `settings.manage`, or authenticated staff as appropriate. Audit records have no mutation routes.        |
| Public news and discovery          | `/`, `/news/{id}/{slug?}`, `/latest`, `/category/{slug}`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, `/contributor/{slug}`, `/search`, `/breaking`                                                                                                                     | Public controllers only read public/published content; list and article caching is versioned/invalidated.                  |
| Public media and SEO               | `/photos`, `/gallery/{id}/{slug?}`, `/video`, `/sitemap.xml`, `/sitemaps/articles-{year}-{month}.xml`, category/contributor/news sitemaps, `/rss/{categorySlug?}`, `/robots.txt`                                                                                                   | Gallery/video and SEO controllers; canonical redirects, approved video providers, cached XML responses.                    |
| Public engagement and static pages | `/news/{id}/comments`, bookmark POST/DELETE, newsletter subscribe/confirm/unsubscribe, `/t/v/{id}`, `/about`, `/contact`, `/privacy-policy`, `/editorial-policy`, compatibility `/pages/{page}`                                                                                    | Throttles, verified-reader guard for bookmarks, origin-checked analytics beacon, honeypot contact/comment flows.           |
| Reader accounts                    | `/account/register`, `/login`, `/forgot-password`, `/reset-password`, email verification, `/account`, profile/password update, `/account/bookmarks`, logout                                                                                                                        | Separate `reader` guard/provider/session and reader-specific Form Requests/controllers.                                    |

The exact HTTP verbs, route names, action bindings, middleware and parameter constraints are maintained in the three route files rather than duplicated as a second generated route dump here.

### Frontend structure and page inventory

The frontend follows lowercase directories and kebab-case component files:

```text
resources/js/
  actions/ and routes/              Wayfinder-generated typed controller/route helpers
  components/
    ui/                             shared Radix/shadcn-style primitives
    admin/                          tables, filters, forms, dialogs, media picker,
                                    article workflow/publication, locale and Notice Strip
    public/                         article body/list, ticker, gallery/video, ads,
                                    comments, newsletter, SEO and Notice Strip
    editor/                         TipTap article editor
  hooks/                            current URL, responsive navigation, flash,
                                    clipboard, unsaved-change guard, notice marquee
  i18n/                             typed English and Bangla dictionaries and tests
  layouts/                          admin, public, auth layouts
  lib/                              Bangla/Dhaka formatting, permission checks,
                                    slug, utilities and marquee math
  pages/
    admin/                          auth, dashboard, articles/revisions, review,
                                    users/roles, taxonomy, contributors, media,
                                    galleries/videos, homepage/breaking, notice strips,
                                    comments/ads/newsletter/analytics/audit/settings
    public/                         home, article, listing, search, breaking,
                                    gallery/video, static and error pages
    reader/                          register/login/verify/reset/profile/bookmarks
  types/                            shared Inertia/public/UI types
```

There are 49 admin page TSX files, 11 public page TSX files, and 7 reader page TSX files in the current inventory. The admin page set includes `articles/{create,edit,index,show}`, revision pages, `review`, `users`, `roles`, categories/tags/contributors/media, galleries/external videos, homepage/breaking news, notice strips, comments, advertising, newsletter, analytics, notifications, audit logs, settings and starter-kit auth/profile pages. Public pages include article/list/search/home/breaking/gallery/video/static/error views; reader pages cover account auth and bookmarks.

Exact page filenames currently present:

- `resources/js/pages/admin/`: `_kit.tsx`, `dashboard.tsx`; `advertising/index.tsx`, `analytics/index.tsx`; `articles/{create,edit,index,show}.tsx`, `articles/revisions/{compare,index,show}.tsx`; `audit-logs/{index,show}.tsx`; `auth/{confirm-password,forgot-password,login,reset-password,two-factor-challenge,verify-email}.tsx`; `breaking-news/index.tsx`; `categories/{create,edit,index}.tsx`; `comments/index.tsx`; `contributors/{create,edit,index}.tsx`; `external-videos/index.tsx`; `galleries/{create,edit,index}.tsx`; `homepage/index.tsx`; `media/index.tsx`; `newsletter/index.tsx`; `notice-strips/{create,edit,index}.tsx`; `notifications/index.tsx`; `review/index.tsx`; `roles/{edit,index}.tsx`; `settings/{appearance,index,profile,security}.tsx`; `tags/index.tsx`; `users/{create,edit,index}.tsx`.
- `resources/js/pages/public/`: `article.tsx`, `breaking.tsx`, `errors/{404,500}.tsx`, `galleries.tsx`, `gallery.tsx`, `home.tsx`, `listing.tsx`, `search.tsx`, `static-page.tsx`, `video.tsx`.
- `resources/js/pages/reader/`: `bookmarks.tsx`, `forgot-password.tsx`, `login.tsx`, `profile.tsx`, `register.tsx`, `reset-password.tsx`, `verify-email.tsx`.

Reusable component files under `resources/js/components/admin/` are `admin-locale-toggle`, `article-correction-form`, `article-draft-form`, `article-publication-panel`, `article-workflow-panel`, `category-form`, `confirm-dialog`, `contributor-form`, `data-table`, `empty-state`, `filter-bar`, `flash-toaster`, `form-field`, `media-image`, `media-picker`, `notice-strip-editor`, `notice-strip-form`, `notice-strip-status-badge`, `page-header`, `pagination`, `permission-gate`, `published-article-search`, `sortable-list`, and `status-badge`. Public component files are `ad-slot`, `article-body`, `article-bookmark-button`, `article-comments`, `article-corrections`, `article-list`, `breaking-ticker`, `homepage-sections`, `newsletter-signup`, `notice-strip`, `related-articles`, `self-hosted-video`, `seo-head`, and `video-facade`; the editor component is `article-editor`. Existing `components/ui/` primitives are reused rather than duplicated.

Hooks are `use-clipboard`, `use-current-url`, `use-flash-toast`, `use-mobile-navigation`, `use-notice-marquee`, and `use-unsaved-changes-guard`. Shared libraries are `bangla`, `can`, `dhaka-datetime`, `notice-marquee`, `slug`, and `utils`. The locale system uses `useT` plus paired English/Bangla dictionaries; Wayfinder-generated helpers are used for URLs instead of hard-coded frontend routes.

### Supporting code, jobs, notifications and integrations

- Editorial actions own draft persistence, workflow transitions, publish/schedule/archive/restore, published revision classification, correction records, and search/list assembly. `ArticlePublished` listeners invalidate public/homepage/SEO caches and queue sitemap work.
- Media actions own upload/sanitization, image variants, gallery updates/status, and external-video resolution.
- Homepage, breaking-news, advertising, Notice Strip, settings, analytics, and engagement mutations are domain actions/services; state-changing editorial operations use transactions and audited transitions.
- Queue jobs include image variant generation, article view recording, and sitemap refresh. Notification types cover article submission/claim/approval/rejection/publication, revision requests, failed scheduled publications, overdue reviews, comment moderation, reader verification/password reset, and newsletter confirmation.
- Scheduled work includes due article publication, overdue review/comment notification delivery, and analytics aggregation. Exact schedule definitions are in `routes/console.php`.
- Current source inventory at this update: 16 `app/Domains` modules with 273 PHP files; 52 migration files; 47 test/support/fixture files; 67 page TSX files; and 42 component TSX files. These are repository inventory counts, not counts of files newly created by one chunk.

### Tests and verification inventory

The test tree covers starter authentication/settings, demo and permission seeders, admin-kit route guards, locale, dashboard/notifications, and each implemented domain:

- Identity: permission resolution, user management, role/permission seeders.
- Editorial: draft/autosave/authorization, relationships, transitions, publication transaction and rollback, scheduling, archive/restore, published revisions, corrections and public listing cache behavior.
- Public portal: SSR/Inertia pages, article/listing visibility, search, sitemap/feed/robots/schema, homepage/breaking news, contributor, reader and bookmark flows.
- Media: library/upload, gallery workflows, public gallery and video listing/provider safety.
- Engagement/business: comment moderation, newsletter, ads, analytics, settings/audit.
- Notice Strip: permission/migration behavior, strict schema and link allow-list, transaction/audit/cache/date windows, public list, marquee math/pause decisions and SSR markup.
- Unit tests cover Bangla formatting/transliteration, TipTap content, search fixtures, and frontend helper/component behavior.

Current PHP test files are grouped as follows: `Auth/{Authentication,EmailVerification,PasswordConfirmation,PasswordReset,Registration,VerificationNotification}Test.php`; `Settings/{ProfileUpdate,Security}Test.php`; `DashboardTest.php`, `AdminKitRouteTest.php`, `AdminLocaleTest.php`, `HomepageAndBreakingNews{,Admin}Test.php`, `Public{Site,Seo}Test.php`; database `DemoSeederTest.php` and `RolePermissionSeederTest.php`; domain suites `AdvertisingTest`, `AnalyticsTest`, `AuditLoggerTest`, `ContributorManagementTest`, `ArticleDraftTest`, `ArticlePublishingTest`, `ArticleRelationshipsTest`, `ArticleWorkflowTest`, `CommentWorkflowTest`, `NewsletterTest`, `PermissionTest`, `UserManagementTest`, `ExternalVideoResolveTest`, `GalleryTest`, `MediaLibraryTest`, `VideoListingTest`, `NoticeStripTest`, `DashboardNotificationTest`, `ReaderAccountTest`, `SiteSettingsAndAuditTest`, and `CategoryManagementTest`. Unit suites cover `ArticleSearchTest`, Bangla transliteration, TipTap content, and the starter example. Frontend suites include translation parity, unsaved-change guard, Bangla helpers, notice marquee math, public Notice Strip SSR, ad slot and article-body rendering.

Latest full verification recorded for Chunk 39: `composer test` passed with **219 PHP tests / 2,183 assertions**; `npm run check` (format/lint/i18n) passed; `npm run types:check` passed; `npm run test` passed with **18 frontend tests**; `npm run build:ssr` passed. The Notice Strip migration status and routes were subsequently checked, and the feature tests passed again after applying its migrations. PHP emits a non-fatal warning that the optional PHPStan turbo extension cannot load in this runtime; PHPStan itself completed with zero errors.

### Database/migration state noted during this update

The application uses MySQL; no SQLite migration behavior was introduced. The Notice Strip table and permission/pivot migrations (`2026_12_12_000005` and `000006`) were applied individually and are marked `Ran`. The configured database status check still showed `2026_12_12_000001_add_unique_gallery_constraints`, `000002_create_article_view_daily_table`, and `000003_add_article_view_query_indexes` as `Pending`; `000004_add_ui_locale_to_users_table` was `Ran`. Do not use `migrate:fresh` against the developer database: it is destructive.

`docs/progress.md` is currently covered by the repository's ignored `/docs` rule, so this update is saved in the local workspace but will not appear in ordinary `git status` or a commit unless that ignore policy is changed. No `.gitignore` rule was changed, and the tagged `.env` file was not opened or modified.

## Chunk 45 — Gallery 500, site settings null, console warnings

### Root causes and fixes

- **Gallery creation HTTP 500:** The Laravel log and a Pest request as an active staff user both reproduced `ErrorException: Attempt to read property "value" on null` in `app/Domains/Media/Actions/SaveGallery.php` at the status snapshot. MySQL's `galleries.status` default (`draft`) and the `GalleryStatus` enum were consistent; the issue was that a new, unsaved Eloquent instance does not hydrate a database default before the action snapshots it. `SaveGallery` now explicitly initializes new galleries with `GalleryStatus::Draft` before saving. No schema change was needed.
- **Gallery lifecycle and filtering:** Added a full feature test covering create, update, cover assignment, adding three images in one multi-select request, captioning, reordering, removal, publish/archive/re-publish/delete, admin search, and public visibility/404 behavior. Added validation coverage for non-image covers/items and publishing an empty gallery. The existing media picker already supported multi-select and image filtering, so it did not need modification. The admin gallery index now exposes the existing title/slug search filter with translated English/Bangla labels.
- **Empty site settings causing SQL `setting_value` NULL:** `ConvertEmptyStringsToNull` converts cleared inputs to PHP `null`; Eloquent's `array` JSON cast skips encoding when assigned `null`, so the action attempted SQL `NULL` against the non-null JSON column. `SiteSettingValues` now defines each setting's type, default and empty value centrally and normalizes strings, nullable media IDs, booleans, numbers, arrays/objects and static-page documents. `UpdateSiteSettings` explicitly JSON-encodes values through `SiteSetting::setJsonValue`, so a cleared media ID is stored as JSON `null` rather than SQL `NULL`. The normal model save lifecycle remains intact, including audit entries and SEO-cache invalidation.
- **Settings validation/readback/public rendering:** Legitimately empty robots rules and static-page titles/bodies are now nullable at validation and normalized before storage. Regression tests save every settings tab with optional values empty, check reloaded form values, clear an existing logo and SEO description, assert the logo media row remains, verify audit/cache behavior, and load the public homepage. An absent SEO setting still uses its existing default; an explicitly saved empty description remains empty. With no logo, the public header omits the image and SEO metadata omits empty description/image tags; homepage structured data omits the logo field.
- **Earlier nested-form console warning:** Rechecked the Breaking News stack from the earlier browser log. The current `PublishedArticleSearch` renders a `div`, not a form, so it is not nested inside the create/edit forms. No additional change was needed for that warning.

### Files changed

- Gallery: `app/Domains/Media/Actions/SaveGallery.php`, `resources/js/pages/admin/galleries/index.tsx`, `resources/js/i18n/en.ts`, `resources/js/i18n/bn.ts`, `tests/Feature/Domains/Media/GalleryTest.php`.
- Settings: `app/Domains/Settings/Support/SiteSettingValues.php`, `app/Domains/Settings/Actions/UpdateSiteSettings.php`, `app/Domains/Settings/Models/SiteSetting.php`, `app/Domains/Settings/Http/Requests/Admin/UpdateSiteSettingsRequest.php`, `app/Domains/Settings/Services/PublicSiteSettings.php`, `tests/Feature/Domains/Settings/SiteSettingsAndAuditTest.php`.
- Public empty-logo/SEO behavior: `app/Domains/Homepage/Http/Controllers/Public/HomeController.php`, `resources/js/layouts/public-layout.tsx`, `resources/js/components/public/seo-head.tsx`, `resources/js/types/public.ts`, and `resources/js/components/public/__tests__/seo-head.test.tsx`.
- No migrations or package changes were made. No migration command was run against the developer database. `php artisan test` used the isolated `jananews_test` database configured in `phpunit.xml`.

### Validation

- `composer lint` — passed.
- `composer types:check` — passed with zero PHPStan errors. The optional PHPStan turbo extension emitted a non-fatal runtime warning.
- `php artisan test` — passed: 196 tests, 2,093 assertions.
- `npm run check` — passed formatting, lint and translation checks.
- `npm run types:check` — passed.
- `npm run test` — passed: 28 frontend tests.
- `npm run i18n:check` — passed.
- `npm run build:ssr` — passed for client and SSR bundles; the optional font fallback package warning remains.
- `git diff --check` — passed.

### Manual verification checklist

1. **Galleries:** Create a gallery; select three images at once; set its cover; reorder, caption and remove an item; publish; open `/photos` and the gallery detail/lightbox; archive and confirm the public detail returns 404; publish again; delete and confirm it is no longer public.
2. **Settings:** On Site, clear the tagline and save; remove the logo and save; on SEO, clear the default meta description and save; reload both tabs and confirm the values remain empty; open the public homepage and confirm no tagline, logo, or empty-description metadata is rendered.

## Chunk 46 — Fortify password confirmation and staff-management retirement

### Root cause and Fortify flow audit

- **Password-confirmation HTTP 500:** Fortify's default confirmation action validates against the configured username field (`login`), which is not a column on `users`. Login works through the custom `authenticateUsing` callback, but confirmation had no matching override. `Fortify::confirmPasswordsUsing` now verifies the authenticated user's stored password hash with `Hash::check`, covering both the password-confirmation POST and middleware-protected two-factor flows.
- The JSON `confirmed-password-status` endpoint reads the confirmation timestamp from session; it does not query `login`. Two-factor enable/confirm/disable and recovery-code routes remain protected by `password.confirm` when the feature is configured to require it. Login throttling uses the configured `login` input and remains compatible with email or phone authentication; logout is session-based and does not query that column.
- Password reset remains email-only: Fortify's request validation and password broker require an email address. A staff account with only a phone cannot request a reset by phone; it must have an email address. This behavior was tested and not redesigned.

### Staff-management residue audit

- `php artisan route:list --path=admin/users` returns no matching routes. No current `UserController`, `UserStatusController`, `/admin/users` route, `pages/admin/users`, `RoleController`, Role/Permission models, `PermissionResolver`, `hasPermission`, `PermissionGate`, `auth.permissions`, `can:` middleware, `AssignRoles`, or `UserManagementTest` remains.
- Removed the contributor form's linked-staff selector, linked/unlinked index filter and account column, controller user-option props, and `user_id` save validation/audit field. Removed the corresponding contributor-management translations from both dictionaries and replaced the page description that referred to linking accounts.
- **Retained as legitimate:** the `User` model, Fortify login and own-account settings/security/password/reset flows; the admin account menu; audit log actor lookup and raw historical `user.*`/`role.*` actions; historical RBAC migrations; `Contributor.user_id` and its relationship plus article byline self-prioritization for existing linked data. `can` props in article publishing are editorial capabilities, not permission middleware. The sidebar has Contributors (using a generic users icon) but no staff/users/roles management entry; the dashboard has no staff-management widgets.
- No dedicated production admin recovery command exists. `DemoSeeder` is the only admin provisioning path found; it is restricted to local environments, uses `firstOrCreate`, and safely leaves an existing admin password unchanged on rerun. It does not restore a soft-deleted account.

### Tests and files changed

- Added regression coverage for correct/wrong password confirmation, security-page access after confirmation, phone-based login and confirmation, two-factor enable/confirm/recovery-codes/disable, and phone-only password-reset behavior.
- Updated contributor management tests to assert that account links cannot be created or changed through the CMS while existing links and profile-media behavior are retained. Added a rerun test for the local demo seeder. The existing staff-management retirement test continues to assert `/admin/users` is unavailable.
- Files changed: `app/Providers/FortifyServiceProvider.php`; `app/Domains/Contributors/Actions/SaveContributor.php`; `app/Domains/Contributors/Http/Controllers/Admin/ContributorController.php`; `app/Domains/Contributors/Http/Requests/Admin/ContributorIndexRequest.php`; `app/Domains/Contributors/Http/Requests/Admin/ContributorSaveRequest.php`; `resources/js/components/admin/contributor-form.tsx`; `resources/js/pages/admin/contributors/create.tsx`; `resources/js/pages/admin/contributors/edit.tsx`; `resources/js/pages/admin/contributors/index.tsx`; `resources/js/i18n/en.ts`; `resources/js/i18n/bn.ts`; `tests/Feature/Auth/PasswordConfirmationTest.php`; `tests/Feature/Auth/PasswordResetTest.php`; `tests/Feature/Settings/SecurityTest.php`; `tests/Feature/Domains/Contributors/ContributorManagementTest.php`; `tests/Feature/Database/DemoSeederTest.php`; and this progress entry.
- No packages or migrations were added, and no migration command was run against the developer database.

### Validation

- `composer lint` — passed.
- `composer types:check` — passed with zero PHPStan errors; the optional PHPStan turbo extension emitted a non-fatal runtime warning.
- `php artisan test` — passed: 201 tests, 2,144 assertions.
- `npm run check` — passed formatting, lint and translation checks.
- `npm run types:check` — passed.
- `npm run test` — passed: 48 frontend tests.
- `npm run i18n:check` — passed.
- `npm run build:ssr` — passed for client and SSR bundles; the optional font fallback package warning remains.
- `git diff --check` — passed.

### Manual verification checklist

1. Log in using email or phone; open **Settings → Security**; confirm with the correct password and verify a wrong password returns a validation error rather than a server error.
2. Enable and confirm 2FA, then disable it; change the password on the Password page.
3. Confirm `/admin/users` returns 404 and the sidebar has no staff/users/roles management item.

## Chunk 47 — Admin-controlled 2FA

### Implementation

- Staff login 2FA now uses a custom Fortify `RedirectsIfTwoFactorAuthenticatable` implementation. `off` skips challenges, `optional` challenges confirmed TOTP users, and `required` challenges confirmed TOTP users while `EnsureStaffHasTwoFactor` redirects staff without confirmed TOTP to the Security page.
- Added CMS security settings for staff mode, reader registration/login switches and OTP expiry, attempt and resend limits. Values are typed in `SiteSettingValues`, seeded idempotently and validated before saving. Reader email switches are refused when `MAIL_MAILER` is `log`, `array`, or clearly unconfigured.
- Added `reader_verification_codes` migration only (not executed on the developer database). It stores reader/purpose, hashed code, expiry, attempts, consumed time, resend time and IP hash.
- Added `ReaderCodeService`, reader code notifications, reader code routes/controller/Form Request and the public Bangla verification page. Registration/login pending state uses the reader session; successful verification consumes the code and regenerates the session; cancel and expiry clear pending state.
- Added `jananews:reset-2fa {email|phone}` and `readers:prune-codes`, plus the daily prune schedule.

### Fortify extension points

- `Fortify::redirectUserForTwoFactorAuthenticationUsing(RedirectStaffForTwoFactorAuthentication::class)`
- Existing `Fortify::confirmPasswordsUsing` remains the password-confirmation override from Chunk 46.
- `EnsureStaffHasTwoFactor` is attached to the admin route group and explicitly exempts Security, password confirmation, TOTP setup/challenge/recovery, logout, locale and notification routes.

### Files changed

- Migration: `database/migrations/2026_12_15_000001_create_reader_verification_codes_table.php`.
- Staff/settings: `app/Actions/Fortify/RedirectStaffForTwoFactorAuthentication.php`, `app/Http/Middleware/EnsureStaffHasTwoFactor.php`, `app/Domains/Identity/Actions/ResetStaffTwoFactor.php`, `app/Domains/Settings/Support/SecuritySettings.php`, settings controller/request/action/support/seeder and Fortify provider.
- Reader codes: `app/Domains/Readers/Models/ReaderVerificationCode.php`, `app/Domains/Readers/Services/ReaderCodeService.php`, reader code notifications/controller/request, `ReaderAuthController`, `Reader` relation and `routes/reader.php`.
- Commands/scheduling: `routes/console.php`.
- CMS/UI: `resources/js/pages/admin/settings/index.tsx`, `resources/js/pages/admin/settings/security.tsx`, `resources/js/i18n/en.ts`, `resources/js/i18n/bn.ts`.
- Reader UI: `resources/js/pages/reader/verify-code.tsx`, `resources/js/lib/reader-code.ts`, reader-code frontend test.
- Tests: `tests/Feature/Domains/Identity/TwoFactorControlTest.php`.
- Documentation: `docs/ARCHITECTURE.md`, `.github/copilot-instructions.md`, this progress entry.

### Validation

- Focused Chunk 47 Pest tests passed: 8 tests, 36 assertions.
- `composer lint` — passed.
- `composer types:check` — passed with zero PHPStan errors; the optional PHPStan turbo extension emitted a non-fatal runtime warning.
- `php artisan test` — passed: 209 tests, 2,180 assertions.
- `npm run check` — passed formatting, lint and localization checks.
- `npm run types:check` — passed.
- `npm run test` — passed: 50 frontend tests.
- `npm run i18n:check` — passed.
- `npm run build:ssr` — passed for client and SSR bundles.
- `git diff --check` — passed.

## Chunk 49 — Article editor image variant URLs

- Added `Media::variantUrls()` and used it for admin article featured-media props and the media picker, so browser-facing variant values are URLs rather than storage paths.
- Audited other backend media outputs; the media library serializer already converts variant paths, and other browser-facing media fields use URL accessors/builders. No additional leaks were found.
- Added focused coverage for null, empty, valid and invalid variants; article create/edit responses and missing files; media picker URL regression; and `MediaImage` srcset/fallback behavior.
- Validation: `composer lint`, `composer types:check`, `php artisan test` (242 tests), `npm run types:check`, `npm run test` (61 tests), `npm run i18n:check`, and `npm run build:ssr` passed. `npm run check` remains blocked by formatting issues in eight unchanged docs files: `docs/backend/ARCHITECTURE.md`, `docs/backend/BUILD_PLAYBOOK.md`, `docs/backend/chunk43-audit.md`, `docs/backend/chunk44-audit.md`, `docs/backend/posting-workflow-audit.md`, `docs/backend/search-quality.md`, `docs/backend/staff-management-audit.md`, and `docs/frontend/FRONTEND.md`. The changed frontend test passes formatting.

### Manual verification checklist

1. Back up MySQL and media before deployment; run only `php artisan migrate --path=database/migrations/2026_12_15_000001_create_reader_verification_codes_table.php`.
2. Run `php artisan cache:clear` and `npm run build:ssr`.
3. Configure a real mail driver for reader code emails; `MAIL_MAILER=log` or `array` is intentionally blocked.
4. Set Staff login 2FA to Required, log out, log in and confirm staff without TOTP reach Security; set up TOTP and confirm the next login is challenged.
5. Set Staff login 2FA to Off and confirm a user with saved TOTP is not challenged.
6. Enable reader registration codes, register a test reader and verify the emailed code.
7. Enable reader login codes, sign out, sign in and verify the emailed code.
8. Test wrong, expired and resent codes; run `php artisan jananews:reset-2fa {email|phone}` for staff recovery.

## Chunk 50 — Remove 2FA

- Removed staff TOTP and reader emailed-code authentication; retained password login/reset, reader email-verification links and the password settings page. Removed password confirmation because no remaining feature uses it.
- Added a reversible migration that removes the 2FA columns, reader-code table and exact legacy setting keys. Verified the full migration chain, one-step rollback, re-application and final schema on an isolated MySQL database, then dropped it.
- Added `docs/remove-2fa-audit.md`; updated security/build documentation and marked the prior Chunk 47 flow as removed.
- Validation: `composer lint`, `composer types:check`, `php artisan test` (231 tests), `npm run types:check`, `npm run test` (60 tests), `npm run i18n:check` and `npm run build:ssr` passed. `npm run check` remains blocked by formatting issues in 10 Markdown files (six unrelated existing docs and four documentation files touched in this task).
- `bacon/bacon-qr-code` and `pragmarx/google2fa` remain transitive Fortify dependencies; package manifests were not changed.

## Chunk 53 — Resumable uploads and upload limits

- Added CMS-configured image/video limits with hard environment-configurable ceilings, chunk-size/count limits, private storage, per-user session caps, expiry and free-disk safety checks. Large media uploads use private, resumable sessions; chunk requests stream raw bodies to disk, can safely retry identical parts, and are assembled only after size and completeness checks.
- Completed uploads still use the existing MIME/extension validation, checksum/deduplication, image dimension checks, sanitization/WebP conversion, media storage and audit pipeline. Upload sessions are owner-checked and guarded by `media.upload`; completed responses can be retried idempotently. Incomplete sessions stay pending, expired/failed sessions and orphan folders are pruned on the Laravel schedule; abandoned assembly sessions are reclaimed after a 180-minute timeout.
- Replaced the media library and shared media picker direct multipart upload with a shared uploader: PHP-aware small-file selection, three concurrent parts, progress/speed, transient retries with `Retry-After`, CSRF refresh retry, cancellation, resume for the same selected file, and smaller-chunk restart on HTTP 413. The settings page shows CMS/PHP/storage diagnostics and offers a private chunk-path self-test.
- Added the `media_upload_sessions` migration. It has **not** been run against the developer database. No PHP runtime configuration was changed; the diagnostics page reports current PHP limits and notes that proxy request-size limits must be checked separately.
- Updated `.env.example`, README, architecture documentation, and this progress record. Environment variables configure the hard media ceilings, chunk bounds/count, active session cap, TTL, stale-assembly timeout, and disk safety margin.

**Files created:** `config/media.php`; `database/migrations/2026_12_20_000001_create_media_upload_sessions_table.php`; `app/Domains/Media/Actions/{CancelMediaUpload,CompleteMediaUpload,InitializeMediaUpload,MediaUploadStatus,PruneMediaUploadSessions,StoreMediaUploadChunk}.php`; `app/Domains/Media/Http/Controllers/Admin/MediaUploadController.php`; `app/Domains/Media/Http/Requests/Admin/InitializeMediaUploadRequest.php`; `app/Domains/Media/Models/MediaUploadSession.php`; `app/Domains/Media/Services/{MediaUploadLimits,MediaUploadResource,MediaUploadStorage,UploadServerDiagnostics}.php`; `app/Domains/Media/Support/IniSize.php`; `lang/{en,bn}/media.php`; `resources/js/hooks/use-media-upload.ts`; `resources/js/lib/{chunked-upload,upload-rules}.ts`; `resources/js/lib/__tests__/upload-rules.test.ts`; and `tests/Feature/Domains/Media/ChunkedMediaUploadTest.php`.

**Files changed:** `app/Domains/Media/Actions/StoreUploadedMedia.php`; media controller, picker controller and upload request; settings controller and request; `app/Http/Middleware/HandleInertiaRequests.php`; `bootstrap/app.php`; `routes/admin.php`; `routes/console.php`; the media picker, media library page and settings page; English/Bangla i18n; `.env.example`; README; `docs/backend/ARCHITECTURE.md`; `.github/copilot-instructions.md`; and this progress file. **Files deleted:** none.

**Validation:** Confirmed `phpunit.xml` targets MySQL `jananews_test`; no manual migration was run. Chunked-upload feature tests passed (8 tests, 60 assertions); full `php artisan test` passed (269 tests, 2,607 assertions); `composer lint` and `composer types:check` passed; `npm run types:check`, all frontend tests (82), `npm run i18n:check`, and `npm run build:ssr` passed. `npm run check` is still blocked by existing Markdown formatting findings in eight documentation files; the changed frontend source files pass formatting/lint and translation parity. The PHPStan optional turbo extension and Vite optional `fontaine` package emit non-fatal environment warnings.

**Deliberately left:** Apply the migration in the target environment, verify web-server/proxy body limits and production PHP memory/temp-disk configuration, and perform manual large image/video uploads in the browser. The PHP configuration and developer database were not modified.
