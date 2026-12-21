# Performance Audit

## Confirmed/likely strengths

- Public article and listing payloads use eager loading and cache keys.
- Homepage data is cached for 60 seconds.
- SEO XML is cached with a version key.
- Login background resolution is cached briefly.
- Public anonymous requests avoid unnecessary session cookies.
- Media variants and responsive `srcset` are used.
- Public search and analytics are rate-limited.

## Findings

| ID       | Severity | Status         | Finding                                                                                                                                                                                                                         |
| -------- | -------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PERF-001 | Medium   | CONFIRMED      | Article category breadcrumb traversal performs repeated parent lookups in [ArticleController.php](</home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Editorial/Http/Controllers/Public/ArticleController.php>). |
| PERF-002 | Medium   | POTENTIAL      | Cache invalidation is spread across modules and must be proven complete under every state transition.                                                                                                                           |
| PERF-003 | Medium   | POTENTIAL      | Database-backed cache/session/queue share MySQL, so traffic spikes may increase database load.                                                                                                                                  |
| PERF-004 | Medium   | POTENTIAL      | The CDN/asset configuration is unverified for media and public SSR/client assets.                                                                                                                                               |
| PERF-005 | Low      | RECOMMENDATION | Add slow-query and job-duration telemetry.                                                                                                                                                                                      |

## Frontend observations

- React 19 and Vite+ are used.
- Public SSR builds exist.
- Article body and media use lazy loading and responsive images in many places.
- Live Three-device preview components force staged layouts and use ResizeObserver; this is appropriate for settings UI.
- No Lighthouse or Core Web Vitals measurements were performed.

## Backend recommendations

1. Add a breadcrumb category relation/recursive CTE or bounded depth query.
2. Separate cache, session, and queue stores in production when load warrants it.
3. Use an external CDN/object-storage layer for media.
4. Configure a dedicated queue worker and monitor failed jobs.
5. Profile homepage, article, search, media, and analytics queries with MySQL slow-query logs.

## No invented metrics

No production latency, RPS, LCP, CLS, INP, query count, or memory measurement was available. These areas are not claimed to be measured or failing.
