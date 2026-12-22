# Bangla News Portal — Final Architecture Specification

Version 1.1 · 13 December 2026 · Updated for the implemented direct-posting article model

## 1. Purpose and authority

This document is the single authoritative reference for the Bangla News Portal. The current implementation decisions below supersede the original article review/revision design retained in sections 8 and 9 and its related entries in section 19. Those sections are historical design context only and must not be used to add article revisions, editorial review queues or workflow tables back to the application.

The installed implementation uses the Laravel 13 / Inertia v3 / React 19 / MySQL 8 stack described in [Antigravity.md](../../Antigravity.md).

### Current article model — Chunk 41

- Article content is stored directly on `articles` and its live pivot tables. There are no working drafts, revisions, review queue, approval, editorial claims or `article_workflows`.
- Article states are only `scheduled`, `published` and `archived`. A new article is published immediately or scheduled; an archived article can be posted again. Published edits update live content directly.
- `go_live_at` controls visibility for scheduled articles. `published_at` is the public date and drives public display, filtering and ordering. Both are stored in UTC and displayed in Asia/Dhaka.
- Direct post, update, repost, archive and scheduled-publish operations are transactional Actions. Policies enforce valid state transitions; active, verified staff access is further constrained by the staff permission model in section 7.2.
- Corrections attach to the article, not a revision. Corrections, slug history and audit logs remain append-only. Historical workflow notification records remain readable, but no new review notifications are dispatched.
- Migration `2026_12_13_000003_remove_article_review_workflow.php` maps old pre-publication states to archived, backfills live pivots from available snapshots, then removes revision/workflow tables and obsolete columns. Its `down()` restores empty legacy schema only; it cannot recover removed editorial history.
- Do not run this destructive migration against the developer database without an explicit request and a verified backup. Migration tests use the isolated test database.
- `articles.delete` is a sensitive grant requiring `articles.view`. It soft-deletes archived articles only; deletion and restore-to-archived are transactional, audited, and invalidate public caches. Deleted articles are excluded from public reads, redirects, feeds, sitemaps and search.
- The article index accepts only `published_at`, `go_live_at`, `updated_at`, `created_at` or `title` as sort keys and `asc`/`desc` as direction. Invalid input falls back to `published_at DESC`; `id DESC` is always the stable tie-breaker.
- System-view categories cannot be converted or deleted. `categories:repair-system-views` reports repairs by default and requires `--apply` to write.
- Image variants are WebP-only. `media:purge-jpeg-variants` and `media:report-orphans` are dry-run-first maintenance commands.
- Staff deactivation revokes that staff member's database sessions. Comment-moderation notifications go only to active, non-deleted staff with `comments.moderate`.
- Newsletter confirmation tokens expire after `newsletter.confirmation_ttl_days` (7 days by default). A valid confirmation clears its token; invalid and expired links share a generic 404. Unsubscribe GET only renders confirmation; POST is idempotent, and resubscription rotates the unsubscribe token and requires double opt-in. The daily `newsletter:prune-pending` command removes unconfirmed subscribers whose expiry is older than the configured retention period.
- Public validation is always Bangla; admin validation follows the staff-selected English or Bangla locale. Custom request messages and attributes are in `lang/{en,bn}`; numeric limits use placeholders populated from the same constants as validation rules.
- Public `display.numerals` is `bn` by default and may be `en`. It controls human-readable output only; machine values (including ISO dates, feeds, structured data, URLs and IDs) keep ASCII digits. Day-period boundaries are code configuration in `config/jananews.php`, not editable site settings.
- `config/audit.php` maps every mutating admin route to its audit action or explicit exemption.

## 2. Project summary

| Item               | Decision                                                         |
| ------------------ | ---------------------------------------------------------------- |
| Project            | Full-fledged Bangla digital newspaper and news portal            |
| Target market      | Bangladesh                                                       |
| Primary language   | Bangla                                                           |
| Newsroom size      | 5–30 staff                                                       |
| Interfaces         | Public news portal + Admin and editorial CMS, in one application |
| Architecture       | Modular monolith                                                 |
| Timezone           | Asia/Dhaka for display; UTC in the database                      |
| Currency           | BDT (৳)                                                          |
| Homepage           | Manual editorial curation                                        |
| Article publishing | Direct post or schedule; no review/approval workflow             |
| Reader comments    | Always moderated                                                 |

The CMS provides direct article creation, editing, posting, scheduling and archiving; there is no submit/approve/review sequence.

## 3. Technology stack

| Layer             | Technology                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Backend           | Laravel (PHP)                                                                                                             |
| Public frontend   | React + Inertia.js                                                                                                        |
| CMS frontend      | React + Inertia.js                                                                                                        |
| Frontend language | TypeScript                                                                                                                |
| Styling           | Tailwind CSS                                                                                                              |
| Forms             | React Hook Form where appropriate                                                                                         |
| Icons             | Lucide                                                                                                                    |
| Rich-text editor  | TipTap, body stored as JSON                                                                                               |
| Database          | MySQL 8.0+, InnoDB, utf8mb4                                                                                               |
| ORM               | Laravel Eloquent                                                                                                          |
| Validation        | Laravel Form Requests                                                                                                     |
| Authentication    | Laravel authentication, separate guards for staff and readers                                                             |
| Authorization     | `super_admin` bypass plus per-admin enum-backed permissions; article-state rules remain enforced through Laravel Policies |
| Queue and cache   | MySQL-backed Laravel Queues and cache                                                                                     |
| Scheduling        | Laravel Scheduler                                                                                                         |
| Notifications     | Laravel Notifications                                                                                                     |
| SSR               | Inertia SSR for public pages                                                                                              |
| Search            | MySQL FULLTEXT initially                                                                                                  |
| Media             | Local persistent server storage, backed up off-server                                                                     |
| Video             | YouTube and Facebook embeds plus limited self-hosted uploads                                                              |
| Infrastructure    | Linux, Nginx, PHP-FPM, Node (for the SSR process), HTTPS, Git                                                             |

