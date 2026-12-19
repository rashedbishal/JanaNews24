# Chunk 51 — Two roles with dynamic admin permissions

## 51A — Audit and backend core

### Audit and decisions

- The current application had no active roles/permissions implementation: no role or permission models, controllers, authorization middleware, permission resolver, or admin-management routes. The old role-table migrations remain historical; migration `2026_12_13_000001_drop_rbac_tables.php` removes those tables. They are not reused or rewritten.
- Staff routes were grouped under active-account, authentication, and email-verification middleware, but all staff had the same access. There were 122 admin routes at the start of this chunk. Route-to-permission enforcement is implemented in 51B.
- The database uses separate `users` and `readers` guards/tables. No reader routes or authorization are changed.
- Added only `StaffRole` (`super_admin`, `admin`) and the exact 21-value `AdminPermission` enum. Permission module, translation-key, and sensitivity metadata live on the enum; only `settings.manage` is marked sensitive. No RBAC package or roles/permissions tables are introduced.
- `users.role` defaults to `admin`, is enum-cast and not mass assignable. Admin grants use `user_permissions(user_id, permission, created_at)` with a composite primary key and cascading user foreign key.
- Added `User::hasPermission()` with per-instance grant memoization. It accepts known enum values only, gives active super admins every catalogued permission, checks stored grants for admins, and denies inactive or soft-deleted users.
- Added the one-time `admin:bootstrap-super-admin` command for creating the first active, verified super admin with a prompted password. It refuses to run once an active super admin exists and audits `admin.created`; regular user creation still defaults to admin.
- Updated the current architecture and Copilot rules to supersede the old single-access-level design. Direct posting and article state transitions remain unchanged.

### Files created or changed

- Created `app/Domains/Identity/Enums/{StaffRole,AdminPermission}.php`, `database/migrations/2026_12_19_000002_add_staff_roles_and_permissions.php`, `tests/Feature/Domains/Identity/AdminPermissionCoreTest.php`, and this progress file.
- Changed `app/Domains/Identity/Models/User.php`, `routes/console.php`, `.github/copilot-instructions.md`, `docs/backend/ARCHITECTURE.md`, and `docs/backend/BUILD_PLAYBOOK.md`.
- Migration `2026_12_19_000002_add_staff_roles_and_permissions.php` was applied to the developer database after the user's explicit request. The test suite uses the dedicated `jananews_test` database configured in `phpunit.xml`.

### Validation

- The final focused and full-suite results are recorded below after 51B and 51C.
- The initial staff-role migration was applied. Follow-up migration `2026_12_19_000003_split_admin_permissions.php` remains unapplied and requires an application-database backup before deployment.

## 51B — Backend authorization enforcement

### Implemented

- Registered one `permission:` middleware alias with any-of semantics. It returns the translated Inertia 403 page for regular page requests and JSON 403 for fetch endpoints.
- Protected CMS screens, mutations, exports and lookup endpoints with the exact catalogue permissions. Shared lookups accept the permissions of each screen that uses them.
- Added the super-admin-only `manage-admin-accounts` Gate and shared role/grants only on admin-area Inertia requests. Public and reader pages do not receive those props.
- Kept dashboard access available to every signed-in staff member while only returning article, comment and analytics widgets when the corresponding permission is present.
- Kept direct article state-transition rules and active/verified/soft-delete middleware intact. Added per-user media upload/delete flags and made the media picker expose uploads only to `media.upload` holders.

### Validation

- `AdminPermissionMiddlewareTest`, dashboard and media permission tests pass.
- Final `php artisan test` — 253 passed, 2,446 assertions. Legacy feature fixtures now grant only the module permissions their scenarios exercise; unrestricted-access assertions were updated to expect 403.
- Final `composer lint` and `composer types:check` — passed.

## 51C — Admin management UI and frontend gating

### Implemented

- Added the super-admin-only admin account list, create and edit pages. The permission selector is grouped from backend enum metadata, translates labels in English and Bangla, and marks sensitive settings access.
- Added UI for account activation/deactivation, confirmed deletion and password reset. Account creation/edit and each administrative change are transactional and audited; the last-active-super-admin invariant is enforced by the action layer.
- Filtered sidebar modules and admin-account links by role/grants. Gated article create/edit/correction/publication controls, media upload/metadata/delete controls, and dashboard data/actions. Other CMS forms are on routes where their single module permission is required.
- Updated legacy feature tests to grant only the module permissions their scenarios exercise; permission-denial tests remain unprivileged.

