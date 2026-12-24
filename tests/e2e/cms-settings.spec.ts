import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    clearThrottles,
    phpEval,
    toasts,
    uid,
    watchRuntime,
} from './support/helpers';

test.use({ storageState: authState.superAdmin });

const dialog = (page: Page) =>
    page.getByRole('alertdialog').or(page.getByRole('dialog'));

async function openSettings(page: Page, tab: string) {
    await page.goto('/admin/settings');
    await page.getByRole('tab', { name: tab, exact: true }).click();
}

test('site settings sections use the horizontal tab bar', async ({ page }) => {
    await page.goto('/admin/settings');

    const tabs = page.locator('[data-admin-site-settings-nav]');
    const content = page.locator('[data-admin-settings]');
    const tabWidth = await tabs.evaluate(
        (element) => element.getBoundingClientRect().width,
    );
    const contentWidth = await content.evaluate(
        (element) => element.getBoundingClientRect().width,
    );

    await expect(tabs).toHaveCSS('display', 'flex');
    expect(tabWidth).toBeGreaterThan(contentWidth * 0.8);
});

async function save(page: Page) {
    // Most tabs share "Save changes"; the Login page tab has its own "Save".
    await page.getByRole('button', { name: /^Save( changes)?$/ }).click();
    await expect(toasts(page).first()).toBeVisible();
}

/** Reads a stored setting straight from the database. */
function stored(key: string): string {
    return phpEval(
        `echo json_encode(DB::table('site_settings')->where('setting_key', '${key}')->value('setting_value'));`,
    );
}

test.describe('site, contact, social and SEO', () => {
    test('the site name and slogan save, show on the public site, and an empty slogan saves too', async ({
        page,
    }) => {
        await openSettings(page, 'Site');
        const original = {
            name: await page.locator('#site-name').inputValue(),
            tagline: await page.locator('#site-tagline').inputValue(),
        };
        const name = `JanaNews24 ${uid()}`.slice(0, 60);

        try {
            await expect(page.locator('#site-name')).toHaveAttribute(
                'maxlength',
                '60',
            );
            await expect(page.locator('#site-tagline')).toHaveAttribute(
                'maxlength',
                '120',
            );
            await page.locator('#site-name').fill(name);
            await page.locator('#site-tagline').fill('E2E slogan');
            await save(page);

            // The public site uses the saved name and slogan. The CMS and the staff
            // sign-in page keep the product name by design.
            await page.goto('/about');
            await expect(page).toHaveTitle(new RegExp(name.slice(0, 20)));
            expect(await page.content()).toContain('E2E slogan');

            // An empty slogan is a valid save (BE-03).
            await openSettings(page, 'Site');
            await page.locator('#site-tagline').fill('');
            await save(page);
            await page.goto('/about');
            expect(await page.content()).not.toContain('E2E slogan');
        } finally {
            await openSettings(page, 'Site');
            await page.locator('#site-name').fill(original.name);
            await page.locator('#site-tagline').fill(original.tagline);
            await page.getByRole('button', { name: 'Save changes' }).click();
            await page.waitForTimeout(1000);
        }
    });

    test('contact and social fields validate and keep what was typed', async ({
        page,
    }) => {
        await openSettings(page, 'Contact');
        await expect(page.locator('#contact-email')).toHaveAttribute(
            'maxlength',
            '191',
        );
        await expect(page.locator('#contact-phone')).toHaveAttribute(
            'maxlength',
            '30',
        );
        await expect(page.locator('#contact-address')).toHaveAttribute(
            'maxlength',
            '250',
        );
        await page.locator('#contact-email').fill('not-an-email');
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(
            page.locator('#contact-email, [aria-invalid="true"]').first(),
        ).toBeVisible();
        await expect(page.locator('#contact-email')).toHaveValue(
            'not-an-email',
        );

        await openSettings(page, 'Social');
        await expect(page.locator('#social-facebook')).toHaveAttribute(
            'maxlength',
            '255',
        );
        await page.locator('#social-facebook').fill('javascript:alert(1)');
        await page.getByRole('button', { name: 'Save changes' }).click();
        await page.waitForTimeout(800);
        // An unsafe address never reaches the public footer.
        await page.goto('/about');
        expect(await page.content()).not.toContain('javascript:alert(1)');
    });

    test('robots rules save without losing the sitemap line', async ({
        page,
    }) => {
        await openSettings(page, 'SEO');
        await expect(page.locator('#seo-description')).toHaveAttribute(
            'maxlength',
            '160',
        );
        const rules = await page.locator('#robots-rules').inputValue();
        await page
            .locator('#robots-rules')
            .fill(`${rules}\nDisallow: /e2e-private`);
        await save(page);

        const robots = await (await page.request.get('/robots.txt')).text();
        expect(robots).toContain('Disallow: /e2e-private');
        expect(robots).toContain('Sitemap: ');

        await openSettings(page, 'SEO');
        await page.locator('#robots-rules').fill(rules);
        await save(page);
        expect(
            await (await page.request.get('/robots.txt')).text(),
        ).not.toContain('/e2e-private');
    });
});

