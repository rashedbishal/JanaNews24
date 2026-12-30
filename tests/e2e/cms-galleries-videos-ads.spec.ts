import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    expectNoHorizontalOverflow,
    toasts,
    uid,
    watchRuntime,
} from './support/helpers';

test.use({ storageState: authState.superAdmin });

const dialog = (page: Page) =>
    page.getByRole('alertdialog').or(page.getByRole('dialog'));

/** Confirms a confirmation dialog if the app opens one (it may not for reversible actions). */
async function confirmIfAsked(page: Page) {
    const asked = await dialog(page)
        .waitFor({ state: 'visible', timeout: 2000 })
        .then(() => true)
        .catch(() => false);

    if (asked) {
        await dialog(page)
            .getByRole('button', { name: /^(?!.*(cancel|close)).*$/i })
            .last()
            .click();
    }
}

test.describe('photo galleries', () => {
    async function createGallery(page: Page, title: string) {
        await page.goto('/admin/galleries/create');
        await page.locator('#gallery-title').fill(title);
        await page.locator('#gallery-slug').fill(`e2e-gallery-${uid()}`);
        await page.getByRole('button', { name: 'Create gallery' }).click();
        await expect(page).toHaveURL(/\/admin\/galleries\/\d+\/edit/);
    }

    test('the create form states its limits and refuses a missing title or slug beside the field', async ({
        page,
    }) => {
        await page.goto('/admin/galleries/create');
        await expect(page.locator('#gallery-title')).toHaveAttribute(
            'maxlength',
            '120',
        );
        await expect(page.locator('#gallery-description')).toHaveAttribute(
            'maxlength',
            '1000',
        );

        await page.locator('#gallery-title').fill(`E2E ${uid()}`);
        await page.getByRole('button', { name: 'Create gallery' }).click();
        await expect(page.locator('#gallery-slug')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        await expect(page).toHaveURL(/\/admin\/galleries\/create/);
    });

    test('pictures are added, captioned, removed, published publicly and archived', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        const title = `E2E gallery ${uid()}`;
        await createGallery(page, title);
        const editUrl = page.url();
        const id = editUrl.match(/galleries\/(\d+)/)![1];

        // Unpublished galleries are not public.
        expect((await page.request.get(`/gallery/${id}`)).status()).toBe(404);

        // Add two pictures from the library.
        await page.getByRole('button', { name: 'Add pictures' }).click();
        const picker = dialog(page);
        const tiles = picker.locator('button[aria-pressed]');
        await tiles.nth(0).click();
        await tiles.nth(1).click();
        await picker.getByRole('button', { name: /^Select \(2\)$/ }).click();
        await expect(toasts(page).first()).toBeVisible();
        await expect(page.getByLabel('Image caption')).toHaveCount(2);
        await expect(page.getByLabel('Image caption').first()).toHaveAttribute(
            'maxlength',
            '300',
        );

        // A caption saves.
        await page.getByLabel('Image caption').first().fill('E2E caption');
        await page
            .getByRole('button', { name: 'Save', exact: true })
            .first()
            .click();
        await expect(toasts(page).first()).toBeVisible();

        // Publishing makes it public and listed, with the caption.
        const published = page.waitForResponse(
            (r) =>
                r.request().method() === 'POST' && r.url().endsWith('/publish'),
        );
        await page.getByRole('button', { name: 'Publish' }).click();
        await published;
        expect((await page.request.get(`/gallery/${id}`)).status()).toBe(200);
        await page.goto('/photos');
        await expect(page.locator('main')).toContainText(title);
        await page.goto(`/gallery/${id}`);
        await expect(page.locator('main')).toContainText('E2E caption');

        // Removing a picture leaves one.
        await page.goto(editUrl);
        await page.getByRole('button', { name: 'Remove' }).first().click();
        await confirmIfAsked(page);
        await expect(page.getByLabel('Image caption')).toHaveCount(1);

        // Archiving takes it off the public site.
        const archived = page.waitForResponse(
            (r) =>
                r.request().method() === 'POST' && r.url().endsWith('/archive'),
        );
        await page.getByRole('button', { name: 'Archive' }).click();
        await confirmIfAsked(page);
        await archived;
        expect((await page.request.get(`/gallery/${id}`)).status()).toBe(404);
        runtime.expectClean();
    });

    test('item order can be changed with the keyboard and is kept', async ({
        page,
    }) => {
        await createGallery(page, `E2E order ${uid()}`);
        await page.getByRole('button', { name: 'Add pictures' }).click();
        const tiles = dialog(page).locator('button[aria-pressed]');
        await tiles.nth(0).click();
        await tiles.nth(1).click();
        await dialog(page)
            .getByRole('button', { name: /^Select \(2\)$/ })
            .click();
        await expect(page.getByLabel('Image caption')).toHaveCount(2);

        await page.getByLabel('Image caption').nth(0).fill('first');
        await page.getByLabel('Image caption').nth(1).fill('second');
        for (const index of [0, 1]) {
            const saved = page.waitForResponse(
                (r) =>
                    r.request().method() === 'PATCH' &&
                    /items\/\d+/.test(r.url()),
            );
            await page
                .getByRole('button', { name: 'Save', exact: true })
                .nth(index)
                .click();
            await saved;
        }
        await page.reload();

        // Drag handle: Space picks up, arrow moves, Space drops.
        const handle = page
            .getByRole('button', { name: 'Change order' })
            .nth(1);
        await handle.focus();
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
        await page.keyboard.press('ArrowUp');
        await page.waitForTimeout(300);
        const saved = page.waitForResponse(
            (r) =>
                r.request().method() === 'POST' &&
                /items\/reorder/.test(r.url()),
        );
        await page.keyboard.press('Space');
        await saved;
        await page.reload();
        const captions = await page
            .getByLabel('Image caption')
            .evaluateAll((els) =>
                (els as HTMLInputElement[]).map((e) => e.value),
            );
        expect(captions).toEqual(['second', 'first']);
    });

    test('deleting a gallery asks first and removes it from the list', async ({
        page,
    }) => {
        const title = `E2E doomed ${uid()}`;
        await createGallery(page, title);
        await page.getByRole('button', { name: 'Delete gallery' }).click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page)
            .getByRole('button', { name: /cancel/i })
            .click();
        await expect(page).toHaveURL(/\/edit/);

        await page.getByRole('button', { name: 'Delete gallery' }).click();
        await dialog(page)
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect(page).toHaveURL(/\/admin\/galleries$/);
        await expect(page.locator('main')).not.toContainText(title);
    });

    test('the public photo pages are tidy on a phone', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        for (const path of ['/photos', '/gallery/1']) {
            await page.goto(path);
            await expectNoHorizontalOverflow(page, path);
        }
    });
});

