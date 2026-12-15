# Chunk 41A — Direct-posting workflow audit

**Audit date:** 2026-12-13  
**Scope:** inventory and design only; no application code was changed.

## Preconditions and shared notes

- `docs/chunk41-progress.md` and `docs/posting-workflow-audit.md` did not exist before this audit.
- Application code, routes, seeders, and frontend contain no remaining Chunk 40 RBAC implementation. The configured database did still contain the four legacy tables, so the precondition was not initially met.
- After the user explicitly asked me to handle it, I backed up the four RBAC tables and applied only `2026_12_13_000001_drop_rbac_tables.php`. The backup is at `/home/uzzal/.copilot/session-state/70866d38-90a0-42ce-bb98-37b0012e4507/files/chunk40-rbac-tables-backup-20261213.sql` (mode 0600; 10 roles, 31 permissions, 10 user-role rows, 147 role-permission rows). The migration is recorded in batch 9; read-only verification found none of the four tables afterward.
- The only database writes in the 41A work were that explicitly requested Chunk 40 prerequisite migration. All article and notification data-impact checks below used SELECT-only queries. No direct-posting migration was run.
- The historical migration files that create RBAC tables remain in the migration history, followed by the Chunk 40 drop migration. They are not active application authorization code.

## 1. Inventory