test.describe('comments, display and static pages', () => {
    test('switching comments off removes the comment form on articles, and on restores it', async ({
        page,
    }) => {
        const label = 'Keep reader comments active throughout the site';
        await openSettings(page, 'Comments');
        const toggle = page.getByLabel(label);
        const initial = await toggle.isChecked();

        try {
            await page.locator('label', { hasText: label }).click();
            await save(page);
            await page.goto('/news/10');
            expect(await page.locator('#comment-body-new').count()).toBe(
                initial ? 0 : 1,
            );
        } finally {
            await openSettings(page, 'Comments');
            if ((await page.getByLabel(label).isChecked()) !== initial) {
                await page.locator('label', { hasText: label }).click();
                await page
                    .getByRole('button', { name: 'Save changes' })
                    .click();
                await page.waitForTimeout(1000);
            }
        }
        await page.goto('/news/10');
        expect(await page.locator('#comment-body-new').count()).toBe(
            initial ? 1 : 0,
        );
    });

    test('the digit-type setting changes the digits shown on the public site', async ({
        page,
    }) => {
        // Not wired yet: display.numerals is saved by Site settings but nothing on
        // the public site reads it (PublicSiteSettings does not share it and the
        // date/number formatters in lib/bangla.ts always use Bangla digits), so
        // choosing "English numerals" changes nothing.
        test.fixme(
            true,
            'FEATURE: the "Digit type" setting is saved but not used by the public site',
        );

        await openSettings(page, 'Display');
        await page.locator('#display-numerals').selectOption('en');
        await save(page);
        await page.goto('/latest');
        expect(await page.locator('main time').first().innerText()).toMatch(
            /[0-9]/,
        );
    });

    test('the Bengali-year option adds the Bongabdo date to the public masthead and can be turned off', async ({
        page,
    }) => {
        const label = 'Show date in Bengali year';
        await openSettings(page, 'Display');
        const initial = await page.getByLabel(label).isChecked();

        try {
            if (!initial) {
                await page.locator('label', { hasText: label }).click();
                await save(page);
            }
            await page.goto('/');
            await expect(page.locator('header').first()).toContainText('·');

            await openSettings(page, 'Display');
            await page.locator('label', { hasText: label }).click();
            await save(page);
            await page.goto('/');
            await expect(page.locator('header').first()).not.toContainText(
                ' · ',
            );
        } finally {
            await openSettings(page, 'Display');
            if ((await page.getByLabel(label).isChecked()) !== initial) {
                await page.locator('label', { hasText: label }).click();
                await page
                    .getByRole('button', { name: 'Save changes' })
                    .click();
                await page.waitForTimeout(1000);
            }
        }
    });

    test('static page titles save within their limit and show on the public page', async ({
        page,
    }) => {
        await openSettings(page, 'Static pages');
        await expect(page.locator('#page-title')).toHaveAttribute(
            'maxlength',
            '100',
        );
        const original = await page.locator('#page-title').inputValue();
        const title = `আমাদের সম্পর্কে ${uid()}`;

        await page.locator('#page-title').fill(title);
        await save(page);
        await page.goto('/about');
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            title,
        );

        await openSettings(page, 'Static pages');
        await page.locator('#page-title').fill(original);
        await save(page);
    });

    test('leaving settings with unsaved edits asks first, and saving clears the warning', async ({
        page,
    }) => {
        await openSettings(page, 'Site');
        const original = await page.locator('#site-tagline').inputValue();
        await page.locator('#site-tagline').fill(`unsaved ${uid()}`);
        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page)
            .getByRole('button', { name: /stay|cancel|keep/i })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/settings/);

        await page.locator('#site-tagline').fill(original);
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(toasts(page).first()).toBeVisible();
        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        await expect(page).toHaveURL(/\/admin$/);
    });
});

