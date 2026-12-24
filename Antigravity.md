# JanaNews — project memory for Antigravity Code

Read this file first in every session. It describes the CURRENT state of the project. Where older documents disagree
(docs/backend/BUILD_PLAYBOOK.md, parts of docs/backend/progress.md), this file and the code win.

## What this is

A Bangla digital newspaper for Bangladesh: ONE Laravel application with a public news portal and an admin CMS under /admin.
Primary language Bangla, timezone Asia/Dhaka for display (UTC in the database), currency BDT.

## Stack (installed versions are fixed; never upgrade, downgrade or swap packages)

PHP 8.3+, Laravel 13, inertiajs/inertia-laravel v3, Laravel Fortify (staff login only), Laravel Wayfinder (typed routes for TS),
MySQL 8 (InnoDB, utf8mb4), Eloquent, Form Requests, Pest 4, Larastan, Pint. Frontend: React 19 + TypeScript, @inertiajs/react v3,
Tailwind v4, shadcn-style components on Radix (resources/js/components/ui), lucide-react, sonner, TipTap, Inertia SSR for public
pages, Vite+ (`vp`). Do not add ESLint, Prettier, Ziggy, a second build tool, or any new package without asking.

## Current architecture (these supersede older docs)

- DIRECT POSTING. Article statuses are only scheduled | published | archived. `articles.published_at` is the PUBLIC date shown to
  readers (may be in the past, never overwritten by the system); `articles.go_live_at` is when the article becomes visible. Public
  date must be <= go-live. Scheduler command `articles:publish-due` flips scheduled -> published. Live pivots (categories with exactly
  one primary, tags, authors, media, locations) are written directly on save. There are NO drafts, review queue, claims, approval or
  revisions (tables dropped). Kept: corrections, slug history (+301), audit logs, archive/repost.
- Contributors (bylines) are OPTIONAL on articles; no byline => nothing shown publicly.
- ACCESS: two roles in `users.role` (App\Domains\Identity\Enums\StaffRole): super_admin (everything) and admin (per-user permissions
  stored in `user_permissions`, values from the AdminPermission enum with prerequisite dependencies, e.g. create/edit need view).
  Route middleware `permission:` and `super_admin`; a test enforces that every admin route is guarded or on an allow-list. READ
  app/Domains/Identity/Enums/AdminPermission.php for the live catalogue (older docs list outdated names). Super admin accounts are
  created with the artisan admin command; there is no staff registration.
- `articles.delete` is a sensitive permission requiring `articles.view`; it soft-deletes archived articles only,
  restores them to archived, and never makes a deleted article public.
- NO 2FA anywhere (removed). Readers are a separate guard (`reader`): registration, verification link, password reset, bookmarks,
  comments; no reader avatar.
- MEDIA: images are auto-converted to WebP (originals are not kept); variants are meant to be WebP only; videos mp4/webm/mov are stored
  as uploaded; large files use CHUNKED uploads (media_upload_sessions); limits come from site settings uploads.max_image_mb and
  uploads.max_video_mb with absolute ceilings in config/media.php; media delete is protected when referenced.
- PUBLIC TOKENS AND LOCALIZATION: newsletter confirmation tokens expire after the configured lifetime; unsubscribe uses a GET
  confirmation page, idempotent POST, and token rotation on resubscribe. Public validation is Bangla; admin validation follows the
  selected admin locale. Public numeral preference changes human-readable digits only; machine values remain ASCII.
- SYSTEM VIEWS: system-view categories cannot be converted or deleted. Their repair command is
  `categories:repair-system-views` and defaults to dry-run.
- MAINTENANCE: legacy JPEG variants and media orphan reports use `media:purge-jpeg-variants` and `media:report-orphans`;
  pending newsletter records are pruned daily by `newsletter:prune-pending`. Review dry-run output before applying changes.
- AUDIT COVERAGE: mutating admin routes are mapped in `config/audit.php`.
- SETTINGS: `site_settings` key/value JSON rows with typed defaults; never write SQL NULL (use JSON null/empty values).
- ADMIN UI TEXT is bilingual through resources/js/i18n/en.ts and bn.ts with t(); both files must have identical keys (npm run i18n:check).
  Server-side messages belong in lang/{en,bn}. The PUBLIC site is Bangla-only.
- Other modules: homepage sections/items, breaking news, notice strips (CMS-controlled scrolling line), galleries, external videos
  (YouTube/Facebook), comments (always moderated), newsletter (double opt-in, CSV export), advertising, analytics, notifications,
  audit logs (append-only), login-background setting with focal point and device previews.

## Code layout

app/Domains/{Identity,Readers,Contributors,Editorial,Taxonomy,Geography,Media,Homepage,BreakingNews,NoticeStrip,Engagement,
Advertising,Notifications,Audit,Settings,Analytics}/ with Models, Enums, Actions, Policies, Http/{Controllers,Requests}, Services, Jobs.
Routes: routes/admin.php (/admin, names admin.*), routes/public.php, routes/reader.php (/account). Frontend: resources/js/pages/{admin,public,reader}/...,
layouts/, components/{ui,admin,public,editor}, lib/, hooks/, i18n/, types/. File names kebab-case, components PascalCase, URLs via Wayfinder.
Controllers stay thin: Form Request -> authorization middleware -> Action/Service (DB::transaction) -> Inertia/redirect.

## Commands

composer lint · composer types:check · php artisan test · npm run check · npm run types:check · npm run test · npm run i18n:check ·
npm run build:ssr · gated audit tests: RUN_AUDIT_TESTS=1 php artisan test tests/Audit
E2E: npm run e2e (Playwright against this developer's throwaway database selected by `E2E_DB_DATABASE`; default `jananews_e2e`, while the colleague uses `jananews_e2e_crud`. Never use manual/developer databases).

## HARD SAFETY RULES

1. NEVER run `php artisan migrate`, `migrate:fresh`, `migrate:rollback`, `db:wipe`, `db:seed` or any write against the developer database
   (JANANEWS24). Create migrations and tell the owner the exact commands; the owner runs them after a backup. Tests use the dedicated
   database `jananews_test` (see phpunit.xml): before running any PHP test, confirm phpunit.xml still points there; if not, stop.
2. To verify migrations or live behaviour, use a THROWAWAY database (for example jananews_scratch) through temporary environment
   variables on the command; never edit .env; drop the scratch database afterwards.
3. Data repair commands must default to dry-run and need an explicit flag to write. Never delete real media files, uploads or database rows
   outside a clearly requested, dry-run-first command.
4. Do not weaken permission checks, validation, sanitisation or audit logging to make something pass. Do not bypass hooks or checks.
5. No new packages, no version changes. If you believe one is needed, stop and ask.
6. Every admin string via t() (both dictionaries); every server message via lang files with both languages; no hard-coded numbers in
   validation messages (use :max style placeholders fed by the same constant as the rule).
7. Keep changes minimal and scoped to the task. Do not refactor unrelated code. Do not fix a bug you were only asked to report.

## Working agreement

Read the relevant code before editing. For each fix: (1) write or update a test that fails for the right reason, (2) fix, (3) run the
checks above, (4) commit with a clear message, one logical change per commit. Update docs when behaviour changes. Report honestly:
say what you ran, what passed, what you could not verify.

## Docs

docs/backend/ARCHITECTURE.md (authoritative design, check the notes at the top for superseded parts), docs/backend/BUILD_PLAYBOOK.md
(historical build plan), docs/backend/progress.md (implementation log), docs/crud-audit/{FINDINGS,MATRIX,REPORT,FIX_PLAN,FIX_STATUS}.md.
