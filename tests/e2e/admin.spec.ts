import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { clearThrottles } from './support/helpers';

async function loginAs(
    page: import('@playwright/test').Page,
    email: string,
): Promise<void> {
    clearThrottles();
    await page.goto('/admin/login');
    await page.locator('input[name="login"]').fill(email);
    await page.locator('input[name="password"]').fill('password');
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL('**/admin');
}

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
    await page.locator('form button[type="submit"]').click();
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
    const englishToggle = page.getByRole('radio', {
        name: /ইংরেজি|English/,
    });
    await expect(englishToggle).toBeVisible();
    await englishToggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('radio', { name: /বাংলা|Bangla/ }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
});

test('super admin shell remains rendered when switching admin language', async ({
    page,
}) => {
    await loginAs(page, 'super_admin@jananews.test');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(page.locator('main').first()).toBeVisible();
    await expect(
        page.getByRole('link', { name: /ড্যাশবোর্ড|Dashboard/i }),
    ).toBeVisible();

    await page.getByRole('radio', { name: /ইংরেজি|English/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('header').first()).toBeVisible();
    await page.getByRole('radio', { name: /বাংলা|Bangla/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');

    // The language is stored on the account, so restore it for later specs.
    await page.getByRole('radio', { name: /ইংরেজি|English/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('limited admin retains the shell on a forbidden page', async ({
    page,
}) => {
    await loginAs(page, 'limited_admin@jananews.test');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(page.locator('main').first()).toBeVisible();

    const response = await page.goto('/admin/articles/create');
    expect(response?.status()).toBe(403);
    await expect(page.locator('header').first()).toBeVisible();
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
});

test('article edit warns only when leaving unsaved changes and validates posting dates', async ({
    page,
}) => {
    await loginAs(page, 'super_admin@jananews.test');
    await page.goto('/admin/articles');
    const articleLink = page.getByRole('link', {
        name: 'E2E Editable Story',
    });
    const editHref = await articleLink.getAttribute('href');
    expect(new URL(editHref ?? '', page.url()).pathname).toMatch(
        /^\/admin\/articles\/\d+\/edit$/,
    );
    await articleLink.click();

    const title = page.locator('#title');
    await expect(title).toHaveValue('E2E Editable Story');
    await title.fill('E2E Editable Story Updated');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);

    await page.locator('a[href="/admin/articles"]').first().click();
    const leaveDialog = page.getByRole('alertdialog');
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button').first().click();
    await expect(page).toHaveURL(/\/admin\/articles\/\d+\/edit$/);

    const articleId = new URL(page.url()).pathname.match(
        /\/admin\/articles\/(\d+)\/edit$/,
    )?.[1];
    expect(articleId).toBeDefined();
    const saveResponse = page.waitForResponse(
        (response) =>
            response.url().endsWith(`/admin/articles/${articleId}/direct`) &&
            response.request().method() === 'PUT',
    );
    await page
        .locator('form')
        .first()
        .locator('button[type="submit"]')
        .first()
        .click();
    expect((await saveResponse).status()).toBeLessThan(400);
    await page.locator('a[href="/admin/articles"]').first().click();
    await expect(page).toHaveURL(/\/admin\/articles$/);
    await expect(page.getByRole('alertdialog')).toHaveCount(0);

    await page.goto(`/admin/articles/${articleId}/edit`);
    await page.locator('#published_at').fill('2099-12-31T12:00');
    await page
        .locator('form')
        .first()
        .locator('button[type="submit"]')
        .first()
        .click();
    await expect(page.locator('#published_at')).toHaveAttribute(
        'aria-invalid',
        'true',
    );

    await page.goto('/admin/articles/create');
    const status = page.locator('#status');
    await status.selectOption('scheduled');
    await expect(page.locator('#go_live_at')).toBeVisible();
    await page.locator('#go_live_at').fill('2099-12-31T12:00');
    await expect(page.locator('#published_at')).toHaveValue('');
    await expect(page.locator('#title')).toBeVisible();
});

test('article list sorting, delete confirmation, deleted tab, and restore work', async ({
    page,
}) => {
    await loginAs(page, 'super_admin@jananews.test');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/admin/articles');
    await page.getByRole('button', { name: /শিরোনাম|Title/ }).click();
    await expect(page).toHaveURL(/sort=title/);

    const archivedLink = page.getByRole('link', {
        name: 'E2E Archived Story',
    });
    const archivedHref = await archivedLink.getAttribute('href');
    const articleId = new URL(archivedHref ?? '', page.url()).pathname.match(
        /\/admin\/articles\/(\d+)\/edit/,
    )?.[1];
    expect(articleId).toBeDefined();

    const articleRow = page
        .locator('tr')
        .filter({ hasText: 'E2E Archived Story' });
    await articleRow.getByRole('button', { name: /মুছুন|Delete/ }).click();
    const confirmation = page.getByRole('alertdialog');
    await expect(confirmation).toBeVisible();
    const deleteResponse = page.waitForResponse(
        (response) =>
            response.url().endsWith(`/admin/articles/${articleId}`) &&
            response.request().method() === 'DELETE',
    );
    await confirmation.getByRole('button', { name: /মুছুন|Delete/ }).click();
    expect((await deleteResponse).status()).toBeLessThan(400);

    await page.getByRole('tab', { name: /মুছে ফেলা|Deleted/ }).click();
    await expect(
        page.getByRole('table').getByText('E2E Archived Story'),
    ).toBeVisible();
    const deletedRow = page
        .locator('tr')
        .filter({ hasText: 'E2E Archived Story' });
    const restoreResponse = page.waitForResponse(
        (response) =>
            response
                .url()
                .endsWith(`/admin/articles/${articleId}/restore-deleted`) &&
            response.request().method() === 'POST',
    );
    await deletedRow
        .getByRole('button', { name: /আর্কাইভে ফিরিয়ে আনুন|Restore/ })
        .click();
    expect((await restoreResponse).status()).toBeLessThan(400);

    await page.getByRole('tab', { name: /সংবাদ|Articles/ }).click();
    await expect(
        page.getByRole('table').getByText('E2E Archived Story'),
    ).toBeVisible();
    const publicResponse = await page.goto(
        `/news/${articleId}/e2e-archived-story`,
    );
    expect(publicResponse?.status()).toBe(404);
});

test('comment selection displays a translated limit error rather than submitting an oversized selection', async ({
    page,
}) => {
    await loginAs(page, 'super_admin@jananews.test');
    await page.goto('/admin/comments?status=pending');

    for (let selectionPage = 0; selectionPage < 9; selectionPage += 1) {
        await page.locator('#select-page').click();

        if (selectionPage < 8) {
            const nextPage = page.waitForURL(
                (url) =>
                    url.searchParams.get('page') === String(selectionPage + 2),
            );
            await page.getByRole('link', { name: /পরের|Next/ }).click();
            await nextPage;
        }
    }

    const error = page.getByRole('alert');
    await expect(error).toBeVisible();
    await expect(error).toContainText(/২০০|200/);
    await expect(page.locator('body')).not.toBeEmpty();
});

test('media upload rejects invalid files, recovers from mocked 419 and 413 responses, and stores WebP', async ({
    page,
}) => {
    await loginAs(page, 'super_admin@jananews.test');
    await page.goto('/admin/media');
    const fileInput = page.locator('#media-files');
    const uploadButton = page
        .locator('form')
        .first()
        .locator('button[type="submit"]');
    let uploadRequests = 0;
    page.on('request', (request) => {
        if (
            request.method() === 'POST' &&
            new URL(request.url()).pathname === '/admin/media'
        ) {
            uploadRequests += 1;
        }
    });

    await fileInput.setInputFiles({
        name: 'not-an-image.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4'),
    });
    await uploadButton.click();
    await expect(fileInput).toHaveAttribute('aria-invalid', 'true');
    expect(uploadRequests).toBe(0);

    await fileInput.setInputFiles({
        name: 'oversized.png',
        mimeType: 'image/png',
        buffer: Buffer.alloc(1024 * 1024 + 1),
    });
    await uploadButton.click();
    await expect(
        page.getByText(/1 MB|১ MB|1 মেগাবাইট|১ মেগাবাইট/).last(),
    ).toBeVisible();
    expect(uploadRequests).toBe(0);

    const png = await readFile('public/brand/mark.png');
    let csrfAttempts = 0;
    await page.route('**/admin/media', async (route) => {
        if (route.request().method() === 'POST' && csrfAttempts === 0) {
            csrfAttempts += 1;
            await route.fulfill({ status: 419, body: 'Page Expired' });
            return;
        }

        await route.continue();
    });
    await fileInput.setInputFiles({
        name: 'e2e-webp.png',
        mimeType: 'image/png',
        buffer: png,
    });
    const uploadResponse = page.waitForResponse(
        (response) =>
            response.url().endsWith('/admin/media') &&
            response.request().method() === 'POST' &&
            response.status() === 200,
    );
    await uploadButton.click();
    const payload = (await uploadResponse).json() as Promise<{
        data: Array<{ url: string; variants: Record<string, string> }>;
    }>;
    const uploaded = (await payload).data[0];
    expect(csrfAttempts).toBe(1);
    expect(uploaded.url).toMatch(/\.webp(?:$|\?)/);
    expect(
        Object.values(uploaded.variants).every((url) => url.endsWith('.webp')),
    ).toBe(true);

    await page.unroute('**/admin/media');
    await page.route('**/admin/media', async (route) => {
        if (route.request().method() === 'POST') {
            await route.fulfill({
                status: 413,
                contentType: 'application/json',
                body: JSON.stringify({
                    message: 'E2E upload request too large.',
                }),
            });
            return;
        }
        await route.continue();
    });
    await fileInput.setInputFiles({
        name: 'e2e-retry.png',
        mimeType: 'image/png',
        buffer: png,
    });
    await uploadButton.click();
    await expect(page.getByText('E2E upload request too large.')).toBeVisible();
    await page.unroute('**/admin/media');
    await uploadButton.click();
    await expect(page.getByText('E2E upload request too large.')).toHaveCount(
        0,
    );
    await expect(page.getByText('e2e-retry.png')).toBeVisible();
});
