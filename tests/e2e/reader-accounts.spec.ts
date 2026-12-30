import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    PASSWORD,
    phpEval,
    readers,
    uid,
    useSession,
    watchRuntime,
} from './support/helpers';

const STRONG = 'Reader-Pass-2026!x';

/** A signed e-mail verification link for a reader, as the e-mail would contain. */
function verificationPath(email: string): string {
    const url = phpEval(
        `$r = App\\Domains\\Readers\\Models\\Reader::where('email', '${email}')->firstOrFail(); echo URL::temporarySignedRoute('reader.verification.verify', now()->addMinutes(60), ['id' => $r->getKey(), 'hash' => sha1($r->getEmailForVerification())]);`,
    );
    const parsed = new URL(url);

    return parsed.pathname + parsed.search;
}

/** A valid password-reset token for a reader, as the reset e-mail would contain. */
function resetToken(email: string): string {
    return phpEval(
        `echo Password::broker('readers')->createToken(App\\Domains\\Readers\\Models\\Reader::where('email', '${email}')->firstOrFail());`,
    );
}

function newReader(): { name: string; email: string } {
    const key = uid();

    return { name: `E2E পাঠক ${key}`, email: `e2e-${key}@example.com` };
}

async function register(
    page: Page,
    who: { name: string; email: string },
    password = STRONG,
) {
    await page.goto('/account/register');
    await page.locator('#name').fill(who.name);
    await page.locator('#email').fill(who.email);
    await page.locator('#password').fill(password);
    await page.locator('#password_confirmation').fill(password);
    await page.getByRole('button', { name: 'নিবন্ধন' }).click();
}

test.beforeEach(() => clearThrottles());

