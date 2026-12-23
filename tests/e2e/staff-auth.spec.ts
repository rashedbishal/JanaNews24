import { expect, test } from '@playwright/test';
import {
    clearThrottles,
    expectNoHorizontalOverflow,
    PASSWORD,
    phpEval,
    staff,
    uid,
    watchRuntime,
} from './support/helpers';

const STRONG = 'Staff-Pass-2026!xy';

test.beforeEach(() => clearThrottles());

function newStaff(overrides: { verified?: boolean } = {}) {
    const email = `e2e-staff-${uid()}@jananews.test`;
    const verified = overrides.verified === false ? 'null' : 'now()';
    phpEval(
        `$u = App\\Domains\\Identity\\Models\\User::create(['name' => 'E2E Staff', 'email' => '${email}', 'password' => '${PASSWORD}', 'is_active' => true, 'ui_locale' => 'en']); $u->forceFill(['role' => 'admin', 'email_verified_at' => ${verified}])->save();`,
    );

    return email;
}

test.describe('login page layout', () => {
    test('is a split image/card layout on desktop and laptop, stacked on small screens', async ({
        page,
    }) => {
        for (const [width, height] of [
            [1920, 1080],
            [1440, 900],
            [1366, 768],
        ]) {
            await page.setViewportSize({ width, height });
            await page.goto('/admin/login');
            const panel = page.locator('aside[aria-label]').first();
            await expect(panel, `${width}px`).toBeVisible();
            await expect(page.locator('input[name="login"]')).toBeVisible();
            await expectNoHorizontalOverflow(page, `login ${width}`);
        }

        for (const [width, height] of [
            [768, 1024],
            [390, 844],
            [360, 800],
            [667, 375],
        ]) {
            await page.setViewportSize({ width, height });
            await page.goto('/admin/login');
            await expect(
                page.locator('aside[aria-label]').first(),
                `${width}px`,
            ).toBeHidden();
            await expect(page.locator('input[name="login"]')).toBeVisible();
            await expect(
                page.locator('form button[type="submit"]'),
            ).toBeVisible();
            await expectNoHorizontalOverflow(page, `login ${width}`);
        }
    });

    test('the background covers the whole image panel at every browser zoom level', async ({
        page,
    }) => {
        // Browser zoom changes the CSS size of the window: 80% of 1920x1080 is a
        // 2400x1350 window, 200% is 960x540.
        const zooms: Array<[string, number, number]> = [
            ['80%', 2400, 1350],
            ['100%', 1920, 1080],
            ['125%', 1536, 864],
            ['150%', 1280, 720],
            ['200%', 960, 540],
        ];

        for (const [label, width, height] of zooms) {
            await page.setViewportSize({ width, height });
            await page.goto('/admin/login');
            const panel = page.locator('aside[aria-label]').first();

            if (width < 1024) {
                await expect(panel, label).toBeHidden();
                continue;
            }

            const gaps = await panel.evaluate((aside) => {
                const box = aside.getBoundingClientRect();
                const img = aside.querySelector('img') as HTMLImageElement;
                const picture = img.getBoundingClientRect();

                return {
                    left: picture.left - box.left,
                    right: box.right - picture.right,
                    top: picture.top - box.top,
                    bottom: box.bottom - picture.bottom,
                    loaded: img.complete && img.naturalWidth > 0,
                };
            });
            expect(gaps.loaded, `${label}: background loaded`).toBe(true);
            for (const side of ['left', 'right', 'top', 'bottom'] as const) {
                expect(gaps[side], `${label}: ${side} gap`).toBeLessThanOrEqual(
                    1,
                );
            }
            await expectNoHorizontalOverflow(page, `login ${label}`);
        }
    });

    test('a background that cannot load falls back to the bundled picture, never a blank panel', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.route('**/*.jpeg', (route) => route.abort());
        await page.route('**/*.jpg', (route) => route.abort());
        await page.goto('/admin/login');

        const panel = page.locator('aside[aria-label]').first();
        await expect(panel).toBeVisible();
        const colour = await panel.evaluate(
            (el) => getComputedStyle(el).backgroundColor,
        );
        // Not transparent or white: the panel keeps a solid colour of its own.
        expect(colour).not.toMatch(/rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)/);
        await expect(page.locator('input[name="login"]')).toBeVisible();
    });

    test('language buttons switch the page and its html lang', async ({
        page,
    }) => {
        // Backend follow-up: PATCH /admin/locale is registered inside the
        // authenticated route group (routes/admin.php), so for a signed-out visitor
        // it only redirects to the login page and never sets the admin_locale
        // cookie. The toggle on the staff login page therefore does nothing.
        test.fixme(
            true,
            'BE: /admin/locale must also accept guests (login page toggle)',
        );

        await page.goto('/admin/login');
        await expect(page.locator('html')).toHaveAttribute('lang', 'bn');

        await page.getByText('EN', { exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            /staff login|sign in|log in/i,
        );

        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await page
            .getByText(/^(বাং|বাংলা)$/)
            .first()
            .click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    });
});