Excluded: Blade as the primary frontend, Next.js, NestJS, PostgreSQL, a separate frontend backend, a mandatory REST layer for ordinary page interactions, and microservices. APIs are added only where an external integration requires one.

## 4. Architectural principles

The application is one Laravel codebase, one MySQL database and one deployment, divided internally into business domains. Each domain owns its models, actions, policies, requests and controllers. Domains call each other through clear service or action classes, not by reaching into each other's tables in controllers.

Business rules live on the backend. Every article state transition and publishing operation is validated server-side, inside a database transaction where it touches more than one row. Hiding a button in React is never a substitute for a Policy check.

Public pages are rendered with Inertia SSR so that crawlers and slow connections receive complete HTML. CMS pages are client-rendered; SSR is not needed behind a login and is skipped for the admin route group.

Public reads use published data on the articles table and its live pivot tables, which keeps homepage, listing, article and search queries simple and fast.

Avoid unnecessary abstraction. Plain Eloquent, Form Requests, Policies and single-purpose action classes are preferred over repository layers or generic frameworks.

## 5. Application interfaces

The public portal provides the homepage, latest news, breaking-news ticker, scheduled notice strip, category and subcategory pages, article pages, search, reporter and contributor profiles, photo galleries, video news, related news, reader registration and login, bookmarks, moderated comments, advertisement placements, and the static pages (About us, Contact, Privacy policy, Editorial policy). It also serves the XML sitemap, RSS feeds and robots.txt.

The CMS, under the `/admin` route prefix, provides the dashboard, direct article management and publishing, category and tag management, contributor management, the media library, external video management, homepage curation, breaking-news management, notice-strip management, advertisement and ad-network management, comment moderation, analytics, staff management, internal notifications, audit logs and site settings.

Both interfaces share the same Laravel application, database, business logic and media services.

## 6. Domain modules and directory structure

| Module        | Responsibility                       | Main tables                                                                                                                             |
| ------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Identity      | Staff users                          | users                                                                                                                                   |
| Readers       | Public reader accounts               | readers                                                                                                                                 |
| Contributors  | Public bylines and profiles          | contributors                                                                                                                            |
| Editorial     | Direct articles, corrections, slugs  | articles, article\_authors, article\_categories, article\_tags, article\_media, article\_locations, article\_slug\_history, corrections |
| Taxonomy      | Categories and tags                  | categories, tags                                                                                                                        |
| Geography     | Divisions, districts, upazilas       | divisions, districts, upazilas, article\_locations                                                                                      |
| Media         | Files, galleries, external videos    | media, galleries, gallery\_items, external\_videos                                                                                      |
| Homepage      | Curated homepage                     | homepage\_sections, homepage\_items                                                                                                     |
| BreakingNews  | Ticker placements                    | breaking\_news                                                                                                                          |
| NoticeStrip   | Scheduled public announcements       | notice\_strips                                                                                                                          |
| Engagement    | Comments, bookmarks, newsletter      | comments, bookmarks, newsletter\_subscribers                                                                                            |
| Advertising   | Campaigns, ads, placements, networks | ad\_campaigns, advertisements, ad\_placements, ad\_networks                                                                             |
| Notifications | Internal staff notifications         | notifications                                                                                                                           |
| Audit         | Append-only audit trail              | audit\_logs                                                                                                                             |
| Settings      | Site configuration                   | site\_settings                                                                                                                          |
| Analytics     | Article view tracking                | article\_views                                                                                                                          |

Backend layout, one folder per module:

```
app/
  Domains/
    Editorial/
      Models/            Article, Correction, ArticleSlugHistory ...
      Enums/             ArticleStatus
      Actions/           PostArticle, UpdateArticle, ArchiveArticle, PublishDueArticles ...
      Policies/          ArticlePolicy
      Http/
        Controllers/Admin/
        Controllers/Public/
        Requests/
      Events/  Listeners/  Jobs/
    Identity/  Readers/  Contributors/  Taxonomy/  Geography/  Media/
    Homepage/  BreakingNews/  NoticeStrip/  Engagement/  Advertising/
    Notifications/  Audit/  Settings/  Analytics/
  Support/               Bangla formatting, slug transliteration, shared helpers
```

Frontend layout:

```
resources/js/
  Pages/
    Public/              Home, Category, Article, Search, Contributor, Gallery, Video ...
    Admin/               Dashboard, Articles, Media, Homepage, Ads, Users ...
  Layouts/               PublicLayout, AdminLayout
  Components/
    ui/                  Shared primitives
    public/              News cards, ticker, ad slots ...
    admin/               Tables, forms, direct article editor ...
    editor/              TipTap editor and approved block extensions
  lib/                   Bangla numerals, dates, calendar, day periods
  types/                 Shared TypeScript types
  ssr.tsx  app.tsx
```

