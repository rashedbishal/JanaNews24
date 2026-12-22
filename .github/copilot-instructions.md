> **DEPRECATED:** This file is retained as a historical snapshot only. The current project instructions are in the repository-root [Antigravity.md](../../Antigravity.md). Do not use or update this file.

# JanaNews — Copilot project instructions (deprecated)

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
Backend: PHP 8.3+ · Laravel 13 · inertiajs/inertia-laravel v3 · Laravel Fortify (staff password authentication) ·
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
- For any Laravel 13, Inertia v3, Fortify, Wayfinder, Pest 4 or Vite+ API, verify behavior against the installed
  package types and current version-specific documentation. Do not write Inertia v1/v2-era code from memory.
- No Blade pages (Blade only for the Inertia root templates, emails and XML feeds). No Next.js, no NestJS,
  no PostgreSQL, no microservices, no separate REST API for normal page interactions.
- JSON endpoints only where the UI needs async data (autocomplete, media picker, autosave, view beacon).
- Staff access uses exactly `super_admin` and `admin`; `super_admin` bypasses all permission checks, while each
  `admin` receives only its explicit `AdminPermission` grants in `user_permissions`. Do not add role or permission
  tables, packages, extra roles, or request-mass-assignable role fields. Only super admins manage staff accounts
  and grants; backend enforcement is authoritative and frontend hiding is never an authorization boundary.
- Role grants do not change direct posting, scheduling, archiving or article state constraints; do not add article
  ownership rules, review, claims, approval, revisions or state-based roles.
- Every editorial state change goes through an Action class inside DB::transaction().
- There is no article revision or editorial review workflow. Articles store live content directly and use only
  `scheduled`, `published`, and `archived` states. Corrections, article_slug_history and audit_logs are append-only.
- All DB timestamps are UTC. Display uses Asia/Dhaka and Bangla formatting.
- Staff (users table, guard "web", Fortify, routes under /admin) and readers (readers table, guard "reader",
  our own controllers, routes under /account) are separate. Fortify is used for staff only.
- No 2FA anywhere. Do not add two-factor, OTP or recovery-code features.
- Public article reads come ONLY from articles with status = published and their live pivot tables. The public
  notice strip is a separate scheduled content feature and is exposed only through its live-list service.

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
- Staff media uploads use the existing single-file processing pipeline; large files may use private resumable
  chunks stored in MySQL-backed `media_upload_sessions`. Do not expose temporary chunks publicly or bypass
  MIME, size, image-sanitization, checksum, permission, and cleanup checks.
- Before finishing any chunk run: `composer lint`, `composer types:check`, `php artisan test`,
  `npm run check`, `npm run types:check`.

## Key enums
ArticleStatus: scheduled, published, archived
CommentStatus: pending, approved, rejected, spam, hidden
ContributorType: staff_reporter, district_correspondent, guest_writer, columnist, agency, photographer
MediaType: image, video, document