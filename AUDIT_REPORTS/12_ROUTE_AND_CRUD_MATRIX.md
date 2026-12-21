# Route and CRUD Matrix

**Basis:** source route declarations. This records route-level operations and
permission boundaries; it does not certify every UI affordance, policy,
validation rule, or workflow end-to-end.

## Staff/admin routes

All routes in `routes/admin.php` are inside staff-active, authenticated, and
verified-staff middleware.

| Area | Route-level operations observed | Access boundary |
|---|---|---|
| Dashboard/locale | Read dashboard; PATCH locale | Authenticated staff |
| Staff accounts | List, create, update, reset password, activate/deactivate, delete | `manage-admin-accounts` |
| Audit logs | List/detail | `audit_logs.view` |
| Site settings | Read/update | `settings.view` or `settings.edit` for read; `settings.edit` for update |
| Comments | List, single update, bulk update | `comments.view`/`comments.moderate`; mutations require moderate |
| Newsletter | List/export | `newsletter.view`/`newsletter.export` |
| Analytics | Read | `analytics.view` |
| Advertising | Campaign, network, advertisement, placement create/update/delete | Corresponding `advertising.*` grants |
| Taxonomy | Categories and tags list/create/update/delete; category ordering/tree; tag search | Per-resource category/tag grants |
| Contributors | List/create/update/delete and search | Contributor grants |
| Articles | List/show/create/edit, direct create/update, repost, publish-now, archive, corrections; category/tag/contributor search | Per-action `articles.*` grants |
| Galleries | List/create/update/delete, item add/edit/remove/reorder, publish/archive | Per-action `galleries.*` grants |
| External videos | List/create/update/delete and resolve | Per-action `videos.*` grants |
| Media | List, upload, update/delete, picker; chunk create/chunk/status/complete/delete | Per-action `media.*` grants plus relevant picker grants |
| Homepage | Read; section and item create/update/delete/reorder | `homepage.*` grants |
| Breaking news | List/create/update/delete/reorder | Breaking-news grants |
| Notice strips | List/create/update/toggle/delete/reorder | `notice_strips.*` grants |
| Notifications | List/summary/read/read-all | Authenticated staff |
| Own profile/password | Read/update profile; read/update password | Authenticated staff; password update throttled |
| UI kit | Local-only read/reorder demo | Authenticated staff plus `app()->isLocal()` guard |

## Public routes

Public routes cover homepage, latest, breaking, search and suggestions,
category/tag/location, contributor, article, gallery/video, RSS, sitemap,
robots, static policy/contact pages, newsletter, comments, bookmarks, and a
view beacon. Search, suggestions, comments, newsletter, contact, bookmarks,
and beacon routes have route-level throttles and/or origin verification.
Bookmark routes require a verified reader; comments use a dedicated throttle.

## Reader-account routes

`routes/reader.php` separates guest registration/login/password reset from
authenticated account, profile/password update, email verification, and
bookmark pages. Register/login/reset/verification actions are throttled where
declared.

## Gaps in this matrix

The report does not trace every controller to its Form Request, Policy,
Action, Inertia page, and test. Verify that every mutation has a matching
negative authorization test and that UI controls correspond to the grants
shown here. Route methods and permission labels are taken from source, not a
runtime `route:list`.
