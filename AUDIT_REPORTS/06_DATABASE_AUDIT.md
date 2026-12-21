# Database Audit

## Schema summary

The MySQL schema contains 63 migration files covering users, readers, media, staff permissions, contributors, taxonomy, geography, articles and live pivots, corrections, galleries, homepage, breaking news, comments, newsletter, advertising, notifications, audit, settings, analytics, and chunked media sessions.

Positive controls include:

- Explicit foreign keys and cascade/null/restrict policies.
- Unique constraints for slugs, emails, pivots, and settings keys.
- Composite indexes on article, comment, view, and media tables.
- Full-text article search on MySQL.
- UTC datetimes.
- Soft deletes for major entities.
- Transactions for multi-step mutations.

## Confirmed integrity finding

**DB-001 — Medium:** [DeleteMedia.php](</home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Media/Actions/DeleteMedia.php>) checks `advertisements.media_id` but not `advertisements.mobile_media_id`, which was added in [2026_12_15_000002_add_mobile_media_to_advertisements_table.php](</home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/database/migrations/2026_12_15_000002_add_mobile_media_to_advertisements_table.php>). A mobile-only advertisement image can therefore be soft-deleted and referenced as a missing media row.

## Potential integrity gaps

1. Central media reference checks should be generated or maintained as an exhaustive list of every media foreign key.
2. `media_upload_sessions.media_id` should be considered as a transient reference or removed by pruning completed sessions.
3. Soft-deleting referenced media can leave stale application references outside the central check.
4. Legacy and removed workflow migrations remain in migration history; fresh migration succeeded in prior validation, but upgrade/backfill behavior needs a clean MySQL upgrade rehearsal.

## Transaction observations

Article posting/editing, account management, media upload completion, gallery operations, advertising, settings, and comment submission use transactions or Action-level state controls. Some external effects occur after commit, which is appropriate but requires queue/mail retry behavior.

## Query and index observations

- Article listing fields and search have appropriate indexes.
- Article category breadcrumbs use repeated parent lookups.
- Search uses MySQL boolean FULLTEXT and only adds MySQL-specific logic in the migration/service.
- Public listing caches reduce repeated database work but invalidation must remain exhaustive across every publication/article/content mutation.
- Real N+1 query counts, lock waits, deadlocks, and slow-query data were not available.

## Migration/seed observations

The migration history contains destructive backfill/removal migrations for former article-review and 2FA features. The current schema is not a simple fresh-install-only system; upgrades should be rehearsed on database snapshots with rollback and restore plans.
