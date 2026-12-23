import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    phpEval,
    toasts,
    uid,
} from './support/helpers';

const dialog = (page: Page) =>
    page.getByRole('alertdialog').or(page.getByRole('dialog'));

test.describe('public site without a network', () => {
    test('a link clicked while offline explains what is wrong and works again when back online', async ({
        page,
        context,
    }) => {
        await page.goto('/');
        await context.setOffline(true);
        await page.locator('nav a[href^="/category/"]').first().click();

        await expect(
            page.getByText(/ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না/).first(),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/$/);
        await expect(
            page.getByText(/Failed to fetch|ERR_INTERNET|NetworkError/),
        ).toHaveCount(0);

        await context.setOffline(false);
        await page.locator('nav a[href^="/category/"]').first().click();
        await expect(page).toHaveURL(/\/category\//);
        await expect(page.locator('h1')).toBeVisible();
    });

    test('search still works when the suggestion service fails', async ({
        page,
    }) => {
        await page.route('**/search/suggestions**', (route) => route.abort());
        await page.goto('/');
        const box = page.locator('input[type="search"]:visible').first();
        await box.fill('স্মার্টফোন');
        await page.waitForTimeout(700);
        // No broken popup, no raw error, and the form still submits.
        await expect(page.getByText(/Failed to fetch|error/i)).toHaveCount(0);
        await box.press('Enter');
        await expect(page).toHaveURL(/\/search\?q=/);
        await expect(page.locator('main h1')).toContainText('সংবাদ অনুসন্ধান');
    });

    test('a failed article request leaves the reader on the page they were on', async ({
        page,
    }) => {
        await page.goto('/latest');
        await page.route('**/news/**', (route) => route.abort());
        await page.locator('main a[href^="/news/"]').first().click();
        await expect(
            page.getByText(/ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না/).first(),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/latest/);
    });

    test('a failed article picture falls back without breaking the layout', async ({
        page,
    }) => {
        await page.route('**/media/**', (route) => route.abort());
        await page.goto('/news/1');
        const box = await page.locator('main h1').boundingBox();
        expect(box).not.toBeNull();
        await expect(page.locator('main h1')).toBeVisible();
        const wide = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(wide).toBe(false);
    });

    test('stale and wrong links are understandable and offer a way home', async ({
        page,
    }) => {
        for (const path of [
            '/news/987654321/gone',
            '/gallery/987654321',
            '/category/removed-long-ago',
            '/account/reset-password/expired-token',
        ]) {
            const response = await page.goto(path);
            expect([200, 404], path).toContain(response?.status());
            await expect(page.locator('body')).not.toContainText(
                /exception|stack trace|SQLSTATE/i,
            );
            await expect(
                page.getByRole('link', { name: /প্রচ্ছদ|হোম/ }).first(),
            ).toBeVisible();
        }
    });

    test('browser Back and Forward do not leave menus or dialogs open', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await page
            .getByRole('button', { name: /মেনু|menu/i })
            .first()
            .click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByRole('dialog').getByRole('link').nth(2).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await page.goBack();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await page.goForward();
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await page.goto('/news/1');
        await page.locator('img[data-lightbox]').first().click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await page.goBack();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});

test.describe('CMS without a network or a session', () => {
    test.use({ storageState: authState.superAdmin });

    test('the media picker explains an offline failure and recovers with Try again', async ({
        page,
        context,
    }) => {
        await page.goto('/admin/articles/create');
        await context.setOffline(true);
        await page
            .getByRole('button', { name: 'Choose image' })
            .first()
            .click();
        const picker = dialog(page);
        await expect(picker).toBeVisible();
        await expect(
            picker.getByText(/internet|offline|connection/i).first(),
        ).toBeVisible();
        await expect(picker.getByText(/Failed to fetch/)).toHaveCount(0);

        await context.setOffline(false);
        await picker.getByRole('button', { name: /try again/i }).click();
        await expect(
            picker.locator('button[aria-pressed]').first(),
        ).toBeVisible();
    });

    test('a form submitted while offline keeps what was typed and says why', async ({
        page,
        context,
    }) => {
        await page.goto('/admin/tags');
        const name = `e2eoffline${uid()}`;
        await page.locator('#new-tag-name').fill(name);
        await page.locator('#new-tag-slug').fill(name);
        await context.setOffline(true);
        await page.getByRole('button', { name: 'Create tag' }).click();

        await expect(
            page.getByText(/internet|offline|connection/i).first(),
        ).toBeVisible();
        await expect(page.locator('#new-tag-name')).toHaveValue(name);
        await context.setOffline(false);
        await page.getByRole('button', { name: 'Create tag' }).click();
        await expect(toasts(page).first()).toBeVisible();
    });

    test('a page opened while the session has expired sends the user to sign in', async ({
        page,
        browser,
    }) => {
        clearThrottles();
        // A separate session that we then expire on the server.
        const context = await browser.newContext({
            baseURL: 'http://127.0.0.1:8765',
            storageState: { cookies: [], origins: [] },
        });
        const tab = await context.newPage();
        await tab.goto('/admin/login');
        await tab
            .locator('input[name="login"]')
            .fill('super_admin@jananews.test');
        await tab.locator('input[name="password"]').fill('password');
        await tab.locator('form button[type="submit"]').click();
        await expect(tab).toHaveURL(/\/admin$/);
        await tab.goto('/admin/tags');

        const sessionCookie = (await context.cookies()).find((c) =>
            /session/.test(c.name),
        )!;
        const id = decodeURIComponent(sessionCookie.value);
        phpEval(
            `DB::table('sessions')->where('user_id', 1)->orderByDesc('last_activity')->limit(1)->delete();`,
        );
        expect(id).toBeTruthy();

        // Submitting now fails: the user must see an explanation, not a raw page.
        await tab.locator('#new-tag-name').fill('after-expiry');
        await tab.locator('#new-tag-slug').fill(`after-expiry-${uid()}`);
        await tab.getByRole('button', { name: 'Create tag' }).click();
        await tab.waitForTimeout(1500);
        const raw = await tab.locator('body').innerText();
        expect(raw).not.toMatch(/Page Expired|419|Unauthenticated|exception/i);
        const explained =
            /\/admin\/login/.test(tab.url()) ||
            (await tab.getByText(/session has expired|সেশনের মেয়াদ/).count()) >
                0;
        expect(explained).toBe(true);
        await context.close();
        expect(page).toBeTruthy();
    });

    test('two tabs saving the same setting end with the last save and no error', async ({
        browser,
    }) => {
        const make = async () => {
            const context = await browser.newContext({
                storageState: authState.superAdmin,
                baseURL: 'http://127.0.0.1:8765',
            });
            const page = await context.newPage();
            await page.goto('/admin/settings');

            return { context, page };
        };
        const first = await make();
        const second = await make();
        const original = await first.page.locator('#site-tagline').inputValue();

        await first.page.locator('#site-tagline').fill('first tab');
        await second.page.locator('#site-tagline').fill('second tab');
        await first.page.getByRole('button', { name: 'Save changes' }).click();
        await expect(toasts(first.page).first()).toBeVisible();
        await second.page.getByRole('button', { name: 'Save changes' }).click();
        await expect(toasts(second.page).first()).toBeVisible();

        await first.page.reload();
        await expect(first.page.locator('#site-tagline')).toHaveValue(
            'second tab',
        );

        await first.page.locator('#site-tagline').fill(original);
        await first.page.getByRole('button', { name: 'Save changes' }).click();
        await expect(toasts(first.page).first()).toBeVisible();
        await first.context.close();
        await second.context.close();
    });
});
