# Staff-management removal audit

Historical note: the 2FA items below were removed in Chunk 50.

This audit records the source state before removing the staff-management screens and routes for Chunk 42B. `docs/` is git-ignored and this document is intended to remain local-only.

## Findings and decisions

| Area | Current surface | Decision | Scope and reason |
| --- | --- | --- | --- |
| Staff directory and account CRUD | `routes/admin.php` `users.*` group; `UserController`; `StoreUserRequest`, `UpdateUserRequest`, and `UserIndexRequest`; `resources/js/pages/admin/users/{index,create,edit}.tsx`; generated `resources/js/routes/admin/users` helpers | Remove | These provide staff listing, creation, editing, and staff-status administration. Staff accounts will no longer be managed through CMS routes or pages. The optional contributor-creation shortcut in staff creation is removed with that form; contributor profiles remain manageable through the Contributors module. |
| Staff activation controls | `UserStatusController`; `ChangeUserStatus`; activate/deactivate routes and staff-management UI | Remove | These exist solely to operate the removed staff directory. Keep the `users.is_active` field and authentication middleware behavior; no schema or authentication change is part of this removal. |
| Admin navigation | Staff-management sidebar link and its route/icon imports in `resources/js/layouts/admin-layout.tsx`; `nav.users` translations | Remove | No staff-management entry should remain in the CMS sidebar. Keep the user menu and own-profile/settings links. |
| Staff-management translations | `users.*` keys in `resources/js/i18n/en.ts` and `resources/js/i18n/bn.ts` | Remove | These keys are only used by the staff directory/create/edit pages. Keep shared `common.staff`, which labels the newsroom shell rather than account management. |
| Staff-management tests | `tests/Feature/Domains/Identity/UserManagementTest.php` | Replace | Its CRUD and activation expectations target removed routes. Replace with focused assertions that the retired endpoints are unavailable and retained administrator pages still work. |
| Generated route helpers | Wayfinder helpers generated for `admin.users.*` | Regenerate | Remove stale helpers using the project’s Wayfinder generator after deleting the routes; do not hand-edit generated output. |
| Staff identity and authentication | `Identity\Models\User`, user factory/schema, Fortify configuration/provider/actions, login/reset/verification/2FA routes, `EnsureStaffIsActive`, `EnsureStaffEmailIsVerified`, and login timestamp listener | Keep | These are required for the single administrator’s authentication and own account; they are not staff-management UI. |
| Own profile, security, and appearance | `/admin/settings/profile`, `/admin/settings/security`, `/admin/settings/appearance` and their existing controllers/pages | Keep | The administrator must retain profile, password, two-factor, and appearance settings. |
| Reader accounts | Reader model, reader guard, `/account` routes, and reader management features | Keep | Readers are separate from staff identity and are outside this scope. |
| Contributors and bylines | Contributors module, contributor routes/pages, `Contributor.user_id`, linked contributor profiles, and all contributor types (including `staff_reporter`) | Keep | Contributors are editorial byline/profile identities, not staff-management records. Do not remove contributor types, links, or public profiles. |
| Audit history | Audit-log module/viewer and existing audit records | Keep | Retain historical records, including any older `user.*` actions. Removing staff CRUD does not require deleting audit history or making the audit viewer staff-management UI. |
| Article authorship and analytics | `articles.author_id`, `User.articles()`, and article analytics that report the staff creator | Keep | These describe who created newsroom content and remain distinct from the optional public contributor byline. |
| Roles and permissions | No staff role/permission management routes or pages were found in the audited routes, backend, or frontend. | No change | Do not reintroduce RBAC or remove unrelated contributor types as part of this cleanup. |
| First-administrator Artisan command | No first-admin command was found under `app/Console`, `routes/console.php`, the application source search, or the registered Artisan command list. | Preserve if present outside the audited application; do not remove or alter any command | The requested command is not present in the current repository snapshot, so this cleanup will not invent a replacement or claim to preserve an absent command. |

## Constraints

- No migrations or database changes are required or permitted for this chunk.
- Preserve the administrator’s access to all existing CMS modules; remove only staff-account management surfaces.
- Preserve current identity records, `is_active` enforcement, session behavior, Fortify features, and all audit history.
- After removal, regenerate Wayfinder helpers and verify that staff-management URLs are unavailable while authentication, profile/security settings, contributors, readers, audit logs, and article authoring remain available.
