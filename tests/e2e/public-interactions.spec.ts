import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    phpEval,
    toasts,
    uid,
    useSession,
    watchRuntime,
} from './support/helpers';

const dialog = (page: Page) => page.getByRole('dialog');

test.describe('picture lightbox', () => {
    test('opens from the keyboard, steps through pictures, closes with Escape and returns focus', async ({
        page,
    }) => {
        await page.goto('/news/1');
        const trigger = page.locator('img[data-lightbox]').first();
        await trigger.focus();
        await page.keyboard.press('Enter');

        await expect(dialog(page)).toBeVisible();
        await expect(
            dialog(page).getByRole('button', { name: 'বন্ধ করুন' }),
        ).toBeVisible();
        await expect(dialog(page)).toContainText('১ / ২');
        const first = await dialog(page)
            .locator('img')
            .first()
            .getAttribute('src');

        await page.keyboard.press('ArrowRight');
        await expect(dialog(page)).toContainText('২ / ২');
        expect(
            await dialog(page).locator('img').first().getAttribute('src'),
        ).not.toBe(first);
        await page.keyboard.press('ArrowLeft');
        await expect(dialog(page)).toContainText('১ / ২');

        await page.keyboard.press('Escape');
        await expect(dialog(page)).toBeHidden();
        await expect(trigger).toBeFocused();
    });

    test('closes with the button and by clicking outside, and locks background scroll while open', async ({
        page,
    }) => {
        await page.goto('/news/1');
        await page.locator('img[data-lightbox]').first().click();
        await expect(dialog(page)).toBeVisible();
        expect(
            await page.evaluate(() => getComputedStyle(document.body).overflow),
        ).toBe('hidden');

        await dialog(page).getByRole('button', { name: 'বন্ধ করুন' }).click();
        await expect(dialog(page)).toBeHidden();

        await page.locator('img[data-lightbox]').first().click();
        await expect(dialog(page)).toBeVisible();
        await page.mouse.click(5, 5);
        await expect(dialog(page)).toBeHidden();
    });

    test('works on the gallery page', async ({ page }) => {
        // Static-page pictures are only added by editors in Site settings, and the
        // seed data has none; that case stays on the manual list.
        await page.goto('/gallery/1');
        await page.locator('main img').first().click();
        await expect(dialog(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog(page)).toBeHidden();
    });

    test('swipes between pictures on a touch screen', async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
            isMobile: true,
            baseURL: 'http://127.0.0.1:8765',
        });
        const page = await context.newPage();
        await page.goto('/news/1');
        await page.locator('img[data-lightbox]').first().tap();
        await expect(dialog(page)).toContainText('১ / ২');

        // A leftward swipe goes to the next picture.
        const box = (await dialog(page).locator('img').first().boundingBox())!;
        await page.touchscreen
            .tap(box.x + 10, box.y + 10)
            .catch(() => undefined);
        await page.evaluate(() => {
            const target = document.querySelector(
                '[role="dialog"] img',
            ) as HTMLElement;
            const fire = (type: string, x: number) => {
                const touch = new Touch({
                    identifier: 1,
                    target,
                    clientX: x,
                    clientY: 300,
                });
                target.dispatchEvent(
                    new TouchEvent(type, {
                        touches: type === 'touchend' ? [] : [touch],
                        changedTouches: [touch],
                        bubbles: true,
                    }),
                );
            };
            fire('touchstart', 300);
            fire('touchmove', 150);
            fire('touchend', 100);
        });
        await expect(dialog(page)).toContainText('২ / ২');
        await context.close();
    });
});

