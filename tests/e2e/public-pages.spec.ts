import { expect, test, type Browser, type Page } from '@playwright/test';
import {
    authState,
    expectNoHorizontalOverflow,
    uid,
    watchRuntime,
} from './support/helpers';

const LONG_WORD = 'অতিদীর্ঘশব্দ'.repeat(30) + 'x'.repeat(60);

/** Pages every visitor can open, with what their h1 and title should be. */
const pages = [
    { path: '/', h1: /বাংলাদেশ ও বিশ্বের খবর/ },
    { path: '/latest', h1: /সর্বশেষ সংবাদ/ },
    { path: '/breaking', h1: /ব্রেকিং নিউজ/ },
    { path: '/photos', h1: /ছবির গ্যালারি/ },
    { path: '/video', h1: /ভিডিও সংবাদ/ },
    { path: '/about', h1: /আমাদের সম্পর্কে/ },
    { path: '/contact', h1: /যোগাযোগ/ },
    { path: '/privacy-policy', h1: /গোপনীয়তা নীতি/ },
    { path: '/editorial-policy', h1: /সম্পাদকীয় নীতি/ },
    { path: '/category/bangladesh', h1: /./ },
    { path: '/contributor/fake-contributor-1', h1: /./ },
    { path: '/news/1', h1: /./ },
    { path: '/gallery/1', h1: /./ },
    { path: '/search', h1: /সংবাদ অনুসন্ধান/ },
    { path: '/account/login', h1: /./ },
];

/** Publishes an article with a 180+ character unbroken word and returns its id. */
async function publishLongWordArticle(browser: Browser): Promise<string> {
    const context = await browser.newContext({
        storageState: authState.superAdmin,
        baseURL: 'http://127.0.0.1:8765',
    });
    const page = await context.newPage();
    await page.goto('/admin/articles/create');
    await page.locator('#title').fill(`${uid()} ${LONG_WORD.slice(0, 100)}`);
    await page.locator('#primary_category_id').selectOption({ index: 1 });
    await page.locator('#status').selectOption('published');
    await page.locator('.ProseMirror').first().click();
    await page.keyboard.type(`${LONG_WORD} ${LONG_WORD}`);
    await page.getByRole('button', { name: 'Save article' }).first().click();
    await page.waitForURL(/\/admin\/articles$/);
    await page.goto('/admin/articles');
    const href = await page
        .locator('tbody tr a[href*="/edit"]')
        .first()
        .getAttribute('href');
    await context.close();

    return href!.match(/articles\/(\d+)/)![1];
}

async function blockMedia(page: Page) {
    await page.route('**/media/**', (route) => route.abort());
}

test.describe('every public page', () => {
    for (const { path, h1 } of pages) {
        test(`${path} loads cleanly with one main, one h1, sequential headings and a title`, async ({
            page,
        }) => {
            const runtime = watchRuntime(page);
            const response = await page.goto(path);

            expect(response?.status()).toBe(200);
            await expect(page.locator('main')).toHaveCount(1);
            await expect(page.locator('h1')).toHaveCount(1);
            await expect(page.locator('h1')).toContainText(h1);

            const title = await page.title();
            expect(title.length).toBeGreaterThan(3);
            expect(title).not.toContain('${');
            expect(title).toContain('JanaNews24');

            // Headings never skip a level (h1 -> h3 is a skip).
            const levels = await page
                .locator('h1, h2, h3, h4, h5, h6')
                .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
            for (let i = 1; i < levels.length; i++) {
                expect(
                    levels[i] - levels[i - 1],
                    `${path}: heading order ${levels.join('')}`,
                ).toBeLessThanOrEqual(1);
            }

            // Every control has an accessible name.
            const unnamed = await page.evaluate(() =>
                [
                    ...document.querySelectorAll(
                        'button, a[href], input:not([type=hidden]), select, textarea',
                    ),
                ]
                    .filter((el) => {
                        const e = el as HTMLElement;
                        const style = getComputedStyle(e);
                        if (
                            style.display === 'none' ||
                            style.visibility === 'hidden' ||
                            e.closest('[aria-hidden="true"]')
                        ) {
                            return false;
                        }
                        const label =
                            e.getAttribute('aria-label') ||
                            e.getAttribute('aria-labelledby') ||
                            e.getAttribute('title') ||
                            e.textContent?.trim() ||
                            (
                                e as HTMLInputElement
                            ).labels?.[0]?.textContent?.trim() ||
                            e.querySelector(
                                '[aria-label], img[alt]:not([alt=""]), svg title',
                            ) ||
                            (e as HTMLInputElement).placeholder;
                        return !label;
                    })
                    .map((el) => el.outerHTML.slice(0, 100)),
            );
            expect(unnamed, `${path}: controls without a name`).toEqual([]);

            runtime.expectClean();
        });
    }
});

