# Security and Privacy

**Coverage: partial; source-level only.** No production deployment, database,
logs, secrets, or backup contents were inspected.

## Findings

### SEC-01 — Locked dependencies have published advisories

**Severity:** Upstream severities include 13 high, 16 medium, and 4 low.
**Status:** Confirmed in the lockfile audit; application exploitability not
confirmed.

`composer audit` reported 33 advisories across eight locked Composer packages.
Affected packages and identifiers are listed in
[09_DEPENDENCIES.md](./09_DEPENDENCIES.md). In particular, the HTTP foundation,
kernel, MIME, and Guzzle advisories merit prompt triage because they concern
request handling, uploaded files, and HTTP behavior. No dependency was
changed.

### SEC-02 — Tracked SQL backup may contain sensitive data

**Severity:** Potential high, conditional on content and repository access.
**Status:** File presence confirmed; contents unknown.

`backup-2026-12-21-122935.sql` is tracked at the repository root and is
2,497,510 bytes. Its content was deliberately not opened. Confirm whether it
contains personal data, credentials, or production records; if so, remove it
from distribution through the approved repository process, rotate any
exposed credentials, and assess applicable privacy obligations. A Laravel
deployment normally serves `public/`, but repository exposure and misconfigured
web roots remain relevant.

### SEC-03 — Demo admin credential exists in a guarded seeder

**Severity:** Medium, conditional. **Status:** Confirmed source pattern;
production exposure not established.

`database/seeders/DemoSeeder.php` requires `app()->isLocal()` and throws
otherwise; it defines `admin@example.com` with the fixed password `password`.
`DatabaseSeeder` invokes the demo seeder only in local mode. Do not execute it
in a shared or production environment; verify deployed `APP_ENV` and seeding
procedures. The test that verifies the demo account is not proof of a
production account.

### SEC-04 — Security headers are not configured in inspected application code

**Severity:** Medium, conditional. **Status:** No application CSP/HSTS
configuration found in the inspected middleware/bootstrap source; CDN, proxy,
or web-server headers not checked.

Verify `Content-Security-Policy`, `Strict-Transport-Security`,
`X-Content-Type-Options`, and an appropriate framing policy at the deployed
edge. Do not add a generic CSP without checking Inertia, Vite, media, and
third-party integrations.

### SEC-05 — Secure session-cookie behavior depends on deployment configuration

**Severity:** Medium, conditional. **Status:** Config behavior confirmed;
production environment unknown.

`config/session.php` reads `SESSION_SECURE_COOKIE` without an explicit secure
default; `http_only` defaults true and `same_site` defaults `lax`. Verify that
the production environment sets secure cookies when HTTPS is used and that
proxy TLS configuration is correct. The untracked `.env` was not opened.

## Positive controls observed

- Server-side staff permission middleware and an explicit permission
  catalogue are present; frontend visibility is not the authorization
  boundary.
- Staff and reader accounts use distinct guards/flows.
- The upload pipeline includes media type/MIME checks, image sanitization and
  size/pixel limits, plus ownership checks on chunk-upload sessions.
- External video embeds use an allow-list and do not fetch arbitrary URLs.
- TipTap nodes/marks are allow-listed; article media IDs and image types are
  revalidated in the data-building path.
- No 2FA, password-reset, or authentication behavior was actively probed in
  this audit.

## Not verified

Production user/session records, role grants, deployed TLS, response headers,
rate limits under load, log retention/access, privacy retention/deletion,
database grants, and backup encryption/access controls.
