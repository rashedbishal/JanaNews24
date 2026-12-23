import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    expectNoHorizontalOverflow,
    phpEval,
    toasts,
    uid,
    watchRuntime,
} from './support/helpers';

test.use({ storageState: authState.superAdmin });

/** Draws a real image in the browser and returns its bytes. */
async function makeImage(
    page: Page,
    mime: 'image/png' | 'image/jpeg' | 'image/webp',
    width = 640,
    height = 360,
): Promise<Buffer> {
    const seed = uid();
    const bytes = await page.evaluate(
        async ({ mime, width, height, seed }) => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d')!;
            const gradient = context.createLinearGradient(0, 0, width, height);
            gradient.addColorStop(0, '#0a7');
            gradient.addColorStop(1, '#a07');
            context.fillStyle = gradient;
            context.fillRect(0, 0, width, height);
            context.fillStyle = '#fff';
            context.font = '40px sans-serif';
            context.fillText(`E2E ${seed}`, 40, 80);
            // The server de-duplicates identical files, so every picture is unique.
            for (let i = 0; i < 200; i++) {
                context.fillStyle = `hsl(${Math.random() * 360} 80% 50%)`;
                context.fillRect(
                    Math.random() * width,
                    Math.random() * height,
                    6,
                    6,
                );
            }
            const blob: Blob = await new Promise((resolve) =>
                canvas.toBlob((b) => resolve(b!), mime, 0.9),
            );

            return Array.from(new Uint8Array(await blob.arrayBuffer()));
        },
        { mime, width, height, seed },
    );

    return Buffer.from(bytes);
}

async function openMedia(page: Page) {
    await page.goto('/admin/media');
    await expect(
        page.getByRole('heading', { level: 1, name: 'Media library' }),
    ).toBeVisible();
}

async function upload(
    page: Page,
    file: { name: string; mimeType: string; buffer: Buffer },
) {
    await page.locator('#media-files').setInputFiles(file);
}

