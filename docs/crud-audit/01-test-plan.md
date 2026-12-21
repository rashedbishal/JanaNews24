# 57A — Permission, State and Test-Plan Summary

## Permission catalogue

Source: `AdminPermission` enum and `requires()` implementation.

| Permission                  | Module          | Requires                                                     |
| --------------------------- | --------------- | ------------------------------------------------------------ |
| `articles.view`             | `articles`      | See transitive dependencies in `AdminPermission::requires()` |
| `articles.create`           | `articles`      | See transitive dependencies in `AdminPermission::requires()` |
| `articles.edit`             | `articles`      | See transitive dependencies in `AdminPermission::requires()` |
| `articles.archive`          | `articles`      | See transitive dependencies in `AdminPermission::requires()` |
| `articles.correct`          | `articles`      | See transitive dependencies in `AdminPermission::requires()` |
| `categories.view`           | `categories`    | See transitive dependencies in `AdminPermission::requires()` |
| `categories.create`         | `categories`    | See transitive dependencies in `AdminPermission::requires()` |
| `categories.edit`           | `categories`    | See transitive dependencies in `AdminPermission::requires()` |
| `categories.delete`         | `categories`    | See transitive dependencies in `AdminPermission::requires()` |
| `categories.reorder`        | `categories`    | See transitive dependencies in `AdminPermission::requires()` |
| `tags.view`                 | `tags`          | See transitive dependencies in `AdminPermission::requires()` |
| `tags.create`               | `tags`          | See transitive dependencies in `AdminPermission::requires()` |
| `tags.edit`                 | `tags`          | See transitive dependencies in `AdminPermission::requires()` |
| `tags.delete`               | `tags`          | See transitive dependencies in `AdminPermission::requires()` |
| `contributors.view`         | `contributors`  | See transitive dependencies in `AdminPermission::requires()` |
| `contributors.create`       | `contributors`  | See transitive dependencies in `AdminPermission::requires()` |
| `contributors.edit`         | `contributors`  | See transitive dependencies in `AdminPermission::requires()` |
| `contributors.delete`       | `contributors`  | See transitive dependencies in `AdminPermission::requires()` |
| `media.view`                | `media`         | See transitive dependencies in `AdminPermission::requires()` |
| `media.upload`              | `media`         | See transitive dependencies in `AdminPermission::requires()` |
| `media.edit`                | `media`         | See transitive dependencies in `AdminPermission::requires()` |
| `media.delete`              | `media`         | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.view`            | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.create`          | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.edit`            | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.delete`          | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.publish`         | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.archive`         | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.items.add`       | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.items.edit`      | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.items.remove`    | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `galleries.items.reorder`   | `galleries`     | See transitive dependencies in `AdminPermission::requires()` |
| `videos.view`               | `videos`        | See transitive dependencies in `AdminPermission::requires()` |
| `videos.create`             | `videos`        | See transitive dependencies in `AdminPermission::requires()` |
| `videos.edit`               | `videos`        | See transitive dependencies in `AdminPermission::requires()` |
| `videos.delete`             | `videos`        | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.view`             | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.sections.create`  | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.sections.edit`    | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.sections.delete`  | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.sections.reorder` | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.items.add`        | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.items.edit`       | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.items.remove`     | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `homepage.items.reorder`    | `homepage`      | See transitive dependencies in `AdminPermission::requires()` |
| `breaking_news.view`        | `breaking_news` | See transitive dependencies in `AdminPermission::requires()` |
| `breaking_news.create`      | `breaking_news` | See transitive dependencies in `AdminPermission::requires()` |
| `breaking_news.edit`        | `breaking_news` | See transitive dependencies in `AdminPermission::requires()` |
| `breaking_news.delete`      | `breaking_news` | See transitive dependencies in `AdminPermission::requires()` |
| `breaking_news.reorder`     | `breaking_news` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.view`        | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.create`      | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.edit`        | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.delete`      | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.toggle`      | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `notice_strips.reorder`     | `notice_strips` | See transitive dependencies in `AdminPermission::requires()` |
| `comments.view`             | `comments`      | See transitive dependencies in `AdminPermission::requires()` |
| `comments.moderate`         | `comments`      | See transitive dependencies in `AdminPermission::requires()` |
| `advertising.view`          | `advertising`   | See transitive dependencies in `AdminPermission::requires()` |
| `advertising.create`        | `advertising`   | See transitive dependencies in `AdminPermission::requires()` |
| `advertising.edit`          | `advertising`   | See transitive dependencies in `AdminPermission::requires()` |
| `advertising.delete`        | `advertising`   | See transitive dependencies in `AdminPermission::requires()` |
| `newsletter.view`           | `newsletter`    | See transitive dependencies in `AdminPermission::requires()` |
| `newsletter.export`         | `newsletter`    | See transitive dependencies in `AdminPermission::requires()` |
| `analytics.view`            | `analytics`     | See transitive dependencies in `AdminPermission::requires()` |
| `audit_logs.view`           | `audit_logs`    | See transitive dependencies in `AdminPermission::requires()` |
| `settings.view`             | `settings`      | See transitive dependencies in `AdminPermission::requires()` |
| `settings.edit`             | `settings`      | See transitive dependencies in `AdminPermission::requires()` |

