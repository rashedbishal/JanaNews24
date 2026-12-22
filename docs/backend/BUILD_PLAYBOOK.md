# JanaNews — GitHub Copilot Build Playbook

Companion to: **Bangla News Portal — Final Architecture Specification v1.0** (the "Architecture Doc").
Purpose: build the whole system with GitHub Copilot, one small chunk at a time, without Copilot losing context.

> **Current implementation override (Chunks 41 and 51):** the CMS has exactly two staff roles: `super_admin` and
> `admin`. Super admins have all abilities and alone manage staff and per-admin `AdminPermission` grants; admins
> receive only their explicit grants. This supersedes earlier single-access and role-table plans. Articles use
> direct posting, editing, scheduling and archiving, with only `scheduled`, `published` and `archived` states.
> There is no article revision, review queue, approval, claim or article-workflow schema. Transactional Actions
> and Policies enforce direct article state transitions. Chunk 41's migration maps legacy unpublished states to
> archived, backfills live pivots where snapshots exist, and removes retired workflow schema. Its rollback
> restores empty legacy tables only, not the removed history. Do not run that destructive migration on the
> developer database without explicit approval and a verified backup; migration tests use the isolated test DB.
> Chunks 17–21 and Appendix C below describe the retired workflow and are historical planning notes, not build
> instructions. The current article implementation is documented in Chunk 41 and the architecture override.
>
> **Granular-permission follow-up:** `AdminPermission` is the current operation-level catalogue, not the original
> 21-value module list. Homepage section create/edit/delete/reorder and homepage item add/edit/remove/reorder
> are separate grants; in particular, ordinary homepage curation grants do not permit deleting sections or
> removing items. Legacy module grants are translated by migration `2026_12_19_000003_split_admin_permissions.php`.
> Older `.manage` route examples and permission lists below are historical and must not be copied into new code.

---

## How to use this playbook (read this first)

**One-time setup before Chunk 01**

1. Export the Architecture Doc as Markdown and save it in the repo as `docs/ARCHITECTURE.md`.
2. Save this playbook in the repo as `docs/BUILD_PLAYBOOK.md`.
3. Keep `Antigravity.md` edited by hand; it is the project's active instruction file.
4. Do not generate or overwrite `Antigravity.md` from another tool. Verify framework behavior against the installed package types and current version-specific documentation.

**For every chunk**

1. Open a **new** Copilot Chat in **Agent mode** (one chunk = one fresh chat).
2. Attach context: `#file:Antigravity.md`, `#file:docs/ARCHITECTURE.md`, `#file:docs/BUILD_PLAYBOOK.md`, plus any files the chunk lists under "Read first".
3. Paste the **Session opener** below, followed by the full text of the chunk.
4. Let Copilot work. When it stops, check every item under **Done when**. Run the tests.
5. If anything fails, paste the error back into the same chat and ask it to fix only that.
6. Commit with the chunk's commit message. Tick the chunk in the progress tracker at the bottom.
7. Never run two chunks in one chat. Never skip ahead.

**Session opener (paste at the start of every chunk)**

```
You are working on JanaNews, a Bangla news portal built with Laravel 13 + Inertia.js v3 + React 19 (TypeScript) + MySQL 8.
The installed package versions in composer.json and package.json are fixed: never upgrade, downgrade or replace packages. Verify version-specific APIs against installed package types and current documentation.
Read Antigravity.md, docs/ARCHITECTURE.md and the chunk below before writing any code.
Rules for this session:
- Do ONLY what this chunk asks. Do not build features from later chunks, even partially.
- Follow the module structure, naming and conventions exactly as written.
- If something in the chunk conflicts with docs/ARCHITECTURE.md, stop and tell me instead of guessing.
- If you need a decision that is not written down, ask me before continuing.
- When finished: list every file you created or changed, the commands I must run, and how to verify the "Done when" checks.
Here is the chunk:
```

**If Copilot drifts** (invents tables, installs packages not listed, uses Blade pages, adds REST APIs, uses PostgreSQL syntax): stop it and paste: _"Stop. Re-read Antigravity.md, section Hard rules. Undo the change that violates it."_

---

## Part 0 — Project context primer

> Keep `Antigravity.md` updated by hand when project conventions change.

```markdown
# JanaNews — Copilot project instructions

## What we are building

A full-fledged Bangla digital newspaper for Bangladesh, in ONE Laravel application with two interfaces:

1. Public news portal (readers): homepage, latest, breaking ticker, categories, article pages, search,
   contributor profiles, photo galleries, video news, reader accounts, bookmarks, moderated comments, ads.
2. Admin & editorial CMS under /admin (staff): direct article posting, scheduling and archiving, categories,
   tags, contributors, media, homepage curation, breaking news, ads, comment moderation, analytics, users,
   notifications, audit logs, site settings, scheduled public notice strips.
   Newsroom: 5–30 staff. Primary language: Bangla. Timezone: Asia/Dhaka. Currency: BDT.
   The full specification is docs/ARCHITECTURE.md. The build plan is docs/BUILD_PLAYBOOK.md. Both are authoritative.

## Stack (fixed — these exact installed versions)

Backend: PHP 8.3+ · Laravel 13 · inertiajs/inertia-laravel v3 · Laravel Fortify (staff password auth; 2FA removed in Chunk 50) ·
Laravel Wayfinder (typed routes for TypeScript) · Eloquent · Form Requests · Policies & Gates ·
MySQL-backed sessions, queue and cache · Laravel Scheduler · Laravel Notifications · MySQL 8 (InnoDB, utf8mb4).
Frontend: React 19 · TypeScript · @inertiajs/react v3 · Tailwind CSS v4 · shadcn-style components on Radix UI
(resources/js/components/ui) · lucide-react · sonner (toasts) · TipTap (editor) · Inertia SSR for public pages.
Tooling: Vite+ (`vp`) — `npm run dev`, `npm run build`, `npm run build:ssr`, `npm run check` (lint + format),
`npm run types:check` (tsc); PHP: `composer lint` (Pint), `composer types:check` (Larastan/PHPStan),
`php artisan test` (Pest 4), `composer test` (all PHP checks).

## Hard rules (never break)

- Never upgrade, downgrade or swap installed packages. Never run `composer update` or `npm update` unless asked.
  Do not add ESLint, Prettier, a separate Vite, Ziggy or another build tool: Vite+ and Wayfinder are already in use.
- For any Laravel 13, Inertia v3, Fortify, Wayfinder, Pest 4 or Vite+ API, verify behavior against installed
  package types and current version-specific documentation. Do not write Inertia v1/v2-era code from memory.
- No Blade pages (Blade only for the Inertia root templates, emails and XML feeds). No Next.js, no NestJS,
  no PostgreSQL, no microservices, no separate REST API for normal page interactions.
- JSON endpoints only where the UI needs async data (autocomplete, media picker, autosave, view beacon).
- Staff authorization uses only `StaffRole` (`super_admin`, `admin`) and the `AdminPermission` backed enum.
  Grants are stored in `user_permissions`; no role/permission tables or third role. Only super admins manage
  staff accounts and grants. Backend middleware/policies are authoritative; hiding buttons in React is never
  an authorization boundary.
- Every editorial state change goes through an Action class inside DB::transaction().
- There is no article revision or editorial review workflow. Articles store live content directly and use only
  `scheduled`, `published`, and `archived` states. Corrections, article_slug_history and audit_logs are append-only.
- All DB timestamps are UTC. Display uses Asia/Dhaka and Bangla formatting.
- Staff (users table, guard "web", Fortify, routes under /admin) and readers (readers table, guard "reader",
  our own controllers, routes under /account) are separate. Fortify is used for staff only.
- Public article reads come ONLY from articles with status = published and their live pivot tables. The public
  notice strip is a separate scheduled content feature exposed only through its live-list service.

## Backend structure

app/Domains/{Module}/ with sub-folders: Models, Enums, Actions, Policies, Http/Controllers/Admin,
Http/Controllers/Public, Http/Requests, Events, Listeners, Jobs, Services, Support (only those needed).
Modules: Identity, Readers, Contributors, Editorial, Taxonomy, Geography, Media, Homepage, BreakingNews,
NoticeStrip, Engagement, Advertising, Notifications, Audit, Settings, Analytics.
Shared helpers: app/Support (Bangla formatting, transliteration, TipTap utilities).
Fortify customisation stays in app/Actions/Fortify and app/Providers/FortifyServiceProvider (starter kit layout).
Routes: routes/admin.php (prefix /admin, name "admin."), routes/public.php (name "public."),
routes/reader.php (prefix /account, name "reader."). See docs/BUILD_PLAYBOOK.md Appendix B.

## Frontend structure (starter-kit conventions: lowercase folders, kebab-case file names)

resources/js/pages/admin/{module}/index.tsx, create.tsx, edit.tsx, show.tsx …
resources/js/pages/public/… · resources/js/pages/reader/…
resources/js/layouts/admin-layout.tsx, public-layout.tsx (adapt the starter's app layout and sidebar for admin)
resources/js/components/ui (existing shadcn components — reuse, do not duplicate),
resources/js/components/{admin,public,editor} · resources/js/hooks · resources/js/lib (bangla.ts, can.ts …)
resources/js/types. Component names are PascalCase; file names are kebab-case.
Inertia page names are paths like `admin/articles/edit`.
URLs in TSX come from Wayfinder-generated functions (resources/js/actions, resources/js/routes), never
hard-coded strings.
Shared Inertia props: auth.user, flash, site settings subset.

## Conventions

- Migrations: BIGINT UNSIGNED ids, explicit foreign keys, snake_case, string-backed PHP enums stored in
  VARCHAR columns (not MySQL ENUM).
- Models: explicit $fillable, casts() method (enums, json, datetime, boolean), typed relationships.
- Controllers stay thin: validate (Form Request) → authorize (Policy) → call Action/Service → return Inertia
  response or redirect with flash.
- Form Request messages in Bangla for public forms; English is fine for CMS validation messages.
- TypeScript: no `any`. Shared types in resources/js/types.
- Tests (Pest 4): every Action, Policy and article state transition gets a feature test.
- Before finishing any chunk run: `composer lint`, `composer types:check`, `php artisan test`,
  `npm run check`, `npm run types:check`.

## Key enums

ArticleStatus: scheduled, published, archived
ChangeType: initial, minor, material
CommentStatus: pending, approved, rejected, spam, hidden
ContributorType: staff_reporter, district_correspondent, guest_writer, columnist, agency, photographer
MediaType: image, video, document
```

---

## Chunk index

| Phase                   | Chunk | Title                                                                     |
| ----------------------- | ----- | ------------------------------------------------------------------------- |
| 1 Foundation            | 01    | Project setup, repository skeleton, Antigravity instructions              |
|                         | 02    | Migrations A: identity, readers, media, contributors                      |
|                         | 03    | Migrations B: taxonomy and geography                                      |
|                         | 04    | SUPERSEDED — Migrations C: revision-based editorial schema                |
|                         | 05    | Migrations D: media extras, homepage, breaking, engagement, ads, system   |
|                         | 06    | SUPERSEDED — Legacy revision/workflow models and enums                    |
|                         | 07    | SUPERSEDED — Legacy draft/workflow seed data and day-period settings      |
|                         | 08    | Staff authentication under /admin and admin layout shell                  |
|                         | 09    | SUPERSEDED — workflow Policies and audit logging service (no RBAC)        |
|                         | 10    | SUPERSEDED — Legacy single-access user-management instructions            |
| 2 Editorial CMS         | 11    | Shared admin UI kit                                                       |
|                         | 12    | Bangla formatting library (PHP + TypeScript)                              |
|                         | 13    | Category and tag management                                               |
|                         | 14    | Contributor management                                                    |
|                         | 15    | Media library                                                             |
|                         | 16    | TipTap editor and content utilities                                       |
|                         | 17    | SUPERSEDED — Article creation and working drafts                          |
|                         | 18    | SUPERSEDED — Editorial workflow: submit → claim → review → approve/reject |
|                         | 19    | SUPERSEDED — Revision publishing, scheduling, archive and restore         |
|                         | 20    | SUPERSEDED — Published revisions, classification, history and corrections |
|                         | 21    | SUPERSEDED — Workflow dashboard and internal notifications                |
| 3 Public portal         | 22    | SSR, public layout, navigation, SEO head                                  |
|                         | 23    | Article page, category, tag, latest, location and contributor pages       |
|                         | 24    | Homepage rendering and breaking ticker                                    |
|                         | 25    | Reader accounts and bookmarks                                             |
| 4 Advanced publishing   | 26    | Homepage curation and breaking-news CMS                                   |
|                         | 27    | Search and related articles                                               |
|                         | 28    | SEO: sitemaps, news sitemap, RSS, robots, structured data                 |
|                         | 29    | Galleries and video news                                                  |
| 5 Business & engagement | 30    | Comments and moderation                                                   |
|                         | 31    | Advertising                                                               |
|                         | 32    | Newsletter                                                                |
|                         | 33    | Analytics                                                                 |
|                         | 34    | Audit log viewer, site settings and static pages                          |
| 6 Production            | 35    | Security hardening                                                        |
|                         | 36    | Performance and caching                                                   |
|                         | 37    | Full test sweep                                                           |
|                         | 38    | Deployment, backups and monitoring                                        |
| 7 Public communications | 39    | Notice Strip CMS and accessible public marquee                            |

---

# PHASE 1 — FOUNDATION

## Chunk 01 — Project setup, repository skeleton, Antigravity instructions

**Goal:** the existing starter project configured for MySQL-backed sessions, queue, cache and our module structure. No features yet.