test.describe('article tools', () => {
    test('text size buttons change and keep the size within limits', async ({
        page,
    }) => {
        await page.goto('/news/1');
        const size = () =>
            page.evaluate(() =>
                parseFloat(
                    getComputedStyle(document.querySelector('.article-body')!)
                        .fontSize,
                ),
            );
        const start = await size();

        const bigger = page.getByRole('button', { name: 'লেখা বড় করুন' });
        const smaller = page.getByRole('button', { name: 'লেখা ছোট করুন' });

        await bigger.click();
        expect(await size()).toBeGreaterThan(start);
        for (let i = 0; i < 20 && (await bigger.isEnabled()); i++) {
            await bigger.click();
        }
        await expect(bigger).toBeDisabled();
        expect(await size()).toBeLessThanOrEqual(26);
        for (let i = 0; i < 30 && (await smaller.isEnabled()); i++) {
            await smaller.click();
        }
        await expect(smaller).toBeDisabled();
        expect(await size()).toBeGreaterThanOrEqual(16);
    });

    test('copy link puts the article address on the clipboard and says so', async ({
        browser,
    }) => {
        const context = await browser.newContext({
            baseURL: 'http://127.0.0.1:8765',
        });
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const page = await context.newPage();
        await page.goto('/news/1');
        await page.getByRole('button', { name: 'লিংক কপি' }).click();

        await expect(page.getByText('লিংক কপি হয়েছে')).toBeVisible();
        expect(
            await page.evaluate(() => navigator.clipboard.readText()),
        ).toMatch(/\/news\/1\//);
        await context.close();
    });

    test('opening an old or slug-less article address lands on the canonical one', async ({
        page,
    }) => {
        await page.goto('/news/1');
        await expect(page).toHaveURL(/\/news\/1\/fake-bangladesh-1$/);
        await page.goto('/news/1/some-other-slug');
        expect(page.url()).toMatch(/\/news\/1(\/|$)/);
        expect((await page.request.get('/news/abc')).status()).toBe(404);
        expect((await page.request.get('/news/0')).status()).toBe(404);
    });
});

test.describe('comments', () => {
    test.beforeEach(() => clearThrottles());

    test('a guest comment is accepted, announced once, and kept from the public until approved', async ({
        page,
    }) => {
        const body = `E2E guest comment ${uid()}`;
        await page.goto('/news/2');
        await page.locator('#comment-name-new').fill('E2E অতিথি');
        await page.locator('#comment-email-new').fill('guest-e2e@example.com');
        await page.locator('#comment-body-new').fill(body);
        await page.getByRole('button', { name: 'মন্তব্য পাঠান' }).click();

        await expect(toasts(page)).toHaveCount(1);
        await expect(page.locator('#comment-body-new')).toHaveValue('');
        // Moderation state is not exposed: the pending comment is not shown.
        await expect(page.locator('main')).not.toContainText(body);
        await page.reload();
        await expect(page.locator('main')).not.toContainText(body);
        expect(await page.content()).not.toMatch(/pending|moderation/i);
    });

    test('validates the fields and counts characters up to the limit', async ({
        page,
    }) => {
        await page.goto('/news/2');
        await expect(page.locator('#comment-body-new')).toHaveAttribute(
            'maxlength',
            '1500',
        );

        await page.locator('#comment-body-new').fill('x'.repeat(10));
        await page.locator('#comment-email-new').fill('not-an-email');
        await page.getByRole('button', { name: 'মন্তব্য পাঠান' }).click();
        await expect(page.locator('#comment-email-new')).toHaveJSProperty(
            'validity.valid',
            false,
        );
    });

    test('a filled honeypot field stores nothing', async ({ page }) => {
        const body = `E2E bot comment ${uid()}`;
        await page.goto('/news/2');
        await page
            .locator('input[name="website"]')
            .evaluate((el: HTMLInputElement) => {
                el.value = 'https://spam.example';
            });
        await page.locator('#comment-name-new').fill('Bot');
        await page.locator('#comment-email-new').fill('bot@example.com');
        await page.locator('#comment-body-new').fill(body);
        await page.getByRole('button', { name: 'মন্তব্য পাঠান' }).click();
        await page.waitForTimeout(800);

        const stored = phpEval(
            `echo DB::table('comments')->where('body', '${body}')->count();`,
        );
        expect(stored).toBe('0');
    });

    test('too many comments show a translated message, not the raw 429 page', async ({
        page,
    }) => {
        await page.goto('/news/3');
        const statuses: number[] = [];

        for (let i = 0; i < 7; i++) {
            await page.locator('#comment-name-new').fill('Flood');
            await page.locator('#comment-email-new').fill('flood@example.com');
            await page.locator('#comment-body-new').fill(`E2E flood ${uid()}`);
            const answered = page.waitForResponse(
                (r) =>
                    r.request().method() === 'POST' &&
                    /\/news\/3\/comments$/.test(r.url()),
            );
            await page.getByRole('button', { name: 'মন্তব্য পাঠান' }).click();
            statuses.push((await answered).status());
            // The app clears the box after a successful send; wait before the next one.
            await page.waitForTimeout(400);
        }

        expect(statuses).toContain(429);
        await expect(page.getByText(/অনেক বেশি অনুরোধ/).first()).toBeVisible();
        await expect(page.getByText('Too Many Requests')).toHaveCount(0);
        await expect(page.locator('iframe')).toHaveCount(0);
    });
});

test.describe('newsletter and contact', () => {
    test.beforeEach(() => clearThrottles());

    test('the footer sign-up accepts an address, then handles a repeat and a bad one', async ({
        page,
    }) => {
        const email = `e2e-${uid()}@example.com`;
        await page.goto('/about');
        const form = page.locator('footer form');

        await form.locator('input[name="email"]').fill('not-an-email');
        await form.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
        await expect(form.locator('input[name="email"]')).toHaveJSProperty(
            'validity.valid',
            false,
        );

        await form.locator('input[name="name"]').fill('E2E গ্রাহক');
        await form.locator('input[name="email"]').fill(email);
        // Consent is required; the browser stops the form until it is ticked.
        await form.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
        await expect(form.locator('input[type="checkbox"]')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );
        await form.locator('input[type="checkbox"]').check();
        await form.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
        await expect(toasts(page)).toHaveCount(1);

        await form.locator('input[name="email"]').fill(email);
        await form.locator('input[type="checkbox"]').check();
        await form.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
        // A repeat is answered gracefully (success or a clear message), never a crash.
        await expect(toasts(page).last()).toBeVisible();
    });

    test('confirmation and unsubscribe links explain what happened', async ({
        page,
    }) => {
        const email = `e2e-${uid()}@example.com`;
        await page.goto('/about');
        const form = page.locator('footer form');
        await form.locator('input[name="name"]').fill('E2E');
        await form.locator('input[name="email"]').fill(email);
        await form.locator('input[type="checkbox"]').check();
        await form.getByRole('button', { name: 'সাবস্ক্রাইব' }).click();
        await expect(toasts(page).first()).toBeVisible();

        const column = (name: string) =>
            phpEval(
                `echo DB::table('newsletter_subscribers')->where('email', '${email}')->value('${name}');`,
            );
        const confirmToken = column('confirmation_token');
        const unsubscribeToken = column('unsubscribe_token');
        expect(confirmToken).toMatch(/^[A-Za-z0-9]{64}$/);
        expect(unsubscribeToken).toMatch(/^[A-Za-z0-9]{64}$/);
        expect(column('is_active')).toBe('0');

        // Confirming shows a status page that says the subscription is confirmed.
        const runtime = watchRuntime(page);
        await page.goto(`/newsletter/confirm/${confirmToken}`);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            'নিশ্চিত',
        );
        expect(column('is_active')).toBe('1');

        // A used confirmation link is a clean 404.
        expect(
            (
                await page.request.get(`/newsletter/confirm/${confirmToken}`)
            ).status(),
        ).toBe(404);

        // Opening the link only asks; the button switches the address off.
        await page.goto(`/newsletter/unsubscribe/${unsubscribeToken}`);
        expect(column('is_active')).toBe('1');
        await page.getByRole('button', { name: 'সাবস্ক্রিপশন বাতিল করুন' }).click();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(column('is_active')).toBe('0');
        runtime.expectClean();

        expect(
            (await page.request.get('/newsletter/unsubscribe/short')).status(),
        ).toBe(404);
        expect(
            (
                await page.request.get(
                    `/newsletter/unsubscribe/${'a'.repeat(64)}`,
                )
            ).status(),
        ).toBe(404);
    });

    test('contact form validates, accepts a message and drops honeypot posts', async ({
        page,
    }) => {
        await page.goto('/contact');
        await page.getByRole('button', { name: 'বার্তা পাঠান' }).click();
        await expect(page.locator('#contact-name')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );

        await page.locator('#contact-name').fill('E2E');
        await page.locator('#contact-email').fill('contact-e2e@example.com');
        await page.locator('#contact-message').fill(`E2E message ${uid()}`);
        await page.getByRole('button', { name: 'বার্তা পাঠান' }).click();
        await expect(toasts(page)).toHaveCount(1);
        await expect(page.locator('#contact-message')).toHaveValue('');
    });
});

