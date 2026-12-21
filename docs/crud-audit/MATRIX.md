# Chunk 57 — CMS CRUD Verification Matrix

| Module       | Operation                                     | Status       | Finding IDs | Evidence                                                                                                  |
| ------------ | --------------------------------------------- | ------------ | ----------- | --------------------------------------------------------------------------------------------------------- |
| Articles     | Read / list, filters, pagination              | FAIL         | F-6         | Gated frontend source test found no explicit sort control; backend fixed order is public date descending. |
| Articles     | Create / post now and scheduled               | PASS         | —           | Existing `DirectPostingTest` route/action tests plus gated exact/past and public-date-boundary tests.     |
| Articles     | Update / live edit and live pivots            | PASS         | —           | Gated audit test proved live pivot clearing and slug-history behavior; existing DirectPostingTest.        |
| Articles     | Schedule / publish-now / scheduler            | PASS         | —           | Gated test proved due articles publish twice safely, repeat run publishes zero.                           |
| Articles     | Archive / repost                              | PASS         | —           | Existing DirectPostingTest covers repost and archive state behavior.                                      |
| Articles     | Delete                                        | FAIL         | F-2         | No route, controller action or DeleteArticle action exists.                                               |
| Articles     | Corrections create/list/public visibility     | NOT VERIFIED | —           | Append-only model test exists; no gated HTTP create/public visibility test was completed in 57B.          |
| Articles     | Frontend form/index/show/403/unsaved behavior | NOT VERIFIED | F-6 partial | Gated publication-section test passed; full browser interaction and 403/unsaved behavior remain manual.   |
| Categories   | Read / tree and list                          | PASS         | —           | Existing category management tests and category controller evidence.                                      |
| Categories   | Create                                        | PASS         | —           | Existing category create audit test.                                                                      |
| Categories   | Update / system-view kind and route key       | FAIL         | F-3         | Gated test proved kind and route_key mutation is accepted.                                                |
| Categories   | Delete                                        | FAIL         | F-4         | Gated test proved unused system-view category deletion is accepted.                                       |
| Categories   | Reorder                                       | PASS         | —           | Existing category reorder and cache invalidation test.                                                    |
| Tags         | Create/Update/Delete                          | FAIL         | F-5         | Create/update and live-pivot delete behavior pass; delete has no audit row.                               |
| Tags         | Search endpoint                               | PASS         | —           | Existing tag autocomplete limit test.                                                                     |
| Contributors | Create/Update/Read                            | PASS         | —           | Existing contributor management tests cover CRUD, slug, media and staff profile.                          |
| Contributors | Delete / published protection                 | PASS         | —           | Existing test refuses published-article contributors and soft-deletes unused profiles.                    |

| Media | Library list/filter/picker | PASS | — | Existing MediaLibraryTest covers paginated picker, type filter and permission-sensitive upload visibility. |
| Media | Single-request upload and metadata | PASS | — | Existing MediaLibraryTest covers MIME/type rejection, dedupe, WebP, MP4, metadata and audit. |
| Media | Delete protection / completed upload session | FAIL | F-7 | Gated test proved completed upload session media_id is not protected. |
| Media | Exhaustive format matrix | NOT VERIFIED | — | Existing tests cover PHP payload, PDF, mismatched type, corrupt/oversized image and MP4; BMP/AVIF/SVG/animated GIF/rotated EXIF not all exercised. |
| Media | WebP conversion and duplicate detection | PASS | — | Existing MediaLibraryTest covers WebP conversion, checksum dedupe and image validation. |
| Media | Variant job | FAIL | F-9 | Gated test proved a 1024 JPEG fallback is created despite WebP-only requirement. |
| Media | Chunked upload core / ownership / idempotency / prune | PASS | — | Existing ChunkedMediaUploadTest covers owner isolation, conflict, missing chunks, complete retry and pruning. |
| Media | Chunked parallel lost-update / adaptive frontend retry | NOT VERIFIED | — | Existing tests cover sequential chunks and frontend math; parallel lost-update and browser retry were not executed. |
| Media | Chunked CSRF 419 / 413 behavior | NOT VERIFIED | — | Static frontend refresh logic exists; live 419/413 browser reproduction was not executed. |
| Galleries | Create/edit/delete/status/items/reorder | PASS | — | Existing GalleryTest covers lifecycle, status, items, reorder and public visibility. |
| Galleries | Cross-gallery item IDOR | PASS | — | Gated test proved update/remove against another gallery returns 404. |
| External videos | URL parsing and restore | PASS | — | Existing and gated tests cover YouTube/Facebook parsing, deceptive hosts and restore. |
| External videos | Delete used by article | FAIL | F-8 | Gated test proved article-used video is soft-deleted. |
| Editor media | TipTap image/video/related references | NOT VERIFIED | — | Static schema/reference code exists; no full browser and public-render audit was completed in 57C. |
| Frontend media | Upload math, picker modes and raw-path exposure | PASS | — | Gated frontend test passed. |
| Frontend media | Drag/drop, leave-mid-upload, error boundary and broken-image behavior | NOT VERIFIED | — | No browser interaction or broken-image request run was completed. |

