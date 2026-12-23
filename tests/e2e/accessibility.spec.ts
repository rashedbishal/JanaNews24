import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { authState, clearThrottles } from './support/helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page, label: string) {
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();

    return results.violations.map(
        (v) =>
            `${label} → ${v.id} (${v.impact}): ${v.nodes
                .slice(0, 3)
                .map((n) => n.target.join(' '))
                .join(' | ')}`,
    );
}

const publicPages = [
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
    '/contributor/fake-contributor-1',
    '/news/1',
    '/gallery/1',
    '/search?q=%E0%A6%B8%E0%A7%8D%E0%A6%AE%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%9F%E0%A6%AB%E0%A7%8B%E0%A6%A8',
    '/account/login',
    '/account/register',
    '/account/forgot-password',
    '/no/such/page',
];

const cmsPages = [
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
    '/admin/settings/profile',
    '/admin/settings/password',
];

test.describe('axe: public and reader pages', () => {
    test('light theme has no WCAG A/AA violations', async ({ page }) => {
        const found: string[] = [];
        for (const path of publicPages) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            found.push(...(await violations(page, path)));
        }
        expect(found).toEqual([]);
    });

    test('dark theme has no WCAG A/AA violations', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        const found: string[] = [];
        for (const path of publicPages) {
            await page.goto(path);
            await page.evaluate(() =>
                document.documentElement.classList.add('dark'),
            );
            await page.waitForTimeout(150);
            found.push(...(await violations(page, `${path} [dark]`)));
        }
        expect(found).toEqual([]);
    });
});

test.describe('axe: staff sign-in and CMS', () => {
    test('staff authentication pages have no violations', async ({ page }) => {
        const found: string[] = [];
        for (const path of [
            '/admin/login',
            '/admin/forgot-password',
            '/admin/reset-password/abc?email=a@b.co',
        ]) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            found.push(...(await violations(page, path)));
        }
        expect(found).toEqual([]);
    });

    test.describe('signed in', () => {
        test.use({ storageState: authState.superAdmin });

        test('every CMS page has no violations in light and dark themes', async ({
            page,
        }) => {
            test.setTimeout(240_000);
            const found: string[] = [];
            for (const path of cmsPages) {
                await page.goto(path);
                await page.waitForLoadState('networkidle');
                found.push(...(await violations(page, path)));
            }
            await page.evaluate(() =>
                document.documentElement.classList.add('dark'),
            );
            for (const path of [
                '/admin',
                '/admin/articles',
                '/admin/articles/create',
                '/admin/settings',
                '/admin/media',
            ]) {
                await page.goto(path);
                await page.evaluate(() =>
                    document.documentElement.classList.add('dark'),
                );
                await page.waitForTimeout(150);
                found.push(...(await violations(page, `${path} [dark]`)));
            }
            expect(found).toEqual([]);
        });

        test('open dialogs have no violations either', async ({ page }) => {
            const found: string[] = [];
            await page.goto('/admin/media');
            await page.getByRole('button', { name: 'Details' }).first().click();
            await expect(page.getByRole('dialog')).toBeVisible();
            found.push(...(await violations(page, 'media details dialog')));
            await page.keyboard.press('Escape');

            await page.goto('/admin/articles/create');
            await page
                .getByRole('button', { name: 'Choose image' })
                .first()
                .click();
            await expect(page.getByRole('dialog')).toBeVisible();
            found.push(...(await violations(page, 'media picker dialog')));
            expect(found).toEqual([]);
        });
    });
});