| File(s) | Current responsibility | Planned action | Target |
|---|---|---|---|
| `app/Domains/Editorial/Enums/ArticleStatus.php` | Nine-state article lifecycle enum and translated labels | Keep legacy cases temporarily for old callers; all new posting code uses only scheduled/published/archived; reduce enum in cleanup | 41B–41D |
| `app/Domains/Editorial/Enums/RevisionStatus.php`, `ChangeType.php` | Revision lifecycle and change classification | Remove | 41D |
| `app/Domains/Editorial/Models/Article.php` | Content fields, workflow/revision pointers, relations, public scope and casts | Add `go_live_at`, scheduled-due scope; later remove workflow/revision fields and relations | 41B, 41D, 41E |
| `app/Domains/Editorial/Models/ArticleRevision.php`, `ArticleWorkflow.php` | Immutable revision snapshots and append-only workflow log | Stop using; delete with their tables | 41D, 41E |
| `app/Domains/Editorial/Models/Correction.php` | Correction belongs to article and revision | Keep article association; remove revision association | 41B, 41D, 41E |
| `app/Domains/Editorial/Models/ArticleSlugHistory.php`, `ArticleLocation.php` | Historical slug redirects and live article locations | Keep; locations become directly synchronized on save | 41B |
| `app/Domains/Editorial/Services/ArticleDraftDataBuilder.php` | Validates content and builds relation snapshots from form input | Rewrite as direct live-data builder / `SaveArticleData` | 41B |
| `app/Domains/Editorial/Actions/CreateArticle.php`, `SaveWorkingDraft.php` | Create article plus draft revision; mutate the working revision | Replace create/update flow with `PostArticle` and `UpdateArticle`; retire draft action | 41B, 41D |
| `app/Domains/Editorial/Actions/PublishRevision.php`, `ScheduleRevision.php`, `UnscheduleRevision.php`, `InvalidateApproval.php`, `StartPublishedEdit.php`, `ClassifyChange.php` | Publish, schedule, and classify revisions | Replace public posting/schedule operations; delete revision editing/classification operations | 41B, 41D |
| `app/Domains/Editorial/Actions/CloneRevisionAsDraft.php`, `SubmitRevision.php`, `WithdrawSubmission.php`, `ClaimArticle.php`, `ReleaseClaim.php`, `ReassignClaim.php`, `RequestRevision.php`, `ApproveRevision.php`, `RejectRevision.php`, `ReopenArticle.php`, `ArticleWorkflowAction.php` | Draft/review/claim/approval/revision transitions | Delete | 41D |
| `app/Domains/Editorial/Actions/ArchiveArticle.php`, `RestoreArticle.php` | Archive cleanup and restore from published revision | Keep archive cleanup; replace restore with `PostArchivedArticle` supporting publish/schedule | 41B |
| `app/Domains/Editorial/Actions/PublishDueArticles.php` | Finds due revision schedules and delegates publication | Rewrite to lock scheduled articles and flip status based on `go_live_at` | 41B |
| `app/Domains/Editorial/Actions/CreateCorrection.php` | Validates and stores revision-linked correction | Keep correction history attached to article only | 41B, 41D |
| New `PostArticle`, `UpdateArticle`, `SaveArticleData`, `PostArchivedArticle` actions/service | Not present | Implement direct content writes and transitions transactionally | 41B |
| `app/Domains/Editorial/Services/ArticleStateMachine.php`, `ArticleWorkflowException.php` | Current multi-state transition rules and errors | Simplify to the specified three-state transitions; retain exception rendering | 41B |
| `app/Domains/Editorial/Services/ArticleRevisionComparator.php`, `DetectMaterialChange.php`, `ArticleWorkflowNotifier.php` | Revision diff/classification and workflow notification selection | Delete; retain notification classes only as needed for old stored records | 41D |
| `app/Domains/Editorial/Services/PublicArticleCache.php`, `PublicArticleListings.php`, `PublicListingPage.php`, `ArticleSearch.php`, `RelatedArticles.php` | Public caching, listings, date filtering, related ranking | Keep; ensure direct-save and go-live transitions invalidate caches, use `published_at` for public date and required ordering | 41B |
| `app/Domains/Editorial/Policies/ArticlePolicy.php` | State, ownership and workflow checks | Rewrite around three-state transitions; no role/permission checks | 41B |
| `app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php` | Admin listing, create/edit/show props and revision-backed form state | Rewrite tabs, filters, direct-post form props and status card | 41B |
| `app/Domains/Editorial/Http/Controllers/Admin/ArticleAutosaveController.php`, `ArticleWorkflowController.php`, `ReviewQueueController.php`, `ArticleRevisionController.php`, `PublishedEditController.php` | Autosave, workflow endpoints, review queue, revisions and classification | Delete and remove routes | 41D |
| `app/Domains/Editorial/Http/Controllers/Admin/ArticlePublishController.php` | Publish/schedule/archive/restore/invalidate endpoints | Replace with direct-post/archive/post-now endpoints and requests | 41B, 41D |
| `app/Domains/Editorial/Http/Controllers/Admin/CorrectionController.php`, `SlugController.php` | Correction create and slug transliteration | Keep; remove correction revision input and preserve slug endpoint | 41B |
| `app/Domains/Editorial/Http/Controllers/Admin/DashboardController.php` | Draft/review/claim/scheduled/published widgets | Replace with recent posts, scheduled, posted-today, latest-live, comments and analytics | 41B, 41D |
| Admin requests `SaveArticleDraftRequest.php`, `ArticleWorkflowRequest.php`, `ArticlePublishRequest.php`, `ApproveRevisionRequest.php`, `ClaimArticleRequest.php`, `ClassifyChangeRequest.php`, `ReassignClaimRequest.php`, `RejectRevisionRequest.php`, `ReleaseClaimRequest.php`, `ReopenArticleRequest.php`, `RequestRevisionRequest.php`, `SubmitRevisionRequest.php`, `WithdrawSubmissionRequest.php` | Draft, workflow and publication validation | Add direct save/archive/post requests; delete old requests | 41B, 41D |
| `app/Domains/Editorial/Http/Requests/Admin/CreateCorrectionRequest.php` | Validates optional `revision_id` | Remove revision validation/input; keep correction validation | 41B |
| `app/Domains/Editorial/Http/Controllers/Public/ArticleController.php` | Public visibility, canonical redirect, date display, JSON-LD and corrections | Keep; public date remains `published_at`; updated time only when later than public date | 41B, 41C |
| `app/Domains/Editorial/Http/Controllers/Public/LatestController.php`, `SearchController.php` | Public latest and search pages | Keep; direct posting must feed them through the published scope | 41B |
| `app/Domains/Editorial/Events/ArticlePublished.php`, `Listeners/HandleArticlePublished.php`, `Jobs/RefreshArticleSitemap.php` | Article publication cache invalidation, sitemap refresh, plus author notification | Keep event/listener cache invalidation; remove author notification in listener; event currently requires `revisionId`, which has no meaning in direct posting | 41B, 41D |
| `app/Domains/Notifications/ArticleSubmitted.php`, `ArticleClaimed.php`, `RevisionRequested.php`, `ArticleApproved.php`, `ArticleRejected.php`, `ReviewOverdue.php`, `ArticlePublished.php`, `ArticleWorkflowNotification.php`, `NotifyOverdueReviews.php` | Old workflow notifications and overdue-review scheduler | Stop dispatching; remove active workflow/overdue code; preserve old database notifications and render unknown types safely | 41D |
| `app/Domains/Notifications/ScheduledPublishFailed.php`, `NotificationRecipientResolver.php` | Failure notification and active-staff recipients | Keep failure notification; scheduler should notify all active staff; remove revision-specific payload | 41B, 41D |
| `app/Domains/Media/Actions/DeleteMedia.php` | Protects live media plus revision media references/snapshots | Remove revision checks; retain article featured/live-media references | 41D |
| `app/Domains/Taxonomy/Models/Category.php`, `Http/Controllers/Admin/CategoryController.php`, `Actions/DeleteCategory.php` | Category use checks include revision references | Keep live article/category-pivot checks only | 41D |
| `app/Domains/Contributors/Actions/DeleteContributor.php`, `app/Domains/Taxonomy/Actions/DeleteTag.php` | Contributor/tag delete protections use live article relations | Keep; check live relations only (no revision snapshot use found) | 41D |
| `app/Domains/BreakingNews/Actions/ManageBreakingNews.php`, `Services/BreakingNewsBuilder.php`, `Models/BreakingNews.php` | Breaking items require public articles and use editorial placement ordering | Keep placement order; archive must deactivate entries; posting/cache events update visibility | 41B |
| `app/Domains/Homepage/Services/HomepageBuilder.php`, `Actions/ManageHomepageItems.php`, `Models/HomepageItem.php` | Live-article curation and latest/category selection | Keep; live status remains the public gate; preserve configured manual order and public-date order for automatic sections | 41B |
| `app/Domains/Settings/Services/SitemapBuilder.php`, public `FeedController.php` | Article/news sitemaps and RSS | Keep public date semantics; fix article sitemap ascending order and missing id tie-breaker; sitemap lastmod must not fall back to `updated_at` | 41B |
| `app/Domains/Media/Http/Controllers/Public/VideoController.php` | Public videos associated with published articles | Keep; sort by `published_at DESC, id DESC` | 41B |
| `app/Domains/Editorial/Actions/ArchiveArticle.php`, homepage/breaking actions | Archiving removes homepage placements and deactivates ticker items | Preserve cleanup; ensure cache invalidation on archive/repost | 41B |
| `app/Domains/Settings/Actions/UpdateSiteSettings.php`, `Http/Controllers/Admin/SiteSettingController.php`, `Http/Requests/Admin/UpdateSiteSettingsRequest.php`, `database/seeders/SiteSettingSeeder.php` | Editorial review duration and material-change threshold settings | Remove those two settings and empty editorial group | 41D |
| `resources/js/components/admin/article-draft-form.tsx`, `article-workflow-panel.tsx`, `article-publication-panel.tsx` | Draft/autosave/unsaved guard, workflow controls and publication controls | Replace draft form with `article-form.tsx`; retain unsaved guard, delete workflow/publication panels | 41C, 41D |
| `resources/js/pages/admin/articles/{create,edit,index,show}.tsx`, `pages/admin/dashboard.tsx`, `pages/admin/review/index.tsx`, `pages/admin/articles/revisions/{compare,index,show}.tsx` | Article CMS, review/revision screens and dashboard | Rebuild direct-post pages; delete review/revision pages | 41C, 41D |
| `resources/js/hooks/use-unsaved-changes-guard.ts` and its test | Form leave-page guard | Keep and verify it ignores submit | 41C |
| `resources/js/layouts/admin-layout.tsx`, `resources/js/components/admin/status-badge.tsx` | Sidebar and status presentation | Remove Review entry; add direct-post statuses and links | 41C, 41D |
| `resources/js/i18n/{en,bn}.ts`, `lang/{en,bn}/admin.php` | English/Bangla CMS labels, workflow statuses, dashboard and form errors | Add direct-post labels and validation parity; remove workflow/revision/autosave/classification strings and removed status keys | 41B, 41C, 41D |
| `resources/js/routes/admin/articles/index.ts`, `resources/js/routes/admin/articles/revisions/index.ts`, `resources/js/routes/admin/articles/corrections/index.ts`, generated Wayfinder tree | Typed admin URLs | Regenerate after route replacement/deletion; remove stale imports | 41B, 41C, 41D |
| `routes/admin.php`, `routes/console.php`, `bootstrap/app.php` | Article routes, overdue-review schedule and workflow exception response | Add direct-post routes; remove old routes and review scheduler; keep `articles:publish-due` and domain exception response | 41B, 41D |
| `database/migrations/2026_12_10_000015_create_articles_table.php`, `000016_create_article_revisions_table.php`, `000017_add_article_version_pointer_foreign_keys.php`, `000018_create_article_workflows_table.php`, `000024_create_corrections_table.php` | Original workflow/revision schema and revision-linked corrections | Keep history intact; add go-live migration; later destructive schema cleanup with reversible empty schema | 41B, 41E |
| `database/factories/ArticleFactory.php`, `database/seeders/DemoSeeder.php` | Factory creates draft and revision; demo seed data may use workflow states | Rewrite factory/demo article creation for direct posting and live pivots | 41B, 41D |
| `tests/Feature/Domains/Editorial/ArticleDraftTest.php`, `ArticlePublishingTest.php`, `ArticleWorkflowTest.php`, `ArticleRelationshipsTest.php` | Draft, revision, transition and publishing coverage | Add direct-post tests; later remove workflow/revision assertions and use new invariants | 41B, 41D |
| `tests/Feature/PublicSiteTest.php`, `PublicSeoTest.php`, `HomepageAndBreakingNewsTest.php`, `HomepageAndBreakingNewsAdminTest.php`, `Unit/ArticleSearchTest.php` | Public article visibility, date ordering, SEO/search, homepage and ticker | Update fixtures for direct article state and assert public-date semantics/order | 41B, 41D |
| `tests/Feature/Domains/{Contributors/ContributorManagementTest.php,Media/MediaLibraryTest.php,Media/VideoListingTest.php,Notifications/DashboardNotificationTest.php,Settings/SiteSettingsAndAuditTest.php}` | Dependency guards, public listing and notification/settings behavior | Replace revision/snapshot/settings assumptions; preserve media and audit protections | 41B, 41D |
| `docs/ARCHITECTURE.md`, `docs/BUILD_PLAYBOOK.md`, `docs/progress.md`, `.github/copilot-instructions.md` | Historical editorial pipeline and versioning specification | Update only in final documentation stage; preserve historical progress while marking superseded workflow | 41F |

