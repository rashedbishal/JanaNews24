# JanaNews24

Bangla news portal and editorial CMS built as a Laravel modular monolith.

## Requirements

- PHP 8.3 or later with `pdo_mysql` and `redis` extensions
- MySQL 8.0 or later
- Redis
- Node.js 20 or later
- Composer and npm

## Setup

Create MySQL databases named `jananews` and `jananews_test`, configure the
connection credentials in `.env`, and ensure Redis is running. Then run:

```sh
composer setup
```

`composer setup` installs the locked PHP and JavaScript dependencies, creates
the application key, runs migrations and builds frontend assets. It does not
change package versions.

For local development without Redis, set `SESSION_DRIVER=database`,
`QUEUE_CONNECTION=database`, and `CACHE_STORE=database` in `.env`.

## Development

```sh
composer dev
```

## Media storage

The `media` disk stores files in `storage/app/media` and serves them under
`/media`. Run `php artisan storage:link` to create the public symlink. In
production, configure the web server to expose `/media` from that storage
directory instead, with script execution disabled.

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
production.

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