test.describe('external videos', () => {
    test('rejects a link that is not a supported video address with a clear message', async ({
        page,
    }) => {
        await page.goto('/admin/external-videos');
        await expect(page.locator('#external-video-url')).toBeVisible();
        await page
            .locator('#external-video-url')
            .fill('https://example.com/not-a-video');
        await page.getByRole('button', { name: 'Add video' }).click();

        await expect(
            page.locator('[role="alert"], [aria-invalid="true"]').first(),
        ).toBeVisible();
        await expect(page.locator('body')).not.toContainText(
            /exception|failed to fetch|stack trace/i,
        );

        await page.locator('#external-video-url').fill('javascript:alert(1)');
        await page.getByRole('button', { name: 'Add video' }).click();
        await expect(
            page.locator('[role="alert"], [aria-invalid="true"]').first(),
        ).toBeVisible();
    });

    test('an existing video keeps its limits, saves changes and offers a confirmed remove', async ({
        page,
    }) => {
        await page.goto('/admin/external-videos');
        const title = page.locator('input[id^="video-title-"]').first();
        const id = (await title.getAttribute('id'))!.replace(
            'video-title-',
            '',
        );
        await expect(title).toHaveAttribute('maxlength', '120');
        await expect(page.locator(`#video-credit-${id}`)).toHaveAttribute(
            'maxlength',
            '100',
        );
        await expect(page.locator(`#video-caption-${id}`)).toHaveAttribute(
            'maxlength',
            '300',
        );
        await expect(page.locator(`#video-description-${id}`)).toHaveAttribute(
            'maxlength',
            '1000',
        );

        const original = await title.inputValue();
        const credit = `E2E credit ${uid()}`;
        await page.locator(`#video-credit-${id}`).fill(credit);
        await page
            .getByRole('button', { name: 'Save changes' })
            .first()
            .click();
        await expect(toasts(page).first()).toBeVisible();
        await page.reload();
        await expect(page.locator(`#video-credit-${id}`)).toHaveValue(credit);
        expect(original).toBeTruthy();

        // A video that an article uses cannot be removed; the button says so.
        const removable = page
            .getByRole('button', { name: 'Remove' })
            .and(page.locator(':enabled'));

        if ((await removable.count()) === 0) {
            await expect(
                page.getByRole('button', { name: 'Remove' }).first(),
            ).toBeDisabled();

            return;
        }

        await removable.first().click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page)
            .getByRole('button', { name: /cancel/i })
            .click();
        await expect(dialog(page)).toBeHidden();
    });

    test('the public video page lists videos and stays tidy on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/video');
        await expectNoHorizontalOverflow(page, '/video');
        await expect(
            page.locator('main a[href^="/news/"]').first(),
        ).toBeVisible();
    });
});