### Validation

- `npm run test` — passed (21 files, 60 tests).
- `npm run types:check` and `npm run i18n:check` — passed.
- `npm run build:ssr` — passed.
- `npm exec -- vp check --continue-on-error resources/js` — passed (210 files formatted and linted).
- The repository-wide `npm run check` reports formatting issues in eight existing Markdown documents outside this chunk. The architecture and build-playbook documents changed for this chunk were formatted; no unrelated historical docs were reformatted.

## Final files and operational notes

- Created: `StaffRole`, `AdminPermission`, `ManageAdminAccounts`, `AdminAccountController`, the two admin Form Requests, `RequireAdminPermission`, migration `2026_12_19_000002_add_staff_roles_and_permissions.php`, the admin account UI/components and permission hook, admin 403 page/types, and focused identity/permission tests.
- Changed: `User`, the bootstrap console command, `DashboardController`, media and media-picker controllers, Inertia shared props, service-provider Gate, middleware registration, admin routes, bilingual server and frontend translations, admin layout/article/dashboard pages, permission-related feature fixtures, architecture/build-playbook docs and `.github/copilot-instructions.md`.
- Deleted: none. No dependencies or packages were added, removed or upgraded. Wayfinder helpers were regenerated with `php artisan wayfinder:generate --with-form`.
- Migration `2026_12_19_000002_add_staff_roles_and_permissions.php` was applied after explicit authorization; follow-up migration `2026_12_19_000003_split_admin_permissions.php` is not applied. No `.env` file was changed. Pest uses MySQL database `jananews_test` from `phpunit.xml`.
- No remaining 51A/51B/51C implementation work was deferred at that stage. The granular-permission follow-up and its pending migration are recorded below.

## Follow-up — Granular action permissions

- Replaced the original 21-entry module-level catalogue with 68 operation-level `AdminPermission` values. In particular, homepage section creation, editing, deletion and reordering are separate, as are homepage item add/edit/remove/reorder actions. Deleting a section or removing an item requires its own explicit permission.
- Split route middleware for module view/create/edit/delete/reorder and specialized actions. Shared lookups allow the specific screen permissions that depend on them; super-admin-only admin-account management remains separate.
- Exposed the new grouped permission names in English and Bangla, and gated CMS navigation and action controls. Advertising now uses separate create/edit/delete flags for its campaign, network, advertisement and placement forms.
- Added migration `2026_12_19_000003_split_admin_permissions.php` to translate existing `.manage` grants. The old `homepage.manage` grant does not imply homepage section deletion or item removal. This migration has not been applied to JANANEWS24.
- Added backend assertions that a homepage curator without destructive grants cannot delete a section or remove an item. Updated current architecture/playbook guidance; the earlier 21-value description above records the initial 51A implementation and is superseded by this follow-up.
- Files changed in this follow-up include `AdminPermission`, the permission-splitting migration, admin routes and permission middleware integration, the admin-account permission catalogue, shared authorization props, affected CMS controllers/pages/navigation/translations, permission tests, and current architecture/playbook guidance. Wayfinder generation completed; no generated-file diff was needed. No files were deleted.
- Decisions: keep article and role rules unchanged; preserve all frontend fallbacks and server-side authorization; retain the super-admin bypass; do not treat delete/remove as implied by create/edit/reorder.
- Deliberately left for deployment: migration `2026_12_19_000003_split_admin_permissions.php` has not been applied to JANANEWS24. It must be applied after backup for legacy `.manage` grants to become granular grants.
- Validation: `composer lint`, `composer types:check`, `php artisan test` (253 passed), TypeScript type check, frontend tests (60 passed), i18n parity and `build:ssr` passed. `npm run check` remains blocked only by formatting issues in eight pre-existing, untouched Markdown files: `docs/backend/chunk43-audit.md`, `docs/backend/chunk44-audit.md`, `docs/backend/posting-workflow-audit.md`, `docs/backend/progress.md`, `docs/backend/search-quality.md`, `docs/backend/staff-management-audit.md`, `docs/frontend/FRONTEND.md` and `docs/remove-2fa-audit.md`. Formatting/lint checks for `resources/js` passed.
