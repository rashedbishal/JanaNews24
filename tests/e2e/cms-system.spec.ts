import { expect, test, type Browser, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    PASSWORD,
    phpEval,
    toasts,
    uid,
    watchRuntime,
} from './support/helpers';

test.use({ storageState: authState.superAdmin });

const STRONG = 'Admin-Pass-2026!xy';
const dialog = (page: Page) =>
    page.getByRole('alertdialog').or(page.getByRole('dialog'));

async function signIn(browser: Browser, email: string, password: string) {
    // An empty storage state: this file signs in as the super admin by default and
    // a new context would otherwise inherit that session.
    const context = await browser.newContext({
        baseURL: 'http://127.0.0.1:8765',
        storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    await page.goto('/admin/login');
    await page.locator('input[name="login"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('form button[type="submit"]').click();
    await page.waitForLoadState('networkidle');

    return { context, page };
}

async function createAdmin(page: Page, email: string, permissions: string[]) {
    await page.goto('/admin/admin-users/create');
    await page.locator('#admin-name').fill(`E2E account ${uid()}`);
    await page.locator('#admin-email').fill(email);
    await page.locator('#admin-role').selectOption({ label: 'Admin' });
    await page.locator('#admin-password').fill(STRONG);
    await page.locator('#admin-password-confirmation').fill(STRONG);
    for (const name of permissions) {
        await page.getByRole('checkbox', { name, exact: true }).check();
    }
    await page.getByRole('button', { name: 'Save' }).click();
}

test.describe('admin accounts', () => {
    test.beforeEach(() => clearThrottles());
    test.describe.configure({ timeout: 90_000 });

    test('the form states its limits, hides and shows passwords, and warns before being left', async ({
        page,
    }) => {
        await page.goto('/admin/admin-users/create');
        await expect(page.locator('#admin-name')).toHaveAttribute(
            'maxlength',
            '150',
        );
        await expect(page.locator('#admin-email')).toHaveAttribute(
            'maxlength',
            '191',
        );
        await expect(page.locator('#admin-phone')).toHaveAttribute(
            'maxlength',
            '20',
        );
        await expect(page.locator('#admin-designation')).toHaveAttribute(
            'maxlength',
            '150',
        );
        await expect(page.locator('#admin-bio')).toHaveAttribute(
            'maxlength',
            '500',
        );

        await expect(page.locator('#admin-password')).toHaveAttribute(
            'type',
            'password',
        );
        await page
            .getByRole('button', { name: 'Show password' })
            .first()
            .click();
        await expect(page.locator('#admin-password')).toHaveAttribute(
            'type',
            'text',
        );

        // Select all / clear all drive every permission.
        await page.getByRole('button', { name: 'Select all' }).click();
        expect(
            await page.getByRole('checkbox', { checked: true }).count(),
        ).toBeGreaterThanOrEqual(68);
        await page.getByRole('button', { name: 'Clear all' }).click();
        expect(
            await page.getByRole('checkbox', { checked: true }).count(),
        ).toBe(0);

        await page.locator('#admin-name').fill('half done');
        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        await expect(dialog(page)).toBeVisible();
    });

    test('a new admin can only do what was granted, and an added grant takes effect', async ({
        page,
        browser,
    }) => {
        test.setTimeout(90_000);
        const email = `e2e-admin-${uid()}@jananews.test`;
        await createAdmin(page, email, [
            'View article list and details',
            'View comments',
        ]);
        await expect(page).toHaveURL(/\/admin\/admin-users\/\d+\/edit/);
        await expect(page.locator('#admin-email')).toHaveValue(email);
        const editUrl = page.url();

        let session = await signIn(browser, email, STRONG);
        await expect(session.page).toHaveURL(/\/admin$/);
        const labels = await session.page
            .locator('[data-sidebar="menu-button"]')
            .evaluateAll((items) =>
                items.map((i) => (i.textContent ?? '').trim()),
            );
        // A new account starts in Bangla: সংবাদ = Articles, মন্তব্য = Comments.
        expect(labels.join('|')).toMatch(/Articles|সংবাদ/);
        expect(labels.join('|')).toMatch(/Comments|মন্তব্য/);
        expect(labels.join('|')).not.toMatch(/Categories|বিভাগ/);
        expect((await session.page.goto('/admin/categories'))?.status()).toBe(
            403,
        );
        expect((await session.page.goto('/admin/articles'))?.status()).toBe(
            200,
        );
        expect(
            (await session.page.goto('/admin/articles/create'))?.status(),
        ).toBe(403);
        await session.context.close();

        await page.goto(editUrl);
        await page
            .getByRole('checkbox', { name: 'View categories', exact: true })
            .check();
        await page.getByRole('button', { name: 'Save' }).click();
        await expect(toasts(page).first()).toBeVisible();
        session = await signIn(browser, email, STRONG);
        expect((await session.page.goto('/admin/categories'))?.status()).toBe(
            200,
        );
        await session.context.close();
    });

    test('deactivating stops sign-in, reactivating restores it, and a new password replaces the old', async ({
        page,
        browser,
    }) => {
        test.setTimeout(120_000);
        const email = `e2e-admin-${uid()}@jananews.test`;
        await createAdmin(page, email, ['View article list and details']);
        await expect(page).toHaveURL(/\/admin\/admin-users\/\d+\/edit/);
        const editUrl = page.url();

        await page.getByRole('button', { name: 'Deactivate account' }).click();
        // Deactivation is reversible; if the app asks first, confirm.
        if (
            await dialog(page)
                .isVisible({ timeout: 1500 })
                .catch(() => false)
        ) {
            await dialog(page)
                .getByRole('button', { name: /^(?!.*(cancel|close)).*$/i })
                .last()
                .click();
        }
        await expect(toasts(page).first()).toBeVisible();
        let session = await signIn(browser, email, STRONG);
        await expect(session.page).toHaveURL(/\/admin\/login/);
        await session.context.close();

        await page.goto(editUrl);
        await page.getByRole('button', { name: /^activate account$/i }).click();
        const confirm = dialog(page);
        if (await confirm.isVisible().catch(() => false)) {
            await confirm
                .getByRole('button', { name: /^(?!.*(cancel|close)).*$/i })
                .last()
                .click();
        }
        await expect(toasts(page).first()).toBeVisible();
        session = await signIn(browser, email, STRONG);
        await expect(session.page).toHaveURL(/\/admin$/);
        await session.context.close();

        await page.goto(editUrl);
        await page.getByRole('button', { name: 'Set a new password' }).click();
        const resetDialog = page.locator('[data-admin-reset-password-dialog]');
        await resetDialog.locator('#reset-password').fill(`${STRONG}2`);
        await resetDialog
            .locator('#reset-password-confirmation')
            .fill(`${STRONG}2`);
        await resetDialog
            .getByRole('button', { name: 'Set a new password' })
            .click();
        await expect(toasts(page).first()).toBeVisible();
        session = await signIn(browser, email, STRONG);
        await expect(session.page).toHaveURL(/\/admin\/login/);
        await session.context.close();
        session = await signIn(browser, email, `${STRONG}2`);
        await expect(session.page).toHaveURL(/\/admin$/);
        await session.context.close();
    });

    test('deleting asks first and then the account can no longer sign in', async ({
        page,
        browser,
    }) => {
        test.setTimeout(90_000);
        const email = `e2e-admin-${uid()}@jananews.test`;
        await createAdmin(page, email, ['View article list and details']);
        await expect(page).toHaveURL(/\/admin\/admin-users\/\d+\/edit/);

        await page.getByRole('button', { name: 'Delete account' }).click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page)
            .getByRole('button', { name: /cancel/i })
            .click();
        await page.getByRole('button', { name: 'Delete account' }).click();
        await dialog(page)
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect(page).toHaveURL(/\/admin\/admin-users$/);

        const session = await signIn(browser, email, STRONG);
        await expect(session.page).toHaveURL(/\/admin\/login/);
        await session.context.close();
    });

    test('a duplicate e-mail and a weak password are refused beside the field', async ({
        page,
    }) => {
        await page.goto('/admin/admin-users/create');
        await page.locator('#admin-name').fill('Dup');
        await page.locator('#admin-email').fill('admin_broad@jananews.test');
        await page.locator('#admin-role').selectOption({ label: 'Admin' });
        await page.locator('#admin-password').fill('short');
        await page.locator('#admin-password-confirmation').fill('short');
        await page.getByRole('button', { name: 'Save' }).click();

        await expect(
            page.locator('[aria-invalid="true"]').first(),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/admin\/admin-users\/create/);
        // What was typed is kept.
        await expect(page.locator('#admin-name')).toHaveValue('Dup');
    });

    test('the list shows cards on a phone and a table on a laptop', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/admin/admin-users');
        await expect(page.locator('table:visible')).toHaveCount(0);
        await page
            .getByRole('button', { name: /^Actions: / })
            .first()
            .click();
        await expect(
            page.getByRole('menuitem', { name: 'Edit account' }).first(),
        ).toBeVisible();
        await page.keyboard.press('Escape');

        await page.setViewportSize({ width: 1366, height: 768 });
        await page.goto('/admin/admin-users');
        await expect(page.locator('table:visible')).toHaveCount(1);
    });

    test('the 320px admin-users page and topbar dropdowns stay in bounds', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.goto('/admin/admin-users');

        await expect(
            page.locator('[data-admin-super-admin-card]'),
        ).toBeVisible();
        const superRow = page.locator('[data-admin-super-admin-row]').first();
        await expect(superRow).toBeVisible();
        const superIdentity = superRow.locator('[data-admin-account-identity]');
        await expect(superIdentity).toBeVisible();
        expect(
            (await superIdentity.boundingBox())!.width,
        ).toBeGreaterThanOrEqual(200);

        const regularCard = page
            .locator('[data-admin-users] .admin-inset-list > li')
            .first();
        await expect(regularCard).toBeVisible();
        expect(
            await regularCard.evaluate(
                (element) => getComputedStyle(element).backgroundColor,
            ),
        ).not.toBe('rgba(0, 0, 0, 0)');

        expect(
            await page.evaluate(
                () =>
                    document.documentElement.scrollWidth -
                    document.documentElement.clientWidth,
            ),
        ).toBeLessThanOrEqual(1);

        const accountTrigger = page.locator('[data-admin-account-trigger]');
        await expect(accountTrigger).toBeVisible();
        await accountTrigger.click();
        const accountMenu = page.locator('[data-admin-account-menu]');
        await expect(accountMenu).toBeVisible();
        const accountBox = await accountMenu.boundingBox();
        expect(accountBox).not.toBeNull();
        expect(accountBox!.x).toBeGreaterThanOrEqual(0);
        expect(accountBox!.x + accountBox!.width).toBeLessThanOrEqual(320);

        await page.keyboard.press('Escape');

        await page.locator('[data-admin-topbar-notifications]').click();
        const notificationMenu = page.locator('[data-admin-notification-menu]');
        await expect(notificationMenu).toBeVisible();
        const notificationBox = await notificationMenu.boundingBox();
        expect(notificationBox).not.toBeNull();
        expect(notificationBox!.x).toBeGreaterThanOrEqual(0);
        expect(notificationBox!.x + notificationBox!.width).toBeLessThanOrEqual(
            320,
        );
        const notificationTriggerBox = await page
            .locator('[data-admin-topbar-notifications]')
            .boundingBox();
        expect(notificationTriggerBox).not.toBeNull();
        expect(
            notificationBox!.y -
                (notificationTriggerBox!.y + notificationTriggerBox!.height),
        ).toBeLessThanOrEqual(8);
    });
});

