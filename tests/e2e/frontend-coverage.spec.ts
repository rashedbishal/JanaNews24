import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    logoutReader,
    useSession,
    watchRuntime,
} from './support/helpers';

const publicRoutes = [
    '/',
    '/about',
    '/contact',
    '/privacy-policy',
    '/editorial-policy',
    '/latest',
    '/breaking',
    '/photos',
    '/video',
    '/search',
    '/account/login',
    '/account/register',
    '/account/forgot-password',
];

const adminRoutes = [
    '/admin',
    '/admin/articles',
    '/admin/articles/create',
    '/admin/categories',
    '/admin/categories/create',
    '/admin/tags',
    '/admin/contributors',
    '/admin/contributors/create',
    '/admin/media',
    '/admin/galleries',
    '/admin/galleries/create',
    '/admin/external-videos',
    '/admin/homepage',
    '/admin/breaking-news',
    '/admin/notice-strips',
    '/admin/notice-strips/create',
    '/admin/comments',
    '/admin/newsletter',
    '/admin/analytics',
    '/admin/advertising',
    '/admin/notifications',
    '/admin/audit-logs',
    '/admin/admin-users',
    '/admin/admin-users/create',
    '/admin/settings',
    '/admin/personal-settings',
];

function collectRuntimeFailures(page: Page) {
    const runtime = watchRuntime(page);

    return {
        pageErrors: runtime.pageErrors,
        failedRequests: runtime.failedRequests,
    };
}

async function expectNoRuntimeFailures(
    pageErrors: string[],
    failedRequests: string[],
) {
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
}

async function loginAsAdmin(page: Page) {
    await useSession(page, authState.superAdmin);
}

async function loginAsReader(page: Page) {
    await useSession(page, authState.reader);
}

