# Improvement Roadmap

## P0 — Critical/Immediate

1. Resolve locked Composer security advisories.
2. Repair CI MySQL provisioning and test database isolation.
3. Establish production environment/deployment checklist and backup plan.

**Exit criteria:** no unresolved high-risk advisories, clean CI, isolated MySQL tests, and a documented production config.

## P1 — High

1. Add mobile media reference protection and tests.
2. Add security headers, HTTPS enforcement, secure-cookie settings, and deployment verification.
3. Configure queue workers, scheduler, failed-job alerts, error monitoring, and uptime checks.
4. Implement backup and restore drills for MySQL and media storage.

**Exit criteria:** CMS media integrity passes, security headers are verified, jobs are supervised, and restore succeeds.

## P2 — Medium

1. Fix `/search` empty-state behavior.
2. Add browser/E2E and accessibility test coverage.
3. Profile and optimize category breadcrumbs and public listing queries.
4. Add staging object storage/CDN and cache behavior tests.
5. Add role-by-role and concurrency tests.
6. Add external mail/storage/video failure tests.

**Exit criteria:** key workflows pass in real browsers, WCAG issues are remediated, and performance baselines meet agreed thresholds.

## P3 — Low

1. Expand Dependabot to Composer/NPM.
2. Improve consistent localized success/error copy.
3. Document and test every CMS empty-state/pagination case.
4. Add SEO Search Console ownership and sitemap verification.

## Future enhancements

- Redis/Memcached for cache in high-traffic production.
- CDN media transformation pipeline.
- APM and distributed tracing.
- Full visual regression suite.
- Canary deployments and migration rollback automation.
- Automated WCAG 2.2 AA audits.
