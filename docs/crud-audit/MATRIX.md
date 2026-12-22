# CRUD Audit Verification Matrix — final 58G reconciliation

The rows below reflect the final 58G review. The later 57G count and narrative sections preserve the original audit baseline; they are historical, not the current status.

Current remaining coverage: NV-2 is partial; NV-3 and NV-7 are not verified. All other listed checks pass or are verified OK.

| Module       | Operation                                     | Status  | Finding IDs | Evidence                                                                                                                                                                   |
| ------------ | --------------------------------------------- | ------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Articles     | Read / list, filters, pagination              | PASS    | F-6         | `ArticleDeleteAndSortTest` and `ArticlesIndex` SSR coverage verify whitelisted sorting, stable pagination and accessible sortable headers.                                 |
| Articles     | Create / post now and scheduled               | PASS    | —           | Existing `DirectPostingTest` route/action tests plus gated exact/past and public-date-boundary tests.                                                                      |
| Articles     | Update / live edit and live pivots            | PASS    | —           | Gated audit test proved live pivot clearing and slug-history behavior; existing DirectPostingTest.                                                                         |
| Articles     | Schedule / publish-now / scheduler            | PASS    | —           | Gated test proved due articles publish twice safely, repeat run publishes zero.                                                                                            |
| Articles     | Archive / repost                              | PASS    | —           | Existing DirectPostingTest covers repost and archive state behavior.                                                                                                       |
| Articles     | Delete                                        | PASS    | F-2         | `ArticleDeleteAndSortTest` covers archived-only soft delete, permission, audit, restore, cache and public exclusion.                                                       |
| Articles     | Corrections create/list/public visibility     | PASS    | NV-1        | `CorrectionFeatureTest` covers HTTP validation, append-only audit, public visibility, date, feeds and JSON-LD.                                                             |
| Articles     | Frontend form/index/show/403/unsaved behavior | PARTIAL | F-6, NV-2   | E2E covers shell/403, edit warning and clearing after save, invalid public date, sorting, delete/restore and public 404; scheduling/repost interactions remain incomplete. |
| Categories   | Read / tree and list                          | PASS    | —           | Existing category management tests and category controller evidence.                                                                                                       |
| Categories   | Create                                        | PASS    | —           | Existing category create audit test.                                                                                                                                       |
| Categories   | Update / system-view kind and route key       | PASS    | F-3         | `CategoryIntegrityTest` verifies immutable system-view identity and allowed metadata edits.                                                                                |
| Categories   | Delete                                        | PASS    | F-4         | `CategoryIntegrityTest` verifies system-view protection and repair behavior.                                                                                               |
| Categories   | Reorder                                       | PASS    | —           | Existing category reorder and cache invalidation test.                                                                                                                     |
| Tags         | Create/Update/Delete                          | PASS    | F-5         | `TagAuditTest` verifies create/update/delete audits and pivot behavior.                                                                                                    |
| Tags         | Search endpoint                               | PASS    | —           | Existing tag autocomplete limit test.                                                                                                                                      |
| Contributors | Create/Update/Read                            | PASS    | —           | Existing contributor management tests cover CRUD, slug, media and staff profile.                                                                                           |
| Contributors | Delete / published protection                 | PASS    | —           | Existing test refuses published-article contributors and soft-deletes unused profiles.                                                                                     |

