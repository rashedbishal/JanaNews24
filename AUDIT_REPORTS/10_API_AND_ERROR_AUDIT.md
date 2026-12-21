# API and Error Audit

## Route inventory

175 application routes were discovered. The application is primarily Inertia rather than a separate REST API. JSON endpoints are used only for async media, autocomplete, beacon, and selected admin operations.

## Live smoke results

- Public pages: 200.
- `/robots.txt`, sitemap endpoints, RSS: 200.
- Missing article: 404.
- `/search` without `q`: 302.
- Unauthenticated `/admin/settings`: 302 to staff login.
- `/admin/login`: 200.
- No 5xx reproduced in the smoke set.

## Error handling

Laravel exception handling includes custom 403 Inertia rendering and public 404/500 Inertia rendering. `PostTooLargeException` is handled for media routes. Article state exceptions are 409 for JSON or flash/error redirects. Validation and redirect flows exist.

## Findings

| ID      | Severity | Status         | Finding                                                                                               |
| ------- | -------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| ERR-001 | Medium   | CONFIRMED      | `/search` with no required `q` does not render the search page; validation redirects to the homepage. |
| ERR-002 | Medium   | POTENTIAL      | Real user-visible 500 conditions depend on mail, storage, queue, and external video availability.     |
| ERR-003 | Low      | POTENTIAL      | Public exception logs and monitoring dashboards were not available.                                   |
| ERR-004 | Low      | RECOMMENDATION | Add browser-level retry/network-failure coverage for Inertia submissions and chunked uploads.         |

## Contract observations

Inertia props and Wayfinder routes are versioned by source. Guest auth props contain a constrained login-background shape. Search and public listings return paginated shapes.

## Crash points not reproduced

External storage failure, database outage, queue outage, malformed database JSON, missing media files, mail provider failure, and CDN/SSL failures require staging or production observability to verify.