## 7. Identity, accounts and staff access

### 7.1 Three separate identities

Staff, readers and public bylines are deliberately separate concepts.

**users** are CMS staff. They log in through the staff guard at `/admin`. Email and phone are each unique when provided, and at least one is required.

**readers** are public registered readers. They log in through a separate `reader` guard with its own sessions, password resets and email verification. Authentication is email and password only. Email is unique and required, `password_hash` is NOT NULL, and phone is profile information only.

**contributors** are public byline identities. A contributor may link to a staff user (`user_id`) or stand alone without any login, as with district correspondents, guest writers, columnists and agencies. Contributor types: `staff_reporter`, `district_correspondent`, `guest_writer`, `columnist`, `agency`, `photographer`. Public reporter profiles are contributor profiles.

`articles.author_id` is the staff user responsible for creating the article. The public byline comes from `article_authors`, which references contributors.

### 7.2 Staff access model

The CMS has exactly two staff roles, stored in `users.role` as the `StaffRole` enum: `super_admin` and `admin`.
New users default to `admin`; role is never mass-assignable. `super_admin` has every `AdminPermission` and is
the only role that can manage staff accounts or assign grants. Each `admin` receives a dynamic set of grants,
stored as `(user_id, permission, created_at)` rows in `user_permissions`; the enum is the permission catalogue.
There are no roles or permissions lookup tables and no third staff role. The first active super admin is created
through the one-time `admin:bootstrap-super-admin` command.

Permission checks protect CMS screens, actions and form lookup endpoints on the backend. The frontend reflects
the same grants for navigation and controls but is never an authorization boundary. Active-account middleware
continues to block inactive or soft-deleted staff, including super admins.

The `AdminPermission` enum is the complete, operation-level catalogue. It separates create, edit, delete,
reorder, moderation, publish/archive, and homepage section/item actions where applicable. In particular,
`homepage.sections.delete` and `homepage.items.remove` are independent grants; ordinary homepage curation
grants do not imply destructive access. A user with any permission needed by a screen can open it, but each
mutation endpoint independently checks its matching permission. `super_admin` bypasses every permission check.

Roles and grants do not alter the direct article workflow. Article policies and transactional Actions continue to
enforce valid state transitions; articles can be scheduled, published or archived. There are no article
ownership rules, review claims, approval stages, revisions or state-based roles.

## 8. Editorial workflow (historical; superseded by Chunk 41)

> The following review workflow is retained only to explain the original design. The current article lifecycle is
> documented in “Current article model — Chunk 41” above; do not implement these states or transitions.

### 8.1 Article statuses

The article status describes the public lifecycle of the article as a whole:

| Status              | Meaning                                        |
| ------------------- | ---------------------------------------------- |
| draft               | Being written; not submitted                   |
| pending\_review     | Submitted and waiting in the review queue      |
| in\_review          | Claimed by an editor                           |
| revision\_requested | Returned to the writer for changes             |
| approved            | Approved, not yet published                    |
| scheduled           | Approved and set to publish at a future time   |
| published           | Live on the public site                        |
| rejected            | Rejected; not to be published                  |
| archived            | Removed from public listings; kept permanently |

The status field is authoritative for public visibility: only `published` articles appear on the public site, in feeds, in the sitemap, in search and in the breaking ticker.

### 8.2 Transitions before first publication

| From                  | To                  | Action                             | Permission                            |
| --------------------- | ------------------- | ---------------------------------- | ------------------------------------- |
| draft                 | pending\_review     | submit                             | articles.submit                       |
| pending\_review       | draft               | withdraw (only while unclaimed)    | articles.submit, own article          |
| pending\_review       | in\_review          | claim                              | articles.claim                        |
| in\_review            | pending\_review     | release                            | claimant or articles.reassign         |
| in\_review            | in\_review          | reassign                           | articles.reassign                     |
| in\_review            | revision\_requested | request revision                   | articles.review, claimant             |
| revision\_requested   | pending\_review     | resubmit                           | articles.submit                       |
| in\_review            | approved            | approve                            | articles.approve, claimant            |
| in\_review            | rejected            | reject                             | articles.approve, claimant            |
| approved              | published           | publish now                        | articles.publish                      |
| approved              | scheduled           | schedule                           | articles.publish                      |
| scheduled             | approved            | unschedule                         | articles.publish                      |
| scheduled             | published           | scheduled publish (system)         | Laravel Scheduler                     |
| approved or scheduled | draft               | material edit invalidates approval | articles.edit\_any or edit\_own       |
| rejected              | draft               | reopen                             | articles.edit\_any                    |
| published             | archived            | archive                            | articles.archive                      |
| archived              | published           | restore                            | articles.archive and articles.publish |
| draft or rejected     | archived            | archive                            | articles.archive                      |

Every transition writes one row to `article_workflows` (actor, from\_status, to\_status, action, remarks). Approval, publishing, scheduling, archiving and restoring are also written to `audit_logs`. Any transition not in this table is refused by the backend.

### 8.3 Claiming

Claiming sets `assigned_editor_id`, `claimed_at` and, optionally, `review_deadline_at` on the article. Only the claimant may request revisions, approve or reject, unless a holder of articles.reassign releases or reassigns the claim. Overdue claims (past `review_deadline_at`) are surfaced on the dashboard and through a notification to senior editors; they are not released automatically.

