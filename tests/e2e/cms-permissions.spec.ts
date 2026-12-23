import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    PASSWORD,
    staff,
    watchRuntime,
} from './support/helpers';

/** Every module index page and the permission area it belongs to. */
const indexPages = [
    '/admin/articles',
    '/admin/categories',
    '/admin/tags',
    '/admin/contributors',
    '/admin/media',
    '/admin/galleries',
    '/admin/external-videos',
    '/admin/homepage',
    '/admin/breaking-news',
    '/admin/notice-strips',
    '/admin/comments',
    '/admin/newsletter',
    '/admin/analytics',
    '/admin/advertising',
    '/admin/audit-logs',
    '/admin/settings',
];

const createPages = [
    '/admin/articles/create',
    '/admin/categories/create',
    '/admin/contributors/create',
    '/admin/galleries/create',
    '/admin/notice-strips/create',
];

/** Pages every signed-in staff member may open, whatever their grants. */
const alwaysAllowed = [
    '/admin',
    '/admin/notifications',
    '/admin/settings/profile',
    '/admin/settings/password',
    '/admin/settings/appearance',
];

async function status(page: Page, path: string) {
    const response = await page.goto(path);

    return response?.status() ?? 0;
}

async function sidebarLabels(page: Page) {
    await page.locator('[data-sidebar="menu-button"]').first().waitFor();

    return page
        .locator('[data-sidebar="menu-button"]')
        .evaluateAll((items) =>
            items
                .map((item) => (item.textContent ?? '').trim())
                .filter(Boolean),
        );
}

test.describe('guests and inactive staff', () => {
    test('every staff route sends a guest to the login page', async ({
        page,
    }) => {
        for (const path of [
            ...indexPages,
            ...createPages,
            ...alwaysAllowed,
            '/admin/admin-users',
        ]) {
            await page.goto(path);
            await expect(page, path).toHaveURL(/\/admin\/login/);
        }
    });

    test('an inactive staff account cannot sign in', async ({ page }) => {
        clearThrottles();
        await page.goto('/admin/login');
        await page.locator('input[name="login"]').fill(staff.inactive);
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();

        await expect(page).toHaveURL(/\/admin\/login/);
        await expect(
            page.locator('[aria-invalid="true"]').first(),
        ).toBeVisible();
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin\/login/);
    });
});

test.describe('super admin', () => {
    test.use({ storageState: authState.superAdmin });

    test('can open every module, the creation pages and admin accounts', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);

        for (const path of [
            ...indexPages,
            ...createPages,
            ...alwaysAllowed,
            '/admin/admin-users',
            '/admin/admin-users/create',
        ]) {
            expect(await status(page, path), path).toBe(200);
        }

        await page.goto('/admin');
        const labels = await sidebarLabels(page);
        expect(labels).toContain('Admin accounts');
        expect(labels).toEqual(
            expect.arrayContaining(['Dashboard', 'Articles', 'Settings']),
        );
        runtime.expectClean();
    });
});

test.describe('broad admin', () => {
    test.use({ storageState: authState.broad });

    test('has every module but not admin accounts', async ({ page }) => {
        for (const path of [...indexPages, ...createPages, ...alwaysAllowed]) {
            expect(await status(page, path), path).toBe(200);
        }

        for (const path of [
            '/admin/admin-users',
            '/admin/admin-users/create',
        ]) {
            expect(await status(page, path), path).toBe(403);
        }

        await page.goto('/admin');
        expect(await sidebarLabels(page)).not.toContain('Admin accounts');
    });
});

test.describe('view-only admin', () => {
    test.use({ storageState: authState.viewOnly });

    test('can read every module but cannot create anything', async ({
        page,
    }) => {
        for (const path of [...indexPages, ...alwaysAllowed]) {
            expect(await status(page, path), path).toBe(200);
        }

        for (const path of [...createPages, '/admin/admin-users']) {
            expect(await status(page, path), path).toBe(403);
        }
    });

    test('hides create, edit and delete actions on list pages', async ({
        page,
    }) => {
        await page.goto('/admin/articles');
        await expect(
            page.getByRole('link', { name: /new article/i }),
        ).toHaveCount(0);

        await page.goto('/admin/categories');
        await expect(
            page.getByRole('link', { name: /new category|create/i }),
        ).toHaveCount(0);
        await expect(
            page.getByRole('button', { name: /^delete$/i }),
        ).toHaveCount(0);

        await page.goto('/admin/tags');
        await expect(
            page.getByRole('button', { name: /create tag/i }),
        ).toHaveCount(0);
        await expect(
            page.getByRole('button', { name: /^delete$/i }),
        ).toHaveCount(0);

        await page.goto('/admin/advertising');
        await expect(
            page.getByRole('button', {
                name: /create (campaign|network|ad|placement)/i,
            }),
        ).toHaveCount(0);
        await expect(
            page.getByRole('heading', { name: /how to add an ad/i }),
        ).toHaveCount(0);

        await page.goto('/admin/contributors');
        await expect(
            page.getByRole('link', { name: /new contributor|create/i }),
        ).toHaveCount(0);

        await page.goto('/admin/media');
        await expect(
            page.getByRole('button', { name: /^upload$/i }),
        ).toHaveCount(0);
    });
});

test.describe('admin without grants', () => {
    test.use({ storageState: authState.noGrants });

    test('reaches only the dashboard, profile, password and notifications', async ({
        page,
    }) => {
        for (const path of alwaysAllowed) {
            expect(await status(page, path), path).toBe(200);
        }

        for (const path of [
            ...indexPages.filter((p) => p !== '/admin/settings'),
            ...createPages,
            '/admin/admin-users',
        ]) {
            expect(await status(page, path), path).toBe(403);
        }

        await page.goto('/admin');
        const labels = await sidebarLabels(page);
        expect(labels).toEqual(
            expect.arrayContaining(['Dashboard', 'Settings', 'Password']),
        );
        for (const hidden of [
            'Articles',
            'Categories',
            'Comments',
            'Audit logs',
            'Admin accounts',
        ]) {
            expect(labels).not.toContain(hidden);
        }
    });

    test('the 403 page is designed: one main, a heading and a way back', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        await page.goto('/admin/articles');

        await expect(page.locator('main')).toHaveCount(1);
        await expect(
            page.getByRole('heading', { level: 1, name: /access denied/i }),
        ).toBeVisible();
        await expect(
            page.getByRole('link', { name: /dashboard/i }).first(),
        ).toBeVisible();
        runtime.expectClean({ allowStatus: [403] });
    });
});

test.describe('AA-07: create/edit grants stored without a view grant', () => {
    test.use({ storageState: authState.editWithoutView });

    test('is denied everywhere instead of seeing half a module', async ({
        page,
    }) => {
        for (const path of [
            '/admin/articles',
            '/admin/articles/create',
            '/admin/categories',
            '/admin/categories/create',
        ]) {
            expect(await status(page, path), path).toBe(403);
        }

        await page.goto('/admin');
        const labels = await sidebarLabels(page);
        expect(labels).not.toContain('Articles');
        expect(labels).not.toContain('Categories');
    });
});
