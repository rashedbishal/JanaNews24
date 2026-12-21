# Security Audit

## Summary

No confirmed application-level vulnerability was reproduced by the repository security pass or local smoke tests. The initial security-review pass reported no findings in the reviewed changes. The package audit did find dependency advisories.

| ID      | Severity | Status         | Finding                                                                                                    |
| ------- | -------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| SEC-001 | High     | POTENTIAL      | Locked Composer dependencies have security advisories.                                                     |
| SEC-002 | Medium   | POTENTIAL      | No explicit application security-header middleware was found.                                              |
| SEC-003 | Medium   | POTENTIAL      | `.env.example` enables debug mode and uses a localhost URL; production misuse could expose errors.         |
| SEC-004 | Medium   | CONFIRMED      | Mobile advertisement media is not protected in the central media deletion reference check.                 |
| SEC-005 | Low      | RECOMMENDATION | HTTPS-only session cookie and production forwarding/trust must be deployment-verified.                     |
| SEC-006 | Low      | RECOMMENDATION | Public cache middleware removes cookies for anonymous reads, but production CDN behavior is not evidenced. |

## SEC-001 — Locked dependency advisories

- **Evidence:** `composer audit --locked` found 33 advisory entries affecting 8 packages.
- **Examples:** Guzzle, Symfony HTTP Foundation, HTTP Kernel, Mailer, MIME, Routing, Serializer, and Error Handler.
- **Impact:** Advisory applicability depends on deployed code paths and network exposure. It is not safe to assume exploitability.
- **Remediation:** Apply compatible dependency patches through the normal package-manager update process, run the complete suite, and treat unresolved advisories as release blockers or documented exceptions.

## Authentication

Staff Fortify login uses a 5-per-minute login limiter, active-state check, password hash verification, session regeneration, and separate reader guard. Reader login and registration use throttled routes. Password reset throttle and expiry are configured. No 2FA or recovery-code implementation remains.

## Authorization

The permission middleware rejects missing permissions. Super admin and explicit admin permissions are enforced in `User::hasPermission()`. Route-level permission checks should be compared against every mutation; no route-level bypass was found in the static inventory. A full live role matrix was not executed.

## Upload and content safety

Media uploads verify MIME, extension, size, dimensions, image decoding, and storage ownership. TipTap rejects unknown nodes/attributes and unsafe URLs. Article output uses React rendering rather than raw HTML. JSON-LD is escaped for `<`, `>`, and `&`.

## Security headers

No explicit CSP, frame, MIME-sniffing, referrer, permissions, HSTS, or X-Frame header implementation was found in repository middleware. A reverse proxy may add these, but no proxy configuration was available in the repository.

## Verification limits

No production credentials, external mail service, public internet deployment, CDN, WAF, or reverse-proxy configuration was available. Authorization was not exercised with all 50+ permission combinations.