### 8.4 Scheduled publishing

A scheduler job runs every minute, selects due scheduled items with row locking, and runs the same publish action used for manual publishing, inside a transaction. A failed publish is retried by the queue and reported to the scheduling editor through a notification. Scheduling applies both to a new article and to an approved material revision of an already-published article.

## 9. Versioning and revision strategy (historical; superseded by Chunk 41)

> The following revision strategy is retired. The current schema contains neither `article_revisions` nor
> `article_workflows`, and direct article content is stored on `articles` and live pivots.

### 9.1 Model

Article equals identity plus operational state. Revision equals a complete editorial snapshot.

The **articles** row holds the permanent ID, operational fields (status, priority, allow\_comments, workflow assignment, version pointers, timestamps) and a denormalized copy of the currently published content, which the public site reads.

Each **article\_revisions** row is a complete, reconstructable version: title, slug, subtitle, summary, body JSON, body plain text, SEO title and description, canonical URL, featured media with caption and credit, sponsorship labelling, primary category, and snapshots of secondary categories, tags, bylines, attached media and geographic locations.

### 9.2 Version pointers

| Pointer                | Points to                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| current\_version\_id   | The latest revision of the article, whether working draft or frozen                                              |
| published\_version\_id | The revision currently live on the public site; NULL if never published                                          |
| pending\_revision\_id  | The frozen revision awaiting a decision or publication (pending\_review, approved, or scheduled); NULL otherwise |

### 9.3 Revision statuses

| Status          | Meaning                                               |
| --------------- | ----------------------------------------------------- |
| draft           | The working revision; the only editable state         |
| pending\_review | Submitted and frozen; awaiting a decision             |
| approved        | Approved; awaiting publication or its scheduled time  |
| published       | The live version; exactly one per published article   |
| rejected        | Not accepted, including when revisions were requested |
| superseded      | Replaced by a newer published or approved revision    |

Invariant: an article has at most one revision in `draft` and at most one in `published`, and the published revision's ID always equals `articles.published_version_id`.

### 9.4 Working drafts and immutability

Each article has at most one working revision in `draft`. Editors and reporters save and autosave into it freely; saves do not create new revisions. When it is submitted, it is frozen permanently. Any later change creates a new revision, normally cloned from the latest frozen or published revision. History therefore contains only meaningful versions, and every frozen revision is immutable and append-only.

When an editor requests revisions, the frozen revision is marked `rejected` (the workflow row records the action as `request_revision` with remarks), and a new working draft is cloned from it for the writer.

### 9.5 Snapshot storage

Scalar content is stored as columns on article\_revisions. Relationship data is stored as JSON snapshot columns: `categories_snapshot`, `tags_snapshot`, `authors_snapshot`, `media_snapshot`, `locations_snapshot`. Each snapshot holds IDs plus the display values at that time (names, order, captions), so a revision stays readable even if a tag is later renamed or deleted.

The live pivot tables (article\_categories, article\_tags, article\_authors, article\_media, article\_locations) always reflect the published version and keep full foreign keys. They are rewritten from the snapshot inside the publish transaction. Before first publication they hold nothing public, because only published articles are queried publicly.

### 9.6 Minor and material changes

Every new revision after first publication carries `change_type`: `minor` or `material`. The first revision of an article uses `initial`.

When a change is saved, the system compares it with the published revision and flags it as potentially material when the headline changes significantly, the primary category changes, or the body changes beyond a configurable threshold (default 15 percent of plain-text length by diff). The editor sees the warning and the reasons and confirms the classification. A holder of articles.classify\_override may downgrade a flagged change to minor with a required remark.

The revision records `change_type`, `auto_flagged_material`, `flag_reasons` (JSON), `classified_by`, `classified_at` and `classification_remarks`.

A minor change by a holder of articles.edit\_published is published immediately through the publish transaction. A minor change by anyone else, and every material change, becomes a pending revision and goes through review. While it waits, the article stays `published` and the public keeps seeing the published revision.

A material change to an article that is `approved` or `scheduled` but not yet published invalidates the approval: the approved revision becomes `superseded`, a new working draft is created, and the article returns to `draft`.

### 9.7 The publish transaction

Publishing any revision, whether a first publication, an approved pending revision, a scheduled revision or an immediate minor edit, runs one action inside one database transaction:

1. Lock the article row.
2. Verify the revision is publishable and the actor is authorized.
3. Copy the revision's content fields onto the articles row.
4. Rewrite the live pivot tables from the revision's snapshots.
5. Mark the previously published revision `superseded` and this revision `published`.
6. Set `published_version_id` to this revision; clear `pending_revision_id`; set `current_version_id` if needed.
7. Set `published_at` on first publication and `content_updated_at` on every later publication.
8. Record a slug change in article\_slug\_history if the slug changed.
9. Write the article\_workflows and audit\_logs rows.
10. Commit. Cache invalidation, sitemap refresh and notifications are dispatched to the queue after commit.

If any step fails, nothing changes.

A rejected pending revision leaves the article `published`; the revision becomes `rejected` and `pending_revision_id` is cleared.

### 9.8 Corrections

Corrections are recorded separately in the corrections table with the correction note, previous and corrected text, the revision it applies to, the person who made it and whether it is shown publicly. Public corrections are displayed transparently at the end of the article (সংশোধনী). A correction is usually accompanied by a new revision but is a separate editorial record.