test.describe('home page', () => {
    test('shows header, logo, navigation, search, lead story, breaking bar and footer', async ({
        page,
    }) => {
        await page.goto('/');
        const header = page.locator('header').first();

        await expect(header.locator('img, svg').first()).toBeVisible();
        await expect(page.getByRole('navigation').first()).toBeVisible();
        await expect(
            page.locator('input[type="search"]:visible').first(),
        ).toBeVisible();

        // Lead story headline sits in the first screen.
        const lead = page
            .locator('main h2 a, main h1 ~ * a[href^="/news/"]')
            .first();
        const box = await lead.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.y).toBeLessThan(900);

        await expect(page.getByText('ব্রেকিং').first()).toBeVisible();
        for (const link of [
            '/about',
            '/editorial-policy',
            '/privacy-policy',
            '/contact',
        ]) {
            const response = await page.request.get(link);
            expect(response.status(), link).toBe(200);
            await expect(page.locator(`footer a[href="${link}"]`)).toHaveCount(
                1,
            );
        }
    });

    test('cards show a headline, link and picture, and only published stories appear', async ({
        page,
    }) => {
        await page.goto('/latest');
        const cards = page.locator('main a[href^="/news/"]');
        expect(await cards.count()).toBeGreaterThan(10);
        const hrefs = await cards.evaluateAll((els) => [
            ...new Set(els.map((el) => el.getAttribute('href'))),
        ]);
        expect(hrefs.length).toBeGreaterThan(10);
        await expect(
            page.locator('main picture img, main img').first(),
        ).toHaveAttribute('src', /.+/);

        // Every story linked from the listing is public.
        for (const href of hrefs.slice(0, 5)) {
            expect((await page.request.get(href!)).status(), href!).toBe(200);
        }
    });

    test('breaking bar does not create a horizontal scrollbar and stops with reduced motion', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await expectNoHorizontalOverflow(page, 'home with breaking bar');

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.reload();
        const moving = await page
            .locator(
                '[class*="marquee"], [class*="ticker"], [class*="animate-"]',
            )
            .evaluateAll((els) =>
                els
                    .map((el) => getComputedStyle(el).animationName)
                    .filter((name) => name && name !== 'none'),
            );
        // Spinners and skeletons may animate; the ticker must not.
        expect(
            moving.filter((name) => /marquee|ticker|scroll|slide/i.test(name)),
        ).toEqual([]);
    });

    test('theme toggle switches light and dark and remembers the choice', async ({
        page,
    }) => {
        await page.goto('/');
        const html = page.locator('html');
        const toggle = page
            .getByRole('button', { name: /রাতের পাঠ|দিনের পাঠ|dark|light/i })
            .first();
        const before = await html.getAttribute('class');
        await toggle.click();
        await expect(html).not.toHaveAttribute('class', before ?? '');
        const after = await html.getAttribute('class');
        await page.reload();
        await expect(html).toHaveAttribute('class', after ?? '');
    });
});