| Media | Library list/filter/picker | PASS | — | Existing MediaLibraryTest covers paginated picker, type filter and permission-sensitive upload visibility. |
| Media | Single-request upload and metadata | PASS | — | Existing MediaLibraryTest covers MIME/type rejection, dedupe, WebP, MP4, metadata and audit. |
| Media | Delete protection / completed upload session | PASS | F-7 | `MediaLibraryTest` verifies completed upload sessions are detached and audited safely. |
| Media | Exhaustive format matrix | NOT VERIFIED | NV-3 | BMP and conditional AVIF/SVG/text checks exist; animated GIF, EXIF rotation and PNG-alpha coverage remain open. |
| Media | WebP conversion and duplicate detection | PASS | — | Existing MediaLibraryTest covers WebP conversion, checksum dedupe and image validation. |
| Media | Variant job | PASS | F-9 | `MediaLibraryTest` verifies WebP-only variants and legacy JPEG cleanup behavior. |
| Media | Chunked upload core / ownership / idempotency / prune | PASS | — | `ChunkedMediaUploadTest` covers owner isolation, conflict, missing chunks, retries and pruning. |
| Media | Chunked parallel lost-update / adaptive frontend retry | PASS | NV-4 | `ChunkedMediaUploadTest` runs concurrent PHP processes; frontend tests cover 413 backoff/resume math. |
| Media | Chunked CSRF 419 / 413 behavior | PASS | NV-5 | `chunked-upload.test.ts` verifies CSRF refresh/retry and chunk-size reduction. |
| Galleries | Create/edit/delete/status/items/reorder | PASS | — | Existing GalleryTest covers lifecycle, status, items, reorder and public visibility. |
| Galleries | Cross-gallery item IDOR | PASS | — | Gated test proved update/remove against another gallery returns 404. |
| External videos | URL parsing and restore | PASS | — | Existing and gated tests cover YouTube/Facebook parsing, deceptive hosts and restore. |
| External videos | Delete used by article | PASS | F-8 | `MediaLibraryTest` prevents deletion when a non-deleted article uses the video. |
| Editor media | TipTap image/video/related references | PASS | NV-6 | `DirectPostingTest` and article-body tests verify persisted pivots and public rendering. |
| Frontend media | Upload math, picker modes and raw-path exposure | PASS | — | Existing frontend media tests and Playwright upload checks pass. |
| Frontend media | Drag/drop, leave-mid-upload, error boundary and broken-image behavior | NOT VERIFIED | NV-7 | Drag/drop, beforeunload, boundary and picker interaction browser checks remain open. |

| Homepage | Sections create/reorder | PASS | — | Existing HomepageAndBreakingNewsAdminTest covers create and reorder. |
| Homepage | Section update/delete permission | PASS | NV-8 | `HomepageAndBreakingNewsAdminTest` covers editable fields, source/category constraints, delete cascade, audit, cache and permission. |
| Homepage | Category used by a section | PASS | F-10 | `CategoryIntegrityTest` prevents breaking category-backed sections and checks fallback diagnostics. |
| Homepage | Items add/remove/reorder/feature/windows | PASS | — | Existing HomepageAndBreakingNewsTest covers windows, featured placement and public rendering. |
| Homepage | Cache invalidation | PASS | F-11, F-14 | `CategoryIntegrityTest` and `HomepageAndBreakingNewsAdminTest` use the shared cache keys and verify invalidation. |
| Homepage | Published-article search | PASS | — | Existing admin test covers published-only search and 12-item limit behavior. |
| Homepage | Empty homepage/public layouts | PASS | NV-9 | `HomepageAndBreakingNewsTest` and `homepage-sections.test.tsx` cover empty/max/overflow/windows/state/media/title cases and all layouts. |
| Breaking news | Create/update/delete/reorder | PASS | NV-10 | `HomepageAndBreakingNewsAdminTest` covers switching, windows, duplicates, archive/delete, reorder, audit, cache and permission. |
| Breaking news | Headline validation message | PASS | F-12 | `I18nValidationTest` checks the message limit derives from `HEADLINE_MAX`. |
| Breaking news | Public ticker/page/cache | PASS | — | Existing HomepageAndBreakingNewsTest covers public ticker and 30-second cache. |
| Notice strips | Create/update/toggle/delete/reorder/schema | PASS | — | Existing NoticeStripTest covers lifecycle, schema, audit and cache invalidation. |
| Notice strips | Exact start/end boundaries and zero-live state | PASS | — | Existing test covers live filtering and frontend test covers zero items. |
| Notice strips | Status precedence for inactive past-end notices | PASS | NV-11 | `NoticeStripTest` covers status precedence, exact boundaries, null dates and live-only scope. |
| Site settings | Every tab optional-empty save/audit | PASS | — | Existing SiteSettingsAndAuditTest covers empty saves, audit and public home. |
| Site settings | `display.numerals` | PASS | F-13 | Cached public setting, formatter hook, shared fixture and `I18nValidationTest` cover digit selection/cache invalidation. |
| Site settings | `display.day_periods` read-only key | PASS | NV-12 | Code-configured in `config/jananews.php`; migration removes the stored setting and no code reads it. |
| Site settings | Login background resolver and preview | PASS | — | Existing LoginBackgroundSettingsTest and frontend login-background tests cover fallback, keys and preview math. |
| Site settings | Permissions and backup | PASS | — | Existing settings tests cover view/edit permissions and super-admin backup route. |
| Frontend presentation | Dhaka-to-UTC datetime conversion | PASS | — | Gated frontend test passed exact conversion in both directions. |
| Frontend presentation | Settings dirty/preview/focal UI | PASS | — | Existing login-background-settings and unsaved-changes tests cover the relevant UI behavior. |