## 10. Categories, tags and geography

Categories form an unlimited-depth tree through `parent_id`, with `display_order` and `is_active`. Subcategories are child categories. Primary navigation is built from the category tree and configured in the CMS. The initial seeded categories are: প্রচ্ছদ, সর্বশেষ, ব্রেকিং নিউজ, বাংলাদেশ, সারাদেশ, রাজনীতি, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, বিনোদন, প্রযুক্তি, শিক্ষা, স্বাস্থ্য, জীবনযাপন, মতামত, ছবি, ভিডিও, বিশেষ প্রতিবেদন. Navigation entries such as প্রচ্ছদ, সর্বশেষ, ব্রেকিং নিউজ, ছবি and ভিডিও are generated views rather than categories that articles are filed under; categories carry a `kind` flag (`editorial` or `system_view`) so the menu can hold both.

System-view categories represent generated public pages and are immutable in kind and route key and cannot be deleted. `categories:repair-system-views` is the dry-run-first repair path for missing or inconsistent seeded views.

Each article has exactly one primary category (`articles.category_id`) and any number of secondary categories. `article_categories` holds all of them with `is_primary`. Rules: article\_id + category\_id is unique; exactly one row per article has `is_primary = true`; that row matches `articles.category_id`. MySQL cannot express "exactly one" directly, so the rule is enforced in the direct-posting transaction and backed by a unique index on (article\_id, primary\_marker), where `primary_marker` is a generated column equal to 1 when primary and NULL otherwise.

Tags are flat, with unique slugs.

Geography is divisions (8), districts (64) and upazilas, seeded from the official Bangladesh Bureau of Statistics list with Bangla and English names. An article may have several locations; each `article_locations` row must be internally consistent (the upazila belongs to the district, the district to the division), validated in the Form Request and the publish action. Location archive pages exist per division and district.

## 11. URLs and SEO

Article URLs are `/news/{article_id}/{slug}`, for example `/news/12345/dhaka-new-metro-rail-service`. The numeric ID is the permanent identity. A request with the right ID and any other slug returns a 301 to the canonical URL. Headline and category changes never change the URL.

Slugs are generated automatically by transliterating the Bangla headline into lowercase ASCII, then editable by the editor. A valid slug is required before publishing. Slugs are not required to be unique, because the ID identifies the article. Every intentional slug change after first publication writes `article_slug_history` (old slug, new slug, changed\_by, time).

Other public URLs follow the same pattern: `/category/{slug}`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, `/contributor/{slug}`, `/gallery/{id}/{slug}`, `/video`, `/latest`, `/search`.

Every public article provides a unique title, meta description, canonical URL, Open Graph and Twitter card metadata with a social image, NewsArticle and BreadcrumbList structured data (JSON-LD), inclusion in the XML sitemap (with a separate Google News sitemap covering the last 48 hours), and inclusion in RSS feeds (site-wide and per category). robots.txt is generated from site settings. All metadata is produced server-side by Inertia SSR.

## 12. Media and video

Files are stored on the server's persistent disk under date-based paths with generated file names; MySQL stores metadata, path, checksum and dimensions. Uploads are validated by real MIME type and extension against an allow-list, size-limited, stripped of EXIF location data, and never executable. A queued job creates responsive WebP-only image variants (for example 320, 640, 1024 and 1600 pixels wide), recorded in a `variants` JSON column. Duplicate uploads are detected by checksum. The `media:purge-jpeg-variants` command reports legacy JPEG variants without writing unless `--apply` is passed.

The admin media library and shared media picker use resumable chunk sessions for larger images and videos. Session metadata and received chunk indexes are stored in `media_upload_sessions`; temporary chunks live under private application storage, are streamed during assembly, and are deleted after completion, cancellation or expiry. Failed sessions and assemblies abandoned beyond their configured timeout are cleaned by the scheduler. The browser retries transient failures, resumes a matching selection after interruption, and reduces chunk size after a rejected request. The final file still passes through the same MIME, size, image-sanitization, checksum and media-storage pipeline as a single-request upload. CMS size limits are bounded by `config/media.php`; server diagnostics report PHP limits and storage health, while reverse-proxy request limits require separate operator configuration.

Media may be uploaded by staff (`uploaded_by`). Media is soft-deleted, and media referenced by a non-deleted article cannot be deleted. The `media:report-orphans` command is read-only and reports missing backing files and orphaned records.

Video uses a hybrid model. `external_videos` stores YouTube and Facebook videos: provider, provider video ID, original URL, embed URL, title, description, thumbnail, duration, caption and credit. Limited self-hosted video is stored as media with `media_type = video`, subject to a size limit in site settings, with no transcoding or streaming infrastructure in version 1. `article_media` can attach either a media item or an external video (exactly one of the two per row). The TipTap editor offers image, embedded-video and caption blocks drawing from the same library.

Photo galleries have their own status (`draft`, `published`, `archived`) and ordered items with captions.

## 13. Homepage and breaking news

The homepage is built from `homepage_sections`, each with a name, slug, layout type, display order, maximum items and active flag. Each section has a `source_type`: `manual` (editors choose and order stories), `latest` (newest published articles, used for সর্বশেষ সংবাদ) or `category` (newest published articles in a linked category, with optional manual pins on top). Initial sections: প্রধান সংবাদ, আজকের গুরুত্বপূর্ণ খবর, সর্বশেষ সংবাদ, বাংলাদেশ, রাজনীতি, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, বিনোদন, বিশেষ প্রতিবেদন.