## 2. Public date, go-live time, and ordering audit

`published_at` becomes the **public date** everywhere. `go_live_at` is the visibility boundary and is not shown publicly. `created_at` remains internal. The existing public-visibility scope (`Article::scopePublicVisible`) already filters status to published; it remains the central public filter.

| Location | Current behavior | Direct-posting treatment |
|---|---|---|
| `articles` migration and `Article` model | `published_at`, `content_updated_at`, and `scheduled_at`; no `go_live_at` | Add nullable `go_live_at` and `(status, go_live_at)` index; remove `scheduled_at` in 41E. `published_at` stays public-facing. |
| `CreateArticle`, `PublishRevision`, `ScheduleRevision`, `UnscheduleRevision`, `PublishDueArticles`, `ArchiveArticle`, `RestoreArticle`, `InvalidateApproval` | Creation makes a draft; revision publication sets `published_at` if empty; article/revision schedule fields track schedule; edits to live content may update `content_updated_at` | Replace with direct post/update/save and go-live status changes. Public date defaults to effective go-live time, may be backdated, must not exceed go-live. Do not overwrite an existing public date during scheduler flips. |
| Admin `ArticleController` and `DashboardController` | Index sorts by `updated_at`; dashboard counts “posted today” by `published_at`, shows drafts/review/claims and reads `scheduled_at` | Index defaults to public-date descending; new status/date filters; dashboard replaces workflow widgets. Scheduled widget uses `go_live_at`; Dhaka day count still uses `published_at`. |
| `PublicArticleListings` and `LatestController` | Public latest/category/tag/location/contributor listings use published scope, order `published_at DESC, id DESC`; card payload exposes `published_at` | No query rewrite needed; `published_at` now explicitly means public date. Preserve tie-breaker. |
| Public category/tag/location/contributor controllers | Delegate article listing to `PublicArticleListings` with category/tag/location/contributor constraints | Keep constraints and published scope; public date drives order and display. |
| `ArticleSearch` / public search | Published scope; date filters use `published_at`; order is relevance, then `published_at DESC`, then `id DESC` | Keep relevance as primary; use `published_at DESC, id DESC` as tie-breakers. The one-character title-LIKE fallback has no relevance score, so order it by `published_at DESC, id DESC`. Search date filters and displayed dates use public `published_at`. Do not add a sort toggle. |
| `RelatedArticles` | Published scope; recent window uses `published_at` (30 days); ranking uses shared tags/category, then `published_at DESC, id DESC` | Keep public-date window and ranking; preserve deterministic date/id ordering unless product clarifies relevance/ranking intent. |
| `HomepageBuilder` | Manual sections order by editorial featured/display order; automatic latest/category sections use `published_at DESC, id DESC` | Keep manual editorial placement order; use public date for automatic sections and cache invalidation on all post/edit/archive actions. |
| Breaking ticker (`BreakingNewsBuilder`, `BreakingNews`, public breaking page) | Requires live/published article; ticker order comes from breaking placement (`display_order`/window), not article date | Keep configured ticker order; render article public date; archive deactivates item; scheduler/post/archive must invalidate caches. |
| Public video list | Selects published articles with video media and orders by `published_at DESC` | Add deterministic `id DESC` tie-breaker; public date remains display value. |
| `FeedController` RSS | Published scope, `published_at DESC, id DESC`, RSS `pubDate` from `published_at` | Keep query/order; `pubDate` is the public date. |
| `SitemapBuilder::articles()` | Published scope and month filter; currently orders `published_at ASC` without id tie-breaker; `lastmod` falls back to `updated_at` | Change to `published_at DESC, id DESC`; set `<lastmod>` to `content_updated_at ?? published_at`, not internal `updated_at`. |
| Google News sitemap | Published scope; includes public dates in `[now - 48h, now]`, descending by `published_at` | Keep window based on public date, add `id DESC` tie-breaker. A backdated story outside the 48-hour window is intentionally excluded. |
| Public article JSON-LD and article page | `datePublished = published_at`; `dateModified = content_updated_at ?? published_at`; page renders public and updated dates | Keep `published_at` for datePublished; only show “Updated” if content_updated_at is later than published_at. `dateModified` follows same fallback. |
| Public article cards/search/breaking pages and `resources/js/types/public.ts` | Render/type `published_at`; no public `scheduled_at` | Keep public-date prop and Bangla date formatting; do not expose `go_live_at` or `created_at`. |
| Admin published-article search and show/edit props | Sort/search/use `published_at`; show schedule metadata via `scheduled_at` | Keep public-date search; replace admin scheduling display with `go_live_at`. |
| Gallery `published_at` | Separate gallery publication lifecycle in `Gallery`, gallery controllers and migration | Unrelated to article public/go-live dates; do not change gallery dates. |

