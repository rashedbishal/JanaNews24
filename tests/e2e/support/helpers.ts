import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { serverEnv } from './server-env';

export const PASSWORD = 'password';

export const staff = {
    superAdmin: 'super_admin@jananews.test',
    superAdminBn: 'super_admin_bn@jananews.test',
    broad: 'admin_broad@jananews.test',
    viewOnly: 'admin_view@jananews.test',
    noGrants: 'admin_none@jananews.test',
    editWithoutView: 'admin_edit_noview@jananews.test',
    inactive: 'admin_inactive@jananews.test',
} as const;

export const readers = {
    verified: 'reader1@example.com',
    fresh: 'reader_fresh@example.com',
    unverified: 'reader_unverified@example.com',
    inactive: 'reader_inactive@example.com',
} as const;

/** Console messages that are known noise and not application defects. */
const ignoredConsole = [
    /Download the React DevTools/i,
    /favicon/i,
    // Chrome echoes every HTTP error here; they are asserted through
    // `badResponses` instead, where the expected ones can be allowed.
    /Failed to load resource/i,
];

export type Runtime = ReturnType<typeof watchRuntime>;

/**
 * Records uncaught page errors, console errors and failed non-asset requests,
 * and every HTTP response with status >= 400 (pages, scripts, images, fetches).
 */
export function watchRuntime(page: Page) {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const failedRequests: string[] = [];
    const badResponses: string[] = [];

    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
        if (message.type() !== 'error') {
            return;
        }
        const text = message.text();

        if (!ignoredConsole.some((pattern) => pattern.test(text))) {
            consoleErrors.push(text);
        }
    });
    page.on('requestfailed', (request) => {
        const url = request.url();

        // Requests cancelled by a navigation or a closing page are not defects.
        if (/ERR_ABORTED/.test(request.failure()?.errorText ?? '')) {
            return;
        }

        if (
            !/\.(woff2?|png|jpe?g|webp|svg|ico|gif)(\?|$)/i.test(url) &&
            !/\/media\//.test(url)
        ) {
            failedRequests.push(
                `${request.method()} ${url} ${request.failure()?.errorText ?? ''}`,
            );
        }
    });
    page.on('response', (response) => {
        const request = response.request();

        if (response.status() >= 400 && !/favicon/.test(response.url())) {
            badResponses.push(
                `${response.status()} ${request.method()} ${response.url()}`,
            );
        }
    });

    return {
        pageErrors,
        consoleErrors,
        failedRequests,
        badResponses,
        /** Forget anything recorded so far (e.g. after an expected failure). */
        reset() {
            pageErrors.length = 0;
            consoleErrors.length = 0;
            failedRequests.length = 0;
            badResponses.length = 0;
        },
        /** Fail if anything unexpected was recorded. */
        expectClean(options: { allowStatus?: number[] } = {}) {
            const bad = badResponses.filter(
                (entry) =>
                    !(options.allowStatus ?? []).some((status) =>
                        entry.startsWith(`${status} `),
                    ),
            );
            expect(pageErrors, 'uncaught page errors').toEqual([]);
            expect(consoleErrors, 'console errors').toEqual([]);
            expect(failedRequests, 'failed requests').toEqual([]);
            expect(bad, 'HTTP error responses').toEqual([]);
        },
    };
}

export async function loginStaff(
    page: Page,
    email: string = staff.superAdmin,
    password = PASSWORD,
) {
    await page.goto('/admin/login');
    await page.locator('input[name="login"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL('**/admin', { timeout: 15_000 });
}

export async function loginReader(
    page: Page,
    email: string = readers.verified,
    password = PASSWORD,
) {
    await page.goto('/account/login');
    const form = page.locator('main form').first();
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(password);
    await form.locator('button[type="submit"]').click();
    await page.waitForURL('**/account', { timeout: 15_000 });
}

export async function expectNoHorizontalOverflow(page: Page, label: string) {
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, `${label}: horizontal overflow`).toBeLessThanOrEqual(
        innerWidth,
    );
}

/**
 * Runs PHP inside the e2e application (same database and environment as the web
 * server) and returns whatever the snippet echoes. Used only for state the UI
 * cannot hand to a test: signed links, reset tokens and one-time codes.
 */
export function phpEval(code: string): string {
    return execFileSync('php', ['artisan', 'tinker', '--execute', code], {
        env: serverEnv,
        encoding: 'utf8',
    }).trim();
}

/** Saved browser sessions created once per run by `auth.setup.ts`. */
export const authState = {
    superAdmin: 'tests/e2e/.auth/super-admin.json',
    superAdminBn: 'tests/e2e/.auth/super-admin-bn.json',
    broad: 'tests/e2e/.auth/admin-broad.json',
    viewOnly: 'tests/e2e/.auth/admin-view.json',
    noGrants: 'tests/e2e/.auth/admin-none.json',
    editWithoutView: 'tests/e2e/.auth/admin-edit-noview.json',
    reader: 'tests/e2e/.auth/reader.json',
    readerFresh: 'tests/e2e/.auth/reader-fresh.json',
} as const;

/**
 * Clears the e2e application's cache, which holds the rate-limiter counters
 * (login 5/min, comments 5/min, search 30/min ...). Call it before a test that
 * deliberately hammers a throttled endpoint.
 */
export function clearThrottles() {
    execFileSync('php', ['artisan', 'cache:clear'], {
        env: serverEnv,
        encoding: 'utf8',
    });
}

/** Starts a page already signed in, using a session saved by `auth.setup.ts`. */
export async function useSession(page: Page, file: string) {
    const state = JSON.parse(readFileSync(file, 'utf8')) as {
        cookies: Parameters<BrowserContext['addCookies']>[0];
    };
    await page.context().addCookies(state.cookies);
}

/** Clicks the reader logout button and waits until the request has finished. */
export async function logoutReader(page: Page) {
    const done = page.waitForResponse(
        (response) =>
            response.request().method() === 'POST' &&
            response.url().endsWith('/account/logout'),
    );
    await page.getByRole('button', { name: /লগআউট|logout/i }).click();
    await done;
}

/** A short unique suffix so records made by different tests never collide. */
export function uid(): string {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

/** Visible toast messages (sonner). */
export function toasts(page: Page) {
    return page.locator('[data-sonner-toast]');
}
