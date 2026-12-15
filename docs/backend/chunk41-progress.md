# Chunk 41 — Direct posting progress

## 41A — Audit and design

**Status:** Complete; no application code changed.

### Completed

- Read the direct-posting request and verified the Chunk 40 application model has no RBAC classes, permission middleware, or identity policies.
- Read-only inventory and data-impact queries were performed against the configured MySQL database.
- The configured database initially retained the four legacy RBAC tables. On explicit user instruction, I made a scoped data-only backup and applied only `2026_12_13_000001_drop_rbac_tables.php`. The backup is mode 0600 at `/home/uzzal/.copilot/session-state/70866d38-90a0-42ce-bb98-37b0012e4507/files/chunk40-rbac-tables-backup-20261213.sql`; row counts were roles 10, permissions 31, user_roles 10, role_permissions 147. Read-only verification confirmed all four tables are now absent and that migration is recorded.
- Article data-impact queries remained SELECT-only. No 41B/41E migration was run.
- Created `docs/posting-workflow-audit.md` with the file inventory, date/order audit, reference checks, live database counts, proposed schema/status transitions, risks, and open design questions.

### Database findings

- 12 articles: 9 draft, 1 approved, 2 published; no scheduled articles.
- 0 published articles have a pending revision or a draft revision ahead of the live version.
- 10 non-public prepublication articles will map to archived.
- 10 articles have all five live pivots empty. The 9 draft current revisions have NULL snapshots; the one approved current revision has 2 category, 1 tag, and 1 author snapshot entry.
- 31 workflow rows; no corrections; 47 stored workflow notification rows, which must remain readable.

### Judgement calls and open questions for 41B

The user resolved the staging and search decisions:

1. Keep legacy `ArticleStatus` cases only as a compatibility layer through 41C; all new posting code uses only `scheduled`, `published`, and `archived`. Remove legacy cases in 41D with old callers.
2. Search keeps relevance as primary order, with `published_at DESC, id DESC` as tie-breakers. One-character title-LIKE fallback sorts by `published_at DESC, id DESC`. Search date filters and displayed dates use public `published_at`. Do not add a sort toggle. Retain existing tests and add a regression test that a backdated, highly relevant result outranks a newer, weakly relevant result.
3. Keep the `docs/` directory ignored. These docs are local-only, consistent with the existing repository setting.

Remaining considerations:

- Keep the `ArticlePublished` event name but remove `revisionId` when the revision pipeline is deleted; verify no consumer needs that identifier.
- The 9 draft articles have no snapshot data for tags or contributor bylines; migration will not invent them. Ensure posting the archived records requires staff to provide valid live relations.

### 41B — Direct-posting backend

**Status:** Complete; the additive migration has not been run against the developer database.

- Added the nullable, indexed `go_live_at` field and a backfill for currently published/scheduled articles. Migration behavior was exercised through tests using `jananews_test`; no 41B migration was run against the developer database.
- Added transactional direct-post, update, archived-post, and scheduled-publish actions, plus Dhaka-local publication-date parsing and live article/pivot persistence.
- Added direct store/update/repost/publish-now routes, request validation, and regenerated Wayfinder route helpers.
- Reworked scheduled publishing to publish direct scheduled articles while temporarily retaining compatibility for the legacy approved-revision scheduler until 41D.
- Updated article edit/show props to read content and relation snapshots from the live article and pivots. The admin article index now lists scheduled, published, and archived direct articles in public-date order; dashboard data includes direct-post counts, recent articles, scheduled articles, and latest live articles.
- Updated sitemap/article date ordering and public video ordering to use deterministic public-date/id ordering. Added a search regression test proving relevance remains primary over recency.
- Kept legacy `ArticleStatus` values and revision compatibility code until the 41D cleanup, as decided.

**Validation:** `composer lint`, `composer types:check`, `php artisan test` (216 tests), `npm run check`, and `npm run types:check` all pass. Focused direct-posting and article-draft tests also pass.

### 41C — Direct-posting admin UI

**Status:** Complete; legacy workflow pages/routes remain temporarily for compatibility until 41D.

- Replaced the article draft form screen with a direct-posting form that supports publishing immediately, scheduling in Dhaka time, editing the public date, and reposting archived articles. It saves only on explicit submit; autosave remains isolated to legacy draft pages during the compatibility window.
- Reworked the article index to show direct statuses in public-date order, article details to use the live content and direct publication controls, and the dashboard to show direct-posting counts, scheduled/recent/latest-live articles, comments, and analytics.
- Removed the Review queue from the admin sidebar and regenerated typed routes with the installed Wayfinder `--with-form` option.
- Added English and Bangla translations for direct-posting status, publication, and dashboard UI.

**Validation:** `npm run check`, `npm run types:check`, `npm run test` (18 tests), `composer lint`, `composer types:check`, and `php artisan test` (216 tests) pass.

### 41D — Remove retired workflow implementation

**Status:** Complete.

- Removed article revisions, editorial workflows, review routes/controllers/pages, draft autosave, claim/review actions, revision state, and overdue-review scheduling from active application code.
- Replaced the draft editor and workflow panel with the direct article form; updated article listing/show pages, dashboard, sidebar, status badges, translations, and Wayfinder output.
- Direct post, update, archived repost, and scheduled publication are implemented by transactional Actions. Existing archive and public read flows now use direct article content and live pivots.
- Corrections now attach directly to an article. Historical database notifications remain readable, while review notifications are no longer dispatched.
- Removed review-only settings from admin settings, validation, actions, and seed data. Updated ArticlePublished event and listeners for the direct model.
- Updated article relationship, media deletion, video ordering, SEO/search/public page, settings, and notification tests to stop depending on revisions or review state.

### 41E — Retire workflow schema

**Status:** Complete; migration has not been run on the developer database.

- Added `database/migrations/2026_12_13_000003_remove_article_review_workflow.php`. It copies available category/tag/author/media/location snapshots into live pivots without fabricating missing bylines or tags, maps retired article states to archived, removes obsolete review settings, drops revision/workflow tables and related columns, and removes `corrections.revision_id`.
- The rollback restores schema only; it cannot recreate deleted revision or workflow data.
- Migration behavior is exercised through the isolated `jananews_test` test database. Do not run it against the configured developer database without explicit approval and a verified backup.
- Renamed the old draft-data builder to `ArticleDataBuilder`, extracted shared validation into `ArticleContentRequest`, regenerated Wayfinder with `--with-form`, and fixed the PHPStan dynamic query-result typing issue.

### 41F — Documentation and final verification

**Status:** Complete.

- Updated `docs/ARCHITECTURE.md`, `docs/BUILD_PLAYBOOK.md`, `.github/copilot-instructions.md`, and `docs/progress.md` to establish direct posting as authoritative and label the old revision/review design as historical.
- Updated the build-playbook route map, enum list, and article lifecycle quick reference.
- Kept the `docs/` directory local-only/ignored, as requested.
- Validation passed: `composer lint`, `composer types:check`, `php artisan test` (177 tests / 1,821 assertions), `npm run check`, `npm run types:check`, and `npm run test` (18 tests).
- PHPStan emitted only the non-fatal optional turbo-extension loading warning. Pest ran against `jananews_test`; no developer-database migration was run.
- Final search found no active article revision/workflow references in application, routes, frontend or seeders. The remaining `RevisionRequested` notification payload and notification-controller action are kept only to render historical database notifications.

### Files created

- `docs/posting-workflow-audit.md`
- `docs/chunk41-progress.md`

Both files are under the Git-ignored `docs/` directory and remain local-only by user choice. No application source files were changed in 41A.
