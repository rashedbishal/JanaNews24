# Hostinger Shared Hosting Deployment

## Production environment

- Use PHP 8.3 or newer and MySQL 8.
- Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://your-domain.example`, `SESSION_SECURE_COOKIE=true`, and `PULSE_ENABLED=true`.
- Set `PULSE_PATH=admin/pulse`.
- Set `DB_SLOW_QUERY_LOG_MS=500` to log queries slower than 500 ms.
- Use HTTPS and a valid certificate. Set `SESSION_SAME_SITE=lax`.
- Set `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, and `SESSION_DRIVER=database`.
- Run `php artisan key:generate --force` once and never rotate `APP_KEY` while encrypted data or sessions remain.

## Hostinger cron jobs

Run Laravel Scheduler every minute:

```text
* * * * * cd /home/YOUR_ACCOUNT/public_html && php artisan schedule:run >> /dev/null 2>&1
```

Drain database queue jobs every minute:

```text
* * * * * cd /home/YOUR_ACCOUNT/public_html && php artisan queue:work --stop-when-empty --tries=3 >> /dev/null 2>&1
```

Run the Pulse server snapshot recorder once per minute:

```text
* * * * * cd /home/YOUR_ACCOUNT/public_html && php artisan pulse:check --once >> /dev/null 2>&1
```

Shared hosting may not allow a persistent queue or Pulse process. The cron commands above are the supported fallback.

## Deployment commands

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link
php artisan optimize
php artisan queue:restart
```

Do not run `migrate:fresh` on production.

## Storage

- The application uses `storage/app/media` for media.
- Hostinger web roots must expose `/media` through the existing storage linkage.
- Keep database, `storage/app/media`, and `storage/app/private` in the same restorable backup set.

## Pulse

Run the migrations so Pulse tables exist. Access `/admin/pulse` only as the `super_admin` role. The route is protected by staff authentication, active-user middleware, and the `viewPulse` gate.

For the Hosts card, Pulse needs `pulse:check --once` from a cron job. Database ingest is available without Redis; do not enable Redis ingest unless Redis is configured and `pulse:work` is running.

## Manual backups

The CMS Site Settings → Backup card is visible only to the super admin. It downloads a plain ZIP containing:

- `database.sql`
- `media/` storage files

This archive is unencrypted and contains sensitive database values. Download it manually and store it in an approved Hostinger account folder or approved off-host location. Limit access to super-admin staff.

There is no automatic off-site copy. Do not place the backup in a public web directory.

## Health and monitoring

- Application health: `/up`
- Scheduler logs: Laravel log and Hostinger cron output
- Queue health: failed_jobs table and `php artisan queue:monitor`
- Pulse: `/admin/pulse`
- Slow SQL: Laravel log when `DB_SLOW_QUERY_LOG_MS` is set
- Hostinger: enable server uptime, disk usage, memory/CPU, PHP FPM, and MySQL alerts
