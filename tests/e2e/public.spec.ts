import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function loginAsSuperAdmin(
    page: import('@playwright/test').Page,
): Promise<void> {
    await page.goto('/admin/login');
    await page.locator('input[name="login"]').fill('super_admin@jananews.test');
    await page.locator('input[name="password"]').fill('password');
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL('**/admin');
}

test('homepage and empty search render without runtime errors', async ({
    page,
}) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/JanaNews24/);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.goto('/search');
    await expect(page.locator('h1')).toContainText('সংবাদ অনুসন্ধান');
    await expect(page.getByText('কোনো প্রকাশিত সংবাদ পাওয়া যায়নি')).toBeVisible();
    expect(pageErrors).toEqual([]);
});

test('missing article returns the branded not-found page', async ({ page }) => {
    const response = await page.goto('/news/999999999/no-such-article');

    expect(response?.status()).toBe(404);
    await expect(page.locator('body')).not.toBeEmpty();
});

test('public navigation works at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.locator('body')).not.toBeEmpty();
    await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(390);
});

test('homepage and admin login pass baseline WCAG axe checks', async ({
    page,
}) => {
    await page.goto('/');
    const publicResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(publicResults.violations).toEqual([]);

    await page.goto('/admin/login');
    const adminResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(adminResults.violations).toEqual([]);
});

test('guest comment is submitted for moderation and newsletter subscribe reports its next step', async ({
    page,
}) => {
    await loginAsSuperAdmin(page);
    await page.goto('/admin/articles');
    const articleHref = await page
        .getByRole('link', { name: 'E2E Public Story' })
        .getAttribute('href');
    const articleId = articleHref?.match(/\/admin\/articles\/(\d+)\/edit/)?.[1];
    expect(articleId).toBeDefined();

    await page.goto(`/news/${articleId}/e2e-public-story`);
    const commentForm = page.locator('form').filter({
        has: page.locator('textarea[name="body"]'),
    });
    await expect(commentForm).toBeVisible();
    await commentForm.locator('input[name="name"]').fill('E2E Reader');
    await commentForm
        .locator('input[name="email"]')
        .fill(`reader-${Date.now()}@jananews.test`);
    await commentForm.evaluate((form) => {
        if (form instanceof HTMLFormElement) {
            form.noValidate = true;
        }
    });
    await commentForm.getByRole('button', { name: /মন্তব্য পাঠান/ }).click();
    await expect(page.getByText('মন্তব্য লিখুন।')).toBeVisible();
    await commentForm
        .locator('textarea[name="body"]')
        .fill('E2E guest comment awaiting moderation');
    await commentForm.getByRole('button', { name: /মন্তব্য পাঠান/ }).click();
    await expect(
        page.getByText('আপনার মন্তব্যটি পর্যালোচনার জন্য পাঠানো হয়েছে'),
    ).toBeVisible();

    await page.goto('/');
    const newsletterForm = page.locator('form').filter({
        has: page.locator('input[name="email"][type="email"]'),
    });
    await newsletterForm
        .locator('input[name="email"]')
        .fill(`newsletter-${Date.now()}@jananews.test`);
    await newsletterForm.locator('input[type="checkbox"]').check();
    await newsletterForm.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
    await expect(
        page.getByText(
            'নিউজলেটার সাবস্ক্রিপশন নিশ্চিত করতে আপনার ইমেইলে পাঠানো লিংকে ক্লিক করুন।',
        ),
    ).toBeVisible();
});

test('public page remains usable after offline newsletter submission', async ({
    page,
}) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('/');
    const newsletterForm = page.locator('form').filter({
        has: page.locator('input[name="email"][type="email"]'),
    });
    await newsletterForm
        .locator('input[name="email"]')
        .fill(`offline-${Date.now()}@jananews.test`);
    await newsletterForm.locator('input[type="checkbox"]').check();
    await page.route('**/newsletter/subscribe', (route) =>
        route.abort('failed'),
    );
    await newsletterForm.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(
        newsletterForm.getByRole('button', { name: 'সাবস্ক্রাইব' }),
    ).toBeEnabled();

    await page.unroute('**/newsletter/subscribe');
    await page.reload();
    const retryForm = page.locator('form').filter({
        has: page.locator('input[name="email"][type="email"]'),
    });
    await retryForm
        .locator('input[name="email"]')
        .fill(`server-error-${Date.now()}@jananews.test`);
    await retryForm.locator('input[type="checkbox"]').check();
    await page.route('**/newsletter/subscribe', (route) =>
        route.fulfill({
            status: 500,
            contentType: 'text/html',
            body: '<!doctype html><title>Temporary error</title>',
        }),
    );
    await retryForm.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(pageErrors).toEqual([]);
});