| Homepage | Sections create/reorder | PASS | — | Existing HomepageAndBreakingNewsAdminTest covers create and reorder. |
| Homepage | Section update/delete permission | NOT VERIFIED | — | Existing tests cover create/reorder and delete permission, but not a full update/delete lifecycle. |
| Homepage | Category used by a section | FAIL | F-10 | Gated test proved category deletion succeeds. |
| Homepage | Items add/remove/reorder/feature/windows | PASS | — | Existing HomepageAndBreakingNewsTest covers windows, featured placement and public rendering. |
| Homepage | Cache invalidation | FAIL | F-11, F-14 | `home:v2` remains stale after category deletion; existing test checks obsolete `home:v1`. |
| Homepage | Published-article search | PASS | — | Existing admin test covers published-only search and 12-item limit behavior. |
| Homepage | Empty homepage/public layouts | NOT VERIFIED | — | Static code exists; no complete empty-homepage and every-layout browser run was completed. |
| Breaking news | Create/update/delete/reorder | NOT VERIFIED | — | Existing tests cover create, reorder and archived disable/reactivate; delete and full update lifecycle are not covered. |
| Breaking news | Headline validation message | FAIL | F-12 | Gated test proved 120-character rule reports 500. |
| Breaking news | Public ticker/page/cache | PASS | — | Existing HomepageAndBreakingNewsTest covers public ticker and 30-second cache. |
| Notice strips | Create/update/toggle/delete/reorder/schema | PASS | — | Existing NoticeStripTest covers lifecycle, schema, audit and cache invalidation. |
| Notice strips | Exact start/end boundaries and zero-live state | PASS | — | Existing test covers live filtering and frontend test covers zero items. |
| Notice strips | Status precedence for inactive past-end notices | NOT VERIFIED | — | Status precedence is ambiguous; no explicit expected behavior was proven. |
| Site settings | Every tab optional-empty save/audit | PASS | — | Existing SiteSettingsAndAuditTest covers empty saves, audit and public home. |
| Site settings | `display.numerals` | FAIL | F-13 | Editable setting is absent from public site props and never consumed. |
| Site settings | `display.day_periods` read-only key | NOT VERIFIED | — | Read by BanglaFormatter and seeded, but absent from typed editable settings; intent unclear. |
| Site settings | Login background resolver and preview | PASS | — | Existing LoginBackgroundSettingsTest and frontend login-background tests cover fallback, keys and preview math. |
| Site settings | Permissions and backup | PASS | — | Existing settings tests cover view/edit permissions and super-admin backup route. |
| Frontend presentation | Dhaka-to-UTC datetime conversion | PASS | — | Gated frontend test passed exact conversion in both directions. |
| Frontend presentation | Settings dirty/preview/focal UI | PASS | — | Existing login-background-settings and unsaved-changes tests cover the relevant UI behavior. |

| Comments | Public submit and validation | FAIL | F-15 | Gated test proved 1500-character rule reports a 5000-character message. |
| Comments | Moderation list/single/bulk | PASS | — | Existing CommentWorkflowTest covers filters, single/bulk moderation, audit and moderator identity. |
| Comments | Moderator notifications | FAIL | F-16 | Gated test proved unprivileged active staff receive comment moderation notifications. |
| Comments | Public approved-only visibility | PASS | — | Existing CommentWorkflowTest covers pending exclusion and approved reply depth. |
| Newsletter | Subscribe/confirm/unsubscribe tokens | FAIL | F-17, F-18 | Gated tests proved old confirmation tokens never expire and unsubscribe tokens are reusable. |
| Newsletter | Admin list/filter/export | PASS | — | Existing NewsletterTest covers status filtering, CSV BOM and formula injection protection. |
| Advertising | CRUD, types, resolver and HTML sandbox | PASS | — | Existing AdvertisingTest and frontend ad-slot test cover validation, resolver and sandbox. |
| Advertising | Delete campaign/network cascade | PASS | — | Gated test proved in-use campaign/network references become null and placements remain. |
| Analytics | Beacon, aggregate, prune and report | PASS | — | Existing AnalyticsTest covers origin, bot, dedupe, idempotent aggregation and report data. |
| Dashboard | Permission-aware widget counts | PASS | — | Existing DashboardNotificationTest covers widget permission and database count comparisons. |
| Notifications | List/summary/read/read-all/unknown types | PASS | — | Existing notification tests cover ownership, translation, summary, URL safety and read behavior. |
| Audit logs | Read/detail/append-only | PASS | — | Existing AuditLoggerTest and audit page tests cover append-only and old/new JSON rendering. |
| Reader-side forms | Registration/login/profile/bookmarks/contact/comment | PASS | — | Existing reader, comment and contact tests cover guard separation, verification and bookmark uniqueness. |
| Frontend engagement | Static source checks for comment, notification, newsletter and ad behavior | PASS | — | Gated frontend audit test passed. |
| Frontend engagement | Full browser interaction and 419/500/offline handling | NOT VERIFIED | — | No browser interaction run was completed for the full engagement UI. |
| Comments | Bulk mixed IDs / huge selections | NOT VERIFIED | — | Existing bulk tests cover valid sets, but mixed/nonexistent and huge selections were not executed. |
| Analytics | Large-data query-count and EXPLAIN | NOT VERIFIED | — | No 500+ row query-log or EXPLAIN run was completed. |
| Audit logs | Mutation coverage cross-check for every 57B-57D operation | NOT VERIFIED | — | No complete cross-module audit-row matrix was produced in 57E. |