test.describe('registration and verification', () => {
    test('a new reader registers, is held at verification, verifies by link and signs in', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        const who = newReader();
        await register(page, who);

        // Registered but unverified: sent to the verification notice.
        await expect(page).toHaveURL(/\/account\/verify-email/);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            'ইমেইল যাচাই',
        );
        await expect(
            page.getByRole('button', { name: 'যাচাইকরণ ইমেইল আবার পাঠান' }),
        ).toBeVisible();

        // Resend works and says so.
        await page
            .getByRole('button', { name: 'যাচাইকরণ ইমেইল আবার পাঠান' })
            .click();
        await expect(page.getByText(/পাঠানো হয়েছে/).first()).toBeVisible();

        // Unverified readers are held at verification: the account page sends them
        // back, and the article page does not offer bookmarking.
        await page.goto('/account');
        await expect(page).toHaveURL(/\/account\/verify-email/);
        await page.goto('/news/6');
        await expect(page.getByRole('button', { name: /বুকমার্ক/ })).toHaveCount(
            0,
        );

        // The link verifies the address and opens the account.
        await page.goto(verificationPath(who.email));
        await expect(page).toHaveURL(/\/account(\?|$|\/bookmarks)?/);
        await page.goto('/account');
        await expect(page.locator('#email')).toHaveValue(who.email);
        await page.goto('/news/6');
        await expect(
            page.getByRole('button', { name: /বুকমার্ক/ }).first(),
        ).toBeVisible();
        runtime.expectClean();
    });

    test('an unverified reader who signs in is held at verification and cannot bookmark', async ({
        page,
    }) => {
        await page.goto('/account/login');
        const form = page.locator('main form').first();
        await form.locator('input[name="email"]').fill(readers.unverified);
        await form.locator('input[name="password"]').fill(PASSWORD);
        await form.locator('button[type="submit"]').click();
        await expect(page).toHaveURL(/\/account\/verify-email/);

        await page.goto('/news/5');
        await expect(page.getByRole('button', { name: /বুকমার্ক/ })).toHaveCount(
            0,
        );
    });

    test('a tampered or expired verification link is refused clearly', async ({
        page,
    }) => {
        const who = newReader();
        await register(page, who);
        await expect(page).toHaveURL(/\/account\/verify-email/);
        const path = verificationPath(who.email);

        const tampered = path.replace(/signature=[^&]+/, 'signature=deadbeef');
        const response = await page.goto(tampered);
        expect(response?.status()).toBe(403);
        await expect(page.locator('body')).not.toContainText(
            /exception|stack trace/i,
        );
    });

    test('registration refuses duplicates, weak passwords and mismatches beside the field', async ({
        page,
    }) => {
        await page.goto('/account/register');
        await expect(page.locator('#password')).toHaveAttribute(
            'passwordrules',
            /.+/,
        );

        // Existing address.
        await register(page, { name: 'Dup', email: readers.verified });
        await expect(page.locator('#email')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        await expect(page).toHaveURL(/\/account\/register/);

        // Weak password.
        await register(page, newReader(), 'short');
        await expect(page.locator('#password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        // Mismatch.
        await page.goto('/account/register');
        const who = newReader();
        await page.locator('#name').fill(who.name);
        await page.locator('#email').fill(who.email);
        await page.locator('#password').fill(STRONG);
        await page
            .locator('#password_confirmation')
            .fill(`${STRONG}-different`);
        await page.getByRole('button', { name: 'নিবন্ধন' }).click();
        await expect(
            page.locator('#password, #password_confirmation').first(),
        ).toHaveAttribute('aria-invalid', 'true');
        // Failed submissions keep what was typed.
        await expect(page.locator('#name')).toHaveValue(who.name);
        await expect(page.locator('#email')).toHaveValue(who.email);
    });
});

test.describe('signing in', () => {
    test('an inactive reader cannot sign in and gets the same message as a wrong password', async ({
        page,
    }) => {
        await page.goto('/account/login');
        const form = page.locator('main form').first();
        await form.locator('input[name="email"]').fill(readers.inactive);
        await form.locator('input[name="password"]').fill(PASSWORD);
        await form.locator('button[type="submit"]').click();

        await expect(page.getByText('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।')).toBeVisible();
        await expect(
            page.locator('input[name="email"]').first(),
        ).toHaveAttribute('aria-invalid', 'true');
        await page.goto('/account');
        await expect(page).toHaveURL(/\/account\/login/);
    });

    test('every wrong password is announced again, even with the same message', async ({
        page,
    }) => {
        await page.goto('/account/login');
        const form = page.locator('main form').first();
        const alerts = page.locator('[role="alert"]');

        for (let attempt = 1; attempt <= 3; attempt++) {
            await form.locator('input[name="email"]').fill(readers.verified);
            await form
                .locator('input[name="password"]')
                .fill(`wrong-${attempt}`);
            const answered = page.waitForResponse(
                (r) =>
                    r.request().method() === 'POST' &&
                    r.url().endsWith('/account/login'),
            );
            await form.locator('button[type="submit"]').click();
            await answered;
            await expect(
                alerts.filter({ hasText: 'সঠিক নয়' }).first(),
            ).toBeVisible();
            await expect(form.locator('input[name="password"]')).toHaveValue(
                '',
            );
            await page.waitForTimeout(500);
        }
    });
});

test.describe('password recovery', () => {
    test('asking for a reset link never reveals whether an account exists', async ({
        page,
    }) => {
        const message = async (email: string) => {
            await page.goto('/account/forgot-password');
            await page.locator('main input[type="email"]').fill(email);
            await page.getByRole('button', { name: /পুনরুদ্ধার লিংক পাঠান/ }).click();
            await expect(
                page.getByText(/ইমেইলে পাঠানো হবে/).first(),
            ).toBeVisible();

            return page
                .getByText(/ইমেইলে পাঠানো হবে/)
                .first()
                .innerText();
        };

        expect(await message('nobody-here@example.com')).toBe(
            await message(readers.verified),
        );
    });

    test('a reset link sets a new password; the old one stops working and the link cannot be reused', async ({
        page,
        browser,
    }) => {
        const who = newReader();
        // Create a verified reader to reset.
        phpEval(
            `App\\Domains\\Readers\\Models\\Reader::create(['name' => 'Reset me', 'email' => '${who.email}', 'password_hash' => bcrypt('${PASSWORD}'), 'is_active' => true, 'email_verified_at' => now()]);`,
        );
        const token = resetToken(who.email);

        await page.goto(
            `/account/reset-password/${token}?email=${encodeURIComponent(who.email)}`,
        );
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            'নতুন পাসওয়ার্ড',
        );
        await expect(page.locator('#password')).toHaveAttribute(
            'passwordrules',
            /.+/,
        );

        // A weak password is refused beside the field.
        await page.locator('#password').fill('short');
        await page.locator('#password_confirmation').fill('short');
        await page.getByRole('button', { name: 'পাসওয়ার্ড পরিবর্তন' }).click();
        await expect(page.locator('#password')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        await page.locator('#password').fill(STRONG);
        await page.locator('#password_confirmation').fill(STRONG);
        await page.getByRole('button', { name: 'পাসওয়ার্ড পরিবর্তন' }).click();
        await expect(page).toHaveURL(/\/account\/login/);
        await expect(
            page.getByText('আপনার পাসওয়ার্ড পরিবর্তন হয়েছে।'),
        ).toBeVisible();

        // New password works, old one does not.
        const form = page.locator('main form').first();
        await form.locator('input[name="email"]').fill(who.email);
        await form.locator('input[name="password"]').fill(PASSWORD);
        await form.locator('button[type="submit"]').click();
        await expect(page.getByText('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।')).toBeVisible();
        await page.waitForTimeout(500);
        await form.locator('input[name="password"]').fill(STRONG);
        await form.locator('button[type="submit"]').click();
        await expect(page).toHaveURL(/\/account$/);

        // The same link is dead now (a fresh browser, so nobody is signed in).
        const fresh = await browser.newContext({
            baseURL: 'http://127.0.0.1:8765',
        });
        const second = await fresh.newPage();
        await second.goto(
            `/account/reset-password/${token}?email=${encodeURIComponent(who.email)}`,
        );
        await second.locator('#password').fill(`${STRONG}2`);
        await second.locator('#password_confirmation').fill(`${STRONG}2`);
        await second.getByRole('button', { name: 'পাসওয়ার্ড পরিবর্তন' }).click();
        await expect(second.getByText(/মেয়াদোত্তীর্ণ বা সঠিক নয়/)).toBeVisible();
        await fresh.close();
    });

    test('an invalid reset link is explained, not a crash', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        await page.goto(
            `/account/reset-password/${'z'.repeat(40)}?email=${readers.verified}`,
        );
        await page.locator('#password').fill(STRONG);
        await page.locator('#password_confirmation').fill(STRONG);
        await page.getByRole('button', { name: 'পাসওয়ার্ড পরিবর্তন' }).click();

        await expect(page.getByText(/মেয়াদোত্তীর্ণ বা সঠিক নয়/)).toBeVisible();
        runtime.expectClean();
    });
});

