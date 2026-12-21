# Shared Hosting Operations Verification

## Queue and scheduler

1. Create a test scheduled article and confirm it publishes within two minutes.
2. Submit a test comment and confirm moderator notification processing.
3. Create a media variant and confirm the queue processes it.
4. Inspect `failed_jobs`; it must remain empty after successful jobs.

## Backups

1. Log in as the super admin.
2. Open Site Settings and download the backup ZIP.
3. Confirm `database.sql` exists and `media/` contains media files.
4. Restore the SQL and media into a disposable test database/storage target.
5. Download the backup again after the temporary archive is sent and confirm no archive remains in temporary storage.

## External service failures

1. Test mail delivery with a disposable address.
2. Disable the mail transport in staging and confirm reset/comment/newsletter flows fail with a clear error rather than silent success.
3. Remove a media file and confirm public fallback behavior.
4. Remove/disable an external video and confirm the facade remains safe.