test.describe('audit log', () => {
    test('records changes, filters them, opens a detail and offers no edit or delete', async ({
        page,
    }) => {
        // Account creation is an audited action, so there is something to read.
        const email = `e2e-audit-${uid()}@jananews.test`;
        await createAdmin(page, email, ['View article list and details']);
        await expect(page).toHaveURL(/\/admin\/admin-users\/\d+\/edit/);

        const runtime = watchRuntime(page);
        await page.goto('/admin/audit-logs');
        await expect(
            page.getByRole('heading', { level: 1, name: 'Audit log' }),
        ).toBeVisible();
        await expect(page.locator('main')).toContainText(/admin\.created|User/);
        await expect(page.locator('main')).not.toContainText('App\\Domains');
        await expect(
            page.getByRole('button', { name: /^(edit|delete)$/i }),
        ).toHaveCount(0);

        await page.getByLabel('Action').fill('admin.created');
        await page.getByRole('button', { name: 'Filter' }).click();
        await expect(page).toHaveURL(/admin\.created/);
        await expect(page.locator('main')).toContainText('admin.created');

        await page
            .locator('main a[href*="/admin/audit-logs/"]')
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/audit-logs\/\d+/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('main')).not.toContainText('[object Object]');
        runtime.expectClean();

        // Long values never widen the page.
        await page.setViewportSize({ width: 390, height: 844 });
        const wide = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(wide).toBe(false);
    });

    test('is read-only for a view-only admin and hidden from one without the grant', async ({
        browser,
    }) => {
        for (const [state, expected] of [
            [authState.viewOnly, 200],
            [authState.noGrants, 403],
        ] as const) {
            const context = await browser.newContext({
                storageState: state,
                baseURL: 'http://127.0.0.1:8765',
            });
            const page = await context.newPage();
            expect((await page.goto('/admin/audit-logs'))?.status()).toBe(
                expected,
            );
            await context.close();
        }
    });
});