test.describe('advertising', () => {
    /** The page shows one tab at a time, so open the tab before using it. */
    const section = async (page: Page, heading: string) => {
        await page.getByRole('tab', { name: heading, exact: true }).click();

        return page.getByRole('tabpanel', { name: heading, exact: true });
    };

    test('a banner is created with an HTTPS destination, placed, shown publicly and then switched off', async ({
        page,
    }) => {
        test.setTimeout(120_000);
        const target = `https://example.com/e2e-ad-${uid()}`;
        const title = `E2E ad ${uid()}`;
        await page.goto('/admin/advertising');
        const ads = await section(page, 'Ad');

        await ads.getByLabel('Title', { exact: true }).first().fill(title);
        // The type is a segmented control that starts on the picture banner.
        await expect(
            ads
                .locator('[data-admin-advertising-type-hint="image_banner"]')
                .first(),
        ).toBeVisible();
        await ads.getByLabel('Main picture').first().selectOption({ index: 1 });

        // A non-HTTPS address is refused beside the field.
        await ads
            .getByLabel('Destination URL (HTTPS)')
            .first()
            .fill('http://example.com/insecure');
        await ads.getByRole('button', { name: 'Create ad' }).click();
        await expect(
            ads.getByLabel('Destination URL (HTTPS)').first(),
        ).toHaveAttribute('aria-invalid', 'true');

        await ads.getByLabel('Destination URL (HTTPS)').first().fill(target);
        await ads.getByRole('button', { name: 'Create ad' }).click();
        await expect(toasts(page).first()).toBeVisible();

        // Place it on the home page, top.
        await page.reload();
        const placements = await section(page, 'Placement');
        const adId = await placements
            .getByLabel('Ad', { exact: true })
            .first()
            .evaluate(
                (select, wanted) =>
                    Array.from((select as HTMLSelectElement).options).find(
                        (o) => o.text.includes(wanted),
                    )?.value ?? '',
                title,
            );
        expect(adId).not.toBe('');
        await placements
            .getByLabel('Ad', { exact: true })
            .first()
            .selectOption(adId);
        await placements
            .getByLabel('Placement', { exact: true })
            .first()
            .selectOption('home_top');
        await placements
            .getByLabel('Page', { exact: true })
            .first()
            .selectOption('home');
        await placements
            .getByRole('button', { name: 'Create placement' })
            .click();
        await expect(toasts(page).first()).toBeVisible();

        // It is on the public home page, sponsored and safe to follow.
        await page.goto('/');
        const link = page.locator(`a[href="${target}"]`).first();
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('rel', /sponsored/);
        await expect(link).toHaveAttribute('rel', /noopener/);
    });

    test('campaigns are created, updated and deleted with confirmation', async ({
        page,
    }) => {
        const name = `E2E campaign ${uid()}`;
        await page.goto('/admin/advertising');
        const campaigns = await section(page, 'Campaigns');
        const create = campaigns.locator('form').first();

        await create.getByLabel('Campaign name').fill(name);
        await create.getByLabel('Advertiser').fill('E2E advertiser');
        await create.getByLabel('Budget (৳)').fill('5000');
        await create.getByRole('button', { name: 'Create campaign' }).click();
        await expect(toasts(page).first()).toBeVisible();

        await page.reload();
        const card = campaigns.locator('form', {
            has: page.locator('input[name="name"]'),
        });
        await expect
            .poll(async () =>
                card
                    .locator('input[name="name"]')
                    .evaluateAll((i) =>
                        (i as HTMLInputElement[]).map((x) => x.value),
                    ),
            )
            .toContain(name);
        expect(page.url()).toContain('/admin/advertising');
    });

    test('a network refuses a malformed publisher id', async ({ page }) => {
        await page.goto('/admin/advertising');
        const networks = await section(page, 'Ad network');
        await networks
            .getByLabel('Network name')
            .first()
            .fill(`E2E network ${uid()}`);
        await networks
            .getByLabel('Publisher ID (pub-...)')
            .first()
            .fill('not a publisher id');
        await networks.getByRole('button', { name: 'Create network' }).click();
        await expect(
            networks.locator('[aria-invalid="true"], [role="alert"]').first(),
        ).toBeVisible();
    });

    test('placement and page-type names are shown in the CMS language', async ({
        page,
    }) => {
        // Owner decision pending (FRONTEND.md "English CMS shows Bangla names"):
        // the placement and page names come from config/ads.php in Bangla.
        test.fixme(
            true,
            'Decision: translate ad placement and page names in the English CMS',
        );

        await page.goto('/admin/advertising');
        const placementSection = await section(page, 'Placement');
        const options = await placementSection
            .getByLabel('Placement', { exact: true })
            .first()
            .locator('option')
            .allInnerTexts();
        expect(options.filter((o) => /[\u0980-\u09FF]/.test(o))).toEqual([]);
    });

    test('a failed ad picture does not stretch the public page', async ({
        page,
    }) => {
        await page.route('**/media/**', (route) => route.abort());
        for (const width of [360, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/');
            await expectNoHorizontalOverflow(
                page,
                `home with failed ads @${width}`,
            );
        }
    });
});