test.describe('integrated frontend coverage', () => {
    test.beforeEach(() => clearThrottles());

    test('public route smoke matrix renders without runtime failures', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        for (const route of publicRoutes) {
            const response = await page.goto(route);

            expect(response?.status(), route).toBeLessThan(400);
            await expect(page.locator('body'), route).not.toBeEmpty();
        }

        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('public navigation opens an article and preserves the route', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await page.goto('/');
        const articleLink = page.locator('main a[href^="/news/"]').first();
        await expect(articleLink).toBeVisible();
        const articleHref = await articleLink.getAttribute('href');
        expect(articleHref).toMatch(/^\/news\//);

        await articleLink.click();
        await expect(page).toHaveURL(new RegExp(`${articleHref}$`));
        await expect(page.locator('main')).toBeVisible();

        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('search suggestions, results, empty state and pagination work', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await page.goto('/');
        const search = page.locator('input[type="search"]:visible').first();
        await search.fill('স্মার্টফোন');
        await expect(page.getByRole('listbox')).toBeVisible();

        const suggestion = page.getByRole('option').first();
        await expect(suggestion).toBeVisible();
        await suggestion.click();
        await expect(page).toHaveURL(/\/news\//);

        await page.goto(
            '/search?q=%E0%A6%B8%E0%A7%8D%E0%A6%AE%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%9F%E0%A6%AB%E0%A7%8B%E0%A6%A8',
        );
        await expect(page.locator('h1')).toContainText('সংবাদ অনুসন্ধান');
        await expect(page.locator('main input[name="q"]')).toHaveValue(
            'স্মার্টফোন',
        );
        const pagination = page.locator('nav[aria-label="অনুসন্ধানের পৃষ্ঠা"]');
        if (await pagination.count()) {
            await expect(pagination).toBeVisible();
            await expect(pagination.getByRole('link').first()).toBeVisible();
            await expect(pagination.getByRole('link').last()).toBeVisible();
        }

        await page.goto('/search?q=xyznotfound999');
        await expect(page.getByText('কোনো প্রকাশিত সংবাদ পাওয়া যায়নি')).toBeVisible();
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('reader login, session persistence and logout protection work', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await page.goto('/account/login');
        const form = page.locator('main form').first();
        const email = form.locator('input[name="email"]');
        const password = form.locator('input[name="password"]');
        const submit = form.locator('button[type="submit"]');

        await expect(email).toBeVisible();
        await expect(password).toBeVisible();
        await submit.click();
        await expect(email).toHaveJSProperty('validity.valueMissing', true);

        await email.fill('reader1@example.com');
        await password.fill('wrong-password');
        await submit.click();
        await expect(page.getByText('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।')).toBeVisible();

        await password.fill('password');
        await submit.click();
        await page.waitForURL('**/account');
        await page.reload();
        await expect(page).toHaveURL(/\/account$/);

        await logoutReader(page);
        await page.goto('/account');
        await expect(page).toHaveURL(/\/account\/login/);
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('authenticated reader pages render and protect guest access', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await loginAsReader(page);

        for (const route of ['/account', '/account/bookmarks']) {
            const response = await page.goto(route);

            expect(response?.status(), route).toBeLessThan(400);
            await expect(page.locator('body'), route).not.toBeEmpty();
        }

        await logoutReader(page);
        await page.goto('/account/bookmarks');
        await expect(page).toHaveURL(/\/account\/login/);
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('reader account profile and password forms expose their validation', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await loginAsReader(page);
        await page.goto('/account');

        await expect(
            page.getByRole('heading', { name: 'প্রোফাইল' }),
        ).toBeVisible();
        await expect(page.locator('#name')).toBeVisible();
        await expect(page.locator('#email')).toHaveAttribute('readonly', '');
        await expect(page.locator('#phone')).toBeVisible();
        await expect(
            page.getByRole('heading', { name: 'পাসওয়ার্ড পরিবর্তন' }),
        ).toBeVisible();

        await page.locator('#current_password').fill('wrong-password');
        await page.locator('#new_password').fill('new-password-123');
        await page.locator('#password_confirmation').fill('new-password-123');
        await page.getByRole('button', { name: 'পাসওয়ার্ড সংরক্ষণ' }).click();
        await expect(page.locator('#current_password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        await logoutReader(page);
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('reader registration and recovery forms enforce required fields', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await page.goto('/account/register');
        const registerButton = page.getByRole('button', { name: 'নিবন্ধন' });
        await registerButton.click();
        await expect(page.locator('#name')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );
        await expect(page.locator('input[name="password"]')).toHaveAttribute(
            'passwordrules',
            /.+/,
        );

        await page.goto('/account/forgot-password');
        await page.getByRole('button', { name: /পুনরুদ্ধার লিংক পাঠান/ }).click();
        await expect(page.locator('main input[type="email"]')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('admin login rejects invalid credentials and protects staff routes', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin\/login/);

        await page
            .locator('input[name="login"]')
            .fill('not-an-admin@example.com');
        await page.locator('input[name="password"]').fill('wrong-password');
        await page.getByRole('button', { name: /লগইন|login/i }).click();
        await expect(page).toHaveURL(/\/admin\/login/);
        await expect(
            page.locator('[aria-invalid="true"]').first(),
        ).toBeVisible();
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('admin settings exposes the login background crop and live preview controls', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await loginAsAdmin(page);
        await page.goto('/admin/settings');

        await page.getByRole('tab', { name: /লগইন পৃষ্ঠা|login page/i }).click();
        await expect(page.locator('input[type="range"]')).toBeVisible();
        await expect(page.getByRole('tablist').last()).toBeVisible();
        await expect(
            page.getByRole('button', { name: /জুম কমান|zoom out/i }),
        ).toBeVisible();
        await expect(
            page.getByRole('button', { name: /জুম বাড়ান|zoom in/i }),
        ).toBeVisible();
        await expect(
            page.getByRole('button', { name: /reset position|অবস্থান পুনরায়/i }),
        ).toHaveCount(0);

        const previewImages = page.locator('figure img');
        await expect(previewImages).not.toHaveCount(0);
        for (const image of await previewImages.all()) {
            await expect(image).toHaveAttribute('src', /.+/);
        }

        const zoom = page.locator('input[type="range"]');
        await zoom.fill('1.5');
        await expect(zoom).toHaveValue('1.5');
        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('authenticated admin route matrix renders without runtime failures', async ({
        page,
    }) => {
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await loginAsAdmin(page);

        for (const route of adminRoutes) {
            const response = await page.goto(route);

            expect(response?.status(), route).toBeLessThan(400);
            await expect(page.locator('body'), route).not.toBeEmpty();
        }

        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('admin pages remain within narrow phone and tablet viewports', async ({
        page,
    }) => {
        test.setTimeout(120_000);
        const { pageErrors, failedRequests } = collectRuntimeFailures(page);

        await loginAsAdmin(page);

        for (const width of [390, 828]) {
            await page.setViewportSize({ width, height: 900 });

            for (const route of adminRoutes) {
                const response = await page.goto(route);

                expect(
                    response?.status(),
                    `${route} at ${width}px`,
                ).toBeLessThan(400);

                const dimensions = await page
                    .locator('[data-admin-main]')
                    .evaluate((main) => ({
                        mainWidth: main.clientWidth,
                        mainScrollWidth: main.scrollWidth,
                        documentWidth: document.documentElement.clientWidth,
                        documentScrollWidth:
                            document.documentElement.scrollWidth,
                    }));

                expect(
                    dimensions.mainScrollWidth,
                    `${route} main content at ${width}px`,
                ).toBeLessThanOrEqual(dimensions.mainWidth + 1);
                expect(
                    dimensions.documentScrollWidth,
                    `${route} document at ${width}px`,
                ).toBeLessThanOrEqual(dimensions.documentWidth + 1);

                if (route === '/admin/contributors') {
                    const cards = page.locator('[data-admin-data-table-cards]');
                    await expect(cards).toBeVisible();
                    await expect(
                        page.locator('[data-admin-data-table-grid]'),
                    ).toBeHidden();

                    const surface = await cards
                        .locator('.admin-inset-list')
                        .evaluate(
                            (element) =>
                                getComputedStyle(element).backgroundColor,
                        );
                    expect(surface).not.toBe('rgba(0, 0, 0, 0)');
                }
            }
        }

        await expectNoRuntimeFailures(pageErrors, failedRequests);
    });

    test('public utility and metadata routes return usable responses', async ({
        page,
    }) => {
        const utilityRoutes = [
            '/robots.txt',
            '/sitemap.xml',
            '/sitemap-news.xml',
            '/sitemaps/categories.xml',
            '/rss',
        ];

        for (const route of utilityRoutes) {
            const response = await page.goto(route);

            expect(response?.status(), route).toBeLessThan(400);
            expect(await response?.text(), route).not.toBe('');
        }
    });

    test('public pages remain within the viewport at supported widths', async ({
        page,
    }) => {
        for (const viewport of [
            { width: 360, height: 800 },
            { width: 390, height: 844 },
            { width: 768, height: 1024 },
            { width: 1366, height: 768 },
            { width: 1920, height: 1080 },
        ]) {
            await page.setViewportSize(viewport);

            for (const route of ['/', '/search', '/account/login']) {
                await page.goto(route);
                const scrollWidth = await page.evaluate(
                    () => document.documentElement.scrollWidth,
                );
                expect(
                    scrollWidth,
                    `${route} at ${viewport.width}px`,
                ).toBeLessThanOrEqual(viewport.width);
            }
        }
    });
});
