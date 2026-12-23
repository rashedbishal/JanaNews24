import { expect, test } from '@playwright/test';

type Meta = {
    title: string;
    description: string | null;
    canonical: string | null;
    robots: string | null;
    og: Record<string, string>;
    lang: string | null;
    viewport: string | null;
    jsonLd: unknown[];
    alternates: string[];
};

async function readMeta(
    page: import('@playwright/test').Page,
    path: string,
): Promise<Meta> {
    await page.goto(path);

    return page.evaluate(() => {
        const content = (selector: string) =>
            document.querySelector(selector)?.getAttribute('content') ?? null;

        return {
            title: document.title,
            description: content('meta[name="description"]'),
            canonical:
                document
                    .querySelector('link[rel="canonical"]')
                    ?.getAttribute('href') ?? null,
            robots: content('meta[name="robots"]'),
            og: Object.fromEntries(
                [...document.querySelectorAll('meta[property^="og:"]')].map(
                    (m) => [
                        m.getAttribute('property')!.slice(3),
                        m.getAttribute('content') ?? '',
                    ],
                ),
            ),
            lang: document.documentElement.getAttribute('lang'),
            viewport: content('meta[name="viewport"]'),
            jsonLd: [
                ...document.querySelectorAll(
                    'script[type="application/ld+json"]',
                ),
            ].map((s) => JSON.parse(s.textContent ?? 'null')),
            alternates: [
                ...document.querySelectorAll('link[rel="alternate"]'),
            ].map((l) => l.getAttribute('href') ?? ''),
        };
    });
}

const BASE = 'http://127.0.0.1:8765';

