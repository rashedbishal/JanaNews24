import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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