| Admin accounts | List/create/update/delete/reset/activate/deactivate | PASS | — | Existing AdminAccountManagementTest covers CRUD, reset, audits and last-super-admin protection. |
| Admin accounts | Super-admin escalation and permission grants | PASS | — | Existing permission core and account management tests cover role restrictions and dependency grants. |
| Own profile/password | Update and mass-assignment protection | PASS | — | Existing profile tests and gated own-profile test prove role/permissions are ignored. |
| Staff login/sessions | Email/phone login, inactive, logout, locale and first Inertia response | PASS | — | Existing AuthenticationTest, AdminInertiaLoginTest and AdminLocaleTest cover these behaviors. |
| Staff sessions | Deactivation removes database sessions | FAIL | F-19 | Gated test proved session rows remain after setActive(false). |
| Permission sweep | Every admin route across guest/reader/inactive/no-permission/exact/super-admin | PASS | — | Gated route sweep completed all current admin routes with no 500 and expected auth/403 behavior. |
| Permission dependencies | Each permission implies its prerequisites | PASS | — | Gated test checked every AdminPermission case and transitive dependency set. |
| Frontend access UX | Permission resolver, sidebar shell, auth props and error fallback | PASS | — | Existing frontend tests and gated identity-access test passed. |
| Nested-route IDOR | Gallery items, homepage items, placements, comments and chunk sessions | PASS | — | Existing/gated tests cover cross-gallery and other-user chunk sessions; direct nested route shapes are not used elsewhere. |
| Password policy | UI rules vs server rules | NOT VERIFIED | — | Production-only PasswordPolicy behavior was not executed in the test environment. |

| I18N | English/Bangla key parity and used/missing keys | PASS | — | 1235 keys exist in both files; 0 used keys are missing. |
| I18N | Custom Form Request validation messages | FAIL | F-20 | Gated static test found 18 Form Request files with hard-coded Bengali validation text. |
| Frontend health | Normal check/types/test/i18n/build | PASS | — | npm check, types, test, i18n and build:ssr passed. |
| Backend health | Composer lint/types | PASS | — | composer lint and composer types:check passed. |
| Backend health | Full gated Audit suite | FAIL | F-3-F-19 | 44 gated tests: 31 passed and 13 failed; failures correspond to the recorded 57B-57F findings. |
| Performance | 501-row admin/public list query counts and EXPLAIN | PASS | — | Gated 57G test completed admin article index and public latest with 501 rows and bounded query counts. |
| Data consistency | Removed columns, seed idempotency and schema references | PASS | — | Gated static/schema tests passed; no removed columns were referenced and SiteSettingSeeder was idempotent. |
| Scheduled tasks/jobs | Registry and queue-job registration | PASS | — | Gated static test found all scheduled commands and three queued job classes. |
| Route/page correspondence | Inertia components and frontend page files | PASS | — | 56 rendered component names correspond to page files; dynamic and test-only pages are accounted for. |
| Source health | any, ts-ignore, console.log, debug and hard-coded English | PASS | — | Static grep found no TypeScript any/ts-ignore/console.log/debug markers in the inspected source. |
| Report | 57G final report and manual script | PASS | — | REPORT.md contains scope, matrix, findings, verified working and rerun commands. |

## 57G counts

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

## 57F counts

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

## 57E counts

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

## 57C counts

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

## 57D counts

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

## 57B counts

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
