# Google Search Console Verification

JanaNews24 already exposes:

- `/robots.txt`
- `/sitemap.xml`
- `/sitemap-news.xml`
- Article/category/contributor sitemap entries
- Canonical metadata
- NewsArticle and BreadcrumbList JSON-LD

## Verification steps

1. Use a domain property for the production hostname.
2. Choose one supported verification method, for example DNS TXT or HTML file.
3. Confirm HTTPS is enabled and redirects HTTP to HTTPS.
4. Submit `/sitemap.xml` in Google Search Console.
5. Submit `/sitemap-news.xml` separately if the publication is eligible for News sitemap indexing.
6. Inspect representative article URLs, category pages, and contributor pages with URL Inspection.
7. Request indexing only after canonical URLs, metadata, and published dates are correct.

Do not claim Google News approval or indexing until Google provides verification and index coverage.