test.describe('listings', () => {
    test('a category lists its stories, paginates with context and 404s for an invalid slug', async ({
        page,
    }) => {
        const response = await page.goto('/category/bangladesh');
        expect(response?.status()).toBe(200);
        await expect(page.locator('h1')).toBeVisible();

        const pager = page
            .locator('nav[aria-label*="পৃষ্ঠা"], nav[aria-label*="age"]')
            .first();
        if (await pager.count()) {
            await pager.getByRole('link').last().click();
            await expect(page).toHaveURL(/\/category\/bangladesh\?page=\d+/);
            await expect(page.locator('h1')).toBeVisible();
        }

        expect(
            (await page.request.get('/category/no-such-category')).status(),
        ).toBe(404);
        expect((await page.request.get('/tag/no-such-tag')).status()).toBe(404);
        expect((await page.request.get('/division/no-such')).status()).toBe(
            404,
        );
        expect((await page.request.get('/district/no-such')).status()).toBe(
            404,
        );
        expect((await page.request.get('/contributor/no-such')).status()).toBe(
            404,
        );
        expect(
            (await page.request.get('/latest?page=99999')).status(),
        ).toBeLessThan(500);
    });

    test('/latest paginates at first, middle and last page', async ({
        page,
    }) => {
        await page.goto('/latest');
        const pager = page
            .locator('nav[aria-label]')
            .filter({ has: page.getByRole('link', { name: '2', exact: true }) })
            .first();
        await expect(pager).toBeVisible();
        await pager.getByRole('link', { name: '2', exact: true }).click();
        await expect(page).toHaveURL(/page=2/);
        await expect(pager.locator('[aria-current="page"]')).toContainText(
            /2|২/,
        );
    });
});

test.describe('error pages and utility routes', () => {
    test('unknown URLs show the branded 404 without a nested layout', async ({
        page,
    }) => {
        const response = await page.goto('/no/such/page');

        expect(response?.status()).toBe(404);
        await expect(page.locator('main')).toHaveCount(1);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            /পৃষ্ঠা/,
        );
        await expect(
            page.getByRole('link', { name: /প্রচ্ছদ|হোম/ }).first(),
        ).toBeVisible();
    });

    test('robots, sitemaps and RSS are valid and consistent', async ({
        page,
    }) => {
        const robots = await (await page.request.get('/robots.txt')).text();
        for (const rule of [
            'Disallow: /admin',
            'Disallow: /account',
            'Disallow: /search',
            'Sitemap: ',
        ]) {
            expect(robots).toContain(rule);
        }

        const index = await (await page.request.get('/sitemap.xml')).text();
        const sitemapUrls = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
            (m) => m[1],
        );
        expect(sitemapUrls.length).toBeGreaterThan(1);
        for (const url of sitemapUrls) {
            const response = await page.request.get(new URL(url).pathname);
            expect(response.status(), url).toBe(200);
            expect(await response.text(), url).toMatch(
                /<(urlset|sitemapindex)[\s>]/,
            );
        }

        const rss = await (await page.request.get('/rss')).text();
        expect(rss).toMatch(/^<\?xml/);
        expect(rss).toContain('<rss');
        expect((rss.match(/<item>/g) ?? []).length).toBeGreaterThan(5);
        expect(rss).not.toMatch(/localhost|\$\{/);
        // XML must be well formed.
        const parsed = await page.evaluate((xml) => {
            const doc = new DOMParser().parseFromString(xml, 'application/xml');

            return doc.querySelector('parsererror') === null;
        }, rss);
        expect(parsed).toBe(true);
    });
});