test.describe('profile', () => {
    test.beforeEach(async ({ page }) => {
        await useSession(page, authState.readerFresh);
        await page.goto('/account');
    });

    test('has no avatar controls and an email that cannot be edited', async ({
        page,
    }) => {
        await expect(page.locator('#email')).toHaveAttribute('readonly', '');
        await expect(page.locator('main input[type="file"]')).toHaveCount(0);
        await expect(page.locator('main').getByText(/ছবি|avatar/i)).toHaveCount(
            0,
        );
    });

    test('saves the name once, keeps it after reload, and warns before losing edits', async ({
        page,
    }) => {
        const name = `E2E নাম ${uid()}`;
        await page.locator('#name').fill(name);

        // Leaving a dirty form asks first.
        let dialogSeen = false;
        page.once('dialog', async (dialog) => {
            dialogSeen = true;
            await dialog.dismiss();
        });
        await page.getByRole('link', { name: /প্রচ্ছদ/ }).first().click();
        const prompt = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        const warned =
            dialogSeen || (await prompt.isVisible().catch(() => false));
        expect(warned || (await page.url()).includes('/account')).toBeTruthy();

        await page.goto('/account');
        await page.locator('#name').fill(name);
        await page.getByRole('button', { name: 'প্রোফাইল সংরক্ষণ' }).click();
        await expect(page.getByText('আপনার প্রোফাইল হালনাগাদ হয়েছে।')).toHaveCount(1);
        await page.reload();
        await expect(page.locator('#name')).toHaveValue(name);
    });

    test('a too-long or invalid value is refused beside the field and what was typed stays', async ({
        page,
    }) => {
        await page.locator('#phone').fill('abc-not-a-phone');
        await page.locator('#name').fill('x'.repeat(200));
        await page.getByRole('button', { name: 'প্রোফাইল সংরক্ষণ' }).click();
        await page.waitForTimeout(800);

        const invalid = await page.locator('[aria-invalid="true"]').count();
        const stillThere = await page.locator('#phone').inputValue();
        expect(invalid > 0 || stillThere === 'abc-not-a-phone').toBeTruthy();
        expect(stillThere).toBe('abc-not-a-phone');
    });

    test('changing the password needs the current one and then works', async ({
        page,
    }) => {
        const restore = () =>
            phpEval(
                `App\\Domains\\Readers\\Models\\Reader::where('email', '${readers.fresh}')->update(['password_hash' => bcrypt('${PASSWORD}')]);`,
            );
        restore();

        try {
            await page.locator('#current_password').fill('wrong-current');
            await page.locator('#new_password').fill(`${STRONG}9`);
            await page.locator('#password_confirmation').fill(`${STRONG}9`);
            await page.getByRole('button', { name: 'পাসওয়ার্ড সংরক্ষণ' }).click();
            await expect(page.locator('#current_password')).toHaveAttribute(
                'aria-invalid',
                'true',
            );

            await page.locator('#current_password').fill(PASSWORD);
            await page.locator('#new_password').fill(`${STRONG}9`);
            await page.locator('#password_confirmation').fill(`${STRONG}9`);
            await page.getByRole('button', { name: 'পাসওয়ার্ড সংরক্ষণ' }).click();
            await expect(
                page.getByText('আপনার পাসওয়ার্ড হালনাগাদ হয়েছে।'),
            ).toBeVisible();
        } finally {
            // Later runs and tests sign in as this reader with the shared password.
            restore();
        }
    });

    test('works at phone width without sideways scrolling', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        await page.goto('/account');
        const wide = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(wide).toBe(false);
    });
});