`homepage_items` place articles in sections with display order, featured flag, optional start and end times, and the editor who added them. Editors select lead and featured stories, reorder by drag and drop, add and remove stories, schedule placements and control the item count. Only published articles render; an item whose article is archived disappears automatically. The rendered homepage is cached and invalidated whenever a section, item or included article changes.

`breaking_news` is the single source of truth for the ticker; `articles.is_breaking` does not exist. Each entry references an article and has an optional custom ticker headline, display order, start and end times and an active flag. The ticker shows only active, in-window entries whose article is currently published. Removing an article from the ticker never changes its publication status.

`notice_strips` stores individually ordered public announcements with inline TipTap JSON, derived plain text, a speed (`slow`, `normal`, `fast`), an active flag and optional UTC start/end times. The editor permits exactly one paragraph containing text with bold, italic, underline and safe `http`, `https` or `mailto` links; block nodes, multiple paragraphs, embedded media, hard breaks and unknown attributes are rejected. Only active notices within their time window render, in display order, directly below the public navigation and above the breaking ticker. Public pages receive a lazy Inertia prop backed by a 30-second MySQL-backed cache; admin and reader pages do not receive the public list. Every audited create, edit, toggle, delete and reorder invalidates that cache. The marquee includes a keyboard-accessible pause control, pointer drag, hover/focus/visibility/offscreen pausing and a static draggable mode for reduced-motion preferences.

## 14. Reader engagement

Comments belong to an article and may reply to another comment (`parent_id`), displayed two levels deep. A comment comes either from a registered reader (`reader_id`) or a guest (`guest_name` and `guest_email`), never both, enforced by a check constraint. Statuses: `pending`, `approved`, `rejected`, `spam`, `hidden`. Every comment starts as `pending` and appears publicly only after approval. Moderation records the moderator, time and note. Comment submission is rate-limited and stores a hashed IP for abuse control, not a raw IP. Articles with `allow_comments = false` accept none. Bulk moderation accepts at most the configured number of distinct IDs, validates the whole selection before writing, and updates in bounded chunks transactionally.

Bookmarks belong to readers, unique per reader and article.

Newsletter subscribers record email, name, consent time and unsubscribe time, with double opt-in confirmation. Confirmation tokens have a configurable lifetime, are cleared on success and are backfilled with a fresh expiry for pending subscribers during migration. Invalid and expired tokens receive the same generic 404 response. Unsubscribe links use GET-to-confirm and POST-to-act; repeat POST is idempotent, and a resubscription rotates the unsubscribe token and requires double opt-in again. `newsletter:prune-pending` runs daily and removes subscribers whose confirmation expired beyond the configured retention period. Sending is a queued job; the delivery provider is chosen at implementation time.

## 15. Advertising

Advertising is kept fully separate from editorial content.

`ad_campaigns` hold the advertiser, dates, status and budget in BDT. `advertisements` belong optionally to a campaign and have an `ad_type`: `image_banner`, `html_code`, `network_unit` or `video` (reserved for later). Network units reference `ad_networks`, which store the provider (for example Google AdSense), publisher identifier, configuration JSON and active flag. `ad_placements` map an advertisement to a placement key (for example `home_top`, `article_inline_1`, `sidebar_1`) and page type, with dates, order and active flag.

Sponsored content is an article with `is_sponsored = true` and a sponsor name. It uses the same direct-posting lifecycle and is labelled visibly as sponsored (বিজ্ঞাপন / স্পনসর্ড) on cards, article pages and structured data. Ad slots reserve their space to avoid layout shift, and ad-network scripts are loaded only from allow-listed domains in the content security policy.

## 16. Notifications, audit, settings and analytics

Internal notifications use Laravel's native database notifications table. Current notifications cover publication, failed scheduled publishing and new comments awaiting moderation. Comment moderators are resolved from active, non-deleted staff with `comments.moderate`; historical review notification records remain readable but are not newly dispatched.

`audit_logs` record actor, action, entity type and ID, old and new values (JSON), IP address and user agent. They are append-only: the application exposes no update or delete for them. Every mutating admin route must be represented in `config/audit.php` with its audit action or a documented exemption; transactional actions write their audit records in the same transaction.

`site_settings` are key-value pairs with JSON values, cached and invalidated on change, covering site identity, contact details, social links, robots rules, upload limits, comment rules, the public numeral preference and other editable display preferences. Day-period boundaries are not editable settings; they live in `config/jananews.php`.

`article_views` record article, time, a visitor hash, referrer domain and device type. The visitor hash is a one-way hash of IP and user agent salted with a daily-rotating key, so no raw IP is stored. Views are written through the queue. If volume grows, a daily aggregate table is added; the raw table can then be pruned.

## 17. Bangla display conventions

Public human-readable dates and numbers use Bangla numerals by default (`display.numerals = bn`); setting it to `en` uses ASCII digits while retaining Bangla month, weekday and day-period names. Machine values (ISO dates, sitemap/feed timestamps, structured data, URLs and IDs) always use ASCII digits. Both modes use Bangla Gregorian month names, Asia/Dhaka display time and the ৳ currency sign. Examples: ১০ ডিসেম্বর ২০২৬ and 10 ডিসেম্বর 2026.

