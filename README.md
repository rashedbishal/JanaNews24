# JanaNews24

Bangla news portal and editorial CMS built as a Laravel modular monolith.

## Requirements

- PHP 8.3 or later with the `pdo_mysql` extension
- MySQL 8.0 or later
- Node.js 20 or later
- Composer and npm

## Setup

Create MySQL databases named `jananews` and `jananews_test`, configure the
connection credentials in `.env`, and run:

```sh
composer setup
```

`composer setup` installs the locked PHP and JavaScript dependencies, creates
the application key, runs migrations and builds frontend assets. It does not
change package versions.

Sessions, queues, and cache use the MySQL-backed `sessions`, `jobs`, and `cache`
tables by default. No Redis server or PHP Redis extension is required.

### Temporary local SQLite

For short-lived local development, set `DB_CONNECTION=sqlite` and set
`DB_DATABASE` to the absolute path of `database/database.sqlite`, then run
`php artisan migrate`. SQLite skips the MySQL-only ngram search index and
post-creation check constraints; use MySQL to verify those behaviors and for
production.

Article-view tracking queues privacy-safe view records and requires the
application queue worker and Laravel scheduler to be running. Raw view records
are retained for 90 days by default; set `ANALYTICS_RAW_RETENTION_DAYS` to
change the retention period. Daily aggregates are retained after raw records
are pruned.

### MySQL full-text search

Bangla article search uses MySQL's ngram full-text parser. Configure the MySQL
server with a two-character ngram token size:

```ini
[mysqld]
ngram_token_size=2
```

Restart MySQL after changing this setting. If the full-text index was created
with a different token size, rebuild it after the server restart; changing the
setting alone does not re-tokenize existing indexes.

### Geography seed data

`DatabaseSeeder` requires verified JSON files at
`database/data/geography/divisions.json`, `districts.json`, and `upazilas.json`.
No district or upazila data is bundled or generated. Each file must be a JSON
array of objects: divisions use `name` and `name_en`; districts also require
`division_name_en`; upazilas also require `district_name_en`. A `slug` is
optional and is generated from `name_en` when omitted. `migrate:fresh --seed`
fails clearly until these verified datasets are supplied.

## Development

```sh
composer dev
```

## Media storage

The `media` disk stores files in `storage/app/media` and serves them under
`/media`. Run `php artisan storage:link` to create the public symlink. In
production, configure the web server to expose `/media` from that storage
directory instead, with script execution disabled. For Nginx, reject executable
extensions under the media URL before the general PHP handler:

```nginx
location ~* ^/media/.*\.(php|phtml|phar|cgi|pl|py|sh)(/|$) {
    return 404;
}

location /media/ {
    try_files $uri =404;
}
```

### Large upload limits

The admin media library and shared media picker use resumable, three-way
chunked uploads for files larger than the configured chunk size (512 KiB by
default). Each part is stored temporarily in private application storage and
assembled into the existing media-processing pipeline only after all parts are
verified. The application stores each upload's owner, expiry and received
parts in `media_upload_sessions`; apply its migration during deployment, not
from an application request. Expired and failed sessions are cleaned by the
Laravel scheduler (`php artisan schedule:run`).

The upload settings page controls the CMS image and video size ceilings. The
hard ceilings default to 100 MiB for images and 2,048 MiB for videos; operators
can adjust them with `MEDIA_ABSOLUTE_MAX_IMAGE_MB` and
`MEDIA_ABSOLUTE_MAX_VIDEO_MB`. Chunk sizes default to 512 KiB and are bounded
by `MEDIA_UPLOAD_MIN_CHUNK_BYTES` (128 KiB) and
`MEDIA_UPLOAD_MAX_CHUNK_BYTES` (1 MiB). Sessions left in assembly for more than
`MEDIA_UPLOAD_ASSEMBLY_TIMEOUT_MINUTES` (180 minutes) are treated as abandoned
and cleaned. Configure PHP memory and temporary
storage for the image-processing workload. PHP `upload_max_filesize` and
`post_max_size` are shown in admin diagnostics; reverse-proxy body-size limits
must be checked separately because PHP cannot report them.

## Inertia SSR

Build the SSR bundle with:

```sh
npm run build:ssr
```

Start the Inertia v3 SSR server with:

```sh
php artisan inertia:start-ssr
```

Keep the SSR server running alongside the application in development and
production. In production, run it under a process supervisor so it starts on
boot and restarts if it exits. For example, a Supervisor program configuration:

```ini
[program:jananews-inertia-ssr]
directory=/var/www/jananews
command=php artisan inertia:start-ssr
user=www-data
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
stdout_logfile=/var/log/jananews/ssr.log
stderr_logfile=/var/log/jananews/ssr-error.log
```

Replace the directory and log paths with the deployment paths. The public
category navigation is cached and invalidated when categories change. Anonymous
public responses use `Cache-Control: public, max-age=60` by default; configure
`PUBLIC_CACHE_MAX_AGE` to change this value. Authenticated, flashed, and error
responses are not publicly cached. Bangla fonts are bundled into the Vite build
and served from the application rather than a browser-side font CDN. Anonymous
public GET/HEAD requests without an existing session cookie use a request-only
session and do not emit session or CSRF cookies; writes continue through the
normal session and CSRF middleware.

## SEO feeds

The public portal serves `/sitemap.xml`, monthly article and category/contributor
sitemaps, `/sitemap-news.xml`, `/rss` and `/rss/{categorySlug}`. `/robots.txt`
uses the `robots.rules` site setting and always includes the admin/account/search
disallows and the sitemap URL.

## Audit and site settings

Staff with `audit_logs.view` can inspect and filter the append-only audit log at
`/admin/audit-logs`; there are no edit or delete routes. Staff with
`settings.manage` can manage grouped site, contact, social, SEO, upload,
comment, display, editorial, and static-page settings at `/admin/settings`.
Public static pages are available at `/about`, `/contact`, `/privacy-policy`,
and `/editorial-policy`; their rich text is rendered through the safe article
body renderer. Configure the `contact.email` site setting to enable the
throttled, honeypot-protected contact form and choose its recipient.

## Checks

```sh
composer test
npm run check
npm run types:check
npm run test
```

`php artisan test` uses the separate `jananews_test` database configured in
`phpunit.xml`. Tests rebuild its schema, so never configure it to use the
development database.
