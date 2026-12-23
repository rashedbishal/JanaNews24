import { expect, test } from '@playwright/test';
import { clearThrottles } from './support/helpers';

test.use({ baseURL: 'http://127.0.0.1:8765' });

test('admin login is usable at desktop, laptop, and phone widths', async ({
    page,
}) => {
    for (const viewport of [
        { width: 1366, height: 768 },
        { width: 1920, height: 1080 },
        { width: 2560, height: 1440 },
        { width: 390, height: 844 },
    ]) {
        await page.setViewportSize(viewport);
        await page.goto('/admin/login');

        await expect(page.locator('input[name="login"]')).toBeVisible();
        await expect(page.locator('input[name="password"]')).toBeVisible();
        await expect
            .poll(() =>
                page.evaluate(() => document.documentElement.scrollWidth),
            )
            .toBeLessThanOrEqual(viewport.width);

        if (viewport.width < 1024) {
            await expect(page.locator('aside[aria-label]')).toHaveCount(0);
        }
    }
});

test('seed admin can log in and open dashboard and settings', async ({
    page,
}) => {
    clearThrottles();
    await page.goto('/admin/login');
    await page.locator('input[name="login"]').fill('super_admin@jananews.test');
    await page.locator('input[name="password"]').fill('password');
    const loginResponsePromise = page.waitForResponse(
        (response) =>
            response.url().endsWith('/admin/login') &&
            response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /লগইন|login/i }).click();
    const loginResponse = await loginResponsePromise;
    expect([302, 303, 200]).toContain(loginResponse.status());

    await page.waitForURL('**/admin');
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto('/admin/settings');
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.goto('/admin/pulse');
    await expect(page).toHaveURL(/\/admin\/pulse$/);
    await expect(page.locator('body')).not.toBeEmpty();
});

test('admin login language switch is present', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByText('EN', { exact: true })).toBeVisible();
});