The optional secondary calendar is বঙ্গাব্দ using the revised Bangladesh calendar (2019 revision): the year starts on 14 April; বৈশাখ to আশ্বিন have 31 days; ফাল্গুন has 29 days, or 30 in a Gregorian leap year; the rest have 30. Under this calendar 10 December 2026 is ২৫ অগ্রহায়ণ ১৪৩৩, and 16 December is always ১ পৌষ.

Times use the 12-hour clock with day-period labels configured in `config/jananews.php`: ভোর (04:00–05:59), সকাল (06:00–11:59), দুপুর (12:00–14:59), বিকেল (15:00–17:59), সন্ধ্যা (18:00–19:59), রাত (20:00–03:59). Example: দুপুর ২:৩০ মিনিট or দুপুর 2:30. Day-period ranges are code configuration, not editable site settings.

The formatting logic is implemented once in PHP (for SSR metadata, RSS, sitemaps and emails) and once in TypeScript (for React), with a shared test fixture of dates so both produce identical output. Machine-readable values (structured data, sitemaps, `datetime` attributes) always use ISO 8601 with ASCII digits.

## 18. Database conventions

MySQL 8.0+, InnoDB, utf8mb4 with the utf8mb4\_unicode\_ci collation (or utf8mb4\_0900\_ai\_ci after Bangla sorting tests). Primary keys are BIGINT UNSIGNED auto-increment, except Laravel's native notifications table, which keeps its UUID key. Names are snake\_case; pivot tables are named singular-singular in alphabetical order where Laravel expects it, and as listed here otherwise.

All timestamps are stored in UTC and converted to Asia/Dhaka for display. Soft deletes apply to users, readers, contributors, articles, media and external videos. Corrections, slug history and audit logs are append-only and never soft-deleted. Every foreign key is declared explicitly with RESTRICT, SET NULL or CASCADE chosen per relationship in the schema deliverable; history tables use RESTRICT so history cannot be orphaned.

Article body is a JSON column; `body_plain_text` is a LONGTEXT generated by the application on every save from the TipTap JSON. Search uses a FULLTEXT index on (title, summary, body\_plain\_text) of the articles table with the ngram parser, because Bangla words are not reliably split by the default parser. Bangla search quality is validated with real queries before launch; a dedicated search engine is added only if MySQL proves insufficient.

The articles and article\_revisions tables reference each other (version pointers and article\_id). Migrations create both tables first and add the version-pointer foreign keys in a later migration.

## 19. Final table inventory

| Module                 | Tables                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Identity               | users                                                                                                               |
| Readers                | readers (plus reader password resets and sessions through Laravel)                                                  |
| Contributors           | contributors                                                                                                        |
| Editorial              | articles, article\_authors, article\_categories, article\_tags, article\_media, article\_slug\_history, corrections |
| Taxonomy               | categories, tags                                                                                                    |
| Geography              | divisions, districts, upazilas, article\_locations                                                                  |
| Media                  | media, galleries, gallery\_items, external\_videos                                                                  |
| Homepage               | homepage\_sections, homepage\_items                                                                                 |
| Breaking news          | breaking\_news                                                                                                      |
| Notice strips          | notice\_strips                                                                                                      |
| Engagement             | comments, bookmarks, newsletter\_subscribers                                                                        |
| Advertising            | ad\_campaigns, advertisements, ad\_placements, ad\_networks                                                         |
| Notifications          | notifications                                                                                                       |
| System                 | audit\_logs, site\_settings                                                                                         |
| Analytics              | article\_views                                                                                                      |
| Laravel infrastructure | sessions, password\_reset\_tokens, jobs, job\_batches, failed\_jobs, cache, cache\_locks                            |

Columns for the tables changed or added by the decisions:

**articles**: the live article content and state are stored directly on this table. Its lifecycle fields include `status` (`scheduled`, `published`, `archived`), `published_at` (public date), `go_live_at` (visibility date), timestamps and `deleted_at`; content and relation pivots are persisted directly by transactional Actions. Current columns are defined by the migrations; revision/workflow pointers do not exist.

**article\_authors**: article\_id, contributor\_id, author\_order, contribution. Unique: article\_id + contributor\_id.

**article\_categories**: article\_id, category\_id, is\_primary, primary\_marker (generated), created\_at.

**article\_slug\_history**: id, article\_id, old\_slug, new\_slug, changed\_by, created\_at.

**article\_media**: id, article\_id, media\_id (nullable), external\_video\_id (nullable), display\_order, caption\_override, created\_at. Exactly one of media\_id and external\_video\_id is set.

**corrections**: id, article\_id, corrected\_by, correction\_note, previous\_text, corrected\_text, is\_public, created\_at.

**contributors**: id, user\_id (nullable, unique), name, name\_en, slug (unique), designation, bio, profile\_media\_id, contributor\_type, is\_active, created\_at, updated\_at, deleted\_at.

**readers**: id, name, email (unique), phone, password\_hash, avatar\_media\_id, is\_active, email\_verified\_at, remember\_token, created\_at, updated\_at, deleted\_at.

**comments**: id, article\_id, parent\_id, reader\_id (nullable), guest\_name, guest\_email, body, status, ip\_hash, user\_agent, moderated\_by, moderated\_at, moderation\_note, created\_at, updated\_at.

