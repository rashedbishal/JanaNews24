# Dependency Audit

**Checks:** `composer audit` and `npm audit`; no package changes made.

## Composer

`composer audit` reported **33 advisories across 8 locked packages**:
**13 high, 16 medium, and 4 low** upstream severity classifications.
Application exploitability is not established by this report.

| Locked package | Version | Advisory count |
|---|---:|---:|
| `guzzlehttp/guzzle` | 8.6.5 | 1 |
| `symfony/error-handler` | 7.4.22 | 1 |
| `symfony/http-foundation` | 7.4.25 | 8 |
| `symfony/http-kernel` | 7.4.25 | 6 |
| `symfony/mailer` | 7.4.24 | 2 |
| `symfony/mime` | 7.4.24 | 5 |
| `symfony/routing` | 7.4.24 | 3 |
| `symfony/serializer` | 7.4.25 | 7 |

The affected areas described by the advisories include HTTP/request handling,
file upload parsing, MIME processing, routing, serialization, error handling,
mail handling, and HTTP client behavior. Review each advisory against its
affected range and the actual reachable code paths. Prioritize high-severity
HTTP foundation/kernel/MIME/Guzzle findings.

## npm

`npm audit` reported **0 vulnerabilities** for the locked frontend dependency
tree.

## Recommendation

Prepare a reviewed, lockfile-only dependency remediation in a separate
change; run the full PHP/frontend suites and SSR build in CI afterward. This
audit did not upgrade, downgrade, or install dependencies. Advisory counts
reflect the time of the audit and can change as registry data changes.