## 3. Revision/snapshot deletion-protection checks

| Check | Current revision dependency | Required treatment |
|---|---|---|
| `Media\Actions\DeleteMedia::isReferenced()` | Checks `article_revisions.featured_media_id` and `media_snapshot` in addition to live article fields/pivots | Remove both revision checks; retain `articles.featured_media_id` and `article_media.media_id`, plus all non-editorial media references. |
| `Taxonomy\Models\Category::hasArticleUsage()` and Admin `CategoryController` delete path | Checks `article_revisions.category_id` in addition to `articles.category_id` and `article_categories` | Remove revision check; rely on live `articles.category_id` and `article_categories` references. |
| `Contributors\Actions\DeleteContributor` | Checks published articles through live `authors` relation; no revision snapshot query found | Keep live-reference guard; validate behavior for direct live pivots and avoid snapshot reads. |
| `Taxonomy\Actions\DeleteTag` | Uses live article/tag relation; no revision snapshot query found | Keep live-reference guard. |
| External videos/galleries | Live `article_media`, gallery item and thumbnail references; no revision-snapshot deletion guard found in the searched actions | Preserve all live foreign/reference checks; remove revision dependencies if encountered during 41D. |

## 4. Read-only data impact

Queries used `php artisan tinker` with SELECT statements only. No article, correction, workflow, or notification rows were changed.