## Permission dependencies

- Articles create/edit/archive/correct require `articles.view`.
- Taxonomy create/edit/delete/reorder require the matching view permission.
- Contributors create/edit/delete require `contributors.view`.
- Media edit/delete require `media.view` and `media.upload`.
- Gallery mutations require `galleries.view`; video mutations require `videos.view`.
- Homepage mutations require `homepage.view`.
- Breaking news mutations require `breaking_news.view`.
- Notice-strip mutations require `notice_strips.view`.
- Comment moderate requires `comments.view`.
- Advertising create/edit/delete require `advertising.view`.
- Newsletter export requires `newsletter.view`.
- Settings edit requires `settings.view`.
- Super admins bypass explicit permission checks.

## State enums

| Area          | Enum values                                          |
| ------------- | ---------------------------------------------------- |
| Articles      | `scheduled`, `published`, `archived`                 |
| Galleries     | `draft`, `published`, `archived`                     |
| Comments      | `pending`, `approved`, `rejected`, `spam`, `hidden`  |
| Notice strips | `active`, `scheduled`, `expired`, `inactive`         |
| Advertising   | `image_banner`, `html_code`, `network_unit`, `video` |
| Media         | `image`, `video`, `document`                         |
| Staff roles   | `super_admin`, `admin`                               |

## Article invariants now in code

- Article status is constrained to `scheduled`, `published`, or `archived` in `ArticleStatus`.
- Direct posting and updates use transactional Actions and `ArticleStateMachine`/Policies.
- Scheduled publishing is handled by `articles:publish-due` every minute.
- `published_at` and `go_live_at` are UTC datetimes; public display uses Asia/Dhaka formatting.

## Settings keys and groups

- `site.name`, `site.tagline`, `site.logo_media_id`.
- `appearance.login_background_media_id`, `appearance.login_background_focal_x`, `appearance.login_background_focal_y`.
- `contact` JSON, `social` JSON, `seo.default_meta_description`, `robots.rules`.
- `uploads.max_image_mb`, `uploads.max_video_mb`, `comments.enabled`.
- `display.numerals`, `display.secondary_calendar`, `display.day_periods`.
- `pages.about`, `pages.privacy_policy`, `pages.editorial_policy`, `pages.contact`.

## Database scope

No database connection was opened for this inventory. The 63 migration files define the schema. Media-reference columns and article live pivots will be audited in 57B-57E.

## Test tooling

- PHP `phpunit.xml`: MySQL `jananews_test`, array session/cache, sync queue, array mail.
- Feature tests use `RefreshDatabase` and the existing `grantAdminPermissions` helper; staff auth tests use `actingAs` with `User` factories.
- Storage, mail, notification and queue tests use `Storage::fake`, `Mail::fake`, `Notification::fake` and `Queue::fake` where present.
- Frontend tests run under Vite/Vitest; the audit gate uses `process.env.RUN_AUDIT_TESTS === "1"`.
- Playwright is installed and uses a throwaway setup only when explicitly run; no developer-database migration or seed command is planned.

