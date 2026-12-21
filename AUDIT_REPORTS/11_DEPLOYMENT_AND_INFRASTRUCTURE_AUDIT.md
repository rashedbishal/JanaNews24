# Deployment and Infrastructure Audit

## Configuration

Laravel 13.46.0, PHP 8.5 locally, MySQL, database cache/session/queue, file logs, and public/media storage links are configured. `.env.example` defaults to MySQL, database sessions/cache/queue, log mail, and public media.

## CI finding

**DEP-001 — High, confirmed:** [.github/workflows/tests.yml](</home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/.github/workflows/tests.yml>) runs `composer setup` but no MySQL service, database, credentials, or test DB provisioning is configured. `composer setup` attempts `php artisan migrate --force`, so CI is likely to fail on a clean runner.

## Scheduler

The scheduler includes:

- Article publication every minute.
- Moderator comment notifications every 15 minutes.
- Analytics aggregation daily at 01:00 Asia/Dhaka.
- Upload pruning daily/hourly.

## Queue

Database queue is the default. Queue jobs include article sitemap refresh, analytics jobs, image variants, notifications, and comment moderation. No repository evidence was found for queue-worker supervision or failed-job alerting.

## Deployment gaps

- No Docker/compose or production hosting manifest.
- No health-check consumer beyond `/up`.
- No backup/restore scripts or restore-drill schedule.
- No monitoring/APM/error-budget configuration.
- No production security-header configuration.
- No CDN/WAF configuration.
- No asset-cache and immutable-build policy evidence.
- No explicit migration deployment/rollback procedure.
- No test database provisioning in CI.

## Dependency findings

`composer audit --locked` found 33 advisories affecting 8 locked packages. `npm audit --omit=dev` found zero production npm vulnerabilities.