| Check | Result |
|---|---:|
| Articles by status | 9 draft, 1 approved, 2 published; 0 scheduled and 0 in other states |
| Published articles with pending pointer or newer draft revision | 0 |
| Non-public pre-publication articles that migration maps to archived | 10 (9 draft, 1 approved) |
| Scheduled articles needing date backfill | 0 |
| Published articles missing `published_at` | 0 |
| Articles with all five live pivots empty | 10 |
| Articles missing a category pivot / author pivot | 10 / 10 |
| Articles missing a tag / media / location pivot | 11 / 11 / 11 |
| Empty-pivot articles with `current_version_id` and an extant revision | 10 / 10 |
| Empty-pivot articles whose current revision has non-null category/author snapshots | 1 / 1 |
| Snapshot contents for the 9 empty-pivot drafts | All five snapshots are NULL |
| Snapshot contents for the remaining empty-pivot approved article | 2 categories, 1 tag, 1 author; no media or locations |
| Corrections / corrections linked to revisions | 0 / 0 |
| `article_workflows` rows | 31 |
| Stored notifications | 47 total: 29 `ArticleSubmitted`, 13 `ArticleApproved`, 1 `ArticleClaimed`, 2 `ArticlePublished`, 2 `ArticleWorkflowNotification` |

The specified backfill can restore the approved article’s category/tag/author associations from snapshots. The 9 draft articles have no relation snapshots; they have article-row category/author IDs but no tag/byline snapshots. The migration must at minimum create exactly one primary `article_categories` row from `articles.category_id` for each article as required, and must not invent tags or contributor bylines. Those nine will be archived and require relation selection before reposting. The counts above were checked before the Chunk 40 RBAC migration; it did not touch article data.