Exact commands:

```bash
RUN_AUDIT_TESTS=1 php artisan test --filter=Audit
RUN_AUDIT_TESTS=1 npm run test
php artisan route:list --json
npm run check
npm run types:check
npm run test
npm run i18n:check
npm run build:ssr
composer lint
composer types:check
```

## Sub-chunk operation plan

### 57B — Content

- Articles: list/tabs/filter/search/sort/pagination/counts; direct create published/scheduled; edit live; reschedule; publish now; archive; repost; corrections; optional contributors/categories/tags/locations/media; live pivots; body/schema; public caches and listings.
- Categories: list/tree; create/edit/delete; parent/self/descendant rules; system-view protection; reorder; slug uniqueness; menu/active and image effects; cache invalidation.
- Tags: list/create/update/delete; uniqueness/slug/search; live pivot/delete effects and public tag pages.
- Contributors: list/create/update/delete; slug uniqueness; active state; delete protection; profile media; public profile and search endpoint.

### 57C — Media

- Library: list/filter/search/pagination; single/chunk upload; metadata update/delete protection; picker and missing-file handling.
- Upload pipeline: MIME/extension/pixel/size/duplicate/WebP/variant/video/type enforcement.
- Chunk pipeline: init/chunk/status/complete/cancel/expiry/retry/parallel/other-user/cleanup/pruning/413 and CSRF handling.
- Galleries: create/edit/delete/status/items/reorder/cover/public pages/permissions.
- External videos: URL parsing/resolve/thumbnail/delete protection/public rendering.
- Editor media: TipTap image/video/related-link references and deleted-target rendering.

### 57D — Site presentation

- Homepage: section/item CRUD/reorder/feature/source types/windows/max items/duplicates/cache/public layouts.
- Breaking news: CRUD/reorder/window/active/article handling/ticker/page/cache.
- Notice strips: CRUD/toggle/reorder/schema/300-character rule/windows/cache/marquee/reduced motion.
- Site settings: every tab/key; optional-empty saves; JSON-null prohibition; logo/background; upload/comment/display/static-page settings; view/edit permissions; public and cache effects.

### 57E — Engagement and business

- Comments: guest/reader submit/honeypot/throttle/disabled/depth/XSS/moderation/bulk/moderator notifications/public visibility.
- Newsletter: subscribe/confirm/unsubscribe/admin filter/export/throttle/tokens/case and CSV injection.
- Advertising: campaigns/networks/ads/placements/types/window/status/budget/delete/cascade/resolver/cache/security.
- Analytics: beacon/origin/throttle/dedup/aggregate/prune/report/time-zone/performance.
- Dashboard/notifications: widget counts/timezones/list/read/read-all/unknown types/recipients.
- Audit logs: list/detail/filter/pagination/JSON/append-only coverage.
- Reader public forms and bookmarks: registration/login/verification/reset/profile/contact/comment.

### 57F — Identity and access

- Admin accounts: list/create/update/delete/reset/activate/deactivate/permission grants/last-super-admin protection/audit.
- Own profile/password: mass-assignment protection/collisions/verification/role isolation.
- Staff login/session/reset/locale/remember/logout/throttling/guest redirect/419/first-render auth props.
- Permission sweep: every route for guest/reader/inactive/no permissions/one permission/exact permissions/super admin; JSON endpoints and IDOR.
- Frontend access UX: sidebar/buttons/403/deep links/auth props/i18n.

### 57G — Cross-cutting

- I18n parity/hard-coded text/dates/numbers.
- Frontend normal checks and browser health.
- Backend normal checks and gated Audit suite/query counts/EXPLAIN/payloads.
- Data consistency/orphans/soft deletes/dropped columns/enums/factories/seeders.
- Scheduler and queued jobs, retry/idempotency and no-worker behavior.
- Framework/tooling, health, Livewire, storage and devtools routes.

## Route coverage by sub-chunk

