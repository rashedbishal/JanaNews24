# Chunk 43 — Media upload audit

## Scope and safety

This is the pre-fix audit for the media upload hardening and WebP work. No
application code or database records were changed. Database checks were
read-only. The failure reproductions used temporary in-memory files and stopped
before the media storage write or database transaction.

## PDF upload failure

Both current upload surfaces reach the same endpoint and action:

- The media-library form posts to `admin.media.store`.
- The media-picker upload tab posts to `admin.media.store` using `fetch`.
- `MediaController::store()` passes each file to `StoreUploadedMedia::handle()`.

The action's MIME allow-list classifies `application/pdf` as `document`. It then
calls `maximumBytes(MediaType::Document)`, which requires the
`uploads.max_document_mb` setting. That setting is absent in the configured
database, so the action throws:

```text
LogicException: Required upload setting [uploads.max_document_mb] is missing.
```

The exception is not handled by the controller, so an HTTP upload request
surfaces as a server error. The action checks this setting before sanitizing,
opening a DB transaction, or writing to the media disk; the reproduction created
neither a media row nor a stored file. The current seeder does define this
setting, but the inspected database contains only the image and video limits.

The media-library and picker inputs both advertise PDF, image, and video
formats. Neither submits a required media type; the picker `type` is optional
and currently filters the library only.

## Additional upload-path checks

A four-byte JPEG-signature fixture is recognized by `finfo` as `image/jpeg`,
but GD cannot decode it. `ImageSanitizer` emits a PHP warning and the action
throws `RuntimeException: The uploaded image could not be decoded.` This also
escapes as a server error rather than a validation response. GIFs bypass image
decoding entirely in the sanitizer.

Current handling and gaps:

- MIME is detected server-side and checked against the filename extension.
- PDF is accepted as a document; MP4 and WebM are accepted as video.
- Images are re-encoded to their existing format, not WebP. GIF is returned
  unchanged to preserve animation.
- The asynchronous variants job generates WebP widths and a JPEG fallback for
  the 1024-pixel variant. Job failures are rethrown.
- No image pixel limit is checked before decoding. Video content is checked by
  detected MIME and extension, not by decoding the media container.
- The checksum is computed from the sanitized file, rather than the original
  uploaded bytes.
- Runtime PHP limits are `upload_max_filesize=2M`, `post_max_size=8M`, and
  `memory_limit=128M`; the database image/video limits are 10 MB and 200 MB.
  Requests exceeding PHP's limits can therefore fail before the application
  limits are reached.
- An in-memory Imagick experiment successfully encoded a two-frame GIF as a
  two-frame WebP. This confirms support in the inspected runtime, not that
  Imagick is installed in every deployment environment.

## Upload UI entry points

| Surface                                                               | Current behavior                                                                                                                                                                                                     |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin media library (`resources/js/pages/admin/media/index.tsx`)      | Inertia `useForm` upload; accepts JPEG, PNG, WebP, GIF, MP4, WebM, and PDF; submits only `files`.                                                                                                                    |
| Admin media picker (`resources/js/components/admin/media-picker.tsx`) | `fetch` upload; accepts the same formats; submits only `files`. Its `type` prop is optional and is used for library filtering, not upload validation.                                                                |
| Image picker callers                                                  | Featured article image, TipTap inline image, gallery cover/items, contributor photo, category image, and external-video thumbnail request images in the library. Their upload tabs still accept every listed format. |
| Article attachment picker                                             | Omits `type`, so its library can include any media type and its upload tab accepts images, videos, and PDFs. This attachment is persisted in `article_media`.                                                        |
| Video upload                                                          | There is no separate video-only upload UI. Video files can currently be uploaded through the media library or an unrestricted picker. External video embeds use a separate provider flow.                            |

No separate image or video upload endpoint was found.

## Media-ID entry points and current validation

| Reference                                              | Expected type           | Current enforcement and UI                                                                                                                                                                 |
| ------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `articles.featured_media_id`                           | Image                   | Request requires an existing, non-deleted image; article builder checks image type. Admin uses an image picker.                                                                            |
| TipTap `body` image node `attrs.mediaId`               | Image                   | Request checks that referenced media exists; article builder additionally checks image type and that `src` matches the media URL. Uses an image picker.                                    |
| `article_media.media_id` / `attached_media.*.media_id` | Image or video file     | Request checks existence and non-deleted status but not media type; the builder snapshots the ID without checking the media record/type. The article attachment picker has no type filter. |
| `galleries.cover_media_id`, `gallery_items.media_id`   | Image                   | Requests enforce image type and non-deleted status; gallery forms use image pickers.                                                                                                       |
| `contributors.profile_media_id`                        | Image                   | Request enforces image type but does not exclude soft-deleted rows; contributor form uses an image picker.                                                                                 |
| `categories.image_media_id`                            | Image                   | Request enforces image type but does not exclude soft-deleted rows; category form uses an image picker.                                                                                    |
| `external_videos.thumbnail_media_id`                   | Image                   | Request enforces image type and non-deleted status; form uses an image picker.                                                                                                             |
| `advertisements.media_id`                              | Image for image banners | Controller checks image type after request validation; UI accepts a numeric ID rather than using the picker.                                                                               |
| `site_settings.site.logo_media_id`                     | Image                   | Request checks only that the ID exists; it does not enforce type or exclude soft-deleted rows. UI accepts a numeric ID. No separate OG-image media ID was found.                           |
| `readers.avatar_media_id`                              | Image                   | Reader request enforces image type and non-deleted status; profile UI accepts a numeric ID and has no media upload/picker path.                                                            |
| `users.avatar_media_id`                                | Image                   | Database column exists, but no current staff-avatar form/request or upload path was found.                                                                                                 |

## Read-only database inventory

The configured database currently contains 80 media rows, all `image/jpeg`
with `media_type=image`; no video or document rows were found. The site logo
setting is null. `uploads.max_image_mb` and `uploads.max_video_mb` are present;
`uploads.max_document_mb` is missing.

The following non-null media references were checked for a missing, soft-deleted,
or unexpected-type media row. All checked references were valid:

| Reference                 | Count | Invalid |
| ------------------------- | ----: | ------: |
| Advertisements            |    11 |       0 |
| Article media attachments |     1 |       0 |
| Article featured images   |   148 |       0 |
| Category images           |    13 |       0 |
| Contributor profiles      |     8 |       0 |
| External-video thumbnails |     5 |       0 |
| Gallery covers            |     6 |       0 |
| Gallery items             |    42 |       0 |
| Reader avatars            |     6 |       0 |
| Staff avatars             |     0 |       0 |

The article-body scan found 49 unique TipTap image media IDs; none were missing,
soft-deleted, or non-image media.

## Audit conclusion

The PDF 500 is caused by a document-size setting lookup that can never be
satisfied in the inspected DB. The two upload UIs share the same vulnerable
action, and both currently allow PDFs without sending an expected type. Beyond
that failure, malformed image bytes also escape as server errors; GIF decoding,
pre-decode pixel limits, consistent ID/type checks, and WebP conversion remain
gaps. No existing media references in the inspected database require repair.