## 5. Proposed article shape and status transitions

### New `articles` column set

`id`, `author_id`, `category_id`, `title`, `slug`, `subtitle`, `summary`, `body`, `body_plain_text`, `featured_media_id`, `featured_image_caption`, `featured_image_credit`, `meta_title`, `meta_description`, `canonical_url`, `is_sponsored`, `sponsor_name`, `status`, `priority`, `is_featured`, `allow_comments`, `published_at`, `go_live_at`, `content_updated_at`, `created_at`, `updated_at`, `deleted_at`.

Drop in 41E: `assigned_editor_id`, `claimed_at`, `review_deadline_at`, `current_version_id`, `published_version_id`, `pending_revision_id`, `approved_by`, `approved_at`, and `scheduled_at`. Keep the author/category/content/SEO/flag columns and `published_at`, `content_updated_at`, timestamps, soft delete. Replace the `draft` default with explicit status assignment.

### Proposed transitions

| Operation | From | To | Public behavior |
|---|---|---|---|
| Post now | New article or archived | published | `go_live_at = now`; public immediately |
| Schedule | New article, scheduled, or archived | scheduled | Future `go_live_at`; remains hidden |
| Scheduler / Post now | scheduled | published | Change status only; public at due/post time |
| Reschedule | scheduled | scheduled | Update `go_live_at`; remains hidden until due |
| Archive | published or scheduled | archived | Hidden; remove homepage placement and disable ticker placement |
| Edit live | published | published | Write article and pivots directly; preserve `go_live_at`; optionally set `content_updated_at` |
| Repost archived | archived | published or scheduled | Keep prior `published_at` unless a new public date is submitted |