| Sub-chunk | Route name                            | Method      | URI                                                |
| --------- | ------------------------------------- | ----------- | -------------------------------------------------- |
| 57B       | admin.dashboard                       | GET<br>HEAD | `/admin`                                           |
| 57B       | admin.articles.index                  | GET<br>HEAD | `/admin/articles`                                  |
| 57B       | admin.articles.create                 | GET<br>HEAD | `/admin/articles/create`                           |
| 57B       | admin.articles.direct.store           | POST        | `/admin/articles/direct`                           |
| 57B       | admin.articles.show                   | GET<br>HEAD | `/admin/articles/{article}`                        |
| 57B       | admin.articles.archive                | POST        | `/admin/articles/{article}/archive`                |
| 57B       | admin.articles.corrections.store      | POST        | `/admin/articles/{article}/corrections`            |
| 57B       | admin.articles.direct.update          | PUT         | `/admin/articles/{article}/direct`                 |
| 57B       | admin.articles.edit                   | GET<br>HEAD | `/admin/articles/{article}/edit`                   |
| 57B       | admin.articles.publish-now            | POST        | `/admin/articles/{article}/publish-now`            |
| 57B       | admin.articles.repost                 | POST        | `/admin/articles/{article}/repost`                 |
| 57B       | admin.categories.index                | GET<br>HEAD | `/admin/categories`                                |
| 57B       | admin.categories.store                | POST        | `/admin/categories`                                |
| 57B       | admin.categories.create               | GET<br>HEAD | `/admin/categories/create`                         |
| 57B       | admin.categories.reorder              | POST        | `/admin/categories/reorder`                        |
| 57B       | admin.categories.tree                 | GET<br>HEAD | `/admin/categories/tree`                           |
| 57B       | admin.categories.destroy              | DELETE      | `/admin/categories/{category}`                     |
| 57B       | admin.categories.update               | PUT         | `/admin/categories/{category}`                     |
| 57B       | admin.categories.edit                 | GET<br>HEAD | `/admin/categories/{category}/edit`                |
| 57B       | admin.contributors.index              | GET<br>HEAD | `/admin/contributors`                              |
| 57B       | admin.contributors.store              | POST        | `/admin/contributors`                              |
| 57B       | admin.contributors.create             | GET<br>HEAD | `/admin/contributors/create`                       |
| 57B       | admin.contributors.search             | GET<br>HEAD | `/admin/contributors/search`                       |
| 57B       | admin.contributors.destroy            | DELETE      | `/admin/contributors/{contributor}`                |
| 57B       | admin.contributors.update             | PUT         | `/admin/contributors/{contributor}`                |
| 57B       | admin.contributors.edit               | GET<br>HEAD | `/admin/contributors/{contributor}/edit`           |
| 57B       | admin.slugs.transliterate             | POST        | `/admin/slugs/transliterate`                       |
| 57B       | admin.tags.index                      | GET<br>HEAD | `/admin/tags`                                      |
| 57B       | admin.tags.store                      | POST        | `/admin/tags`                                      |
| 57B       | admin.tags.search                     | GET<br>HEAD | `/admin/tags/search`                               |
| 57B       | admin.tags.destroy                    | DELETE      | `/admin/tags/{tag}`                                |
| 57B       | admin.tags.update                     | PUT         | `/admin/tags/{tag}`                                |
| 57B       | public.categories.show                | GET<br>HEAD | `/category/{slug}`                                 |
| 57B       | public.contributors.show              | GET<br>HEAD | `/contributor/{slug}`                              |
| 57B       | public.districts.show                 | GET<br>HEAD | `/district/{slug}`                                 |
| 57B       | public.divisions.show                 | GET<br>HEAD | `/division/{slug}`                                 |
| 57B       | public.latest                         | GET<br>HEAD | `/latest`                                          |
| 57B       | public.articles.show                  | GET<br>HEAD | `/news/{id}/{slug?}`                               |
| 57B       | public.search                         | GET<br>HEAD | `/search`                                          |
| 57B       | public.search.suggestions             | GET<br>HEAD | `/search/suggestions`                              |
| 57B       | public.tags.show                      | GET<br>HEAD | `/tag/{slug}`                                      |
| 57C       | admin.external-videos.index           | GET<br>HEAD | `/admin/external-videos`                           |
| 57C       | admin.external-videos.store           | POST        | `/admin/external-videos`                           |
| 57C       | admin.external-videos.resolve         | POST        | `/admin/external-videos/resolve`                   |
| 57C       | admin.external-videos.destroy         | DELETE      | `/admin/external-videos/{externalVideo}`           |
| 57C       | admin.external-videos.update          | PUT         | `/admin/external-videos/{externalVideo}`           |
| 57C       | admin.galleries.index                 | GET<br>HEAD | `/admin/galleries`                                 |
| 57C       | admin.galleries.store                 | POST        | `/admin/galleries`                                 |
| 57C       | admin.galleries.create                | GET<br>HEAD | `/admin/galleries/create`                          |
| 57C       | admin.galleries.destroy               | DELETE      | `/admin/galleries/{gallery}`                       |
| 57C       | admin.galleries.update                | PUT         | `/admin/galleries/{gallery}`                       |
| 57C       | admin.galleries.archive               | POST        | `/admin/galleries/{gallery}/archive`               |
| 57C       | admin.galleries.edit                  | GET<br>HEAD | `/admin/galleries/{gallery}/edit`                  |
| 57C       | admin.galleries.items.store           | POST        | `/admin/galleries/{gallery}/items`                 |
| 57C       | admin.galleries.items.reorder         | POST        | `/admin/galleries/{gallery}/items/reorder`         |
| 57C       | admin.galleries.items.destroy         | DELETE      | `/admin/galleries/{gallery}/items/{item}`          |
| 57C       | admin.galleries.items.update          | PATCH       | `/admin/galleries/{gallery}/items/{item}`          |
| 57C       | admin.galleries.publish               | POST        | `/admin/galleries/{gallery}/publish`               |
| 57C       | admin.media.index                     | GET<br>HEAD | `/admin/media`                                     |
| 57C       | admin.media.store                     | POST        | `/admin/media`                                     |
| 57C       | admin.media.picker                    | GET<br>HEAD | `/admin/media/picker`                              |
| 57C       | admin.media.uploads.init              | POST        | `/admin/media/uploads`                             |
| 57C       | admin.media.uploads.destroy           | DELETE      | `/admin/media/uploads/{upload}`                    |
| 57C       | admin.media.uploads.show              | GET<br>HEAD | `/admin/media/uploads/{upload}`                    |
| 57C       | admin.media.uploads.chunk             | PUT         | `/admin/media/uploads/{upload}/chunks/{index}`     |
| 57C       | admin.media.uploads.complete          | POST        | `/admin/media/uploads/{upload}/complete`           |
| 57C       | admin.media.destroy                   | DELETE      | `/admin/media/{media}`                             |
| 57C       | admin.media.update                    | PUT         | `/admin/media/{media}`                             |
| 57C       | public.gallery.show                   | GET<br>HEAD | `/gallery/{id}/{slug?}`                            |
| 57C       | public.photos                         | GET<br>HEAD | `/photos`                                          |
| 57C       | public.videos                         | GET<br>HEAD | `/video`                                           |
| 57D       | public.home                           | GET<br>HEAD | `//`                                               |
| 57D       | public.about                          | GET<br>HEAD | `/about`                                           |
| 57D       | admin.articles.search-published       | GET<br>HEAD | `/admin/articles/search-published`                 |
| 57D       | admin.backups.download                | GET<br>HEAD | `/admin/backups/download`                          |
| 57D       | admin.breaking-news.index             | GET<br>HEAD | `/admin/breaking-news`                             |
| 57D       | admin.breaking-news.store             | POST        | `/admin/breaking-news`                             |
| 57D       | admin.breaking-news.reorder           | POST        | `/admin/breaking-news/reorder`                     |
| 57D       | admin.breaking-news.destroy           | DELETE      | `/admin/breaking-news/{breakingNews}`              |
| 57D       | admin.breaking-news.update            | PUT         | `/admin/breaking-news/{breakingNews}`              |
| 57D       | admin.homepage.index                  | GET<br>HEAD | `/admin/homepage`                                  |
| 57D       | admin.homepage-items.destroy          | DELETE      | `/admin/homepage-items/{item}`                     |
| 57D       | admin.homepage-items.update           | PATCH       | `/admin/homepage-items/{item}`                     |
| 57D       | admin.homepage-sections.store         | POST        | `/admin/homepage-sections`                         |
| 57D       | admin.homepage-sections.reorder       | POST        | `/admin/homepage-sections/reorder`                 |
| 57D       | admin.homepage-sections.destroy       | DELETE      | `/admin/homepage-sections/{section}`               |
| 57D       | admin.homepage-sections.update        | PUT         | `/admin/homepage-sections/{section}`               |
| 57D       | admin.homepage-sections.items.store   | POST        | `/admin/homepage-sections/{section}/items`         |
| 57D       | admin.homepage-sections.items.reorder | POST        | `/admin/homepage-sections/{section}/items/reorder` |
| 57D       | admin.notice-strips.index             | GET<br>HEAD | `/admin/notice-strips`                             |
| 57D       | admin.notice-strips.store             | POST        | `/admin/notice-strips`                             |
| 57D       | admin.notice-strips.create            | GET<br>HEAD | `/admin/notice-strips/create`                      |
| 57D       | admin.notice-strips.reorder           | POST        | `/admin/notice-strips/reorder`                     |
| 57D       | admin.notice-strips.destroy           | DELETE      | `/admin/notice-strips/{noticeStrip}`               |
| 57D       | admin.notice-strips.update            | PUT         | `/admin/notice-strips/{noticeStrip}`               |
| 57D       | admin.notice-strips.edit              | GET<br>HEAD | `/admin/notice-strips/{noticeStrip}/edit`          |
| 57D       | admin.notice-strips.toggle            | PATCH       | `/admin/notice-strips/{noticeStrip}/toggle`        |
| 57D       | admin.settings.index                  | GET<br>HEAD | `/admin/settings`                                  |
| 57D       | admin.settings.update                 | PUT         | `/admin/settings`                                  |
| 57D       | public.breaking                       | GET<br>HEAD | `/breaking`                                        |
| 57D       | public.contact                        | GET<br>HEAD | `/contact`                                         |
| 57D       | public.contact.store                  | POST        | `/contact`                                         |
| 57D       | public.editorial-policy               | GET<br>HEAD | `/editorial-policy`                                |
| 57D       | public.pages.show                     | GET<br>HEAD | `/pages/{page}`                                    |
| 57D       | public.privacy-policy                 | GET<br>HEAD | `/privacy-policy`                                  |
| 57D       | public.robots                         | GET<br>HEAD | `/robots.txt`                                      |
| 57D       | public.rss                            | GET<br>HEAD | `/rss/{categorySlug?}`                             |
| 57D       | public.sitemap.news                   | GET<br>HEAD | `/sitemap-news.xml`                                |
| 57D       | public.sitemap.index                  | GET<br>HEAD | `/sitemap.xml`                                     |
| 57D       | public.sitemap.articles               | GET<br>HEAD | `/sitemaps/articles-{year}-{month}.xml`            |
| 57D       | public.sitemap.categories             | GET<br>HEAD | `/sitemaps/categories.xml`                         |
| 57D       | public.sitemap.contributors           | GET<br>HEAD | `/sitemaps/contributors.xml`                       |
| 57E       | admin.ad-campaigns.store              | POST        | `/admin/ad-campaigns`                              |
| 57E       | admin.ad-campaigns.destroy            | DELETE      | `/admin/ad-campaigns/{campaign}`                   |
| 57E       | admin.ad-campaigns.update             | PUT         | `/admin/ad-campaigns/{campaign}`                   |
| 57E       | admin.ad-networks.store               | POST        | `/admin/ad-networks`                               |
| 57E       | admin.ad-networks.destroy             | DELETE      | `/admin/ad-networks/{network}`                     |
| 57E       | admin.ad-networks.update              | PUT         | `/admin/ad-networks/{network}`                     |
| 57E       | admin.ad-placements.store             | POST        | `/admin/ad-placements`                             |
| 57E       | admin.ad-placements.destroy           | DELETE      | `/admin/ad-placements/{placement}`                 |
| 57E       | admin.ad-placements.update            | PUT         | `/admin/ad-placements/{placement}`                 |
| 57E       | admin.advertisements.store            | POST        | `/admin/advertisements`                            |
| 57E       | admin.advertisements.destroy          | DELETE      | `/admin/advertisements/{advertisement}`            |
| 57E       | admin.advertisements.update           | PUT         | `/admin/advertisements/{advertisement}`            |
| 57E       | admin.advertising.index               | GET<br>HEAD | `/admin/advertising`                               |
| 57E       | admin.analytics.index                 | GET<br>HEAD | `/admin/analytics`                                 |
| 57E       | admin.audit-logs.index                | GET<br>HEAD | `/admin/audit-logs`                                |
| 57E       | admin.audit-logs.show                 | GET<br>HEAD | `/admin/audit-logs/{log}`                          |
| 57E       | admin.comments.index                  | GET<br>HEAD | `/admin/comments`                                  |
| 57E       | admin.comments.bulk                   | POST        | `/admin/comments/bulk`                             |
| 57E       | admin.comments.update                 | PATCH       | `/admin/comments/{comment}`                        |
| 57E       | admin.newsletter.index                | GET<br>HEAD | `/admin/newsletter`                                |
| 57E       | admin.newsletter.export               | GET<br>HEAD | `/admin/newsletter/export`                         |
| 57E       | admin.notifications.index             | GET<br>HEAD | `/admin/notifications`                             |
| 57E       | admin.notifications.read-all          | POST        | `/admin/notifications/read-all`                    |
| 57E       | admin.notifications.summary           | GET<br>HEAD | `/admin/notifications/summary`                     |
| 57E       | admin.notifications.read              | POST        | `/admin/notifications/{notification}/read`         |
| 57E       | public.bookmarks.destroy              | DELETE      | `/news/{id}/bookmark`                              |
| 57E       | public.bookmarks.store                | POST        | `/news/{id}/bookmark`                              |
| 57E       | public.comments.store                 | POST        | `/news/{id}/comments`                              |
| 57E       | public.newsletter.confirm             | GET<br>HEAD | `/newsletter/confirm/{token}`                      |
| 57E       | public.newsletter.subscribe           | POST        | `/newsletter/subscribe`                            |
| 57E       | public.newsletter.unsubscribe         | GET<br>HEAD | `/newsletter/unsubscribe/{token}`                  |
| 57E       | public.analytics.beacon               | POST        | `/t/v/{id}`                                        |
| 57F       | reader.account                        | GET<br>HEAD | `/account`                                         |
| 57F       | reader.account.update                 | PATCH       | `/account`                                         |
| 57F       | reader.bookmarks.index                | GET<br>HEAD | `/account/bookmarks`                               |
| 57F       | reader.verification.send              | POST        | `/account/email/verification-notification`         |
| 57F       | reader.password.request               | GET<br>HEAD | `/account/forgot-password`                         |
| 57F       | reader.password.email                 | POST        | `/account/forgot-password`                         |
| 57F       | reader.login                          | GET<br>HEAD | `/account/login`                                   |
| 57F       | reader.login.store                    | POST        | `/account/login`                                   |
| 57F       | reader.logout                         | POST        | `/account/logout`                                  |
| 57F       | reader.account.password.update        | PUT         | `/account/password`                                |
| 57F       | reader.register                       | GET<br>HEAD | `/account/register`                                |
| 57F       | reader.register.store                 | POST        | `/account/register`                                |
| 57F       | reader.password.update                | POST        | `/account/reset-password`                          |
| 57F       | reader.password.reset                 | GET<br>HEAD | `/account/reset-password/{token}`                  |
| 57F       | reader.verification.notice            | GET<br>HEAD | `/account/verify-email`                            |
| 57F       | reader.verification.verify            | GET<br>HEAD | `/account/verify-email/{id}/{hash}`                |
| 57F       | admin.admin-users.index               | GET<br>HEAD | `/admin/admin-users`                               |
| 57F       | admin.admin-users.store               | POST        | `/admin/admin-users`                               |
| 57F       | admin.admin-users.create              | GET<br>HEAD | `/admin/admin-users/create`                        |
| 57F       | admin.admin-users.destroy             | DELETE      | `/admin/admin-users/{user}`                        |
| 57F       | admin.admin-users.update              | PUT         | `/admin/admin-users/{user}`                        |
| 57F       | admin.admin-users.activate            | PATCH       | `/admin/admin-users/{user}/activate`               |
| 57F       | admin.admin-users.deactivate          | PATCH       | `/admin/admin-users/{user}/deactivate`             |
| 57F       | admin.admin-users.edit                | GET<br>HEAD | `/admin/admin-users/{user}/edit`                   |
| 57F       | admin.admin-users.password.reset      | PUT         | `/admin/admin-users/{user}/password`               |
| 57F       | verification.send                     | POST        | `/admin/email/verification-notification`           |
| 57F       | verification.notice                   | GET<br>HEAD | `/admin/email/verify`                              |
| 57F       | verification.verify                   | GET<br>HEAD | `/admin/email/verify/{id}/{hash}`                  |
| 57F       | password.request                      | GET<br>HEAD | `/admin/forgot-password`                           |
| 57F       | password.email                        | POST        | `/admin/forgot-password`                           |
| 57F       | admin.locale.update                   | PATCH       | `/admin/locale`                                    |
| 57F       | login                                 | GET<br>HEAD | `/admin/login`                                     |
| 57F       | login.store                           | POST        | `/admin/login`                                     |
| 57F       | logout                                | POST        | `/admin/logout`                                    |
| 57F       | password.update                       | POST        | `/admin/reset-password`                            |
| 57F       | password.reset                        | GET<br>HEAD | `/admin/reset-password/{token}`                    |
| 57G       | boost.browser-logs                    | POST        | `/_boost/browser-logs`                             |
| 57G       | —                                     | GET<br>HEAD | `/_inertia/devtools/entries`                       |
| 57G       | —                                     | GET<br>HEAD | `/_inertia/devtools/entries/{id}`                  |
| 57G       | admin._kit                            | GET<br>HEAD | `/admin/_kit`                                      |
| 57G       | admin._kit.reorder                    | POST        | `/admin/_kit/reorder`                              |
| 57G       | pulse                                 | GET<br>HEAD | `/admin/pulse`                                     |
| 57G       | admin.settings.appearance.edit        | GET<br>HEAD | `/admin/settings/appearance`                       |
| 57G       | admin.settings.password.edit          | GET<br>HEAD | `/admin/settings/password`                         |
| 57G       | admin.settings.password.update        | PUT         | `/admin/settings/password`                         |
| 57G       | admin.settings.profile.edit           | GET<br>HEAD | `/admin/settings/profile`                          |
| 57G       | admin.settings.profile.update         | PATCH       | `/admin/settings/profile`                          |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/css/{component}.css`           |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/css/{component}.global.css`    |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/js/{component}.js`             |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/livewire.csp.min.js.map`       |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/livewire.js`                   |
| 57G       | —                                     | GET<br>HEAD | `/livewire-40fe1684/livewire.min.js.map`           |
| 57G       | livewire.preview-file                 | GET<br>HEAD | `/livewire-40fe1684/preview-file/{filename}`       |
| 57G       | default-livewire.update               | POST        | `/livewire-40fe1684/update`                        |
| 57G       | livewire.upload-file                  | POST        | `/livewire-40fe1684/upload-file`                   |
| 57G       | storage.local                         | GET<br>HEAD | `/storage/{path}`                                  |
| 57G       | storage.local.upload                  | PUT         | `/storage/{path}`                                  |
| 57G       | —                                     | GET<br>HEAD | `/up`                                              |

## Route counts by sub-chunk

- 57B: 41 routes
- 57C: 30 routes
- 57D: 41 routes
- 57E: 32 routes
- 57F: 36 routes
- 57G: 23 routes

## Normal audit gate test

- PHP: `tests/Audit/AuditGateTest.php` skips unless `RUN_AUDIT_TESTS=1`.
- Frontend: `resources/js/__audit__/audit-gate.test.ts` skips unless `RUN_AUDIT_TESTS=1`.
- Normal PHP and frontend suites must remain green with the gate unset.