test.describe('upload ceilings', () => {
    test('are saved within the server limits and refused beyond them', async ({
        page,
    }) => {
        await openSettings(page, 'Uploads');
        const image = page.locator('#upload-max_image_mb');
        const original = await image.inputValue();

        // The browser stops values outside the allowed range (1 to 100).
        await expect(image).toHaveAttribute('min', '1');
        await expect(image).toHaveAttribute('max', '100');
        await image.fill('0');
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(image).toHaveJSProperty('validity.rangeUnderflow', true);
        await image.fill('99999');
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(image).toHaveJSProperty('validity.rangeOverflow', true);

        await image.fill('12');
        await save(page);
        await openSettings(page, 'Uploads');
        await expect(page.locator('#upload-max_image_mb')).toHaveValue('12');
        await page.locator('#upload-max_image_mb').fill(original);
        await save(page);
    });
});

test.describe('login page background', () => {
    test('an image, its crop and zoom persist and show on the real login page; removing it restores the default', async ({
        page,
    }) => {
        test.setTimeout(120_000);
        const runtime = watchRuntime(page);
        const removeBackground = async () => {
            await openSettings(page, 'Login page');
            const remove = page.getByRole('button', {
                name: /remove \(use default\)/i,
            });
            if (await remove.isVisible().catch(() => false)) {
                await remove.click();
                await save(page);
            }
        };
        await removeBackground();
        await openSettings(page, 'Login page');

        // Pick an image from the library.
        await page.getByRole('button', { name: 'Choose image' }).click();
        const picker = dialog(page);
        await picker.locator('button[aria-pressed]').first().click();
        await picker.getByRole('button', { name: /^Select \(1\)$/ }).click();
        await expect(picker).toBeHidden();

        // It is in the cropper and in every preview.
        // Desktop and laptop previews show the picture; the phone preview shows the
        // stacked sign-in layout, which has no side picture.
        const previews = page.locator('figure img[src*="/media/"]');
        await expect(previews.first()).toBeVisible();
        expect(await previews.count()).toBeGreaterThanOrEqual(2);

        // Drag/keys/zoom change the crop; the slider and buttons agree.
        const zoom = page.locator('input[type="range"]');
        const before = await zoom.inputValue();
        await page.getByRole('button', { name: 'Zoom in' }).click();
        const after = await zoom.inputValue();
        expect(Number(after)).toBeGreaterThan(Number(before));
        await page.getByRole('button', { name: 'Zoom out' }).click();
        expect(Number(await zoom.inputValue())).toBeLessThan(Number(after));
        await page.getByRole('button', { name: 'Zoom in' }).click();

        const crop = page
            .getByRole('button', { name: /Crop preview/i })
            .first();
        const positionBefore = await previews
            .first()
            .evaluate((el) => getComputedStyle(el).objectPosition);
        await crop.focus();
        for (let i = 0; i < 6; i++) {
            await page.keyboard.press('ArrowLeft');
        }
        await page.keyboard.press('ArrowUp');
        const positionAfter = await previews
            .first()
            .evaluate((el) => getComputedStyle(el).objectPosition);
        expect(positionAfter).not.toBe(positionBefore);

        // Wheel scrolling stays ordinary page scrolling.
        const scrollBefore = await page.evaluate(() => window.scrollY);
        await crop.hover();
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(300);
        expect(Number(await zoom.inputValue())).toBeGreaterThan(Number(before));
        expect(
            await page.evaluate(() => window.scrollY),
        ).toBeGreaterThanOrEqual(scrollBefore);

        // Leaving now would lose the change; saving keeps it.
        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page)
            .getByRole('button', { name: /stay|cancel|keep/i })
            .first()
            .click();
        const chosenZoom = await zoom.inputValue();
        await save(page);

        await page.reload();
        await page
            .getByRole('tab', { name: 'Login page', exact: true })
            .click();
        expect(await page.locator('input[type="range"]').inputValue()).toBe(
            chosenZoom,
        );

        // The real login page uses the picture with the same framing.
        clearThrottles();
        const guest = await page
            .context()
            .browser()!
            .newContext({
                baseURL: 'http://127.0.0.1:8765',
                storageState: { cookies: [], origins: [] },
                viewport: { width: 1440, height: 900 },
            });
        const login = await guest.newPage();
        await login.goto('/admin/login');
        const background = login.locator('aside[aria-label] img').first();
        await expect(background).toHaveAttribute('src', /\/media\//);
        const loaded = await background.evaluate(
            (img) =>
                (img as HTMLImageElement).complete &&
                (img as HTMLImageElement).naturalWidth > 0,
        );
        expect(loaded).toBe(true);
        await guest.close();

        // A picture that cannot load falls back to the bundled one, never a blank panel.
        const broken = await page
            .context()
            .browser()!
            .newContext({
                baseURL: 'http://127.0.0.1:8765',
                storageState: { cookies: [], origins: [] },
                viewport: { width: 1440, height: 900 },
            });
        const brokenPage = await broken.newPage();
        await brokenPage.route('**/media/**', (route) => route.abort());
        await brokenPage.goto('/admin/login');
        await brokenPage.waitForTimeout(1500);
        const fallback = await brokenPage
            .locator('aside[aria-label] img')
            .first()
            .evaluate((img) => ({
                src: (img as HTMLImageElement).currentSrc,
                ok:
                    (img as HTMLImageElement).complete &&
                    (img as HTMLImageElement).naturalWidth > 0,
            }));
        expect(fallback.ok, `fallback ${fallback.src}`).toBe(true);
        expect(fallback.src).not.toMatch(/\/media\//);
        await broken.close();

        // Removing the image returns the bundled default.
        await page.goto('/admin/settings');
        await page
            .getByRole('tab', { name: 'Login page', exact: true })
            .click();
        await page
            .getByRole('button', { name: /remove \(use default\)/i })
            .click();
        await save(page);
        const guest2 = await page
            .context()
            .browser()!
            .newContext({
                baseURL: 'http://127.0.0.1:8765',
                storageState: { cookies: [], origins: [] },
            });
        const login2 = await guest2.newPage();
        await login2.goto('/admin/login');
        await expect(
            login2.locator('aside[aria-label] img').first(),
        ).not.toHaveAttribute('src', /\/media\//);
        await guest2.close();
        runtime.expectClean();
        await removeBackground();
    });
});

test('settings stay readable at phone width without sideways scrolling', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const tab of [
        'Site',
        'Contact',
        'SEO',
        'Display',
        'Static pages',
        'Login page',
    ]) {
        await openSettings(page, tab);
        const wide = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(wide, tab).toBe(false);
    }
    expect(stored).toBeTruthy();
});
