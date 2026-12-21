# SEO Readiness Audit

## Readiness summary

JanaNews24 has a strong technical SEO foundation but lacks production verification of bots, indexing, Core Web Vitals, canonical domains, HTTPS, and sitemap delivery.

## Implemented

- Robots file with admin/account/search exclusions and sitemap declaration.
- Sitemap index, article month sitemaps, category sitemap, contributor sitemap, and news sitemap.
- RSS feed.
- Canonical link metadata.
- Open Graph and Twitter card metadata.
- NewsArticle and BreadcrumbList JSON-LD.
- Article 301 redirect when the requested slug differs.
- Public 404/500 Inertia handling.
- Lazy-loaded article images and responsive variants.
- Search-engine-facing XML escaping.

## Findings

| ID      | Severity | Status         | Finding                                                                                          |
| ------- | -------- | -------------- | ------------------------------------------------------------------------------------------------ |
| SEO-001 | Medium   | POTENTIAL      | Public search without `q` redirects to the homepage instead of showing an empty search state.    |
| SEO-002 | Medium   | POTENTIAL      | Real robots/canonical/HTTPS behavior depends on production `APP_URL` and reverse proxy.          |
| SEO-003 | Medium   | POTENTIAL      | No repository evidence of image CDN, LCP optimization, or Core Web Vitals monitoring.            |
| SEO-004 | Low      | RECOMMENDATION | Add explicit robots meta for private/error states if not enforced by routes.                     |
| SEO-005 | Low      | RECOMMENDATION | Verify hreflang and publisher-logo requirements if separate regional/language sites are planned. |

## News SEO

Article JSON-LD includes headline, description, published/modified dates, main entity, image, author, publisher, language, and breadcrumbs. The News sitemap includes publication date and language. Approval for Google News was not tested externally.

## Social sharing

Facebook, WhatsApp, X, copy-link, OG, and Twitter metadata exist. Featured image and fallback site logo are used.