test.describe('layout stability', () => {
    let longArticle: string;

    test.beforeAll(async ({ browser }) => {
        longArticle = await publishLongWordArticle(browser);
    });

    const phone = { width: 390, height: 844 };

    test('a 180+ character unbroken word does not widen any public page', async ({
        page,
    }) => {
        await page.setViewportSize(phone);

        for (const path of [
            '/',
            '/latest',
            `/news/${longArticle}`,
            '/category/bangladesh',
        ]) {
            await page.goto(path);
            await expectNoHorizontalOverflow(page, `${path} with a long word`);
        }

        await page.goto(
            `/search?q=${encodeURIComponent(LONG_WORD.slice(0, 90))}`,
        );
        await expectNoHorizontalOverflow(page, 'search with a long query');
    });

    test('failed pictures never stretch the page or shrink it to nothing', async ({
        page,
    }) => {
        await blockMedia(page);

        for (const width of [360, 390, 768, 1440]) {
            await page.setViewportSize({ width, height: 900 });

            for (const path of [
                '/',
                '/latest',
                '/news/1',
                '/category/bangladesh',
                '/photos',
                '/gallery/1',
                '/video',
                '/about',
            ]) {
                await page.goto(path);
                await expectNoHorizontalOverflow(
                    page,
                    `${path} @${width} without pictures`,
                );
            }
        }
    });

    test('pictures without width/height sit in a box that keeps its size', async ({
        page,
    }) => {
        await blockMedia(page);
        await page.setViewportSize({ width: 1440, height: 900 });

        for (const path of [
            '/',
            '/latest',
            '/news/1',
            '/photos',
            '/video',
            '/gallery/1',
        ]) {
            await page.goto(path);
            const unstable = await page.evaluate(() =>
                [
                    ...document.querySelectorAll(
                        'main img:not(.article-body img)',
                    ),
                ]
                    .filter(
                        (img) =>
                            !(
                                img.getAttribute('width') &&
                                img.getAttribute('height')
                            ),
                    )
                    .filter((img) => {
                        let node: HTMLElement | null = img as HTMLElement;
                        for (let i = 0; i < 5 && node; i++) {
                            const style = getComputedStyle(node);
                            if (style.aspectRatio !== 'auto') {
                                return false;
                            }
                            node = node.parentElement;
                        }
                        // No ratio box: the picture must at least be one with a
                        // reserved height.
                        return (
                            (img as HTMLElement).getBoundingClientRect()
                                .height < 40
                        );
                    })
                    .map((img) => (img as HTMLImageElement).src.slice(-50)),
            );
            expect(
                unstable,
                `${path}: pictures with no reserved space`,
            ).toEqual([]);
        }
    });

    test('article body pictures carry width and height', async ({ page }) => {
        // Backend follow-up: the TipTap image node stores only mediaId/src/alt, so
        // the public ArticleController must send each body image's size (like it
        // does for video embeds) for ArticleBody to set width and height. Until
        // then a body picture arrives without reserved space (layout shift).
        test.fixme(
            true,
            'BE: send body image dimensions with the article props',
        );

        await page.goto('/news/1');
        const missing = await page.evaluate(
            () =>
                [...document.querySelectorAll('.article-body img')].filter(
                    (img) =>
                        !(
                            img.getAttribute('width') &&
                            img.getAttribute('height')
                        ),
                ).length,
        );
        expect(missing).toBe(0);
    });

    test('pictures below the fold load lazily and the lead picture is prioritised', async ({
        page,
    }) => {
        await page.goto('/news/1');
        const lead = page.locator('main img[fetchpriority="high"]');
        await expect(lead).toHaveCount(1);
        await expect(lead).not.toHaveAttribute('loading', 'lazy');

        const eagerBelow = await page.evaluate(
            () =>
                [...document.querySelectorAll('main img')]
                    .filter(
                        (img) =>
                            img.getBoundingClientRect().top >
                            window.innerHeight * 1.5,
                    )
                    .filter((img) => img.getAttribute('loading') !== 'lazy')
                    .length,
        );
        expect(eagerBelow).toBe(0);
    });
});

test.describe('downloads', () => {
    test('public pages never download CMS-only or editor code', async ({
        page,
    }) => {
        const scripts: string[] = [];
        page.on('request', (request) => {
            if (request.resourceType() === 'script') {
                scripts.push(request.url());
            }
        });

        for (const path of [
            '/',
            '/news/1',
            '/search',
            '/account/login',
            '/photos',
        ]) {
            await page.goto(path, { waitUntil: 'networkidle' });
        }

        const forbidden = scripts.filter((url) =>
            /admin|tiptap|prosemirror|dnd-kit|article-editor|article-form|\/en-|\/bn-|i18n/i.test(
                url,
            ),
        );
        expect(forbidden).toEqual([]);
        expect(scripts.length).toBeGreaterThan(0);
        // Nothing from the test tree is shipped either.
        expect(scripts.filter((url) => /\.test\./.test(url))).toEqual([]);
    });
});

test.describe('light and dark', () => {
    test('home keeps readable contrast in dark mode (axe color-contrast)', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/');
        await page.evaluate(() =>
            document.documentElement.classList.add('dark'),
        );
        const AxeBuilder = (await import('@axe-core/playwright')).default;
        const results = await new AxeBuilder({ page })
            .withRules(['color-contrast'])
            .analyze();
        expect(
            results.violations.map(
                (v) =>
                    `${v.id}: ${v.nodes
                        .slice(0, 3)
                        .map((n) => n.target.join(' '))
                        .join(' | ')}`,
            ),
        ).toEqual([]);
    });
});

test('no page ever shows the ${APP_NAME} placeholder', async ({ page }) => {
    for (const path of ['/', '/latest', '/news/1']) {
        await page.goto(path);
        expect(await page.content()).not.toContain('${APP_NAME}');
        expect(uid()).toBeTruthy();
    }
});