**bookmarks**: id, reader\_id, article\_id, created\_at. Unique: reader\_id + article\_id.

**media**: id, uploaded\_by (nullable), uploaded\_by\_reader\_id (nullable), original\_name, file\_name, storage\_path, mime\_type, file\_extension, file\_size, width, height, duration\_seconds, variants (JSON), alt\_text, caption, credit, media\_type, checksum, created\_at, updated\_at, deleted\_at.

**external\_videos**: id, provider, provider\_video\_id, original\_url, embed\_url, title, description, thumbnail\_media\_id, duration\_seconds, caption, credit, created\_by, created\_at, updated\_at, deleted\_at. Unique: provider + provider\_video\_id.

**homepage\_sections**: adds source\_type and source\_category\_id to the original columns.

**breaking\_news**: id, article\_id, headline\_override, display\_order, starts\_at, ends\_at, is\_active, created\_by, created\_at, updated\_at.

**advertisements**: id, campaign\_id (nullable), ad\_network\_id (nullable), title, ad\_type, media\_id, target\_url, html\_code, network\_slot\_code, status, created\_at, updated\_at.

**ad\_networks**: id, name, provider, publisher\_id, config (JSON), is\_active, created\_at, updated\_at.

All other tables keep the columns from the original specification, with `updated_at` added where a table is editable. Exact data types, nullability, defaults and foreign-key actions are defined in the schema deliverable.

## 20. Security

Staff and readers authenticate through separate guards, sessions and password-reset flows; a reader session can never reach `/admin`. Staff sign in with email or phone and a password. Deactivating a staff account removes that account's database sessions. Reader email verification remains a signed verification link sent after registration or for an unverified login. Passwords use Laravel's default hashing.

Two-factor authentication, emailed login/registration codes, OTP settings, and recovery codes were removed in Chunk 50. There are no 2FA requirements or `security.*` authentication settings.

The application relies on Laravel's CSRF protection, Eloquent parameter binding against SQL injection, and escaping by React. TipTap JSON is rendered through an allow-list of node and mark types, links are sanitized, and embeds accept only approved providers. Advertisement HTML is the only raw HTML rendered, and only for holders of advertisements.manage.

Login, registration, password reset, comment, search and newsletter endpoints are rate-limited. Public validation is Bangla-only; admin validation follows the selected admin locale, with messages and attributes stored in both `lang/en` and `lang/bn`. Uploads are validated as in section 12 and served from a directory with script execution disabled. Sessions are secure, HTTP-only and same-site. The site runs over HTTPS with HSTS and a content security policy. Server file permissions are restricted. The database is backed up automatically every day with point-in-time binary logs, media is backed up off-server, and restores are tested periodically.

## 21. Non-functional requirements

Mobile-first responsive UI; SSR for public pages; fast loading on low-bandwidth connections through responsive images, lazy loading, a small JavaScript bundle on public pages and Bangla web fonts subset and served with font-display swap; full Bangla Unicode support; CDN-compatible cache headers and asset URLs; MySQL-backed page-fragment and query caching with event-driven invalidation; reliable scheduled publishing; error monitoring and log aggregation; and deployment that can scale horizontally behind a load balancer later, with media moved to shared storage at that point.

Automated tests cover staff authentication and permissions, direct article posting/sorting/deletion, scheduled publishing, slug redirects, comment moderation, newsletter token lifecycle, localization, display formatting and Bangla date formatting.

## 22. Clarifications made in this document

These points are retained as historical design decisions and do not override the current implementation summary in section 1.

1. Request revision marks the frozen revision `rejected`, with the action recorded in the workflow log, and creates a new working draft.
2. A writer may withdraw a submission back to `draft` while it is still unclaimed.
3. The implementation uses one staff access level; workflow state and claim ownership, rather than a permission matrix, constrain article transitions.
4. Slugs are not unique, because the article ID is the identity.
5. Homepage sections gain `source_type` so সর্বশেষ সংবাদ and category blocks can fill automatically, with manual pins.
6. Categories gain a `kind` flag so the menu can contain generated views alongside editorial categories.
7. Sponsored content is marked through `is_sponsored` and `sponsor_name` on articles and revisions.
8. Laravel's native notifications table is used, keeping its UUID primary key.
9. The default material-change body threshold is 15 percent.
10. The বঙ্গাব্দ example in the decisions document gave ২৬ অগ্রহায়ণ ১৪৩৩ for 10 December 2026; under the revised Bangladesh calendar it is ২৫ অগ্রহায়ণ ১৪৩৩.

## 23. Next deliverables

In order, before production code:

1. Complete ERD covering every table in section 19.
2. Exact MySQL table definitions: column types, nullability, defaults, primary and foreign keys with their ON DELETE actions, unique constraints, check constraints and indexes.
3. Migration execution order, including the deferred version-pointer foreign keys.
4. Eloquent model and relationship specification.
5. Seeders: categories, homepage sections and Bangladesh geography, plus local demo content.
6. Workflow and publish action specification with Policy methods.
7. Laravel module directory structure in full.
8. Inertia page and component architecture for the public site and CMS, including SSR configuration.
9. Route and controller specification for both interfaces, plus any external API.
10. Authentication specification for staff and reader guards.
11. SEO and SSR implementation plan: metadata, structured data, sitemaps, feeds and caching.