| Comments | Public submit and validation | PASS | F-15 | `I18nValidationTest` checks translated messages use the `BODY_MAX` rule constant. |
| Comments | Moderation list/single/bulk | PASS | — | Existing CommentWorkflowTest covers filters, single/bulk moderation, audit and moderator identity. |
| Comments | Moderator notifications | PASS | F-16 | `NotificationRecipientTest` covers permission-scoped, active/non-deleted recipients and super admins. |
| Comments | Public approved-only visibility | PASS | — | Existing CommentWorkflowTest covers pending exclusion and approved reply depth. |
| Newsletter | Subscribe/confirm/unsubscribe tokens | PASS | F-17, F-18 | `NewsletterTokenTest` covers expiry, used/tampered tokens, GET confirmation, idempotent POST and rotation. |
| Newsletter | Admin list/filter/export | PASS | — | Existing NewsletterTest covers status filtering, CSV BOM and formula injection protection. |
| Advertising | CRUD, types, resolver and HTML sandbox | PASS | — | Existing AdvertisingTest and frontend ad-slot test cover validation, resolver and sandbox. |
| Advertising | Delete campaign/network cascade | PASS | — | Gated test proved in-use campaign/network references become null and placements remain. |
| Analytics | Beacon, aggregate, prune and report | PASS | — | Existing AnalyticsTest covers origin, bot, dedupe, idempotent aggregation and report data. |
| Dashboard | Permission-aware widget counts | PASS | — | Existing DashboardNotificationTest covers widget permission and database count comparisons. |
| Notifications | List/summary/read/read-all/unknown types | PASS | — | Existing notification tests cover ownership, translation, summary, URL safety and read behavior. |
| Audit logs | Read/detail/append-only | PASS | — | Existing AuditLoggerTest and audit page tests cover append-only and old/new JSON rendering. |
| Reader-side forms | Registration/login/profile/bookmarks/contact/comment | PASS | — | Existing reader, comment and contact tests cover guard separation, verification and bookmark uniqueness. |
| Frontend engagement | Static source checks for comment, notification, newsletter and ad behavior | PASS | — | Gated frontend audit test passed. |
| Frontend engagement | Full browser interaction and 419/500/offline handling | PASS | NV-13 | Playwright covers guest comment/newsletter flows, offline/500 recovery, media 419/413 recovery and persistent page rendering. |
| Comments | Bulk mixed IDs / huge selections | PASS | NV-14 | `CommentWorkflowTest` and Playwright cover all-or-nothing failures, duplicates, cap messaging and selection UI. |
| Analytics | Large-data query-count and EXPLAIN | PASS | NV-15 | `AnalyticsScaleTest` inserts 50,000 rows and verifies query counts and EXPLAIN index use. |
| Audit logs | Mutation coverage cross-check for every 57B-57D operation | PASS | NV-16 | `AuditCoverageTest` maps mutating admin routes to `config/audit.php`; `AUDIT_COVERAGE.md` records evidence. |