test.describe('signing in', () => {
    test('valid credentials open the dashboard and sign out ends the session', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        await page.goto('/admin/login');
        await page.locator('input[name="login"]').fill(staff.superAdmin);
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await expect(page).toHaveURL(/\/admin$/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        await page
            .getByRole('button', { name: /E2E Super Admin/ })
            .first()
            .click();
        await page
            .getByRole('menuitem', { name: /log ?out|sign out|লগআউট/i })
            .click();
        await expect(page).toHaveURL(/\/admin\/login|\/$/);
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin\/login/);
        runtime.expectClean();
    });

    test('a wrong password is shown and announced after every attempt, and keeps the login', async ({
        page,
    }) => {
        await page.goto('/admin/login');
        const login = page.locator('input[name="login"]');
        const password = page.locator('input[name="password"]');

        for (let attempt = 1; attempt <= 3; attempt++) {
            await login.fill(staff.superAdmin);
            await password.fill(`wrong-${attempt}`);
            const answered = page.waitForResponse(
                (r) =>
                    r.request().method() === 'POST' &&
                    r.url().endsWith('/admin/login'),
            );
            await page.locator('form button[type="submit"]').click();
            await answered;

            await expect(page.locator('[role="alert"]').first()).toBeVisible();
            await expect(login).toHaveAttribute('aria-invalid', 'true');
            await expect(login).toHaveValue(staff.superAdmin);
            await page.waitForTimeout(500);
        }
    });

    test('five bad attempts are throttled with a translated message', async ({
        page,
    }) => {
        await page.goto('/admin/login');
        const statuses: number[] = [];

        for (let i = 0; i < 7; i++) {
            await page.locator('input[name="login"]').fill(staff.superAdmin);
            await page.locator('input[name="password"]').fill(`nope-${i}`);
            const answered = page.waitForResponse(
                (r) =>
                    r.request().method() === 'POST' &&
                    r.url().endsWith('/admin/login'),
            );
            await page.locator('form button[type="submit"]').click();
            statuses.push((await answered).status());
            await page.waitForTimeout(500);
        }

        expect(statuses).toContain(429);
        await expect(page.getByText('Too Many Requests')).toHaveCount(0);
    });

    test('an unverified staff address is held at verification until the link is used', async ({
        page,
    }) => {
        const email = newStaff({ verified: false });
        await page.goto('/admin/login');
        await page.locator('input[name="login"]').fill(email);
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await page.waitForLoadState('networkidle');

        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin\/email\/verify/);

        const url = phpEval(
            `$u = App\\Domains\\Identity\\Models\\User::where('email', '${email}')->firstOrFail(); echo URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), ['id' => $u->getKey(), 'hash' => sha1($u->getEmailForVerification())]);`,
        );
        await page.goto(new URL(url).pathname + new URL(url).search);
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/admin$/);
    });
});

test.describe('password recovery', () => {
    test('asking for a reset never reveals whether the address exists', async ({
        page,
    }) => {
        // Backend follow-up: Fortify answers "We can't find a user with that email
        // address." for an unknown address and "We have emailed your password reset
        // link." for a known one, both in English on a Bangla page. That tells an
        // attacker which staff addresses exist. The reader form already answers the
        // same way for everyone.
        test.fixme(
            true,
            'BE: staff forgot-password reveals whether an account exists',
        );

        const message = async (email: string) => {
            await page.goto('/admin/forgot-password');
            await page.locator('#email').fill(email);
            await page
                .getByRole('button', { name: /পুনরুদ্ধার লিংক পাঠান|send/i })
                .click();
            await page.waitForLoadState('networkidle');

            return (
                await page.locator('main, body').first().innerText()
            ).replace(/\s+/g, ' ');
        };

        const unknown = await message('nobody-here@jananews.test');
        clearThrottles();
        const known = await message(staff.broad);
        expect(unknown).toBe(known);
    });

    test('a reset link sets a new password, the old one stops working, and bad links are explained', async ({
        page,
    }) => {
        const email = newStaff();
        const token = phpEval(
            `echo Password::broker('users')->createToken(App\\Domains\\Identity\\Models\\User::where('email', '${email}')->firstOrFail());`,
        );

        // A bad token is refused beside the form.
        await page.goto(
            `/admin/reset-password/${'z'.repeat(40)}?email=${encodeURIComponent(email)}`,
        );
        await page.locator('#password').fill(STRONG);
        await page.locator('#password_confirmation').fill(STRONG);
        await page
            .getByRole('button', {
                name: /পাসওয়ার্ড পরিবর্তন করুন|change password|reset password/i,
            })
            .click();
        await expect(
            page.locator('[role="alert"], [aria-invalid="true"]').first(),
        ).toBeVisible();

        // A weak password is refused.
        await page.goto(
            `/admin/reset-password/${token}?email=${encodeURIComponent(email)}`,
        );
        await page.locator('#password').fill('short');
        await page.locator('#password_confirmation').fill('short');
        await page
            .getByRole('button', {
                name: /পাসওয়ার্ড পরিবর্তন করুন|change password|reset password/i,
            })
            .click();
        await expect(page.locator('#password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        // The right token and a strong password work.
        await page.locator('#password').fill(STRONG);
        await page.locator('#password_confirmation').fill(STRONG);
        await page
            .getByRole('button', {
                name: /পাসওয়ার্ড পরিবর্তন করুন|change password|reset password/i,
            })
            .click();
        await expect(page).toHaveURL(/\/admin\/login/);

        await page.locator('input[name="login"]').fill(email);
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await expect(
            page.locator('[aria-invalid="true"]').first(),
        ).toBeVisible();
        await page.waitForTimeout(500);
        await page.locator('input[name="password"]').fill(STRONG);
        await page.locator('form button[type="submit"]').click();
        await expect(page).toHaveURL(/\/admin$/);
    });
});