test.describe('public metadata', () => {
    test('every public page has a title, a description of sensible length, a canonical URL and Open Graph tags', async ({
        page,
    }) => {
        const pages = [
            '/',
            '/latest',
            '/breaking',
            '/photos',
            '/video',
            '/about',
            '/contact',
            '/privacy-policy',
            '/editorial-policy',
            '/category/bangladesh',
            '/news/1',
            '/gallery/1',
            '/contributor/fake-contributor-1',
        ];

        for (const path of pages) {
            const meta = await readMeta(page, path);
            expect(meta.title, `${path}: title`).toMatch(/\S/);
            expect(meta.title, `${path}: title`).not.toContain('${');
            expect(meta.description, `${path}: description`).toBeTruthy();
            expect(
                meta.description!.length,
                `${path}: description length`,
            ).toBeLessThanOrEqual(320);
            expect(meta.canonical, `${path}: canonical`).toMatch(
                /^https?:\/\//,
            );
            expect(meta.canonical, `${path}: canonical`).not.toMatch(
                /localhost|\$\{/,
            );
            expect(meta.lang, path).toBe('bn');
            expect(meta.viewport, path).toContain('width=device-width');
            for (const key of ['title', 'description', 'url', 'type']) {
                expect(meta.og[key], `${path}: og:${key}`).toBeTruthy();
            }
            expect(meta.og.url, `${path}: og:url matches canonical`).toBe(
                meta.canonical,
            );
            expect(
                meta.jsonLd.length,
                `${path}: structured data`,
            ).toBeGreaterThan(0);
        }
    });

    test('an article has article-type metadata, an absolute image, dates and a NewsArticle record', async ({
        page,
    }) => {
        const meta = await readMeta(page, '/news/1');

        expect(meta.og.type).toBe('article');
        expect(meta.og.image).toMatch(/^https?:\/\/.+\/media\//);
        expect(meta.canonical).toMatch(/\/news\/1\/fake-bangladesh-1$/);
        const nodes = meta.jsonLd.flatMap((j) => {
            const graph = (j as { '@graph'?: unknown[] })['@graph'];

            return Array.isArray(graph) ? graph : [j];
        });
        const article = nodes.find((j) =>
            /Article/.test(String((j as { '@type'?: string })['@type'])),
        ) as Record<string, unknown>;
        expect(article, 'NewsArticle JSON-LD').toBeTruthy();
        expect(article.headline).toBeTruthy();
        expect(String(article.datePublished)).toMatch(/^\d{4}-\d{2}-\d{2}/);
        expect(article.image).toBeTruthy();
    });

    test('a gallery and a static page have their own metadata', async ({
        page,
    }) => {
        const gallery = await readMeta(page, '/gallery/1');
        expect(gallery.canonical).toMatch(/\/gallery\/1\/fake-gallery-1$/);
        const about = await readMeta(page, '/about');
        expect(about.canonical).toMatch(/\/about$/);
        expect(about.title).toContain('আমাদের সম্পর্কে');
    });

    test('error pages are real 404s and never offer a canonical', async ({
        page,
    }) => {
        const response = await page.goto('/news/999999999/none');
        expect(response?.status()).toBe(404);
        const meta = await readMeta(page, '/news/999999999/none');
        expect(meta.canonical).toBeNull();
        expect((await page.request.get('/definitely/not/here')).status()).toBe(
            404,
        );
    });

    test('private areas are kept out of search results', async ({ page }) => {
        const robots = await (await page.request.get('/robots.txt')).text();
        for (const rule of [
            'Disallow: /admin',
            'Disallow: /account',
            'Disallow: /search',
        ]) {
            expect(robots).toContain(rule);
        }
        for (const path of ['/admin/login', '/account/login']) {
            const meta = await readMeta(page, path);
            const header =
                (await page.request.get(path)).headers()['x-robots-tag'] ?? '';
            expect(
                `${meta.robots ?? ''} ${header}` + robots,
                `${path} must be disallowed or noindex`,
            ).toMatch(/noindex|Disallow: \/(admin|account)/);
        }
    });

    test('sitemaps list only reachable, canonical URLs on the real host', async ({
        page,
    }) => {
        const index = await (await page.request.get('/sitemap.xml')).text();
        const children = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
            (m) => m[1],
        );
        const urls: string[] = [];

        for (const child of children) {
            const xml = await (
                await page.request.get(new URL(child).pathname)
            ).text();
            urls.push(
                ...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
            );
        }

        expect(urls.length).toBeGreaterThan(20);
        for (const url of urls.slice(0, 25)) {
            expect(url).toContain(BASE);
            expect(
                (await page.request.get(new URL(url).pathname)).status(),
                url,
            ).toBe(200);
        }
        expect(
            urls.filter((u) => /\/admin|\/account|\/search/.test(u)),
        ).toEqual([]);
    });

    test('the RSS feed is valid, current and links to real pages', async ({
        page,
    }) => {
        const rss = await (await page.request.get('/rss')).text();
        const items = [...rss.matchAll(/<item>[\s\S]*?<\/item>/g)].map(
            (m) => m[0],
        );
        expect(items.length).toBeGreaterThan(5);

        for (const item of items.slice(0, 5)) {
            expect(item).toMatch(/<title>[^<]+<\/title>/);
            expect(item).toMatch(/<pubDate>[^<]+<\/pubDate>/);
            const link = item.match(/<link>([^<]+)<\/link>/)![1];
            expect(link).toContain(BASE);
            expect(
                (await page.request.get(new URL(link).pathname)).status(),
                link,
            ).toBe(200);
            expect(
                new Date(
                    item.match(/<pubDate>([^<]+)<\/pubDate>/)![1],
                ).getTime(),
            ).not.toBeNaN();
        }
        const home = await readMeta(page, '/');
        expect(home.alternates.join(' ')).toContain('/rss');
    });

    test('favicons and the app icon load', async ({ page }) => {
        await page.goto('/');
        const icons = await page.evaluate(() =>
            [
                ...document.querySelectorAll(
                    'link[rel~="icon"], link[rel="apple-touch-icon"]',
                ),
            ].map((l) => l.getAttribute('href') ?? ''),
        );
        expect(icons.length).toBeGreaterThan(0);
        for (const href of icons) {
            const response = await page.request.get(
                new URL(href, BASE).pathname,
            );
            expect(response.status(), href).toBe(200);
        }
    });
});