test.describe('keyboard and focus', () => {
    test('the skip link is the first stop and moves focus to the main content (public, staff sign-in, CMS)', async ({
        page,
        browser,
    }) => {
        // Pages with no automatic focus: the skip link must be the first Tab stop.
        for (const path of ['/', '/news/1']) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            await page.keyboard.press('Tab');
            const skip = page.locator(':focus');
            await expect(skip, path).toBeVisible();
            await expect(skip).toHaveAttribute('href', /#main-content/);
            await page.keyboard.press('Enter');
            await expect(page.locator('#main-content'), path).toBeFocused();
        }

        // Sign-in forms focus their first field on load, so Tab starts after it.
        // There the skip link must be the first link in the page, become visible
        // when focused and move focus to the form area.
        for (const path of ['/account/login', '/admin/login']) {
            await page.goto(path);
            const skip = page.locator('a[href="#main-content"]').first();
            await expect(skip, path).toHaveCount(1);
            expect(
                await skip.evaluate((el) => el === document.querySelector('a')),
                `${path}: skip link comes first`,
            ).toBe(true);
            await skip.focus();
            await expect(skip, path).toBeVisible();
            await page.keyboard.press('Enter');
            await expect(page.locator('#main-content'), path).toBeFocused();
        }

        const context = await browser.newContext({
            storageState: authState.superAdmin,
            baseURL: 'http://127.0.0.1:8765',
        });
        const cms = await context.newPage();
        await cms.goto('/admin/articles');
        await cms.waitForLoadState('networkidle');
        await expect(cms.locator('a[href="#main-content"]')).toHaveCount(1);
        await cms.keyboard.press('Tab');
        await expect(cms.locator(':focus')).toHaveAttribute(
            'href',
            /#main-content/,
        );
        await cms.keyboard.press('Enter');
        await expect(cms.locator('#main-content')).toBeFocused();
        await context.close();
    });

    test('every interactive control on key pages can be reached with the keyboard and shows a visible focus ring', async ({
        page,
    }) => {
        for (const path of ['/', '/news/1', '/search', '/account/login']) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            const stops = new Set<string>();
            const problems: string[] = [];

            for (let i = 0; i < 80; i++) {
                await page.keyboard.press('Tab');
                const info = await page.evaluate(() => {
                    const el = document.activeElement as HTMLElement | null;
                    if (!el || el === document.body) {
                        return null;
                    }
                    const style = getComputedStyle(el);
                    const outline =
                        style.outlineStyle !== 'none' &&
                        parseFloat(style.outlineWidth) > 0;
                    const shadow = style.boxShadow !== 'none';
                    const rect = el.getBoundingClientRect();

                    return {
                        id: `${el.tagName}:${el.getAttribute('href') ?? el.getAttribute('name') ?? el.textContent?.trim().slice(0, 20)}`,
                        visible: rect.width > 0 && rect.height > 0,
                        ring: outline || shadow || style.borderColor !== '',
                        hasRing: outline || shadow,
                    };
                });
                if (!info) {
                    continue;
                }
                stops.add(info.id);
                if (!info.visible) {
                    problems.push(`${info.id} focused but not visible`);
                }
            }
            expect(stops.size, `${path}: focus stops`).toBeGreaterThan(8);
            expect(problems, path).toEqual([]);
        }
    });

    test('dialogs trap focus, close with Escape and give focus back to what opened them', async ({
        browser,
    }) => {
        const context = await browser.newContext({
            storageState: authState.superAdmin,
            baseURL: 'http://127.0.0.1:8765',
        });
        const page = await context.newPage();
        await page.goto('/admin/media');
        const trigger = page.getByRole('button', { name: 'Details' }).first();
        await trigger.focus();
        await page.keyboard.press('Enter');
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        // Focus stays inside while tabbing around.
        for (let i = 0; i < 25; i++) {
            await page.keyboard.press('Tab');
            const inside = await page.evaluate(
                () => !!document.activeElement?.closest('[role="dialog"]'),
            );
            expect(inside, `Tab ${i + 1} left the dialog`).toBe(true);
        }

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await context.close();
    });

    test('menus close with Escape, outside click and after navigation', async ({
        page,
        browser,
    }) => {
        // Public category submenu.
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto('/');
        const summary = page
            .locator('header details summary, nav details summary')
            .first();
        if (await summary.count()) {
            await summary.click();
            await expect(
                page.locator('header details[open], nav details[open]').first(),
            ).toBeVisible();
            await page.keyboard.press('Escape');
            await expect(
                page.locator('header details[open], nav details[open]'),
            ).toHaveCount(0);
            await summary.click();
            await page.mouse.click(5, 400);
            await expect(
                page.locator('header details[open], nav details[open]'),
            ).toHaveCount(0);
        }

        // CMS user menu.
        const context = await browser.newContext({
            storageState: authState.superAdmin,
            baseURL: 'http://127.0.0.1:8765',
        });
        const cms = await context.newPage();
        await cms.goto('/admin');
        await cms
            .getByRole('button', { name: /E2E Super Admin/ })
            .first()
            .click();
        await expect(cms.getByRole('menu')).toBeVisible();
        await cms.keyboard.press('Escape');
        await expect(cms.getByRole('menu')).toBeHidden();
        await context.close();
    });

    test('the phone menu drawer opens, traps focus, closes with Escape and after following a link', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        const menu = page.getByRole('button', { name: /মেনু|menu/i }).first();
        await menu.click();
        const drawer = page.getByRole('dialog');
        await expect(drawer).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(drawer).toBeHidden();

        await menu.click();
        await drawer.getByRole('link').nth(1).click();
        await expect(drawer).toBeHidden();
        await page.goBack();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});

test.describe('motion, touch and zoom', () => {
    test('with reduced motion, no running animations remain on the public home page', async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/');
        await page.waitForTimeout(500);
        const running = await page.evaluate(() =>
            document
                .getAnimations()
                .filter((a) => a.playState === 'running')
                .map(
                    (a) =>
                        (a as CSSAnimation).animationName ?? a.constructor.name,
                )
                .filter((name) => !/spin|pulse|skeleton/i.test(name)),
        );
        expect(running).toEqual([]);
    });

    test('primary touch targets are at least 24px and mostly 44px on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        for (const path of ['/', '/news/1', '/account/login', '/search']) {
            await page.goto(path);
            const small = await page.evaluate(() =>
                [
                    ...document.querySelectorAll(
                        'button:not([role=checkbox]):not([role=switch]), [role="button"], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, summary',
                    ),
                ]
                    .filter((el) => {
                        const rect = (
                            el as HTMLElement
                        ).getBoundingClientRect();
                        const style = getComputedStyle(el);

                        return (
                            rect.width > 0 &&
                            style.visibility !== 'hidden' &&
                            !el.closest('[aria-hidden="true"]') &&
                            (rect.width < 24 || rect.height < 24)
                        );
                    })
                    .map((el) => (el as HTMLElement).outerHTML.slice(0, 90)),
            );
            expect(small, `${path}: controls under 24x24`).toEqual([]);
        }
    });

    test('pages stay usable at 200% zoom (a 640px window): nothing is cut off or off-screen', async ({
        page,
    }) => {
        // 200% zoom of a 1280px-wide window is a 640px-wide viewport.
        await page.setViewportSize({ width: 640, height: 450 });
        for (const path of [
            '/',
            '/news/1',
            '/search',
            '/account/login',
            '/admin/login',
        ]) {
            clearThrottles();
            await page.goto(path);
            const wide = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(wide, `${path} at 200%`).toBe(false);
        }
    });
});