test.describe('image uploads', () => {
    for (const [mime, ext] of [
        ['image/png', 'png'],
        ['image/jpeg', 'jpg'],
        ['image/webp', 'webp'],
    ] as const) {
        test(`a valid ${ext.toUpperCase()} uploads, is processed and appears in the library`, async ({
            page,
        }) => {
            const runtime = watchRuntime(page);
            await openMedia(page);
            const name = `e2e-${uid()}.${ext}`;
            await upload(page, {
                name,
                mimeType: mime,
                buffer: await makeImage(page, mime),
            });
            await expect(
                page
                    .getByText(/1 files? chosen|\b1\b.*chosen/i)
                    .or(page.getByText(name)),
            ).toBeVisible();

            await page
                .getByRole('button', { name: 'Upload', exact: true })
                .click();
            await expect(page.getByText('Upload complete.')).toBeVisible({
                timeout: 30_000,
            });

            // It is in the library with working picture variants.
            await page
                .locator('#filter-search')
                .fill(name.replace(/\.[a-z]+$/, ''));
            await page.locator('#filter-search').press('Enter');
            const picture = page.locator('main img').first();
            await expect(picture).toBeVisible();
            const src = await picture.getAttribute('src');
            expect((await page.request.get(src!)).status()).toBe(200);
            runtime.expectClean();
        });
    }

    test('a file of the wrong type is refused before anything is sent', async ({
        page,
    }) => {
        await openMedia(page);
        const sent: string[] = [];
        page.on('request', (r) => {
            if (r.method() === 'POST' && /\/admin\/media/.test(r.url())) {
                sent.push(r.url());
            }
        });
        await upload(page, {
            name: 'notes.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from('hello'),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();

        await expect(
            page
                .getByText(
                    /matching the selected media type|invalid|not allowed|choose files/i,
                )
                .first(),
        ).toBeVisible();
        expect(sent).toEqual([]);
    });

    test('a picture over the size limit and an empty file are explained', async ({
        page,
    }) => {
        await openMedia(page);
        await upload(page, {
            name: 'too-big.jpg',
            mimeType: 'image/jpeg',
            buffer: Buffer.alloc(11 * 1024 * 1024, 1),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(
            page.getByText(/exceeds the configured 10 MB limit|10 MB/).first(),
        ).toBeVisible();

        await upload(page, {
            name: 'empty.png',
            mimeType: 'image/png',
            buffer: Buffer.alloc(0),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(page.getByText(/empty/i).first()).toBeVisible();
    });

    test('a file that only pretends to be an image is rejected clearly', async ({
        page,
    }) => {
        await openMedia(page);
        await upload(page, {
            name: 'fake.png',
            mimeType: 'image/png',
            buffer: Buffer.from('this is not really a png file at all'),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(
            page
                .getByText(/could not be decoded|invalid|not a valid|failed/i)
                .first(),
        ).toBeVisible({ timeout: 20_000 });
        await expect(page.locator('body')).not.toContainText(
            /exception|stack trace/i,
        );
    });

    test('Upload stays off until a file is chosen', async ({ page }) => {
        await openMedia(page);
        await expect(
            page.getByRole('button', { name: 'Upload', exact: true }),
        ).toBeDisabled();
    });
});

test.describe('media details, deleting and failed pictures', () => {
    async function uploadOne(page: Page): Promise<string> {
        await openMedia(page);
        const stem = `e2e-detail-${uid()}`;
        await upload(page, {
            name: `${stem}.png`,
            mimeType: 'image/png',
            buffer: await makeImage(page, 'image/png'),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(page.getByText('Upload complete.')).toBeVisible({
            timeout: 30_000,
        });
        await page.goto(`/admin/media?search=${stem}`);
        await expect(
            page.getByRole('button', { name: 'Details' }).first(),
        ).toBeVisible();

        return stem;
    }

    test('the details dialog saves alt text, caption and credit within their limits', async ({
        page,
    }) => {
        await uploadOne(page);
        await page.getByRole('button', { name: 'Details' }).first().click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        const alt = dialog.getByLabel(/alt/i).first();
        const caption = dialog.getByLabel(/caption/i).first();
        const credit = dialog.getByLabel(/credit/i).first();
        await expect(alt).toHaveAttribute('maxlength', '200');
        await expect(caption).toHaveAttribute('maxlength', '500');
        await expect(credit).toHaveAttribute('maxlength', '100');

        await alt.fill('E2E alt text');
        await caption.fill('E2E caption');
        await credit.fill('E2E credit');
        await dialog.getByRole('button', { name: /save/i }).click();
        await expect(toasts(page).first()).toBeVisible();

        await page.getByRole('button', { name: 'Details' }).first().click();
        await expect(
            page.getByRole('dialog').getByLabel(/alt/i).first(),
        ).toHaveValue('E2E alt text');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toBeHidden();
    });

    test('deleting asks first and then removes the picture', async ({
        page,
    }) => {
        const stem = await uploadOne(page);
        const remove = page.getByRole('button', { name: 'Delete' }).first();

        await remove.click();
        const confirm = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(confirm).toBeVisible();
        await confirm.getByRole('button', { name: /cancel/i }).click();
        await expect(confirm).toBeHidden();
        await expect(page.getByRole('button', { name: 'Details' })).toHaveCount(
            1,
        );

        await remove.click();
        await confirm
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect(toasts(page).first()).toBeVisible();

        await page.goto(`/admin/media?search=${stem}`);
        await expect(page.getByRole('button', { name: 'Details' })).toHaveCount(
            0,
        );
    });

    test('a picture that is in use cannot be deleted and the reason is shown', async ({
        page,
    }) => {
        // Media 1 is the cover of a seeded article.
        const inUse = phpEval(
            `echo (int) DB::table('articles')->whereNotNull('featured_media_id')->value('featured_media_id');`,
        );
        expect(Number(inUse)).toBeGreaterThan(0);

        await page.goto('/admin/media');
        const result = await page.evaluate(async (id) => {
            const token = decodeURIComponent(
                document.cookie
                    .split('; ')
                    .find((c) => c.startsWith('XSRF-TOKEN='))
                    ?.split('=')[1] ?? '',
            );
            const response = await fetch(`/admin/media/${id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-XSRF-TOKEN': token },
            });

            return { status: response.status, body: await response.text() };
        }, inUse);

        await page.goto('/admin/media');
        expect([409, 422, 302, 303, 200]).toContain(result.status);
        const still = phpEval(
            `echo DB::table('media')->where('id', ${inUse})->whereNull('deleted_at')->count();`,
        );
        expect(still).toBe('1');
    });

    test('pictures that fail to load keep the library tidy and usable', async ({
        page,
    }) => {
        await page.route('**/media/**', (route) => route.abort());
        await page.setViewportSize({ width: 390, height: 844 });
        await openMedia(page);

        await expectNoHorizontalOverflow(
            page,
            'media library without pictures',
        );
        await expect(
            page.getByRole('button', { name: 'Details' }).first(),
        ).toBeVisible();
    });
});

test.describe('video uploads', () => {
    test('an invalid video is refused and a real WebM uploads and is listed', async ({
        browser,
        page,
    }) => {
        // Record a real (tiny) WebM with the browser's own recorder.
        const recorder = await browser.newContext({
            recordVideo: {
                dir: 'test-results/e2e-video',
                size: { width: 320, height: 240 },
            },
        });
        const recordingPage = await recorder.newPage();
        await recordingPage.setContent(
            '<h1 style="font:40px sans-serif">E2E video</h1>',
        );
        await recordingPage.waitForTimeout(800);
        const videoPath = await recordingPage.video()!.path();
        await recorder.close();

        await openMedia(page);
        await page
            .getByRole('tab', { name: 'Video upload' })
            .or(page.getByRole('button', { name: 'Video upload' }))
            .first()
            .click();

        await page.locator('#media-files').setInputFiles({
            name: 'not-a-video.mp4',
            mimeType: 'text/plain',
            buffer: Buffer.from('plain text'),
        });
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(
            page
                .getByText(
                    /matching the selected media type|invalid|choose files/i,
                )
                .first(),
        ).toBeVisible();

        await page.locator('#media-files').setInputFiles(videoPath);
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(page.getByText('Upload complete.')).toBeVisible({
            timeout: 60_000,
        });

        await page
            .locator('#filter-type')
            .selectOption({ index: 2 })
            .catch(() => undefined);
        await page.reload();
        await page
            .locator('#filter-type')
            .selectOption({ label: /video/i as unknown as string })
            .catch(() => undefined);
        await expect(page.locator('main')).toContainText(/\.webm|video/i);
    });
});

test.describe('resumable uploads', () => {
    test('reloading mid-upload and choosing the same file continues from the stored chunks', async ({
        page,
        context,
    }) => {
        test.setTimeout(120_000);
        // ~6 MB of arbitrary bytes: the chunks are stored as sent, and the server
        // only inspects the finished file, so this exercises the resume path.
        const buffer = Buffer.alloc(6 * 1024 * 1024);
        for (let i = 0; i < buffer.length; i += 4096) {
            buffer.writeUInt32LE((i * 2654435761) >>> 0, i);
        }
        // A real file on disk keeps its name, size and modified time between the
        // two selections, which is what lets the app recognise it as the same file.
        mkdirSync('test-results/e2e-resume', { recursive: true });
        const file = `test-results/e2e-resume/resume-${uid()}.webm`;
        writeFileSync(file, buffer);

        const chunkIndexes = (log: string[]) =>
            log.map((url) => Number(url.match(/chunks\/(\d+)/)![1]));
        const stored: string[] = [];
        const secondRun: string[] = [];
        let secondAttempt = false;
        let sessionStarts = 0;
        page.on('request', (request) => {
            if (
                secondAttempt &&
                request.method() === 'PUT' &&
                /\/chunks\/\d+/.test(request.url())
            ) {
                secondRun.push(request.url());
            }
            if (
                request.method() === 'POST' &&
                /\/admin\/media\/uploads$/.test(request.url())
            ) {
                sessionStarts += 1;
            }
        });
        // Only chunks the server has acknowledged are stored.
        page.on('response', (response) => {
            const request = response.request();
            if (
                !secondAttempt &&
                request.method() === 'PUT' &&
                /\/chunks\/\d+/.test(request.url()) &&
                response.ok()
            ) {
                stored.push(request.url());
            }
        });

        // Slow the network so the upload is still running when the page reloads.
        const client = await context.newCDPSession(page);
        await client.send('Network.enable');
        await client.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 40,
            downloadThroughput: (300 * 1024) / 1,
            uploadThroughput: (300 * 1024) / 1,
        });

        await openMedia(page);
        await page.getByRole('button', { name: 'Video upload' }).click();
        await page.locator('#media-files').setInputFiles(file);
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect(page.getByText(/Uploading…\s*\d+%/)).toBeVisible();
        await expect
            .poll(() => stored.length, { timeout: 60_000 })
            .toBeGreaterThan(1);

        // The tab is reloaded in the middle of the upload.
        await page.reload();
        await client.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 0,
            downloadThroughput: -1,
            uploadThroughput: -1,
        });
        const alreadyStored = chunkIndexes(stored);
        secondAttempt = true;

        await page.getByRole('button', { name: 'Video upload' }).click();
        await page.locator('#media-files').setInputFiles(file);
        await page.getByRole('button', { name: 'Upload', exact: true }).click();
        await expect
            .poll(() => secondRun.length, { timeout: 60_000 })
            .toBeGreaterThan(0);
        // Let the rest finish (the server then rejects the arbitrary bytes).
        await page.waitForTimeout(8_000);

        // The second attempt did not start again from the beginning: it skipped
        // the parts the server already held, and it reused the same session.
        const resent = chunkIndexes(secondRun);
        for (const index of alreadyStored) {
            expect(resent, `chunk ${index} was already stored`).not.toContain(
                index,
            );
        }
        expect(sessionStarts, 'upload sessions created').toBeLessThanOrEqual(1);
    });

    test('the upload connection self-test passes in Site settings', async ({
        page,
    }) => {
        await page.goto('/admin/settings');
        await page.getByRole('tab', { name: 'Uploads' }).click();
        await page
            .getByRole('button', { name: 'Test upload connection' })
            .click();
        await expect(
            page.getByText('Chunked upload connection is working.'),
        ).toBeVisible({
            timeout: 30_000,
        });
    });
});
