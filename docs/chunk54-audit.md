# Chunk 54 Audit

## Permission dependencies

The enum is the single source of truth. CRUD/view, edit/upload, and moderation dependencies are represented in `AdminPermission::requires()` and expanded transitively by `withDependencies()`.

| Permission                             | Routes or actions unlocked                        | Prerequisites                |
| -------------------------------------- | ------------------------------------------------- | ---------------------------- |
| `articles.create`                      | Article create/store; lookup access used by forms | `articles.view`              |
| `articles.edit`                        | Article edit/update                               | `articles.view`              |
| `articles.archive`                     | Archive/post-again actions                        | `articles.view`              |
| `articles.correct`                     | Correction actions                                | `articles.view`              |
| `categories.*` CRUD/reorder            | Category management routes                        | `categories.view`            |
| `tags.*` CRUD                          | Tag management routes/search                      | `tags.view`                  |
| `contributors.*` CRUD                  | Contributor management routes                     | `contributors.view`          |
| `media.edit` / `media.delete`          | Media metadata/deletion                           | `media.view`, `media.upload` |
| `galleries.*` and gallery-item actions | Gallery management                                | `galleries.view`             |
| `videos.*`                             | External video management                         | `videos.view`                |
| `homepage.*`                           | Homepage sections/items                           | `homepage.view`              |
| `breaking_news.*`                      | Breaking-news management                          | `breaking_news.view`         |
| `notice_strips.*`                      | Notice-strip management                           | `notice_strips.view`         |
| `comments.moderate`                    | Comment moderation                                | `comments.view`              |
| `advertising.*` CRUD                   | Advertising management                            | `advertising.view`           |
| `newsletter.export`                    | CSV export                                        | `newsletter.view`            |
| `settings.edit`                        | Settings mutation                                 | `settings.view`              |

The safety net in `User::hasPermission()` requires both the requested permission and all direct prerequisites.

## Database counts

- Users with `bio` longer than 500 Unicode characters: **0**.
- Readers with `avatar_media_id` not null: **6**.
- Reader avatar media IDs: **66, 67, 68, 69, 70, 71**.
- Those avatar media file paths were not present on the configured `media` disk.
- Media rows with `uploaded_by_reader_id` not null: **0**.

## Migration verification

A throwaway `jananews_migration_check` MySQL database was created and ran the complete migration chain. `migrate:rollback --step=1` restored both reader/avatar columns; migrating again removed `readers.avatar_media_id` and `media.uploaded_by_reader_id`. The throwaway database was dropped.
