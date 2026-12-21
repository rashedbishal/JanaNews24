# Audit Coverage and Limitations

## Coverage

- Architecture and 175-route inventory.
- Public, reader, and admin page inventory.
- 277 application PHP files and 61 frontend page files discovered.
- 63 migration files discovered and key schema migrations reviewed.
- 52 PHP test files discovered.
- 27 frontend test files executed.
- 279 PHP tests executed successfully.
- 98 frontend tests executed successfully.
- 7 Playwright browser and axe accessibility tests executed successfully.
- Composer and npm dependency audits.
- Local read-only HTTP smoke tests for major public and guest routes.
- Static cross-check of frontend, Wayfinder routes, controllers, Actions, requests, permissions, models, migrations, caches, and SEO.

## Not inspected or not safely executed

- Live production database records.
- Production server configuration, reverse proxy, WAF, CDN, SSL/TLS, DNS, and HSTS.
- Real SMTP/mail provider delivery.
- Object storage/CDN behavior.
- Real queue worker supervision.
- Production logs/APM/error rates.
- Google Search Console, Bing Webmaster Tools, and Google News status.
- Paid third-party integrations or credentials.
- Real browser automation/screenshots.
- Full role × permission live matrix.
- Real load, Core Web Vitals, and slow-query measurements.
- Backup restore/recovery objectives.

## Tools unavailable or not used

- No browser automation tool was available for this session.
- No production credentials or external monitoring dashboards were available.
- No external deployment host was accessible.
- No destructive migration, database write, or production operation was executed.

## Test database

`phpunit.xml` sets `DB_CONNECTION=mysql` and `DB_DATABASE=jananews_test`. No developer-database migration or migration:fresh was run.