**Starting point (already installed — do not change versions):** Laravel 13 React starter kit with Inertia v3, React 19, TypeScript, Tailwind v4, Fortify, Wayfinder, Pest 4, Larastan, Pint and Vite+ (`vp`). `docs/ARCHITECTURE.md`, `docs/BUILD_PLAYBOOK.md` and the hand-maintained `Antigravity.md` already exist.

**Build**

1. Do not run `composer update`, `npm update` or any installer. Do not add ESLint, Prettier, a standalone Vitest, Ziggy or a different Vite.
2. Database: switch `.env` and `.env.example` from SQLite to MySQL (`DB_CONNECTION=mysql`, database `jananews`). In `config/database.php` the mysql connection uses charset `utf8mb4`, collation `utf8mb4_unicode_ci`, `strict => true`, engine `InnoDB`. Delete `database/database.sqlite` if present.
3. Timezone and locale: `APP_TIMEZONE=UTC` (DB stays UTC), `APP_LOCALE=bn`, `APP_FALLBACK_LOCALE=en`. Create `config/jananews.php` with `'display_timezone' => 'Asia/Dhaka'`, `'currency' => 'BDT'`, `'locale' => 'bn'`.
4. Sessions, queue and cache: configure `SESSION_DRIVER=database`, `QUEUE_CONNECTION=database`, and `CACHE_STORE=database` in `.env.example`. Use MySQL tables; do not add a Redis service or PHP extension.
5. Filesystem: new disk `media` → `storage/app/media`, public URL `/media` (symlink via `php artisan storage:link` style link or Nginx alias, documented in README).
6. Create module folders with `.gitkeep`: `app/Domains/{Identity,Readers,Contributors,Editorial,Taxonomy,Geography,Media,Homepage,BreakingNews,Engagement,Advertising,Notifications,Audit,Settings,Analytics}` and `app/Support`.
7. Create `routes/admin.php`, `routes/public.php`, `routes/reader.php` (empty groups) and register them in `bootstrap/app.php` (`withRouting(... then: ...)`) with the prefixes and names from the guidelines. Leave the starter's existing routes (auth, settings, dashboard) working for now; Chunk 08 moves them.
8. Frontend folders (lowercase, starter conventions): `resources/js/pages/admin`, `resources/js/pages/public`, `resources/js/pages/reader`, `resources/js/components/{admin,public,editor}` (keep existing `components/ui`), `resources/js/lib`, `resources/js/types` (extend existing).
9. SSR: confirm the starter's SSR entry (`resources/js/ssr.tsx`) and `npm run build:ssr` work, and that SSR is enabled in `config/inertia.php`. Verify the Inertia v3 server startup behavior against the installed package and current documentation, then write the command in README. Do not restructure the Vite+ configuration.
10. Frontend tests: add the script `"test": "vp test"` to package.json (Vite+ includes a Vitest-compatible test runner). Add one trivial test in `resources/js/lib/__tests__/smoke.test.ts`. If `vp test` is not available in the installed Vite+ version, stop and ask me.
11. README: requirements (PHP 8.3+, MySQL 8, Node 20+), setup (`composer setup` adapted for MySQL), dev (`composer dev`), checks (`composer test`, `npm run check`, `npm run types:check`, `npm run test`), SSR command.

**Rules:** no domain tables, models or pages yet. Keep `Antigravity.md` hand-maintained and update it directly when project instructions change.

**Done when**

- `php artisan migrate:fresh` runs on MySQL.
- `npm run build`, `npm run build:ssr`, `npm run check`, `npm run types:check`, `npm run test` succeed.
- `composer test` (Pint check, Larastan, Pest) passes.

**Commit:** `chore: project foundation on MySQL, module skeleton and route files`

---

## Shared rules for migration chunks 02–05

Paste these with each migration chunk.

- Use `$table->id()` for BIGINT UNSIGNED PKs, `foreignId()->constrained()` with an explicit `->restrictOnDelete()`, `->nullOnDelete()` or `->cascadeOnDelete()` exactly as listed.
- Strings: `string(n)` with the length given. `text`/`longText`/`json` as given. Booleans default as given.
- Domain date-times use `dateTime()` (nullable unless stated); `timestamps()` and `softDeletes()` where listed.
- Enum-like columns are `string(30)` holding PHP enum values. No MySQL ENUM type.
- Check constraints via `DB::statement('ALTER TABLE ... ADD CONSTRAINT ... CHECK (...)')` (MySQL 8.0.16+ enforces them).
- One migration file per table, named so the run order below is preserved. Deferred foreign keys get their own migration.
- Shorthand below: `FK→table (action)`; `null` = nullable; `uniq` = unique; `idx` = index; `def` = default.

> **SUPERSEDED — historical migration order.** The revision and workflow tables were removed by the direct-posting migration.
> Do not create `article_revisions`, `article_workflows`, revision pointers, or claim/classification columns from this list.

**Migration run order (historical; see the current migration files)**

1. users (modify starter), readers, reader_password_reset_tokens
2. media
3. add avatar FKs to users and readers
4. contributors (legacy RBAC migrations are retired by the later reversible drop migration)
5. categories, tags
6. divisions, districts, upazilas
7. articles (without version-pointer FKs)
8. article_revisions
9. add version-pointer FKs to articles
10. article_workflows, article_authors, article_categories, article_tags, article_locations, article_slug_history, corrections
11. external_videos, article_media, galleries, gallery_items
12. homepage_sections, homepage_items, breaking_news
13. comments, bookmarks, newsletter_subscribers
14. ad_networks, ad_campaigns, advertisements, ad_placements
15. notifications, audit_logs, site_settings, article_views
16. notice_strips and the idempotent notice_strips.manage permission migration

---

## Chunk 02 — Migrations A: identity, readers, media, contributors

**Goal:** migrations for steps 1–5 of the run order.

**Build**

**users** (modify the starter migration; staff accounts)

- id · name string(150) · email string(191) null uniq · phone string(20) null uniq · email_verified_at dateTime null · password string · avatar_media_id unsignedBigInteger null (FK added in step 3) · designation string(150) null · bio text null · is_active bool def true · last_login_at dateTime null · ~~keep starter-kit two-factor columns if present~~ (removed in Chunk 50; no two-factor columns) · rememberToken · timestamps · softDeletes
- CHECK: `email IS NOT NULL OR phone IS NOT NULL`
- Keep starter `sessions` and `password_reset_tokens` tables.

**readers** (public registered readers)

- id · name string(150) · email string(191) uniq · phone string(20) null · password_hash string · avatar_media_id unsignedBigInteger null (FK in step 3) · is_active bool def true · email_verified_at dateTime null · rememberToken · timestamps · softDeletes

**reader_password_reset_tokens**

- email string(191) primary · token string · created_at dateTime null

**media**

- id · uploaded_by FK→users null (nullOnDelete) · uploaded_by_reader_id FK→readers null (nullOnDelete) · original_name string(255) · file_name string(191) · disk string(30) def 'media' · storage_path string(500) · mime_type string(100) · file_extension string(10) · file_size unsignedBigInteger · width unsignedInteger null · height unsignedInteger null · duration_seconds unsignedInteger null · variants json null · alt_text string(500) null · caption text null · credit string(255) null · media_type string(20) · checksum char(64) · timestamps · softDeletes
- idx(media_type, created_at) · idx(checksum)

**Step 3 migration:** add FK users.avatar_media_id→media (nullOnDelete) and readers.avatar_media_id→media (nullOnDelete).

The original roles, permissions and pivot-table schema instructions are retired. The migration history
contains the legacy table creation migrations followed by a reversible migration that drops these tables.

**contributors**

- id · user_id FK→users null uniq (nullOnDelete) · name string(150) · name_en string(150) null · slug string(191) uniq · designation string(150) null · bio text null · profile_media_id FK→media null (nullOnDelete) · contributor_type string(30) · is_active bool def true · timestamps · softDeletes
- idx(contributor_type, is_active)

**Done when:** `php artisan migrate:fresh` succeeds; `SHOW CREATE TABLE` shows every FK and the users CHECK constraint.

**Commit:** `feat(db): identity, readers, media and contributors migrations`

---

## Chunk 03 — Migrations B: taxonomy and geography

**Build**

**categories**

- id · parent_id FK→categories null (restrictOnDelete) · name string(100) · name_en string(100) null · slug string(191) uniq · description text null · image_media_id FK→media null (nullOnDelete) · kind string(20) def 'editorial' (`editorial` | `system_view`) · route_key string(50) null (for system views: `home`, `latest`, `breaking`, `photos`, `videos`) · show_in_menu bool def true · display_order unsignedInteger def 0 · is_active bool def true · timestamps
- idx(parent_id, display_order)

**tags**

- id · name string(100) · slug string(191) uniq · timestamps

**divisions**

- id · name string(50) · name_en string(50) · slug string(100) uniq

**districts**

- id · division_id FK→divisions (restrict) · name string(50) · name_en string(50) · slug string(100) uniq
- idx(division_id)

**upazilas**

- id · district_id FK→districts (restrict) · name string(100) · name_en string(100) · slug string(100)
- uniq(district_id, slug)

**Done when:** migrations run cleanly after Chunk 02's.

**Commit:** `feat(db): taxonomy and geography migrations`

---

## Chunk 04 — Migrations C: editorial core

> **SUPERSEDED — historical, do not implement.** The article revision/workflow schema described here was removed.
> Current articles store live content directly and use only `scheduled`, `published`, and `archived`; see `Antigravity.md`
> and the current migrations.

**Read first:** Architecture Doc sections 8, 9 and 19.

**Important rule to understand:** the `articles` row holds the article identity, operational state and a denormalized copy of the content. Before first publication, its content columns mirror the current working revision (so CMS lists show titles). After first publication, they change ONLY through the publish transaction and always equal the published revision. `article_revisions` rows are complete snapshots.

**Build**

**articles**

- id · author_id FK→users (restrict) · category_id FK→categories (restrict) · assigned_editor_id FK→users null (nullOnDelete) · claimed_at dateTime null · review_deadline_at dateTime null
- current_version_id unsignedBigInteger null · published_version_id unsignedBigInteger null · pending_revision_id unsignedBigInteger null (FKs in step 10)
- approved_by FK→users null (nullOnDelete) · approved_at dateTime null
- title string(500) · slug string(191) null · subtitle string(500) null · summary text null · body json null · body_plain_text longText null
- featured_media_id FK→media null (nullOnDelete) · featured_image_caption string(500) null · featured_image_credit string(255) null
- meta_title string(255) null · meta_description string(500) null · canonical_url string(500) null
- is_sponsored bool def false · sponsor_name string(150) null
- status string(30) def 'draft' · priority unsignedTinyInteger def 0 · is_featured bool def false · allow_comments bool def true
- published_at dateTime null (first publication) · content_updated_at dateTime null · scheduled_at dateTime null
- timestamps · softDeletes
- idx(status, published_at) · idx(category_id, published_at) · idx(author_id, created_at) · idx(scheduled_at) · idx(assigned_editor_id, status) · idx(slug)
- FULLTEXT ngram: `DB::statement('ALTER TABLE articles ADD FULLTEXT ft_articles_search (title, summary, body_plain_text) WITH PARSER ngram')`

**article_revisions**

- id · article_id FK→articles (restrict) · version_number unsignedInteger · based_on_revision_id FK→article_revisions null (nullOnDelete)
- status string(20) def 'draft' · change_type string(20) def 'initial' · auto_flagged_material bool def false · flag_reasons json null · classified_by FK→users null (nullOnDelete) · classified_at dateTime null · classification_remarks text null
- edited_by FK→users (restrict)
- title, slug, subtitle, summary, body, body_plain_text — same types as articles
- category_id FK→categories null (restrict) · featured_media_id FK→media null (nullOnDelete) · featured_image_caption · featured_image_credit · meta_title · meta_description · canonical_url · is_sponsored · sponsor_name — same types as articles
- categories_snapshot json null · tags_snapshot json null · authors_snapshot json null · media_snapshot json null · locations_snapshot json null
- change_summary string(500) null · submitted_at dateTime null · approved_by FK→users null · approved_at dateTime null · scheduled_at dateTime null · published_by FK→users null · published_at dateTime null
- timestamps
- uniq(article_id, version_number) · idx(article_id, status) · idx(status, scheduled_at)

**Step 10 migration:** FKs articles.current_version_id / published_version_id / pending_revision_id → article_revisions (nullOnDelete).

**article_workflows**

- id · article_id FK→articles (restrict) · revision_id FK→article_revisions null (nullOnDelete) · actor_id FK→users null (nullOnDelete; null = system/scheduler) · from_status string(30) null · to_status string(30) · action string(40) · remarks text null · created_at dateTime (useCurrent)
- idx(article_id, created_at)

**article_authors** (live byline, reflects published version)

- article_id FK→articles (cascade) · contributor_id FK→contributors (restrict) · author_order unsignedTinyInteger def 1 · contribution string(100) null
- primary(article_id, contributor_id)

**article_categories**

- article_id FK→articles (cascade) · category_id FK→categories (restrict) · is_primary bool def false · `primary_marker` unsignedTinyInteger nullable storedAs `IF(is_primary, 1, NULL)` · created_at dateTime (useCurrent)
- primary(article_id, category_id) · uniq(article_id, primary_marker)

**article_tags**

- article_id FK→articles (cascade) · tag_id FK→tags (cascade) · primary(article_id, tag_id)

**article_locations**

- id · article_id FK→articles (cascade) · division_id FK→divisions (restrict) · district_id FK→districts null (restrict) · upazila_id FK→upazilas null (restrict) · created_at dateTime (useCurrent)
- idx(division_id) · idx(district_id)

**article_slug_history**

- id · article_id FK→articles (restrict) · old_slug string(191) · new_slug string(191) · changed_by FK→users null (nullOnDelete) · created_at dateTime (useCurrent)
- idx(article_id)

**corrections**

