# Chunk 42 progress

Historical note: 2FA mentioned below was removed in Chunk 50.

This local-only progress record documents Chunk 42A (optional contributor bylines) and Chunk 42B (retirement of staff-management screens and routes). The staff-management inventory and keep/remove rationale are in [`staff-management-audit.md`](./staff-management-audit.md).

## 42A — Optional contributor bylines

- Updated `ArticleContentRequest` so authors can be absent, `null`, or an empty array. When submitted, each contributor ID still must refer to an existing, active, non-deleted contributor and remain distinct within the request.
- Confirmed `ArticleDataBuilder` already defaults an absent author list to an empty list and creates an empty `authors_snapshot`.
- Updated `SaveArticleData` to continue deleting old author pivots when content is saved, and to insert new author pivots only when the submitted byline is nonempty. This supports both publishing without a byline and clearing a previously saved byline.
- Added translated optional-byline guidance to the admin article form. The admin article index now shows contributor bylines separately from the staff creator and displays muted “No byline” when no contributor is selected. Article detail also uses translated “No byline.”
- Added a reusable public `ArticleByline` component that returns no markup when there are no authors. Removed public fallbacks to the staff creator from article detail and public article cards.
- Public article JSON-LD now uses the site Organization as the author when no contributor exists, sharing the Organization object with `publisher`. `article:author` metadata is emitted only when a contributor exists.
- RSS includes `dc:creator` only for actual contributor bylines; articles without contributors receive no creator element.
- Added regression coverage for absent/empty authors, clearing existing pivots, byline-free public cards and article metadata, RSS creator behavior, and the empty public byline component.

## 42B — Staff-management UI and routes retired

- Created [`staff-management-audit.md`](./staff-management-audit.md) before the removals. It records all removed surfaces and the identity/authentication, profile/settings, reader, contributor, audit-history, and article-authorship features that must remain.
- Removed `/admin/users` CRUD and activation/deactivation routes, their controllers/actions/Form Requests, the staff list/create/edit pages, and the staff-management sidebar link and translations.
- Regenerated Wayfinder routes with `php artisan wayfinder:generate --with-form --no-interaction`.
- Replaced the staff CRUD test with a route-retirement regression test that verifies staff-management URLs are unavailable while administrator profile, article, contributor, and audit-log pages remain available.
- Kept the `User` model, `is_active` enforcement, Fortify login/password reset/email verification/2FA, own-profile/security/appearance pages, reader guard and account routes, contributor management and contributor types, audit history, and article creator/analytics relationships.
- No migration or database operation was performed.

## First-administrator command note

The requested first-administrator Artisan command was not present in the repository source or registered Artisan command list during the audit. No command was removed or altered, and no replacement was invented. The audit records this limitation for follow-up if the command is expected to exist in another location.

## Verification

All required checks passed:

- `composer lint`
- `composer types:check` (PHPStan reports zero errors; this environment emitted an optional turbo extension startup warning)
- `php artisan test` (174 tests, 1,824 assertions)
- `npm run check`
- `npm run types:check`
- `npm run test` (20 tests)
- `npm run i18n:check`
- `npm run build:ssr`

The SSR build succeeded. Vite reported that the optional `fontaine` package is absent for optimized font fallbacks; this did not prevent the build.
