# Complete Technical Audit

## 1. Architecture

JanaNews24 is a modular Laravel monolith with Inertia and React. Backend modules exist under `app/Domains/{Module}` for Identity, Readers, Contributors, Editorial, Taxonomy, Geography, Media, Homepage, BreakingNews, NoticeStrip, Engagement, Advertising, Notifications, Audit, Settings, and Analytics. Frontend routes are split into public, reader, and admin Inertia pages.

The architecture uses thin controllers, Form Requests, domain Actions, Eloquent models, Services, Policies/Gates, middleware, jobs, listeners, notifications, and migrations. Editorial state transitions use Actions and database transactions. Public reads use published article scope and live pivot tables.

## 2. Route and feature inventory

`php artisan route:list --except-vendor` reported 175 application routes. The route inventory includes:

- Public: homepage, listings, categories/tags/geography/contributors, article, search, galleries, videos, RSS, sitemap, robots, comments, newsletter, bookmarks, and contact.
- Readers: account, bookmarks, registration, login, logout, verification, and password reset.
- CMS: dashboard, users, audit logs, settings, notifications, comments, newsletter, analytics, advertising, taxonomy, contributors, media, articles, galleries, external videos, homepage, breaking news, and notice strips.
- Fortify: staff login, logout, password reset, and email verification.

## 3. Authentication and authorization

Staff authentication uses the `web` guard and Fortify. It supports email or phone login, password reset, email verification, remember-me, rate limiting, active-account enforcement, and super-admin/admin permissions. The login callback prevents inactive and deleted users in normal authentication flows. Reader authentication uses a separate `reader` guard and model/table.

Staff authorization uses `RequireAdminPermission` plus route permission middleware. Permission dependencies are enforced by `User::hasPermission()`. Super admins bypass explicit permission checks. Controller and Action-level article policies provide additional article authorization.

## 4. Functional correctness

Core article, media, reader, taxonomic, gallery, notice, breaking-news, advertising, settings, and comment workflows are present. Public cache invalidation exists for articles, homepage, SEO, and the login background. State-changing Actions generally use database transactions and audit logging.

## 5. Security

No confirmed exploit was reproduced. Positive controls include strict TipTap schema validation, safe article-link rendering, image MIME/dimension/sanitization checks, chunk ownership checks, CSRF middleware, account-specific password reset, signed reader verification, query-parameter validation, and permission middleware.

Potential/configuration weaknesses include dependency advisories, missing explicit security-header middleware, debug defaults in `.env.example`, and no repository-evidenced production monitoring/WAF/HTTPS policy.

## 6. Database

The MySQL schema has extensive foreign keys, unique constraints, indexes, JSON settings, and soft deletes. Migration files include MySQL full-text and check constraints. Transactional operations exist for articles, media uploads, account changes, settings, comments, galleries, and advertising.

Notable integrity gap: `DeleteMedia::isReferenced()` omits `advertisements.mobile_media_id`. It also should be reviewed against every future media foreign key.

## 7. Testing

PHP: 279 Pest tests passed, 2,684 assertions. Frontend: 27 test files, 98 tests passed. No browser/E2E suite was discovered.

## 8. Performance

Public article listings and homepage payloads use caching/eager loading. Article-category breadcrumb traversal performs separate parent lookups in a loop and is a potential N+1 for deep category trees. Real query counts and load tests were not executed.

## 9. SEO

The application includes sitemap index, article/category/contributor/news sitemaps, RSS, robots, canonical URLs, Open Graph, Twitter cards, NewsArticle/Breadcrumb JSON-LD, and public article 301 redirects. It does not provide evidence of Google News approval or real bot indexing.

## 10. Accessibility

The UI uses labels, skip navigation, focus styles, Radix components, and aria-live/status areas in several flows. No automated WCAG/axe browser suite was executed, so full keyboard, contrast, heading, and screen-reader compliance remains not verified.

## 11. DevOps

Queue, cache, session, and database support MySQL-backed storage. Scheduler commands exist for article publication, moderator notifications, analytics aggregation, and upload cleanup. No deployment/backup/restore/monitoring configuration was found beyond CI and Composer scripts.
