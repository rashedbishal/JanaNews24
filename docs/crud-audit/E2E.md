# Browser smoke tests

The Playwright suite uses a developer-specific dedicated MySQL database selected
by `E2E_DB_DATABASE` and the separate `storage/app/media-e2e` directory. It runs
`migrate:fresh` against that database, so never point `E2E_DB_*` credentials at
a database containing data you need.

Create the empty database and grant the E2E database user access, then run:

```sh
E2E_DB_HOST=127.0.0.1 \
E2E_DB_PORT=3306 \
E2E_DB_USERNAME=jananews_e2e \
E2E_DB_PASSWORD='your-local-password' \
E2E_DB_DATABASE=jananews_e2e \
npm run e2e
```

The colleague's separate copy sets `E2E_DB_DATABASE=jananews_e2e_crud` in
their own local `.env` or shell. Both names end in `_e2e`, but neither copy
should run against the other's disposable database.

The script builds the client bundle first and serves those same-origin assets
for the strict CSP, without modifying an existing `public/hot` from a running
Vite development server. `E2E_DB_USERNAME` and `E2E_DB_PASSWORD` may be omitted
when the local MySQL account is already available through the inherited process
environment or Laravel's normal database configuration. The runner seeds a super admin
(`super_admin@jananews.test`) and a limited admin
(`limited_admin@jananews.test`), both with password `password`. These accounts
and fixtures exist only in the throwaway E2E database. Playwright is not part
of `npm run test`.