For all posting modes, `published_at` is public date and may be in the past, but cannot exceed effective go-live. Blank public date defaults to effective go-live. `go_live_at` is UTC storage from Dhaka-local schedule input; it is displayed only in CMS.

## 6. Risks and resolved implementation decisions

User decisions recorded before implementation:

1. **Staged enum:** retain legacy enum cases through 41C so old workflow routes/tests compile. All new posting code in 41B/41C must use only `scheduled`, `published`, and `archived`. Remove the legacy cases with the old callers in 41D.
2. **Search ordering:** preserve relevance as the primary sort. Tie-break by `published_at DESC, id DESC`. The one-character title-LIKE fallback has no relevance score and sorts by `published_at DESC, id DESC`. Date filters and displayed dates use public `published_at`. No sort toggle. Keep existing search tests and add a regression test proving a backdated, highly relevant article outranks a newer, weakly relevant one.
3. **Docs tracking:** keep `docs/` ignored; the audit/progress documents are local-only and will not appear in Git status.

Remaining implementation considerations:

1. **ArticlePublished event contract:** event constructor currently requires `revisionId`; direct posting has no revision. Retain the event name and change its payload to article/actor IDs when removing revision coupling, with cache/sitemap listener retained. Verify no remaining consumer needs a revision identifier.
2. **Snapshot backfill:** 9 current drafts have all snapshot JSON NULL. No tags or bylines can be reconstructed from snapshots. Do not infer bylines from staff `author_id`; direct edit/post must let staff choose contributors.
3. **Status migration data impact:** all 9 drafts and the one approved article become archived. Their public dates are backfilled to `created_at`, though they were never public. Published rows retain actual `published_at`; scheduler uses `go_live_at`.
4. **Public XML:** the article sitemap currently has ascending order and uses `updated_at` as a lastmod fallback; both differ from the requested public-date contract.
5. **Historical notifications:** 47 notification rows use old workflow notification class names. Keep rows and provide a safe display fallback; deleting notification classes must not cause dashboard serialization/rendering to fail.
6. **Slug/update event:** slug history must be written for a slug change on any article ever public (`published` or archived with non-null `go_live_at`); do it in the same transaction. ArticlePublished cache invalidation must also happen on live edits, not just first publication.
7. **Migration reversibility:** 41E `down()` can restore schema but cannot restore dropped revision/workflow data. The migration must clearly document this; take a full database backup before the eventual production/developer migration.
8. **MySQL migration check:** do not run the 41B/41E direct-post schema migrations on the developer database. Any end-to-end migration test needs an isolated throwaway MySQL database.