- id · article_id FK→articles (restrict) · revision_id FK→article_revisions null (nullOnDelete) · corrected_by FK→users (restrict) · correction_note text · previous_text text null · corrected_text text null · is_public bool def true · created_at dateTime (useCurrent)
- idx(article_id, created_at)

**Done when:** `migrate:fresh` runs; FULLTEXT index exists (`SHOW INDEX FROM articles`); inserting two primary rows for one article into article_categories fails with a duplicate-key error (verify in a quick test).

**Commit:** `feat(db): editorial core migrations with revisions and version pointers`

---

## Chunk 05 — Migrations D: media extras, homepage, breaking, engagement, ads, system

**Build**

**external_videos**

- id · provider string(20) (`youtube` | `facebook`) · provider_video_id string(100) · original_url string(500) · embed_url string(500) · title string(500) · description text null · thumbnail_media_id FK→media null (nullOnDelete) · duration_seconds unsignedInteger null · caption text null · credit string(255) null · created_by FK→users null (nullOnDelete) · timestamps · softDeletes
- uniq(provider, provider_video_id)

**article_media** (live, reflects published version)

- id · article_id FK→articles (cascade) · media_id FK→media null (restrict) · external_video_id FK→external_videos null (restrict) · display_order unsignedSmallInteger def 0 · caption_override text null · created_at dateTime (useCurrent)
- CHECK: `(media_id IS NOT NULL) + (external_video_id IS NOT NULL) = 1`
- idx(article_id, display_order)

**galleries**

- id · title string(500) · slug string(191) · description text null · cover_media_id FK→media null (nullOnDelete) · created_by FK→users null (nullOnDelete) · status string(20) def 'draft' · published_at dateTime null · timestamps · softDeletes
- idx(status, published_at)

**gallery_items**

- id · gallery_id FK→galleries (cascade) · media_id FK→media (restrict) · caption text null · display_order unsignedSmallInteger def 0
- idx(gallery_id, display_order)

**homepage_sections**

- id · name string(150) · slug string(191) uniq · description text null · layout_type string(40) · source_type string(20) def 'manual' (`manual` | `latest` | `category`) · source_category_id FK→categories null (nullOnDelete) · display_order unsignedInteger def 0 · max_items unsignedSmallInteger def 6 · is_active bool def true · timestamps

**homepage_items**

- id · section_id FK→homepage_sections (cascade) · article_id FK→articles (cascade) · display_order unsignedInteger def 0 · is_featured bool def false · starts_at dateTime null · ends_at dateTime null · added_by FK→users null (nullOnDelete) · timestamps
- uniq(section_id, article_id) · idx(section_id, display_order)

**breaking_news**

- id · article_id FK→articles (cascade) · headline_override string(500) null · display_order unsignedInteger def 0 · starts_at dateTime null · ends_at dateTime null · is_active bool def true · created_by FK→users null (nullOnDelete) · timestamps
- idx(is_active, display_order)

**comments**

- id · article_id FK→articles (cascade) · parent_id FK→comments null (cascade) · reader_id FK→readers null (restrict) · guest_name string(150) null · guest_email string(191) null · body text · status string(20) def 'pending' · ip_hash char(64) null · user_agent string(500) null · moderated_by FK→users null (nullOnDelete) · moderated_at dateTime null · moderation_note string(500) null · timestamps
- CHECK: `(reader_id IS NOT NULL AND guest_name IS NULL AND guest_email IS NULL) OR (reader_id IS NULL AND guest_name IS NOT NULL AND guest_email IS NOT NULL)`
- idx(article_id, status, created_at) · idx(status, created_at)

**bookmarks**

- id · reader_id FK→readers (cascade) · article_id FK→articles (cascade) · created_at dateTime (useCurrent)
- uniq(reader_id, article_id)

**newsletter_subscribers**

- id · email string(191) uniq · name string(150) null · is_active bool def false · confirmation_token string(64) null uniq · unsubscribe_token string(64) uniq · confirmed_at dateTime null · consented_at dateTime null · unsubscribed_at dateTime null · timestamps

**ad_networks**

- id · name string(100) · provider string(30) · publisher_id string(100) null · config json null · is_active bool def true · timestamps

**ad_campaigns**

- id · name string(150) · advertiser_name string(150) · start_at dateTime null · end_at dateTime null · status string(20) def 'draft' · budget_bdt decimal(12,2) null · created_by FK→users null (nullOnDelete) · timestamps

**advertisements**

- id · campaign_id FK→ad_campaigns null (nullOnDelete) · ad_network_id FK→ad_networks null (nullOnDelete) · title string(255) · ad_type string(20) (`image_banner` | `html_code` | `network_unit` | `video`) · media_id FK→media null (nullOnDelete) · target_url string(500) null · html_code longText null · network_slot_code string(255) null · status string(20) def 'active' · timestamps

**ad_placements**

- id · advertisement_id FK→advertisements (cascade) · placement_key string(50) · page_type string(30) · start_at dateTime null · end_at dateTime null · display_order unsignedInteger def 0 · is_active bool def true · timestamps
- idx(placement_key, page_type, is_active)

**notifications** — generate with `php artisan make:notifications-table` (Laravel native, UUID key).

**audit_logs**

- id · user_id FK→users null (nullOnDelete) · action string(60) · entity_type string(100) · entity_id unsignedBigInteger null · old_values json null · new_values json null · ip_address string(45) null · user_agent string(500) null · created_at dateTime (useCurrent)
- idx(user_id, created_at) · idx(entity_type, entity_id)

**site_settings**

- id · setting_key string(100) uniq · setting_value json · description string(255) null · updated_by FK→users null (nullOnDelete) · updated_at dateTime null

**article_views**

- id · article_id FK→articles (cascade) · viewed_at dateTime · visitor_hash char(64) · referrer_domain string(191) null · device_type string(20) null
- idx(article_id, viewed_at)

**Done when:** `migrate:fresh` runs the full chain; a test inserting a comment with both reader_id and guest_name fails; a test inserting article_media with neither media_id nor external_video_id fails.

**Commit:** `feat(db): media extras, homepage, engagement, advertising and system migrations`

---

## Chunk 06 — Enums and Eloquent models with relationships

> **SUPERSEDED — historical model inventory.** Revision, workflow, claim, classification, role and permission model names
> in this chunk describe retired schema or older access control. Do not recreate them. Use the live domain models and enums.

**Goal:** every table has a model in its module with correct casts and relationships. No business logic yet.

**Build**

1. String-backed enums in `app/Domains/*/Enums`: `ArticleStatus`, `RevisionStatus`, `ChangeType`, `CommentStatus`, `ContributorType`, `MediaType`, `GalleryStatus`, `HomepageSourceType`, `AdType`, `VideoProvider`, `CategoryKind`. Each enum has a `label(): string` returning Bangla text for UI.
2. Models (module → models):
    - Identity: `User`, `Role`, `Permission` (pivot tables used via `belongsToMany` with `withPivot`).
    - Readers: `Reader` (Authenticatable; `protected $authPasswordName = 'password_hash'`; uses `password_hash` cast `hashed`).
    - Contributors: `Contributor`.
    - Taxonomy: `Category` (parent/children, `descendants()` helper using recursive CTE or loaded tree), `Tag`.
    - Geography: `Division`, `District`, `Upazila`.
    - Editorial: `Article`, `ArticleRevision`, `ArticleWorkflow`, `ArticleSlugHistory`, `Correction`, `ArticleLocation`.
    - Media: `Media`, `ExternalVideo`, `Gallery`, `GalleryItem`.
    - Homepage: `HomepageSection`, `HomepageItem`. BreakingNews: `BreakingNews`.
    - Engagement: `Comment`, `Bookmark`, `NewsletterSubscriber`.
    - Advertising: `AdNetwork`, `AdCampaign`, `Advertisement`, `AdPlacement`.
    - Audit: `AuditLog`. Settings: `SiteSetting`. Analytics: `ArticleView`.
3. Relationships (minimum):
    - User: contributor() hasOne, articles() (author_id), avatar() → Media.
    - Article: author() User, category() primary, categories() belongsToMany via article_categories withPivot is_primary, tags(), authors() Contributor via article_authors withPivot(author_order, contribution) ordered, media() via article_media, externalVideos(), locations() hasMany ArticleLocation, revisions(), currentVersion(), publishedVersion(), pendingRevision() (belongsTo ArticleRevision), workflows(), corrections(), slugHistory(), comments(), approvedComments(), assignedEditor(), approver(), featuredMedia(), homepageItems(), breakingNews(), views().
    - ArticleRevision: article(), editor() (edited_by), basedOn(), approver(), publisher(), classifier(), category(), featuredMedia().
    - Category: parent(), children() ordered by display_order, articles().
    - Division→districts, District→upazilas, District→division, Upazila→district.
    - Comment: article(), parent(), replies(), reader(), moderator().
    - Reader: bookmarks(), comments(). Bookmark: reader(), article().
    - HomepageSection: items() ordered, sourceCategory(). HomepageItem: section(), article().
    - AdCampaign→advertisements, Advertisement→placements, network(), campaign(), media().
    - Gallery→items ordered, cover(). Media: uploader(), url() accessor, variantUrl(width) helper.
4. Model scopes: `Article::published()` (status = published), `Article::publicVisible()` (published and not soft-deleted), `Comment::approved()`, `BreakingNews::live()` (active, within window, article published), `HomepageItem::live()`.
5. Guard rails in `ArticleRevision`: a `saving` event that throws if a revision whose original status is not `draft` has content columns changed. Append-only models (`ArticleWorkflow`, `Correction`, `ArticleSlugHistory`, `AuditLog`) throw on `updating` and `deleting`.
6. Model factories for User, Reader, Contributor, Category, Tag, Media, Article (+ revision v1), Comment.

**Done when:** a Pest test creates an article via factory and loads every relationship without error; append-only models throw on update.

**Commit:** `feat(models): enums, eloquent models, relationships and factories`

---

## Chunk 07 — Seeders

> **SUPERSEDED — historical seed-data specification.** Draft articles, review settings, editable day-period settings and
> legacy access-control guidance below are not current. Keep only seed data that agrees with `Antigravity.md` and the live seeders.

**Build**

1. ~~**No access-control seeders.** Staff are not assigned roles or permissions; every active, verified staff account has the same CMS access.~~ (superseded by Chunk 51: new staff default to `admin`; super admins assign per-user `AdminPermission` grants.)
2. **CategorySeeder** — in this order. System views (`kind=system_view`, route_key): প্রচ্ছদ (home), সর্বশেষ (latest), ব্রেকিং নিউজ (breaking), ছবি (photos), ভিডিও (videos). Editorial: বাংলাদেশ (bangladesh), সারাদেশ (saradesh), রাজনীতি (politics), আন্তর্জাতিক (international), অর্থনীতি (economy), খেলাধুলা (sports), বিনোদন (entertainment), প্রযুক্তি (technology), শিক্ষা (education), স্বাস্থ্য (health), জীবনযাপন (lifestyle), মতামত (opinion), বিশেষ প্রতিবেদন (special-report). Slugs in brackets. display_order follows the original menu order: প্রচ্ছদ, সর্বশেষ, ব্রেকিং নিউজ, বাংলাদেশ, সারাদেশ, রাজনীতি, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, বিনোদন, প্রযুক্তি, শিক্ষা, স্বাস্থ্য, জীবনযাপন, মতামত, ছবি, ভিডিও, বিশেষ প্রতিবেদন.
3. **GeographySeeder** — reads `database/data/geography/divisions.json`, `districts.json`, `upazilas.json` (Bangla + English names). Divisions: Barishal (বরিশাল), Chattogram (চট্টগ্রাম), Dhaka (ঢাকা), Khulna (খুলনা), Mymensingh (ময়মনসিংহ), Rajshahi (রাজশাহী), Rangpur (রংপুর), Sylhet (সিলেট). The JSON files for 64 districts and all upazilas must come from an official or verified open dataset.
4. **HomepageSectionSeeder** — প্রধান সংবাদ (lead, manual), আজকের গুরুত্বপূর্ণ খবর (manual), সর্বশেষ সংবাদ (latest), then category sections (source_type category, linked to the category): বাংলাদেশ, রাজনীতি, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, বিনোদন, বিশেষ প্রতিবেদন.
5. **SiteSettingSeeder** — keys: `site.name`, `site.tagline`, `site.logo_media_id`, `contact` (address, phone, email), `social` (facebook, youtube, x), `seo.default_meta_description`, `robots.rules`, `uploads.max_image_mb` (10), `uploads.max_video_mb` (200), `comments.enabled` (true), `display.numerals` (`bn`), `display.secondary_calendar` (false), `display.day_periods` (the ranges from Architecture Doc §17), `editorial.material_body_threshold` (0.15), `editorial.default_review_hours` (4), `pages.about`, `pages.privacy_policy`, `pages.editorial_policy`, `pages.contact` (each `{title, body}` empty).
6. **DemoSeeder** (local only, not in production): one general staff account (password `password`), 5 contributors, a few tags, 10 draft articles via factories.
7. Wire into `DatabaseSeeder` with production-safe defaults (`DemoSeeder` only when `app()->isLocal()`).

**Done when:** `php artisan migrate:fresh --seed` succeeds; seeded staff have no role or permission assignments.

**Commit:** `feat(seed): categories, homepage sections, geography and settings`

---

## Chunk 08 — Staff authentication under /admin and admin layout shell

**Read first:** `app/Providers/FortifyServiceProvider.php`, `config/fortify.php`, the starter's auth and settings pages, and the current Fortify + Inertia v3 documentation matching the installed versions.

**Build**