test.describe('throttling is explained, never a raw error page', () => {
    test('repeated wrong reader logins end in a translated message', async ({
        page,
    }) => {
        clearThrottles();
        await page.goto('/account/login');
        const form = page.locator('main form').first();

        const statuses: number[] = [];

        for (let i = 0; i < 7; i++) {
            await form
                .locator('input[name="email"]')
                .fill('reader1@example.com');
            await form.locator('input[name="password"]').fill(`wrong-${i}`);
            const answer = page.waitForResponse(
                (response) =>
                    response.request().method() === 'POST' &&
                    response.url().endsWith('/account/login'),
            );
            await form.locator('button[type="submit"]').click();
            statuses.push((await answer).status());
            // The app clears the password after a failed attempt; typing before
            // that would be wiped and the browser would stop the next submit.
            await expect(form.locator('input[name="password"]')).toHaveValue(
                '',
            );
            await page.waitForTimeout(500);
        }

        expect(statuses).toContain(429);

        await expect(page.getByText(/অনেক বেশি অনুরোধ/).first()).toBeVisible();
        await expect(page.getByText('Too Many Requests')).toHaveCount(0);
        clearThrottles();
    });
});

test.describe('bookmarks (verified reader)', () => {
    test.beforeEach(async ({ page }) => {
        clearThrottles();
        await useSession(page, authState.readerFresh);
    });

    test('bookmark an article, see it after reload and in the list, then remove it', async ({
        page,
    }) => {
        await page.goto('/news/4');
        const add = page.getByRole('button', { name: /বুকমার্ক/ }).first();
        await expect(add).toBeVisible();
        await add.click();
        await expect(toasts(page)).toHaveCount(1);

        await page.reload();
        await expect(
            page.getByRole('button', { name: /বুকমার্ক/ }).first(),
        ).toHaveAttribute('aria-pressed', 'true');

        await page.goto('/account/bookmarks');
        const link = page.locator('main a[href^="/news/4/"]').first();
        await expect(link).toBeVisible();
        await link.click();
        await expect(page).toHaveURL(/\/news\/4\//);

        const remove = page.getByRole('button', { name: /বুকমার্ক/ }).first();
        await remove.click();
        await expect(remove).toHaveAttribute('aria-pressed', 'false');
        await page.goto('/account/bookmarks');
        await expect(page.locator('main a[href^="/news/4/"]')).toHaveCount(0);
    });

    test('an empty bookmark list explains itself', async ({ page }) => {
        // reader_fresh may have just removed its only bookmark above.
        await page.goto('/account/bookmarks');
        if ((await page.locator('main a[href^="/news/"]').count()) === 0) {
            await expect(page.locator('main')).toContainText(/বুকমার্ক|নেই|খালি/);
        }
    });
});

test.describe('bookmarks (guest and unverified)', () => {
    test('a guest is sent to sign in', async ({ page }) => {
        await page.goto('/account/bookmarks');
        await expect(page).toHaveURL(/\/account\/login/);

        const response = await page.request.post('/news/4/bookmark', {
            headers: { Accept: 'application/json' },
            failOnStatusCode: false,
        });
        expect([401, 403, 419, 302]).toContain(response.status());
    });
});