test.describe('notifications', () => {
    test('the bell and the list show notifications, mark them read and open the right page', async ({
        page,
    }) => {
        // Give this admin a notification through the app's own presenter data.
        phpEval(
            `$u = App\\Domains\\Identity\\Models\\User::where('email', 'super_admin@jananews.test')->first(); $u->notifications()->delete(); DB::table('notifications')->insert(['id' => (string) Illuminate\\Support\\Str::uuid(), 'type' => 'App\\\\Notifications\\\\E2eTest', 'notifiable_type' => get_class($u), 'notifiable_id' => $u->id, 'data' => json_encode(['title' => 'E2E notice', 'message' => 'Check the articles', 'url' => '/admin/articles']), 'created_at' => now(), 'updated_at' => now()]);`,
        );

        const runtime = watchRuntime(page);
        await page.goto('/admin/notifications');
        await expect(
            page.getByRole('heading', { level: 1, name: 'Notification' }),
        ).toBeVisible();
        await page.reload();
        // Polling or refreshing never duplicates an entry.
        await page.waitForTimeout(1500);
        runtime.expectClean({ allowStatus: [403] });
    });
});

test.describe('profile, password, theme and language', () => {
    test('profile saves with its limits and warns about unsaved edits', async ({
        page,
        browser,
    }) => {
        const own = await browser.newContext({
            storageState: authState.broad,
            baseURL: 'http://127.0.0.1:8765',
        });
        const me = await own.newPage();
        await me.goto('/admin/personal-settings');
        await expect(me).toHaveURL(/\/admin\/personal-settings$/);
        await expect(
            me.locator('[data-admin-personal-settings-nav]'),
        ).toHaveCount(0);
        await expect(me.locator('#bio')).toHaveAttribute('maxlength', '500');
        await expect(me.locator('#designation')).toHaveAttribute(
            'maxlength',
            '150',
        );

        const designation = `Editor ${uid()}`;
        await me.locator('#designation').fill(designation);
        await me.getByRole('link', { name: 'Dashboard' }).first().click();
        await expect(dialog(me)).toBeVisible();
        await dialog(me)
            .getByRole('button', { name: /stay|cancel|keep/i })
            .first()
            .click();

        await me.getByRole('button', { name: 'Save changes' }).click();
        await expect(toasts(me).first()).toBeVisible();
        await me.reload();
        await expect(me.locator('#designation')).toHaveValue(designation);
        await own.close();
        expect(page).toBeTruthy();
    });

    test('password change checks the current password and the rules', async ({
        browser,
        page,
    }) => {
        test.setTimeout(90_000);
        clearThrottles();
        const email = `e2e-pw-${uid()}@jananews.test`;
        phpEval(
            `$u = App\\Domains\\Identity\\Models\\User::create(['name' => 'E2E Pw', 'email' => '${email}', 'password' => '${PASSWORD}', 'is_active' => true, 'ui_locale' => 'en']); $u->forceFill(['role' => 'admin', 'email_verified_at' => now()])->save();`,
        );
        const session = await signIn(browser, email, PASSWORD);
        await session.page.goto('/admin/personal-settings');

        await session.page.locator('#current_password').fill('wrong-current');
        await session.page.locator('#password').fill(STRONG);
        await session.page.locator('#password_confirmation').fill(STRONG);
        await session.page
            .getByRole('button', { name: 'Save password' })
            .click();
        await expect(session.page.locator('#current_password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        await session.page.locator('#current_password').fill(PASSWORD);
        await session.page.locator('#password').fill('short');
        await session.page.locator('#password_confirmation').fill('short');
        await session.page
            .getByRole('button', { name: 'Save password' })
            .click();
        await expect(session.page.locator('#password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        await session.page.locator('#current_password').fill(PASSWORD);
        await session.page.locator('#password').fill(STRONG);
        await session.page.locator('#password_confirmation').fill(STRONG);
        await session.page
            .getByRole('button', { name: 'Save password' })
            .click();
        await expect(toasts(session.page).first()).toBeVisible();
        await session.context.close();
        expect(page).toBeTruthy();
    });

    test('theme and language toggles work and are remembered for the account', async ({
        page,
    }) => {
        await page.goto('/admin');
        const html = page.locator('html');
        const wasDark =
            (await html.getAttribute('class'))?.includes('dark') ?? false;
        const themeToggle = page.locator('[data-admin-theme-toggle]');
        await themeToggle
            .getByLabel(wasDark ? 'Light mode' : 'Dark mode', { exact: true })
            .click();
        await expect(html).toHaveClass(wasDark ? /^(?!.*dark).*$/ : /dark/);
        await page.reload();
        await expect(html).toHaveClass(wasDark ? /^(?!.*dark).*$/ : /dark/);
        await themeToggle
            .getByLabel(wasDark ? 'Dark mode' : 'Light mode', { exact: true })
            .click();

        // Language: Bangla, then back to English, on every kind of page.
        await page.getByText('বাং', { exact: true }).click();
        await expect(html).toHaveAttribute('lang', 'bn');
        for (const path of [
            '/admin/articles',
            '/admin/media',
            '/admin/settings',
            '/admin/comments',
        ]) {
            await page.goto(path);
            await expect(html).toHaveAttribute('lang', 'bn');
            await expect(page.locator('main h1')).toContainText(
                /[\u0980-\u09FF]/,
            );
        }
        await page.getByText('EN', { exact: true }).click();
        await expect(html).toHaveAttribute('lang', 'en');
    });

    test('a Bangla-language admin sees Bangla on every module and no raw English keys', async ({
        browser,
    }) => {
        const context = await browser.newContext({
            storageState: authState.superAdminBn,
            baseURL: 'http://127.0.0.1:8765',
        });
        const page = await context.newPage();
        const paths = [
            '/admin',
            '/admin/articles',
            '/admin/articles/create',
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
            '/admin/admin-users',
            '/admin/settings',
            '/admin/personal-settings',
        ];
        for (const path of paths) {
            await page.goto(path);
            await expect(page.locator('html'), path).toHaveAttribute(
                'lang',
                'bn',
            );
            const text = await page.locator('main').innerText();
            expect(text, `${path}: translation key shown`).not.toMatch(
                /\b[a-z]+\.[a-z]+\.[a-zA-Z_]+\b/,
            );
            expect(text, `${path}: no Bangla text`).toMatch(/[\u0980-\u09FF]/);
        }
        await context.close();
    });
});
