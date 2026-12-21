# SEO and Public Discovery

**Coverage: source-level partial; no deployed crawl or search-console evidence.**

## Positive signals observed

- Public article/category routes and canonical metadata are implemented.
- Article pages include social metadata and JSON-LD for `NewsArticle` and
  `BreadcrumbList`.
- Sitemap, RSS, and `robots.txt` output exist in the inspected public paths.
- Public article data is sourced from published records and associated live
  pivots, consistent with the project specification.

## Not verified

- Correctness of live canonical URLs, robots directives, redirects, HTTP
  status codes, language/locale alternates, or structured data against
  Google's current validators.
- Google News inclusion, crawl/index status, search performance, broken links,
  duplicate metadata, or social-card rendering.
- Whether every public media variant has a useful alt value or the intended
  image dimensions in production.

## Release checks

Run a crawler against a staging deployment, validate representative article
JSON-LD and social cards, confirm sitemap/RSS URLs and robots rules, and check
that scheduled/archived articles return the intended non-public response.