1. Fortify is the staff authentication system (guard `web`, provider `users`). In `config/fortify.php`: `prefix` => `admin`, `home` => `/admin`, `username` => `login`. Features: **remove `registration()`** (staff are created by admins), keep `resetPasswords()`, ~~keep `twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true])~~ (removed in Chunk 50); keep `emailVerification()` only if the starter already uses it for staff.
2. Resulting staff URLs: `/admin/login`, `/admin/logout`, `/admin/forgot-password`, `/admin/reset-password/{token}`, ~~`/admin/two-factor-challenge`~~ (removed in Chunk 50), and the Fortify user endpoints under `/admin`. `/register` and `/admin/register` must return 404.
3. Login with **email or phone** in one field named `login`: implement `Fortify::authenticateUsing()` in `FortifyServiceProvider` — find the user by email or phone, reject soft-deleted and `is_active = false` users with the same generic error, verify the password. Update `last_login_at` in a listener for the `Login` event. Keep Fortify's `login` rate limiter at 5 attempts per minute per login + IP.
4. Move the starter's auth pages to `resources/js/pages/admin/auth/*` and update the Fortify view callbacks (`Fortify::loginView` etc.) to render those Inertia pages. Translate visible labels to Bangla.
5. Move the starter's settings pages (profile, password, ~~two-factor~~ (removed in Chunk 50), appearance) under `/admin/settings/*` with the admin layout. Remove self-service account deletion (staff accounts are deactivated by admins, Chunk 10). Profile form gains designation and bio.
6. Middleware `EnsureStaffIsActive` on all admin routes (logs out a user deactivated mid-session).
7. `HandleInertiaRequests`: use a separate root Blade template for `/admin/*` (`admin.blade.php`) and `app.blade.php` for everything else. Share `auth.user` (id, name, avatar url, designation), `flash` (success, error), `app.name`.
8. Disable SSR for admin requests using the mechanism documented for Inertia v3 (check `search-docs`); only if none exists, use a middleware on the admin group that sets `config(['inertia.ssr.enabled' => false])`.
9. `resources/js/layouts/admin-layout.tsx`: adapt the starter's app layout and sidebar (left sidebar with module navigation, top bar with user menu and a notifications bell placeholder, responsive collapse).
10. `resources/js/pages/admin/dashboard.tsx` at `GET /admin` (`admin.dashboard`). Remove the starter's `/dashboard` route and the starter welcome page route (the public homepage comes in Chunk 24; until then `/` can render a simple placeholder in `pages/public/home.tsx`).
11. Regenerate Wayfinder routes and use the generated functions everywhere in TSX.

**Done when:** Pest tests: login with email works; login with phone works; inactive user cannot log in; soft-deleted user cannot log in; `/admin` redirects guests to `/admin/login`; `/register` returns 404; ~~two-factor challenge still works for a user with 2FA enabled~~ (removed in Chunk 50; password-only login); settings pages load under `/admin/settings`.

**Commit:** `feat(auth): Fortify staff authentication under /admin and admin layout`

---

## Chunk 09 — Workflow Policies and audit logging service (historical RBAC chunk retired)

> **SUPERSEDED — historical, do not implement.** Article review/claim state rules were removed. See the current implementation in `Antigravity.md` and the code.

**Read first:** Architecture Doc §7. This chunk's original RBAC implementation has been removed in Chunk 40.

**Build**

Keep authorization focused on staff account status and domain rules. For Editorial, preserve Policy checks for
article status, revision pointers and claims, and keep each workflow transition in its transactional Action.
Audit logging remains independent of staff permissions and records changes in the caller's transaction.

**Done when:** staff access tests enforce active/verified staff middleware; workflow tests prove invalid states and claims are rejected; audit log writes remain append-only.

**Status:** Implemented with one staff access level; RBAC files and tables are retired.

---

## Chunk 10 — Staff account management and explicit permission grants

> **SUPERSEDED — historical single-access model.** Only `super_admin` and `admin` exist; admins receive explicit
> `AdminPermission` grants, and only super admins manage staff accounts and grants. See `Antigravity.md`.

**Routes** (all `admin.` prefix; see Appendix B)

- `users.index|create|store|edit|update` → `Identity\Http\Controllers\Admin\UserController` (active staff)
- `PATCH users/{user}/activate`, `PATCH users/{user}/deactivate` → `UserStatusController` (active staff)

**Build**

1. User list: search by name/email/phone and filter by active status, paginated.
2. Create/edit user: name, email, phone (at least one required), designation, bio, password (create; optional on edit). On create, optionally create a linked contributor profile (type `staff_reporter` or `photographer`).
3. There is no role assignment or permission cache.
4. A user cannot deactivate themself. Deactivation sets `is_active=false`, audits, and kills sessions.

**Done when:** feature tests cover create, edit, activation/deactivation and self-deactivation protection.

**Commit:** `feat(identity): user management with single staff access level`

---

# PHASE 2 — EDITORIAL CMS

## Chunk 11 — Shared admin UI kit

**Goal:** reusable admin components so every later CRUD screen looks and behaves the same.

**Build** (in `resources/js/components/admin`, kebab-case files, built on the existing shadcn components in `components/ui`; toasts use `sonner`, which the starter already includes)

1. `PageHeader` (title, breadcrumbs, action buttons).
2. `DataTable` (server-side pagination using Laravel paginator props, sortable columns, row actions, empty state, loading state).
3. `FilterBar` (search input with debounce, select filters, syncs to query string via Inertia `router.get` with `preserveState`).
4. `FormField` wrappers for text, textarea, select, multi-select, switch, date-time (displays Asia/Dhaka, submits UTC ISO), with error display from Inertia `errors`.
5. `ConfirmDialog` (used for destructive actions; never `window.confirm`).
6. `FlashToaster` reading `flash` props and showing `sonner` toasts.
7. `StatusBadge` for ArticleStatus, RevisionStatus, CommentStatus with Bangla labels and consistent colours.
8. `SortableList` (drag and drop reorder using `@dnd-kit/sortable`) that posts the new order.
9. `Pagination`, `EmptyState`, `PermissionGate` (`<PermissionGate perm="articles.publish">`).
10. TypeScript types in `resources/js/types/` (extend the starter's existing types) for `Paginated<T>`, `PageProps`, `User`, `Flash`.

**Done when:** a demo page `/admin/_kit` (local env only) renders each component; `npm run check` and `npm run types:check` pass.

**Commit:** `feat(ui): shared admin component kit`

---

## Chunk 12 — Bangla formatting library (PHP + TypeScript)

**Read first:** Architecture Doc §17.

**Build**

1. PHP `app/Support/Bangla/BanglaFormatter.php`:
    - `digits(string|int $value): string` — ASCII digits → ০১২৩৪৫৬৭৮৯.
    - `date(CarbonInterface $utc, string $format = 'd F Y'): string` — converts to Asia/Dhaka, Bangla month names (জানুয়ারি, ফেব্রুয়ারি, মার্চ, এপ্রিল, মে, জুন, জুলাই, আগস্ট, সেপ্টেম্বর, অক্টোবর, নভেম্বর, ডিসেম্বর), Bangla weekday names (রবিবার … শনিবার), Bangla digits.
    - `time(CarbonInterface $utc): string` — 12-hour with day-period label: ভোর 04:00–05:59, সকাল 06:00–11:59, দুপুর 12:00–14:59, বিকেল 15:00–17:59, সন্ধ্যা 18:00–19:59, রাত 20:00–03:59. Output e.g. `দুপুর ২:৩০ মিনিট`. Ranges read from site setting `display.day_periods`.
    - `relative(CarbonInterface $utc): string` — e.g. `৫ মিনিট আগে`, `২ ঘণ্টা আগে`, falls back to date after 24 hours.
    - `currency(float $amount): string` — `৳ ১,২৫০.০০` with South Asian grouping (১২,৩৪,৫৬৭).
2. PHP `app/Support/Bangla/BongabdoCalendar.php` — revised Bangladesh calendar (2019): year starts 14 April; months বৈশাখ, জ্যৈষ্ঠ, আষাঢ়, শ্রাবণ, ভাদ্র, আশ্বিন (31 days each), কার্তিক, অগ্রহায়ণ, পৌষ, মাঘ (30), ফাল্গুন (29, or 30 when the Gregorian year containing that Falgun is a leap year), চৈত্র (30). Bangla year = Gregorian year − 593 on/after 14 April, − 594 before.
3. TypeScript `resources/js/lib/bangla.ts` with identical functions: `toBanglaDigits`, `formatDate`, `formatTime`, `formatRelative`, `formatCurrency`, `toBongabdo`.
4. Shared fixture `tests/fixtures/bangla-dates.json` with at least 20 UTC timestamps and expected outputs. Both a Pest test and a frontend test (run by `npm run test`, i.e. `vp test`) read it, so PHP and TS must match exactly. Required cases include:
    - 2026-12-10 08:30 UTC → `১০ ডিসেম্বর ২০২৬`, time `দুপুর ২:৩০ মিনিট`, Bongabdo `২৫ অগ্রহায়ণ ১৪৩৩`
    - 2026-12-16 → `১ পৌষ ১৪৩৩`; 2026-04-14 → `১ বৈশাখ ১৪৩৩`; 2027-04-13 → `৩০ চৈত্র ১৪৩৩`
    - midnight boundaries in Dhaka (UTC 18:00 previous day) and each day-period boundary.
5. Blade/feeds/meta never use Bangla digits in machine-readable values (ISO 8601 ASCII).

**Done when:** `php artisan test` and `npm run test` both pass against the same fixture.

**Commit:** `feat(support): Bangla numerals, dates, day periods and Bongabdo calendar`

---

## Chunk 13 — Category and tag management

**Routes**

- `categories.index|create|store|edit|update|destroy` → `Taxonomy\...\Admin\CategoryController` (can:categories.manage)
- `POST categories/reorder` → `CategoryOrderController`
- `tags.index|store|update|destroy` → `TagController` (can:tags.manage)
- `GET tags/search?q=` (JSON, for autocomplete) → `TagSearchController` (auth staff)
- `GET categories/tree` (JSON for pickers) → `CategoryTreeController`

**Build**

1. Category tree view with drag-and-drop ordering within the same parent and indentation for depth; create/edit form (name, name_en, slug auto from name_en, parent, description, image, kind, route_key for system views, show_in_menu, is_active).
2. Validation: slug unique; parent cannot be itself or a descendant; `system_view` categories cannot be assigned to articles and cannot have children; deleting a category with articles or children is refused (deactivate instead).
3. Tags: inline create/edit table, merge feature is NOT needed now. Delete is allowed (live pivots cascade, revision snapshots keep names).
4. Tag autocomplete endpoint returns `{id, name}` max 20, and the editor can create a new tag inline when the user has `tags.manage` (otherwise only select existing).
5. Navigation cache key `nav:main` invalidated on any category change.
6. Audit: `category.created|updated|deleted|reordered`.

**Done when:** tests for descendant-parent rejection, system_view restrictions, delete protection, reorder persistence.

**Commit:** `feat(taxonomy): category tree and tag management`

---

## Chunk 14 — Contributor management

**Routes:** `contributors.index|create|store|edit|update|destroy` → `Contributors\...\Admin\ContributorController` (can:contributors.manage); `GET contributors/search?q=` JSON → `ContributorSearchController` (any staff with articles.create).

**Build**

1. List with filters: type, active, linked/unlinked to user.
2. Form: name, name_en, slug (auto from name_en, editable, unique), designation, bio, profile image (media picker after Chunk 15 — use a plain upload placeholder for now), contributor_type, linked user (optional, unique), is_active.
3. A staff user's own contributor profile is auto-suggested as the first byline in the article editor.
4. Destroy = soft delete; refused if the contributor appears on any published article (deactivate instead).

**Done when:** tests for slug uniqueness, unique user link, delete protection.

**Commit:** `feat(contributors): contributor profiles and byline search`

---

## Chunk 15 — Media library

**Read first:** Architecture Doc §12.

**Routes**

- `media.index` (grid + filters), `media.store` (upload, multiple), `media.update` (alt, caption, credit), `media.destroy` → `Media\...\Admin\MediaController`
- `GET media/picker` (JSON, paginated, filter by type/search) → `MediaPickerController`

**Build**

1. Upload service `StoreUploadedMedia`: validate real MIME (finfo), extension and the required expected upload type against the allow-list (jpg, jpeg, png, webp, gif for images; mp4, webm for video). PDFs/documents are not accepted. Apply image/video size limits from settings, compute SHA-256 from the original upload bytes, return an existing media row for duplicate checksums, and use a generated storage filename. Convert images synchronously to WebP and strip metadata; preserve animated GIF frames with Imagick. Check image dimensions and the 12-million-pixel ceiling before decoding.
2. Queued job `GenerateImageVariants`: widths 320, 640, 1024, 1600 in WebP (+ JPEG fallback for the 1024 size); writes `variants` JSON `{ "320": "path", ... }`.
3. Staff media access follows the single-access staff model; do not add role- or permission-specific upload gates. Reader avatar updates remain on the reader account flow.
4. Delete: soft delete only; refused if referenced by any article, gallery, contributor, category, user avatar or advertisement (check all references).
5. React `MediaPicker` modal component (reusable): grid, search, upload tab, select one or many, returns `{id, url, alt, caption, credit, width, height}`. `MediaImage` component that renders `<img srcset>` from variants with lazy loading.
6. Serve files via the `media` disk public URL; Nginx config note in README to disable script execution in the media directory.

**Done when:** tests for MIME spoof rejection (a .jpg containing PHP), duplicate detection, deletion protection, variant job dispatched.

**Chunk 43 implementation update:** The media-library and picker upload flows now require an image or video type and reject PDFs; client checks mirror the server MIME/extension rules. New images are stored as WebP, with malformed images and images exceeding 12 million pixels rejected as validation errors. The pre-existing image variant job remains asynchronous. Media-ID validation also enforces image/video type and excludes soft-deleted media where required. `media:convert-legacy-webp` is a dry run unless explicitly passed `--apply`; it retains old files, refreshes variants, and rewrites stored TipTap image URLs. Do not run it against production data without a verified backup.

**Commit:** `feat(media): media library, secure uploads, variants and picker`

---

## Chunk 16 — TipTap editor and content utilities

**Build**

1. `resources/js/components/editor/article-editor.tsx` (component `ArticleEditor`) using TipTap (install the `@tiptap/react`, `@tiptap/pm` and needed extension packages — the only new frontend dependencies allowed in this chunk) with only these extensions: Document, Paragraph, Text, Heading (levels 2–4), Bold, Italic, Link (no `javascript:`), BulletList, OrderedList, ListItem, Blockquote, HardBreak, History, Placeholder, and custom nodes:
    - `image` — attrs: mediaId, src, alt, caption, credit (inserted only via MediaPicker)
    - `videoEmbed` — attrs: externalVideoId, provider, providerVideoId, caption (inserted via an "Embed video" dialog that accepts a YouTube/Facebook URL and creates/looks up an external_videos row via `POST /admin/external-videos/resolve`, JSON)
    - `relatedLink` — attrs: articleId, title (inline "আরও পড়ুন" box)
      Toolbar in Bangla. Word count display. Paste handling strips foreign styles.
2. PHP `app/Support/TipTap/TipTapSchema.php`: allow-list of node and mark types and allowed attrs; `validate(array $doc): void` throws on unknown nodes/marks or bad URLs. Used in Form Requests.
3. PHP `TipTapPlainText::extract(array $doc): string` — concatenates text with newlines between blocks, includes image captions, excludes nothing else. Used for `body_plain_text` and search.
4. PHP `TipTapReferences::extract(array $doc): array` — returns media IDs and external video IDs referenced in the body (used to build `media_snapshot`).
5. Public renderer `resources/js/components/public/article-body.tsx` (component `ArticleBody`): renders TipTap JSON to React elements **without loading TipTap** (small bundle, SSR-safe). Unknown nodes are skipped. Links get `rel="noopener"` and external ones `nofollow` unless whitelisted.
6. `POST /admin/external-videos/resolve` → `ExternalVideoResolveController`: parse URL, validate provider, return existing or create record (title can be edited later).

**Done when:** tests: schema rejects `<script>`-style nodes, unknown marks and `javascript:` links; plain-text extraction matches fixture; renderer snapshot test.

**Commit:** `feat(editor): TipTap editor, schema allow-list, plain text and public renderer`

---

## Chunk 17 — Article creation and working drafts

> **SUPERSEDED — historical, do not implement.** Draft revisions and autosave were removed. See the current direct-posting article model in `Antigravity.md` and the code.

**Read first:** Architecture Doc §8.1, §9 (all). This chunk implements ONLY creating and editing the working draft.

**Concepts to implement exactly**

- Creating an article creates the `articles` row (status `draft`, author_id = current user) **and** revision v1 (status `draft`, change_type `initial`, edited_by = current user). `current_version_id = v1`.
- The edit screen always edits the article's single **working revision** (status `draft`). Saves and autosaves update that revision in place. They never create new revisions.
- While the article has never been published (`published_version_id` is null), each save also mirrors content columns onto the `articles` row so CMS lists show current titles. Never touch article content columns if `published_version_id` is not null.
- Relationship data (categories, tags, authors, attached media, locations) are stored in the revision's JSON snapshot columns, NOT in live pivots. Live pivots are written only by the publish transaction (Chunk 19).

**Snapshot formats** (store exactly this shape)

```json
categories_snapshot: [{"id": 5, "name": "রাজনীতি", "slug": "politics", "is_primary": true}, ...]
tags_snapshot:       [{"id": 12, "name": "নির্বাচন", "slug": "election"}]
authors_snapshot:    [{"contributor_id": 3, "name": "...", "slug": "...", "order": 1, "contribution": null}]
media_snapshot:      [{"media_id": 44, "external_video_id": null, "order": 0, "caption_override": null}]
locations_snapshot:  [{"division_id": 3, "district_id": 26, "upazila_id": null, "names": {"division": "ঢাকা", "district": "ঢাকা"}}]
```

**Routes** (Editorial\...\Admin)

- `articles.index` → `ArticleController@index` (lists: My drafts, All, by status; filters: status, category, author, date range; search by title)
- `articles.create`, `articles.store` → create article + v1 draft, redirect to edit
- `articles.edit`, `articles.update` → save working draft (full form submit)
- `POST articles/{article}/autosave` (JSON) → `ArticleAutosaveController` every 30 s and on blur; returns `saved_at`
- `GET articles/{article}` → `ArticleController@show` (read-only view with status panel; history comes in Chunk 20)
- `POST admin/slugs/transliterate` (JSON) → `SlugController` (returns slug suggestion for a Bangla title)

**Build**

1. Actions: `CreateArticle`, `SaveWorkingDraft` (validates via `TipTapSchema`, extracts plain text, builds snapshots from submitted IDs with current display values, mirrors to articles when unpublished).
2. `app/Support/Slug/BanglaTransliterator.php`: maps Bangla vowels, consonants, conjuncts (common), vowel signs, hasanta, chandrabindu, anusvara, visarga to Latin; output lowercased, non-alphanumerics → `-`, collapse dashes, max 80 chars. Example: `ঢাকায় নতুন মেট্রোরেল চালু` → something like `dhakay-notun-metrorel-chalu`. Slug auto-fills on title change until the editor edits it manually.
3. Form Request `SaveArticleDraftRequest`: title required (max 500); summary max 1000; body valid TipTap; primary category required, must be `editorial` kind and active; secondary categories distinct and not including primary; tags exist; at least one author contributor; locations hierarchy valid (district belongs to division, upazila to district); meta fields max lengths; slug pattern `^[a-z0-9]+(?:-[a-z0-9]+)*$` (nullable while drafting); is_sponsored requires sponsor_name.
4. `ArticlePolicy`: `create` (articles.create); `update` working draft — owner with `edit_own` or anyone with `edit_any`; only when article status is `draft` or `revision_requested`, or the draft belongs to a published article (Chunk 20). Never when status is pending_review/in_review/approved/scheduled (frozen).
5. Edit page `resources/js/pages/admin/articles/edit.tsx` layout: main column (title, subtitle, summary, editor) and side panel (status badge, primary + secondary categories, tags, bylines, featured image with caption/credit, locations picker division→district→upazila, SEO fields with live Google-preview, slug, sponsored toggle, allow comments, priority). Autosave indicator. Unsaved-changes warning on navigation.
6. Reporter sees only their own articles in the list unless they have `edit_any`.

**Done when:** tests: create makes article + v1 draft with pointers set; save updates the same revision (version count stays 1); mirror happens only while unpublished; reporter cannot edit another reporter's article; invalid geography rejected; slug transliteration fixture passes.

**Commit:** `feat(editorial): article creation, working drafts, snapshots and slugs`

---

## Chunk 18 — Editorial workflow: submit → claim → review → approve/reject

> **SUPERSEDED — historical, do not implement.** Submission, claims, review, approval and reopen workflows do not exist in the current application.

**Read first:** Architecture Doc §7.5, §8.2, §8.3, §9.3, §9.4, and Appendix C of this playbook.

**State rules (implement exactly)**

| Action           | Article status                               | Revision status                           | Pointer and claim changes                                                                                       | Permission / rule                                                                                                          |
| ---------------- | -------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| submit           | draft or revision_requested → pending_review | draft → pending_review; set submitted_at  | pending_revision_id = this revision                                                                             | articles.submit; owner or edit_any; slug, category, author required                                                        |
| withdraw         | pending_review → draft                       | pending_review → draft                    | pending_revision_id = null                                                                                      | articles.submit; only while unclaimed; only the submitter or edit_any                                                      |
| claim            | pending_review → in_review                   | unchanged                                 | assigned_editor_id, claimed_at, review_deadline_at (now + settings hours)                                       | articles.claim                                                                                                             |
| release          | in_review → pending_review                   | unchanged                                 | clear claim fields                                                                                              | claimant or articles.reassign                                                                                              |
| reassign         | in_review → in_review                        | unchanged                                 | assigned_editor_id = new editor (must hold articles.claim)                                                      | articles.reassign                                                                                                          |
| request revision | in_review → revision_requested               | pending_review → rejected                 | new draft cloned (version+1, based_on = old); current_version_id = new; pending_revision_id = null; clear claim | articles.review; claimant; remarks required                                                                                |
| approve          | in_review → approved                         | pending_review → approved; approved_by/at | article.approved_by/at set; clear claim                                                                         | articles.approve; claimant; approver is NOT article.author_id and NOT a user linked to any contributor in authors_snapshot |
| reject           | in_review → rejected                         | pending_review → rejected                 | pending_revision_id = null; clear claim                                                                         | articles.approve; claimant; remarks required                                                                               |
| reopen           | rejected → draft                             | —                                         | new draft cloned from the rejected revision                                                                     | articles.edit_any                                                                                                          |

(Published-article revisions use the same actions but keep the article status `published`; that is Chunk 20.)

**Routes** — `POST /admin/articles/{article}/{action}` for `submit, withdraw, claim, release, reassign, request-revision, approve, reject, reopen` → `Editorial\...\Admin\ArticleWorkflowController` (one method per action, each with its own Form Request for remarks/assignee). `GET /admin/review` → `ReviewQueueController@index` with tabs: অপেক্ষমাণ (pending_review), আমার দাবি (claimed by me), সব দাবি (all claimed, reassign permission), মেয়াদোত্তীর্ণ (claim past deadline).

**Build**

1. One Action class per row in the table above (`SubmitRevision`, `WithdrawSubmission`, `ClaimArticle`, `ReleaseClaim`, `ReassignClaim`, `RequestRevision`, `ApproveRevision`, `RejectRevision`, `ReopenArticle`).
2. Shared `ArticleStateMachine` service: `assertCan(Article $a, string $action)` checks the allowed from-status list and throws a domain exception (rendered as a flash error) for any other transition.
3. Every action: `DB::transaction`, `lockForUpdate()` on the article row, re-check state after the lock, write `article_workflows` (from, to, action, remarks, revision_id, actor), write `audit_logs` for approve/reject/reassign, dispatch notifications after commit (`afterCommit`).
4. `CloneRevisionAsDraft` helper used by request-revision and reopen (copies all content + snapshots, status draft, change_type same as source, edited_by = actor).
5. Edit page workflow panel: shows current state, claimant, deadline, last remarks, and only the buttons the user can use (from props computed by Policy on the server: `can.submit`, `can.claim`, …).
6. Review screen for the claimant: read-only rendering of the revision, remarks box, buttons Approve / Request revision / Reject.

**Done when:** Pest tests for every row of the table (allowed and refused), including: reporter cannot approve own article; editor linked as byline contributor cannot approve; sub_editor can claim and request revision but cannot approve; withdraw refused after claim; concurrent claim by two editors → only one succeeds; every transition writes exactly one workflow row.

**Commit:** `feat(editorial): review workflow with claim, approval and state machine`

---

## Chunk 19 — Publish transaction, scheduling, archive and restore

> **SUPERSEDED — historical, do not implement.** Revision-based publishing and approval invalidation were removed. Current direct posting, scheduling and archive behavior is documented in `Antigravity.md` and the code.

**Read first:** Architecture Doc §8.4, §9.7.

**Build**

1. `PublishRevision` action (the ONLY code allowed to write live article content and live pivots). Steps inside one `DB::transaction`:
    1. lock article row; reload revision; assert revision status is `approved` (or a minor revision eligible for immediate publish, Chunk 20) and the actor can `articles.publish` (or is the scheduler);
    2. copy content columns from revision → articles (title, slug, subtitle, summary, body, body_plain_text, category_id, featured media + caption + credit, meta fields, canonical_url, is_sponsored, sponsor_name);
    3. rewrite live pivots from snapshots: article_categories (with is_primary), article_tags, article_authors, article_media, article_locations (delete + insert);
    4. previously published revision (if any) → `superseded`; this revision → `published`, published_by, published_at;
    5. articles: status `published`, published_version_id = revision, pending_revision_id = null, current_version_id = revision if it was current, published_at (only if null), content_updated_at (if already published before), scheduled_at = null;
    6. if slug differs from the previous published slug and there was a previous publish → insert article_slug_history;
    7. write article_workflows + audit_logs (`article.published`);
    8. after commit: dispatch `ArticlePublished` event → listeners clear caches (article, homepage, category lists, nav), queue sitemap refresh, notify author.
2. `ScheduleRevision` (approved → scheduled; requires future `scheduled_at` in Dhaka time converted to UTC; sets revision.scheduled_at and article.scheduled_at) and `UnscheduleRevision` (scheduled → approved).
3. Command `articles:publish-due` registered in the scheduler (`routes/console.php`) `everyMinute()->withoutOverlapping()`: selects revisions with status approved and scheduled_at <= now (and their articles in `scheduled` or `published` with matching pending_revision_id), `lockForUpdate` + `skipLocked`, runs `PublishRevision` with actor null (system). On failure: log, notify the scheduling editor, leave state unchanged.
4. `ArchiveArticle` (published/draft/rejected → archived; removes from homepage_items and deactivates breaking_news entries in the same transaction) and `RestoreArticle` (archived → published; requires articles.archive + articles.publish; restores from published_version_id).
5. Material edit invalidating approval: if the user opens edit on an `approved` or `scheduled` article (not yet published), show a warning; on confirm, `InvalidateApproval` action: approved revision → superseded, clone new draft, article → draft, clear scheduled_at, workflow row `approval_invalidated`.
6. Routes: `POST /admin/articles/{article}/publish|schedule|unschedule|archive|restore|invalidate-approval` → `ArticlePublishController`.
7. Public read model rule enforced in one place: `Article::scopePublicVisible`.

**Done when:** tests: publish copies every field and rewrites pivots; failure in the middle (simulate exception after pivots) rolls back everything; second publish supersedes the first revision; scheduled article publishes when the command runs with time travelled; archive removes homepage items; only one revision per article is ever `published` (assert invariant helper `assertArticleInvariants()` used in tests).

**Commit:** `feat(editorial): atomic publish transaction, scheduling, archive and restore`

---

## Chunk 20 — Editing published articles, revision history, corrections, slugs

> **SUPERSEDED — historical, do not implement.** Article revisions, classification and revision history were removed. Corrections remain append-only and attach directly to articles.

**Read first:** Architecture Doc §9.4–§9.8, §11.

**Flow**

1. On a published article, "সম্পাদনা" calls `StartPublishedEdit`: if a working draft already exists, open it; otherwise clone the published revision into a new draft (version + 1, based_on = published). Article status stays `published`. `current_version_id` = new draft.
2. The editor edits and saves normally (Chunk 17 rules; article content columns are NOT touched).
3. "Finish edit" opens the **classification dialog**. `DetectMaterialChange` compares the draft with the published revision and returns flags:
    - headline: word-token similarity < 0.8 → `headline_changed`
    - primary category changed → `primary_category_changed`
    - body: word-level difference ratio > `editorial.material_body_threshold` (0.15) → `body_substantially_changed`
    - (any flag → suggested `material`, else `minor`)
      The dialog shows the flags and asks the editor to choose minor or material, with remarks. Downgrading a flagged change to minor requires `articles.classify_override` and remarks.
4. `ClassifyChange` stores change_type, auto_flagged_material, flag_reasons, classified_by/at, classification_remarks. Then:
    - **minor** and actor has `articles.edit_published` → revision status `approved` (approved_by = actor) and immediately `PublishRevision`. Workflow action `minor_edit_published`.
    - **minor** without `edit_published`, or **material** → revision → `pending_review`, `pending_revision_id` set, article stays `published`. It appears in the review queue marked "প্রকাশিত সংবাদের সংশোধন".
5. Claim/approve/reject/request-revision on a pending revision of a published article: same actions as Chunk 18 but article status never changes from `published` (claim fields are still used). Approve → revision `approved`; then publish now or schedule. Reject → revision `rejected`, pending_revision_id null.
6. Only one draft and one pending revision may exist per article at a time; starting another edit while a revision is pending is refused with a message.

**Revision history**

- `GET /admin/articles/{article}/revisions` → `ArticleRevisionController@index`: table of versions (number, status, change type, editor, dates, summary).
- `GET /admin/articles/{article}/revisions/{revision}` → read-only render of a snapshot.
- `GET /admin/articles/{article}/revisions/compare?from=&to=` → side-by-side diff of title, summary, metadata and body plain text (word-level highlight), plus snapshot differences (tags, categories, authors).
- Workflow timeline on the same page from article_workflows.

**Corrections**

- `POST /admin/articles/{article}/corrections` → `CorrectionController@store` (articles.correct): correction_note, previous_text, corrected_text, is_public, linked revision. Usually created together with a minor or material edit (offer the form in the classification dialog). Public article page shows public corrections under heading সংশোধনী with Bangla dates.

**Slugs**

- Slug edits on published articles are allowed only in the draft; on publish, the history row is written (Chunk 19). Public route redirects old/wrong slugs (Chunk 23).

**Done when:** tests: minor edit by news_editor publishes immediately and supersedes old revision; minor edit by sub_editor goes to review; material flagged + override without permission refused; pending revision rejected keeps article published with old content; public content unchanged while revision pending; diff endpoint returns expected changes; invariants hold.

**Commit:** `feat(editorial): published-article revisions, classification, history and corrections`

---

## Chunk 21 — Dashboard and internal notifications

> **SUPERSEDED — historical, do not implement.** Review-queue widgets and workflow notifications are retired. Current notification recipients and dashboard behavior are defined by the code and `Antigravity.md`.

**Build**

1. Notifications (Laravel database channel, classes in `app/Domains/Notifications`): ArticleSubmitted (to holders of articles.claim), ArticleClaimed (to author), RevisionRequested (to author, with remarks), ArticleApproved (to author and to holders of articles.publish if not published), ArticleRejected (to author), ArticlePublished (to author), ScheduledPublishFailed (to scheduler + senior editors), ReviewOverdue (hourly scheduled command to holders of articles.reassign), CommentAwaitingModeration (batched, every 15 minutes, to holders of comments.moderate — wired in Chunk 30).
2. Routes: `GET /admin/notifications` (list) and `POST /admin/notifications/{id}/read`, `POST /admin/notifications/read-all` → `NotificationController`; unread count shared in Inertia props; bell dropdown in AdminLayout polls every 60 s (Inertia partial reload `only: ['notifications']`).
3. Dashboard widgets (each shown only with the right permission): my drafts and returned articles (reporters); review queue counts and overdue claims (editors); approved-awaiting-publish and scheduled list (publishers); today's published count; comments pending (moderators); top articles last 24 h (analytics.view, placeholder until Chunk 33).

**Done when:** tests that each workflow action dispatches the right notification to the right users; dashboard returns only permitted widgets.

**Commit:** `feat(cms): dashboard and internal notifications`

---

# PHASE 3 — PUBLIC PORTAL

## Chunk 22 — SSR, public layout, navigation, SEO head

**Build**

1. Confirm Inertia SSR works for public routes: `npm run build:ssr`, then start the SSR server with the command documented for Inertia in README (Chunk 01); public HTML source must contain article text and meta tags. Document the SSR process (Supervisor/systemd) in README.
2. `resources/js/layouts/public-layout.tsx`: top bar with Bangla date (`formatDate` + optional বঙ্গাব্দ from settings), logo, main navigation from the category tree (system views + editorial, `show_in_menu`, ordered), mobile drawer menu, breaking ticker slot (Chunk 24), footer (static page links, social links, copyright with Bangla year).
3. Navigation data shared via a cached service `NavigationBuilder` (`nav:main`) passed as an Inertia shared prop only on public routes.
4. Self-hosted Bangla fonts (Noto Sans Bengali / Noto Serif Bengali, or Hind Siliguri for UI) subset to Bengali + Latin, `font-display: swap`, preloaded.
5. `SeoHead` component using Inertia `<Head>`: title template `{title} | {site.name}`, meta description, canonical, Open Graph (og:type, og:title, og:description, og:image, og:url, og:locale `bn_BD`), Twitter card, and a `jsonLd` prop that renders `<script type="application/ld+json">`. Server provides all values (no client-only meta).
6. Error pages (404, 500) in Bangla as Inertia pages.
7. Public route group middleware: cache headers (`Cache-Control: public, max-age=60` for pages, configurable), no session start for anonymous pages if feasible (keep CSRF for forms).

**Done when:** curl of `/` returns SSR HTML with nav and meta; Lighthouse SEO ≥ 95 on the placeholder home page.

**Commit:** `feat(public): SSR layout, navigation and SEO head`

---

## Chunk 23 — Article page, category, tag, latest, location and contributor pages

**Routes** (public.*; controllers in each module's `Http/Controllers/Public`)

- `GET /news/{id}/{slug?}` → `Editorial\Public\ArticleController@show` (`whereNumber('id')`). 404 unless `publicVisible`. If slug is missing or ≠ current slug → 301 to canonical `/news/{id}/{slug}`.
- `GET /latest` → `LatestController` (paginated, 20/page)
- `GET /category/{slug}` → `Taxonomy\Public\CategoryController@show` (articles whose primary OR secondary category is this category or any descendant; subcategory chips; paginated)
- `GET /tag/{slug}` → `TagController@show`
- `GET /division/{slug}`, `GET /district/{slug}` → `Geography\Public\LocationController@division|district`
- `GET /contributor/{slug}` → `Contributors\Public\ContributorController@show` (profile + their published articles)

**Article page content:** breadcrumb (home → category chain), category label, headline, subtitle, bylines (linked to contributor pages), published time and "হালনাগাদ" time if content_updated_at, featured image with caption/credit, sponsored label when is_sponsored, body via `ArticleBody`, tags, locations, share buttons (Facebook, WhatsApp, X, copy link), public corrections section, related articles slot (Chunk 27), comments slot (Chunk 30), ad slots (Chunk 31), NewsArticle + BreadcrumbList JSON-LD, OG image = featured image 1200px variant.

**Build rules:** all list queries select only needed columns, eager load primary category, featured media and first author; use the indexes `(status, published_at)` and `(category_id, published_at)`; cache list pages for 60 s keyed by page; article page cached 5 min, invalidated on publish.

**Done when:** tests: unpublished/archived → 404; wrong slug → 301 to canonical; category page includes descendant categories and secondary-category articles; JSON-LD present and valid shape.

**Commit:** `feat(public): article, category, tag, latest, location and contributor pages`

---

## Chunk 24 — Homepage rendering and breaking ticker

**Build**

1. `Homepage\Services\HomepageBuilder`: for each active section ordered by display_order: `manual` → live items (published articles, within starts/ends window) ordered; `latest` → newest published articles; `category` → pinned manual items first, then newest in the source category tree, de-duplicated; trimmed to `max_items`. Articles already shown in the lead section are not repeated lower down. Cached `home:v1` for 60 s and invalidated on publish/homepage change.
2. Layout components per `layout_type`: `lead` (one big + 4 small), `grid-4`, `list`, `category-block` (one big + list), `ticker-list`. Mobile-first.
3. `GET /` → `Homepage\Public\HomeController`.
4. Breaking ticker: `BreakingNews::live()` (active, window, article published) ordered; shared on all public pages (cached 30 s); headline_override or article title; links to the article. Hidden when empty. `GET /breaking` → `BreakingNews\Public\BreakingController` lists current breaking items.

**Done when:** tests: archived article disappears from home and ticker; scheduled homepage item appears only inside its window; section max_items respected; no duplicates.

**Commit:** `feat(public): homepage builder and breaking ticker`

---

## Chunk 25 — Reader accounts and bookmarks

**Read first:** Architecture Doc §7.1, §14.

**Build**

1. Guard `reader` (session driver, provider `readers` → `Reader` model), password broker `readers` using `reader_password_reset_tokens`. Fortify stays bound to the staff guard: reader authentication uses our own controllers and Form Requests, not Fortify. Pages live in `resources/js/pages/reader/*`. Readers can never access `/admin` and staff sessions are unaffected.
2. Routes in `routes/reader.php` (prefix `/account`, name `reader.`): `register`, `login`, `logout`, `forgot-password`, `reset-password/{token}`, `verify-email` (notice), `verify-email/{id}/{hash}`, `GET /account` (profile), `PATCH /account` (name, phone, avatar), `PUT /account/password`, `GET /account/bookmarks`. Controllers in `app/Domains/Readers/Http/Controllers/Public`.
3. `POST /news/{id}/bookmark` and `DELETE /news/{id}/bookmark` → `Engagement\Public\BookmarkController` (auth:reader, verified).
4. Email verification required before commenting as a reader and before bookmarking. Rate limits on register/login/reset.
5. Bangla UI and validation messages; email templates in Bangla.
6. Header shows login/register or the reader's name menu.

**Done when:** tests: reader cannot log into /admin with reader credentials; staff session and reader session are independent; bookmark toggle works and is unique; unverified reader cannot bookmark.

**Commit:** `feat(readers): reader accounts, verification and bookmarks`

---

# PHASE 4 — ADVANCED PUBLISHING

## Chunk 26 — Homepage curation and breaking-news CMS

**Routes** (can:homepage.manage / can:breaking_news.manage)

- `homepage.index` → `Homepage\Admin\HomepageController` (all sections with their items, live preview link)
- `homepage-sections.store|update|destroy` + `POST homepage-sections/reorder` → `HomepageSectionController`
- `POST homepage-sections/{section}/items`, `PATCH homepage-items/{item}`, `DELETE homepage-items/{item}`, `POST homepage-sections/{section}/items/reorder` → `HomepageItemController`
- `GET articles/search-published?q=` (JSON) → `PublishedArticleSearchController`
- `breaking-news.index|store|update|destroy` + `POST breaking-news/reorder` → `BreakingNews\Admin\BreakingNewsController`

**Build:** drag-and-drop sections and items (SortableList), add story via published-article search, set featured, start/end times (Dhaka), max items; breaking entries with headline override, window, active toggle; only published articles selectable; every change audits and clears caches.

**Done when:** tests for permissions, published-only selection, reorder persistence, cache invalidation.

**Commit:** `feat(homepage): curation and breaking-news management`

---

## Chunk 27 — Search and related articles

**Build**

1. MySQL config note: `ngram_token_size=2` (README + deployment). Search service `Editorial\Services\ArticleSearch`: `MATCH(title, summary, body_plain_text) AGAINST(? IN BOOLEAN MODE)` on published articles, ordered by relevance then published_at, paginated; filters: category, date range. Fallback `LIKE` on title for 1-character queries.
2. `GET /search?q=&category=&from=&to=` → `Editorial\Public\SearchController`; query sanitized (strip boolean operators), throttled; result highlighting in Bangla text.
3. A test dataset of 30 real Bangla sentences with expected hits; record results in `docs/search-quality.md`.
4. Related articles: `RelatedArticles::for(Article)` — same tags (weighted), then same primary category, excluding itself, last 30 days first, max 6, cached 10 min. Render on the article page. Editors can pin related articles via `relatedLink` nodes in the body.

**Done when:** search tests pass on the Bangla fixture; related list never includes unpublished articles.

**Commit:** `feat(search): Bangla full-text search and related articles`

---

## Chunk 28 — SEO: sitemaps, news sitemap, RSS, robots, structured data

**Routes** (public, XML via Blade or response builders, cached)

- `GET /sitemap.xml` (index) → `Seo\SitemapController@index`
- `GET /sitemaps/articles-{year}-{month}.xml`, `/sitemaps/categories.xml`, `/sitemaps/contributors.xml`
- `GET /sitemap-news.xml` (Google News: published in last 48 h, `news:publication` name and `bn` language)
- `GET /rss` and `GET /rss/{categorySlug}` → `FeedController` (RSS 2.0, latest 50, full summary, enclosure image)
- `GET /robots.txt` → `RobotsController` (from settings; disallow /admin, /account, /search; sitemap line)

(Place these controllers in a small `Seo` module folder `app/Domains/Settings/Http/Controllers/Public/Seo` or add `Seo` under Support; keep consistent.)

**Build:** NewsArticle JSON-LD (headline, image array, datePublished/dateModified ISO, author Person/Organization from contributors, publisher Organization with logo, mainEntityOfPage), BreadcrumbList, Organization + WebSite with SearchAction on home; canonical tags everywhere; sitemap cache cleared via `ArticlePublished`.

**Done when:** XML validates against sitemap schema in tests; robots disallows admin; news sitemap only contains 48-hour items.

**Commit:** `feat(seo): sitemaps, news sitemap, RSS, robots and structured data`

---

## Chunk 29 — Galleries and video news

**Routes**

- Admin: `galleries.*` resource + `POST galleries/{gallery}/items`, reorder, remove, `POST galleries/{gallery}/publish|archive` (can:galleries.manage); `external-videos.*` resource (can:videos.manage).
- Public: `GET /photos` → `Media\Public\GalleryController@index`; `GET /gallery/{id}/{slug?}` → `@show` (301 on wrong slug); `GET /video` → `VideoController@index` (published articles in ভিডিও-related category or containing a video embed, plus external videos marked as standalone if you add a flag — ask before adding).

**Build:** gallery editor with multi-select from media picker, captions, cover; public gallery with swipeable lightbox, captions, credits, lazy images; video embeds use privacy-friendly lazy facade (thumbnail first, iframe on click) to save bandwidth; self-hosted video uses `<video preload="none">` with poster.

**Done when:** tests for gallery publish state and public visibility; embeds render only approved providers.

**Commit:** `feat(media): photo galleries and video news`

---

# PHASE 5 — BUSINESS AND ENGAGEMENT

## Chunk 30 — Comments and moderation

**Routes**

- Public: `POST /news/{id}/comments` → `Engagement\Public\CommentController@store` (throttle 5/min per IP); comments loaded on the article page (approved only, 2 levels, paginated).
- Admin: `GET /admin/comments` (tabs by status, search, per-article filter) → `CommentModerationController@index`; `PATCH /admin/comments/{comment}` (status + note); `POST /admin/comments/bulk` (approve/reject/spam/hide many) — can:comments.moderate.

**Build:** guest form (name, email, comment) or reader form (verified readers); honeypot field; reject when article `allow_comments` false or setting `comments.enabled` false; replies only to approved comments, depth max 2; `ip_hash` = sha256(ip + app key); all new comments `pending`; moderation audited; batched moderator notification; public text escaped, line breaks preserved, links not auto-clickable.

**Done when:** tests: pending comments never visible publicly; check constraint path via guest and reader; disabled comments refused; moderation updates fields.

**Commit:** `feat(engagement): moderated comments`

---

## Chunk 31 — Advertising

**Routes** (can:advertisements.manage): `ad-campaigns.*`, `advertisements.*`, `ad-placements.*`, `ad-networks.*` → `Advertising\Admin\*Controller`.

**Build**

1. Placement keys registry in `config/ads.php`: `home_top`, `home_mid_1`, `home_mid_2`, `sidebar_1`, `sidebar_2`, `article_top`, `article_inline_1`, `article_inline_2`, `article_bottom`, `category_top`, `mobile_sticky_bottom`, each with size hints.
2. `AdResolver::for(string $pageType)` returns active placements (date window, active campaign, active ad) grouped by key; cached 5 min.
3. Public `AdSlot` component: reserves space (width/height from registry) to prevent layout shift; renders image banner (link with `rel="sponsored noopener"`), HTML code (in a sandboxed iframe `srcdoc`), or network unit (AdSense script loaded once, only when a network unit exists on the page). Label "বিজ্ঞাপন" above every ad.
4. Sponsored articles: badge on cards and article page; JSON-LD unchanged but the article page shows sponsor name.
5. CSP allow-list entries for ad networks are configured from `ad_networks` (wired in Chunk 35).

**Done when:** tests: expired placements not returned; HTML ads only editable by advertisements.manage; ad slots render with reserved sizes.

**Commit:** `feat(ads): campaigns, ads, placements, networks and ad slots`

---

## Chunk 32 — Newsletter

**Routes:** public `POST /newsletter/subscribe`, `GET /newsletter/confirm/{token}`, `GET /newsletter/unsubscribe/{token}` → `Engagement\Public\NewsletterController`; admin `GET /admin/newsletter` (list, filter, CSV export) → `NewsletterSubscriberController` (can:settings.manage).

**Build:** double opt-in email in Bangla; consented_at on subscribe; is_active true only after confirm; one-click unsubscribe link in every email; idempotent subscribe (re-sends confirmation, no duplicate); sending campaigns is out of scope (export only) unless I decide a provider later.

**Commit:** `feat(engagement): newsletter subscriptions with double opt-in`

---

## Chunk 33 — Analytics

**Build**

1. Beacon `POST /t/v/{id}` → `Analytics\Public\ViewBeaconController` (throttled, no session, CSRF-exempt but origin-checked): computes `visitor_hash = sha256(ip + ua + daily salt)`, device type from UA, referrer domain only; queues `RecordArticleView`; ignores bots and duplicate hash for the same article within 30 minutes.
2. Admin `GET /admin/analytics` (can:analytics.view) → `AnalyticsController`: top articles (24 h, 7 d, 30 d), views per day chart, by category, by device, by referrer domain, per-author totals.
3. Daily command `analytics:aggregate` creating `article_view_daily` (article_id, date, views, unique_visitors) — add this table in a new migration now — and pruning raw views older than 90 days (configurable).

**Done when:** tests: no raw IP stored; duplicate views deduplicated; aggregates correct.

**Commit:** `feat(analytics): privacy-friendly view tracking and dashboards`

---

## Chunk 34 — Audit log viewer, site settings and static pages

**Routes**

- `GET /admin/audit-logs`, `GET /admin/audit-logs/{log}` → `Audit\Admin\AuditLogController` (can:audit_logs.view; filter by user, action, entity, date; old/new JSON diff view; no edit/delete routes).
- `GET /admin/settings`, `PUT /admin/settings` → `Settings\Admin\SiteSettingController` (can:settings.manage; grouped tabs: site, contact, social, SEO, uploads, comments, display, editorial, pages).
- Public static pages: `GET /about`, `/contact`, `/privacy-policy`, `/editorial-policy` → `Settings\Public\PageController` (content from `pages.*` settings rendered with ArticleBody; editable in settings with the TipTap editor). `POST /contact` → `ContactController` (throttled, honeypot, emails the configured address).

**Done when:** settings changes are audited and cached values refresh; audit logs cannot be modified via any route.

**Commit:** `feat(system): audit viewer, site settings and static pages`

---

# PHASE 6 — PRODUCTION

## Chunk 35 — Security hardening

**Build:** security headers middleware (HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors), CSP with nonce for inline scripts and allow-lists for YouTube, Facebook and active ad networks; ~~staff 2FA (TOTP) using Fortify's existing two-factor feature~~ (removed in Chunk 50); session hardening (secure, http-only, same-site=lax, admin session lifetime 8 h); rate limiters review; upload directory execution disabled (Nginx snippet in `deploy/`); dependency audit (`composer audit`, `npm audit`); verify admin routes are behind active/verified staff middleware and domain Policies enforce workflow constraints.

**Commit:** `chore(security): headers, CSP, ~~2FA enforcement~~ (removed in Chunk 50) and route authorization audit`

---

## Chunk 36 — Performance and caching

**Build:** review all public queries with `EXPLAIN` and fix missing indexes; a cache key registry for article/home/category/nav using the configured MySQL cache store; HTTP caching headers and ETags for public pages; image `srcset`/`sizes` everywhere; code-split admin vs public bundles (public pages must not load TipTap or admin code); preload fonts; measure with Lighthouse on mobile 4G profile (target LCP < 2.5 s, CLS < 0.1); Nginx gzip/brotli and long-cache for hashed assets; CDN-ready asset URL config (`ASSET_URL`).

**Commit:** `perf: query, cache, bundle and image optimisation`

---

## Chunk 37 — Full test sweep

**Build:** fill gaps so that tests cover active/verified staff access, every workflow transition in Appendix C, the publish transaction rollback, version invariants after random sequences of actions (property-style test running 200 random valid actions), scheduler, slug redirects, comments, reader/staff guard separation, Bangla formatting fixture, search fixture. Raise Larastan to level 6 or higher and fix findings. Add GitHub Actions CI with MySQL 8 running `composer test` (Pint check, Larastan, Pest), `npm run check`, `npm run types:check`, `npm run test` and `npm run build:ssr`.

**Commit:** `test: complete coverage of permissions, workflow and invariants; CI pipeline`

---

## Chunk 38 — Deployment, backups and monitoring

**Build** (files under `deploy/` + README section)

1. Nginx site config (HTTPS, HTTP/2, media alias with no script execution, gzip/brotli, security headers), PHP-FPM pool, Supervisor/systemd units for: queue workers (`queue:work database --queue=default,media,notifications`), Inertia SSR server, and cron for `schedule:run`.
2. Zero-downtime deploy script: pull, `composer install --no-dev -o`, `npm ci && npm run build:ssr` (builds client and SSR bundles), `php artisan migrate --force`, `config:cache`, `route:cache`, `view:cache`, `event:cache`, restart workers and SSR.
3. MySQL settings: `ngram_token_size=2`, `binlog` enabled, `innodb_buffer_pool_size` guidance, timezone UTC.
4. Backups: nightly `mysqldump --single-transaction` + binlog retention for point-in-time recovery, media rsync to off-server storage, 30-day retention, monthly restore test checklist in `docs/runbook.md`.
5. Monitoring: error tracking (Sentry or similar), uptime check, queue health check endpoint (`/admin/health`, staff only), failed-job alerts, disk space alerts.
6. Production checklist: `APP_DEBUG=false`, seeds without DemoSeeder, first Super Admin created via `php artisan jananews:create-super-admin`.

**Commit:** `chore(deploy): server config, deploy script, backups and monitoring`

---

# PHASE 7 — PUBLIC COMMUNICATIONS

## Chunk 39 — Notice Strip CMS and accessible public marquee

**Goal:** scheduled announcements managed by active staff, with an accessible public strip.

**Backend**

1. Create `notice_strips`: id, `message_json` JSON, `plain_text` string(500), `speed` VARCHAR (`slow`, `normal`, `fast`), `is_active`, nullable UTC `starts_at`/`ends_at`, `display_order`, nullable `created_by`/`updated_by` FKs to users, timestamps, and an index supporting live-window ordering.
2. Do not add a notice-strip permission or permission migration. Implement index/create/edit, save, toggle, delete and full-list reorder for active staff.
3. Keep the notice-strip backend validation and transactional mutation rules; do not gate the routes by role or permission.
4. Validate the TipTap profile server-side: one `doc` with exactly one `paragraph`; text nodes only; marks limited to bold, italic, underline and links with `http`, `https` or `mailto` schemes; reject block nodes, media, hard breaks, unknown marks/attributes and text over 300 characters.
5. Each save/toggle/delete/reorder is a dedicated transactional mutation through the NoticeStrip action/service, with append-only audit entries and MySQL-backed live-list cache invalidation. An end time in the past is allowed and displayed as expired, not rejected.
6. Expose a lazy `noticeStrips` shared prop only on `public.*` routes. Cache ordered live notices in the configured MySQL cache store for 30 seconds; live means active and within the optional UTC date window.

**Frontend**

1. Admin index, create and edit pages use the existing CMS primitives, the unsaved-changes guard and a restricted inline-only TipTap editor. Provide a character counter, slow/normal/fast choice, enable toggle, Dhaka-local date/time fields, quick end-time presets and an expired warning.
2. Render the `NoticeStrip` in `PublicLayout` immediately below navigation and above the breaking ticker. Rich text is rendered as React nodes; never inject HTML.
3. SSR must include announcement text. The marquee duplicates the visual track while hiding copies from assistive technology; it uses requestAnimationFrame, measured widths/ResizeObserver, pause control, fine-pointer hover pause, focus pause, drag with a 5px click threshold, keyboard movement, hidden-tab/offscreen pause, delayed touch resume and reduced-motion static horizontal scrolling. No CSS keyframe animation.

**Tests and documentation**

Test staff route access, strict schema and safe links, audited transactional CRUD/toggle/reorder, cache invalidation, live-window ordering, SSR-visible text, copy-width math and pause decisions. Update `docs/ARCHITECTURE.md`, this playbook, and `Antigravity.md`.

**Done when:** `composer test`, `npm run check`, `npm run types:check`, `npm run test`, `npm run build:ssr` and `npm run i18n:check` pass.

---

# APPENDIX A — Module → controller map

| Module        | Admin controllers                                                                                                                                                                                                                                    | Public controllers                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Identity      | UserController, UserStatusController, RoleController (auth and own settings via Fortify and the starter's settings controllers)                                                                                                                      | —                                                                                                            |
| Readers       | —                                                                                                                                                                                                                                                    | RegisterController, LoginController, PasswordResetController, EmailVerificationController, AccountController |
| Contributors  | ContributorController, ContributorSearchController                                                                                                                                                                                                   | ContributorController                                                                                        |
| Editorial     | ArticleController, ArticleAutosaveController, SlugController, ArticleWorkflowController, ReviewQueueController, ArticlePublishController, PublishedEditController, ArticleRevisionController, CorrectionController, PublishedArticleSearchController | ArticleController, LatestController, SearchController                                                        |
| Taxonomy      | CategoryController, CategoryOrderController, CategoryTreeController, TagController, TagSearchController                                                                                                                                              | CategoryController, TagController                                                                            |
| Geography     | GeographyLookupController (JSON: districts of division, upazilas of district)                                                                                                                                                                        | LocationController                                                                                           |
| Media         | MediaController, MediaPickerController, ExternalVideoController, ExternalVideoResolveController, GalleryController                                                                                                                                   | GalleryController, VideoController                                                                           |
| Homepage      | HomepageController, HomepageSectionController, HomepageItemController                                                                                                                                                                                | HomeController                                                                                               |
| BreakingNews  | BreakingNewsController                                                                                                                                                                                                                               | BreakingController                                                                                           |
| NoticeStrip   | NoticeStripController                                                                                                                                                                                                                                | — (lazy public Inertia prop + NoticeStrip component)                                                         |
| Engagement    | CommentModerationController, NewsletterSubscriberController                                                                                                                                                                                          | CommentController, BookmarkController, NewsletterController                                                  |
| Advertising   | AdCampaignController, AdvertisementController, AdPlacementController, AdNetworkController                                                                                                                                                            | — (AdResolver service + AdSlot component)                                                                    |
| Notifications | NotificationController                                                                                                                                                                                                                               | —                                                                                                            |
| Audit         | AuditLogController                                                                                                                                                                                                                                   | —                                                                                                            |
| Settings      | SiteSettingController, DashboardController, HealthController                                                                                                                                                                                         | PageController, ContactController, SitemapController, FeedController, RobotsController                       |
| Analytics     | AnalyticsController                                                                                                                                                                                                                                  | ViewBeaconController                                                                                         |

---

# APPENDIX B — Route map

**Admin** — `routes/admin.php`, prefix `/admin`, name `admin.`, middleware `web, auth, EnsureStaffIsActive` (login routes excluded). Active, verified staff have access to admin modules. Article Policies enforce direct article state transitions.

| Method                             | URI                                                                                                         | Name                                  | Controller@action                                 | Permission                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------- | --------------------------------------- |
| GET                                | /                                                                                                           | dashboard                             | DashboardController@index                         | staff                                   |
| GET/POST                           | /login, /logout, /forgot-password, /reset-password/{token}, ~~/two-factor-challenge (removed in Chunk 50)~~ | Fortify names                         | Fortify (configured in Chunk 08)                  | guest                                   |
| GET/PATCH/PUT                      | /settings/profile, /settings/password, ~~/settings/two-factor (removed in Chunk 50)~~, /settings/appearance | settings.*                            | starter settings controllers (moved in Chunk 08)  | staff                                   |
| resource                           | /users                                                                                                      | users.*                               | UserController (no destroy)                       | users.manage                            |
| PATCH                              | /users/{user}/activate, /deactivate                                                                         | users.activate/deactivate             | UserStatusController                              | users.manage                            |
| resource                           | /categories                                                                                                 | categories.*                          | CategoryController                                | categories.manage                       |
| POST                               | /categories/reorder                                                                                         | categories.reorder                    | CategoryOrderController                           | categories.manage                       |
| GET                                | /categories/tree                                                                                            | categories.tree                       | CategoryTreeController (JSON)                     | staff                                   |
| resource                           | /tags (index, store, update, destroy)                                                                       | tags.*                                | TagController                                     | tags.manage                             |
| GET                                | /tags/search                                                                                                | tags.search                           | TagSearchController (JSON)                        | staff                                   |
| resource                           | /contributors                                                                                               | contributors.*                        | ContributorController                             | contributors.manage                     |
| GET                                | /contributors/search                                                                                        | contributors.search                   | ContributorSearchController (JSON)                | articles.create                         |
| GET                                | /geography/districts/{division}, /geography/upazilas/{district}                                             | geography.*                           | GeographyLookupController (JSON)                  | staff                                   |
| GET/POST/PATCH/DELETE              | /media                                                                                                      | media.*                               | MediaController                                   | media.upload / manage_own / delete      |
| GET                                | /media/picker                                                                                               | media.picker                          | MediaPickerController (JSON)                      | media.upload                            |
| resource                           | /external-videos                                                                                            | external-videos.*                     | ExternalVideoController                           | videos.manage                           |
| POST                               | /external-videos/resolve                                                                                    | external-videos.resolve               | ExternalVideoResolveController (JSON)             | articles.create                         |
| resource                           | /galleries (+ items, reorder, publish, archive)                                                             | galleries.*                           | GalleryController                                 | galleries.manage                        |
| GET                                | /articles                                                                                                   | articles.index                        | ArticleController@index                           | staff                                   |
| GET                                | /articles/create                                                                                            | articles.create                       | ArticleController@create                          | staff                                   |
| POST                               | /articles/direct                                                                                            | articles.direct.store                 | DirectArticleController@store                     | policy                                  |
| GET                                | /articles/{article}                                                                                         | articles.show                         | ArticleController@show                            | policy                                  |
| GET                                | /articles/{article}/edit                                                                                    | articles.edit                         | ArticleController@edit                            | policy                                  |
| PUT                                | /articles/{article}/direct                                                                                  | articles.direct.update                | DirectArticleController@update                    | policy                                  |
| POST                               | /articles/{article}/repost                                                                                  | articles.repost                       | DirectArticleController@repost                    | policy                                  |
| POST                               | /articles/{article}/publish-now                                                                             | articles.publish-now                  | DirectArticleController@publishNow                | policy                                  |
| POST                               | /articles/{article}/archive                                                                                 | articles.archive                      | ArticlePublishController@archive                  | policy                                  |
| POST                               | /slugs/transliterate                                                                                        | slugs.transliterate                   | SlugController (JSON)                             | articles.create                         |
| POST                               | /articles/{article}/corrections                                                                             | articles.corrections.store            | CorrectionController                              | policy                                  |
| GET                                | /articles/search-published                                                                                  | articles.search-published             | PublishedArticleSearchController (JSON)           | homepage.manage or breaking_news.manage |
| GET                                | /homepage                                                                                                   | homepage.index                        | HomepageController                                | homepage.manage                         |
| POST/PATCH/DELETE                  | /homepage-sections…, /homepage-items…                                                                       | homepage-sections._, homepage-items._ | HomepageSectionController, HomepageItemController | homepage.manage                         |
| resource + POST reorder            | /breaking-news                                                                                              | breaking-news.*                       | BreakingNewsController                            | breaking_news.manage                    |
| CRUD + PATCH toggle + POST reorder | /notice-strips                                                                                              | notice-strips.*                       | NoticeStripController                             | notice_strips.manage                    |
| GET/PATCH/POST                     | /comments, /comments/{comment}, /comments/bulk                                                              | comments.*                            | CommentModerationController                       | comments.moderate                       |
| resource                           | /ad-campaigns, /advertisements, /ad-placements, /ad-networks                                                | ads.*                                 | Advertising controllers                           | advertisements.manage                   |
| GET                                | /analytics                                                                                                  | analytics.index                       | AnalyticsController                               | analytics.view                          |
| GET/POST                           | /notifications, /notifications/{id}/read, /notifications/read-all                                           | notifications.*                       | NotificationController                            | staff                                   |
| GET                                | /audit-logs, /audit-logs/{log}                                                                              | audit-logs.*                          | AuditLogController                                | audit_logs.view                         |
| GET/PUT                            | /settings                                                                                                   | settings.*                            | SiteSettingController                             | settings.manage                         |
| GET                                | /newsletter                                                                                                 | newsletter.index                      | NewsletterSubscriberController                    | settings.manage                         |
| GET                                | /health                                                                                                     | health                                | HealthController                                  | settings.manage                         |

**Public** — `routes/public.php`, name `public.`

| Method      | URI                                                                                      | Controller                                          |
| ----------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| GET         | /                                                                                        | HomeController                                      |
| GET         | /latest                                                                                  | LatestController                                    |
| GET         | /breaking                                                                                | BreakingController                                  |
| GET         | /news/{id}/{slug?}                                                                       | Editorial ArticleController@show (301 to canonical) |
| GET         | /category/{slug}                                                                         | Taxonomy CategoryController@show                    |
| GET         | /tag/{slug}                                                                              | TagController@show                                  |
| GET         | /division/{slug}, /district/{slug}                                                       | LocationController                                  |
| GET         | /contributor/{slug}                                                                      | Contributors ContributorController@show             |
| GET         | /search                                                                                  | SearchController                                    |
| GET         | /photos, /gallery/{id}/{slug?}                                                           | GalleryController                                   |
| GET         | /video                                                                                   | VideoController                                     |
| POST        | /news/{id}/comments                                                                      | CommentController@store                             |
| POST/DELETE | /news/{id}/bookmark                                                                      | BookmarkController (auth:reader, verified)          |
| POST        | /newsletter/subscribe; GET /newsletter/confirm/{token}, /newsletter/unsubscribe/{token}  | NewsletterController                                |
| POST        | /t/v/{id}                                                                                | ViewBeaconController                                |
| GET         | /about, /contact, /privacy-policy, /editorial-policy; POST /contact                      | PageController, ContactController                   |
| GET         | /sitemap.xml, /sitemaps/*.xml, /sitemap-news.xml, /rss, /rss/{categorySlug}, /robots.txt | SitemapController, FeedController, RobotsController |

**Reader** — `routes/reader.php`, prefix `/account`, name `reader.`, guard `reader`: register, login, logout, forgot-password, reset-password/{token}, verify-email, verify-email/{id}/{hash}, GET/PATCH `/account`, PUT `/account/password`, GET `/account/bookmarks`.

---

# APPENDIX C — Direct article lifecycle (current)

```
Create ──publish now──▶ published
   └────schedule──────▶ scheduled ──due publisher──▶ published

Edit published ───────▶ published (content and live pivots update transactionally)
Edit scheduled ───────▶ scheduled or published, as selected by the editor
Archive ──────────────▶ archived
Repost archived ─────▶ published or scheduled
```

Invariants:

- Public article queries include only `published` records.
- `go_live_at` controls scheduled publication; `published_at` is the public date.
- Article content and live pivots are persisted together in the direct-posting Actions.
- Corrections, slug history and audit logs are append-only; article revisions and workflow records are not used.

---

# APPENDIX D — Progress tracker

| Chunk                        | Done       | Commit hash | Notes                                                                                              |
| ---------------------------- | ---------- | ----------- | -------------------------------------------------------------------------------------------------- |
| 01 Setup                     | ☐          |             |                                                                                                    |
| 02 Migrations A              | ☐          |             |                                                                                                    |
| 03 Migrations B              | ☐          |             |                                                                                                    |
| 04 Migrations C              | ☐          |             |                                                                                                    |
| 05 Migrations D              | ☐          |             |                                                                                                    |
| 06 Models                    | ☐          |             |                                                                                                    |
| 07 Seeders                   | ☐          |             |                                                                                                    |
| 08 Staff auth                | ☐          |             |                                                                                                    |
| 09 RBAC + audit              | SUPERSEDED | —           | Historical workflow/RBAC design; do not implement                                                  |
| 10 Users & roles             | ☐          |             |                                                                                                    |
| 11 Admin UI kit              | ☐          |             |                                                                                                    |
| 12 Bangla formatting         | ☐          |             |                                                                                                    |
| 13 Categories & tags         | ☐          |             |                                                                                                    |
| 14 Contributors              | ☐          |             |                                                                                                    |
| 15 Media library             | ☐          |             |                                                                                                    |
| 16 TipTap                    | ☐          |             |                                                                                                    |
| 17 Articles & drafts         | SUPERSEDED | —           | Historical revision-based design; do not implement                                                 |
| 18 Review workflow           | SUPERSEDED | —           | Historical review/claim design; do not implement                                                   |
| 19 Publish & schedule        | SUPERSEDED | —           | Historical revision publishing; do not implement                                                   |
| 20 Published edits           | SUPERSEDED | —           | Historical revision/classification design; do not implement                                        |
| 21 Dashboard & notifications | SUPERSEDED | —           | Historical workflow notifications; do not implement                                                |
| 22 SSR & layout              | ☐          |             |                                                                                                    |
| 23 Public pages              | ☐          |             |                                                                                                    |
| 24 Homepage & ticker         | ☐          |             |                                                                                                    |
| 25 Readers                   | ☐          |             |                                                                                                    |
| 26 Homepage CMS              | ☐          |             |                                                                                                    |
| 27 Search                    | ☐          |             |                                                                                                    |
| 28 SEO feeds                 | ☐          |             |                                                                                                    |
| 29 Galleries & video         | ☐          |             |                                                                                                    |
| 30 Comments                  | ☐          |             |                                                                                                    |
| 31 Ads                       | ☐          |             |                                                                                                    |
| 32 Newsletter                | ☐          |             |                                                                                                    |
| 33 Analytics                 | ☐          |             |                                                                                                    |
| 34 Audit, settings, pages    | ☐          |             |                                                                                                    |
| 35 Security                  | ☐          |             |                                                                                                    |
| 36 Performance               | ☐          |             |                                                                                                    |
| 37 Tests & CI                | ☐          |             |                                                                                                    |
| 38 Deployment                | ☐          |             |                                                                                                    |
| 39 Notice Strip CMS          | ☑          |             |                                                                                                    |
| 40 Single staff access level | ☑          |             |                                                                                                    |
| 41 Direct article posting    | ☑          |             | See `docs/chunk41-progress.md`; destructive schema cleanup migration not run on developer database |