| Admin accounts | List/create/update/delete/reset/activate/deactivate | PASS | — | Existing AdminAccountManagementTest covers CRUD, reset, audits and last-super-admin protection. |
| Admin accounts | Super-admin escalation and permission grants | PASS | — | Existing permission core and account management tests cover role restrictions and dependency grants. |
| Own profile/password | Update and mass-assignment protection | PASS | — | Existing profile tests and gated own-profile test prove role/permissions are ignored. |
| Staff login/sessions | Email/phone login, inactive, logout, locale and first Inertia response | PASS | — | Existing AuthenticationTest, AdminInertiaLoginTest and AdminLocaleTest cover these behaviors. |
| Staff sessions | Deactivation removes database sessions | PASS | F-19 | `StaffSessionRevokerTest` covers deactivation/deletion/reset, unrelated session preservation and database sessions. |
| Permission sweep | Every admin route across guest/reader/inactive/no-permission/exact/super-admin | PASS | — | Gated route sweep completed all current admin routes with no 500 and expected auth/403 behavior. |
| Permission dependencies | Each permission implies its prerequisites | PASS | — | Gated test checked every AdminPermission case and transitive dependency set. |
| Frontend access UX | Permission resolver, sidebar shell, auth props and error fallback | PASS | — | Existing frontend tests and gated identity-access test passed. |
| Nested-route IDOR | Gallery items, homepage items, placements, comments and chunk sessions | PASS | — | Existing/gated tests cover cross-gallery and other-user chunk sessions; direct nested route shapes are not used elsewhere. |
| Password policy | UI rules vs server rules | PASS | NV-17 | `PasswordPolicyTest` compares the UI description with server rules and tests breach API failure handling. |

| I18N | English/Bangla key parity and used/missing keys | PASS | — | 1235 keys exist in both files; 0 used keys are missing. |
| I18N | Custom Form Request validation messages | PASS | F-20 | `I18nValidationTest` covers request inventory, bilingual key parity, no inline Bengali, limit placeholders and locale behavior. |
| Frontend health | Normal check/types/test/i18n/build | PASS | — | npm check, types, test, i18n and build:ssr passed. |
| Backend health | Composer lint/types | PASS | — | composer lint and composer types:check passed. |
| Backend health | Full gated Audit suite | PASS | — | Deterministic regressions moved to `tests/Feature`; only 3 slow/performance gate tests remain and pass. |
| Performance | 501-row admin/public list query counts and EXPLAIN | PASS | — | Gated 57G test completed admin article index and public latest with 501 rows and bounded query counts. |
| Data consistency | Removed columns, seed idempotency and schema references | PASS | — | Gated static/schema tests passed; no removed columns were referenced and SiteSettingSeeder was idempotent. |
| Scheduled tasks/jobs | Registry and queue-job registration | PASS | — | Gated static test found all scheduled commands and three queued job classes. |
| Route/page correspondence | Inertia components and frontend page files | PASS | — | 56 rendered component names correspond to page files; dynamic and test-only pages are accounted for. |
| Source health | any, ts-ignore, console.log, debug and hard-coded English | PASS | — | Static grep found no TypeScript any/ts-ignore/console.log/debug markers in the inspected source. |
| Report | Final report and owner operation sequence | PASS | F-1 | `FIX_STATUS.md` and `REPORT.md` record current evidence, open items, no commit, and ordered owner commands. |

## Historical 57G baseline counts

- PASS: 9
- FAIL: 2
- NOT VERIFIED: 0

## 57G verified working

- English and Bangla translation key parity is complete; no used key is missing.
- Normal frontend and backend checks, SSR build and audit gate tooling work.
- 501-row admin article and public latest list requests stay within bounded query counts.
- Removed article/2FA columns are not referenced in current PHP/TS source.
- SiteSettingSeeder is idempotent.
- Scheduled commands and queued job classes are registered.
- Inertia component names correspond to frontend page files.

## Historical 57F baseline counts

- PASS: 8
- FAIL: 1
- NOT VERIFIED: 1

## 57F verified working

- Every current admin route is guarded by permission, super-admin gate, Pulse gate or an explicit allow-list.
- Guest, reader, inactive staff, no-permission, neighbour-permission, exact-permission and super-admin route states were swept without 5xx responses.
- Permission dependencies auto-add all required prerequisites.
- Admin account CRUD, last-super-admin protection, audit rows and permission updates are covered.
- Own profile/password updates ignore role and permission mass-assignment fields.
- Email/phone staff login, inactive/soft-deleted rejection, logout, locale persistence and first Inertia auth props are covered.
- Frontend permission resolver, admin shell, sidebar and error fallback behavior are covered.

## Historical 57E baseline counts

- PASS: 11
- FAIL: 3
- NOT VERIFIED: 4

## 57E verified working

- Guest and verified-reader comments are pending, approved-only public comments render, and reply depth restrictions work.
- Comment moderation, bulk updates, moderator identity and audit rows work.
- Newsletter subscribe, confirmation, resubscribe, admin filtering and formula-safe CSV export work.
- Advertising campaigns/networks/ads/placements, type validation, resolver windows and HTML iframe sandbox work.
- Analytics origin, bot, dedupe, idempotent aggregate/prune and report data work.
- Dashboard permission-aware widgets and notification ownership/read behavior work.
- Audit-log append-only behavior and old/new JSON rendering work.
- Reader guard separation, registration, verification, profile, password and bookmark behavior work.

## Historical 57C baseline counts

- PASS: 8
- FAIL: 3
- NOT VERIFIED: 5

## 57C verified working

- Single-request media upload rejects PHP payloads, PDFs, mismatched types, corrupt images and empty files.
- Image uploads become WebP and deduplicate by checksum.
- Media metadata update writes audit rows.
- Media picker pagination, type filtering and permission-sensitive upload visibility work.
- Chunked upload owner isolation, conflict retries, missing chunks, idempotent completion and pruning work.
- Gallery lifecycle, publish/archive, item reorder, public visibility and cross-gallery IDOR behavior work.
- YouTube/Facebook URL parsing rejects deceptive hosts and deleted videos restore on re-resolution.
- Frontend upload math, MIME/size validation, adaptive chunk sizing and picker-mode source checks work.

## Historical 57D baseline counts

- PASS: 11
- FAIL: 4
- NOT VERIFIED: 5

## 57D verified working

- Homepage section create/reorder and published-only item selection are covered.
- Homepage item windows, featured placement, public layout rendering and duplicate exclusion are covered.
- Breaking-news published-only selection, active/archive behavior, public ticker and cache age are covered.
- Notice-strip schema, lifecycle, toggle, reorder, exact live filtering, cache and frontend marquee behavior are covered.
- Site settings optional-empty saves, JSON-null clearing, audit, public rendering and permission checks are covered.
- Login-background fallback, guest prop keys, focal math and preview scaling are covered.
- Dhaka-local datetime conversion to UTC and back is covered.

## Historical 57B baseline counts

- PASS: 10
- FAIL: 5
- NOT VERIFIED: 2

## 57B verified working

- Direct article post and edit use the live `articles` model and live pivots without revision tables.
- Scheduled, published and archived direct state transitions are covered by existing Pest tests.
- Due scheduled articles publish once and repeated scheduler execution publishes no duplicates.
- Article slug changes create append-only slug history and public old-slug requests return 301.
- Clearing secondary categories, tags and authors replaces live pivots without stale rows.
- Category create/delete, descendant protection and reorder behavior are covered.
- Tag create/update, search limits and live-pivot cascade deletion are covered.
- Contributor create/update, active/inactive search, duplicate slug and published-article delete protection are covered.
