import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseURL = process.env.ADMIN_AUDIT_BASE_URL;
const email = process.env.ADMIN_AUDIT_EMAIL;
const password = process.env.ADMIN_AUDIT_PASSWORD;
const screenshotDirectory = resolve(
    process.env.ADMIN_AUDIT_SCREENSHOTS ?? 'docs/ui-redesign/screens/Chunk63',
);
const reportPath = resolve(
    process.env.ADMIN_AUDIT_REPORT ??
        'docs/ui-redesign/ADMIN-VISIBILITY-AUDIT.json',
);

if (!baseURL || !email || !password) {
    throw new Error(
        'Set ADMIN_AUDIT_BASE_URL, ADMIN_AUDIT_EMAIL, and ADMIN_AUDIT_PASSWORD.',
    );
}

function parseColor(value) {
    const hex = value.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);

    if (hex) {
        const expanded =
            hex[1].length === 3
                ? [...hex[1]].map((channel) => channel + channel).join('')
                : hex[1];

        return [0, 2, 4].map((offset) =>
            Number.parseInt(expanded.slice(offset, offset + 2), 16),
        );
    }

    const rgb = value.match(/rgba?\(([^)]+)\)/i);

    if (!rgb?.[1]) {
        throw new Error(`Unsupported computed color: ${value}`);
    }

    const channels = rgb[1]
        .split(/[,/ ]+/)
        .filter(Boolean)
        .slice(0, 3)
        .map(Number);

    if (channels.length !== 3 || channels.some(Number.isNaN)) {
        throw new Error(`Unsupported computed color: ${value}`);
    }

    return channels;
}

function luminance(channels) {
    const [red, green, blue] = channels.map((channel) => {
        const normalized = channel / 255;

        return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(first, second) {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a);

    return Number(((values[0] + 0.05) / (values[1] + 0.05)).toFixed(2));
}

async function colorAtScreenshotPixel(page, screenshot, x, y) {
    const dataUrl = `data:image/png;base64,${screenshot.toString('base64')}`;

    return page.evaluate(
        async ({ dataUrl, x, y }) => {
            const image = new Image();
            image.src = dataUrl;
            await image.decode();

            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');

            if (!context) {
                throw new Error('Canvas 2D is unavailable for pixel checks.');
            }

            context.drawImage(image, 0, 0);

            return [...context.getImageData(x, y, 1, 1).data];
        },
        { dataUrl, x, y },
    );
}

const report = {
    generatedAt: new Date().toISOString(),
    target: new URL(baseURL).origin,
    database: 'Not accessed by this Playwright audit.',
    viewports: [390, 500, 700, 768, 1440],
    screenshots: [],
    checks: [],
    failures: [],
};

function record(name, details, passed) {
    report.checks.push({ name, passed, ...details });

    if (!passed) {
        report.failures.push(name);
    }
}

async function setTheme(page, theme) {
    const isDark = await page.evaluate(() =>
        document.documentElement.classList.contains('dark'),
    );

    if (isDark !== (theme === 'dark')) {
        await page
            .locator('[data-admin-theme-toggle] button')
            .nth(theme === 'dark' ? 1 : 0)
            .click();
    }

    await page.waitForFunction(
        (dark) => document.documentElement.classList.contains('dark') === dark,
        theme === 'dark',
    );
}

async function setLocale(page, locale) {
    const current = await page.locator('html').getAttribute('lang');

    if (current !== locale) {
        await page
            .locator('[data-admin-topbar] [data-slot="toggle-group"]')
            .first()
            .locator('button')
            .nth(locale === 'en' ? 1 : 0)
            .click();
    }

    await page.waitForFunction(
        (expected) => document.documentElement.lang === expected,
        locale,
    );
}

async function saveScreenshot(page, name, fullPage = false) {
    const path = resolve(screenshotDirectory, name);
    await page.screenshot({ path, fullPage });
    report.screenshots.push(path.replace(`${process.cwd()}/`, ''));
}

async function checkViewport(page, width, label) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(120);

    const measured = await page.evaluate(() => ({
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        headerHeight: Math.round(
            document
                .querySelector('[data-admin-topbar]')
                ?.getBoundingClientRect().height ?? 0,
        ),
        controls: [
            ...document.querySelectorAll(
                '[data-admin-topbar] [data-slot="toggle-group"], [data-admin-topbar] > div:last-child > button',
            ),
        ].map((element) => {
            const rect = element.getBoundingClientRect();

            return {
                left: Math.round(rect.left),
                right: Math.round(rect.right),
                width: Math.round(rect.width),
            };
        }),
    }));
    const noHorizontalOverflow =
        measured.documentWidth <= measured.viewportWidth + 1;
    const controlsFit = measured.controls.every(
        (control) =>
            control.left >= 0 && control.right <= measured.viewportWidth,
    );
    const expectedHeaderHeight = width < 768 ? 52 : 56;

    record(
        `${label} ${width}px horizontal fit`,
        { ...measured, noHorizontalOverflow, controlsFit },
        noHorizontalOverflow && controlsFit,
    );
    record(
        `${label} ${width}px header height`,
        { actual: measured.headerHeight, expected: expectedHeaderHeight },
        measured.headerHeight === expectedHeaderHeight,
    );
}

async function checkDestructiveContrast(page, theme) {
    const buttons = page.getByRole('button', { name: 'Delete section' });
    const count = await buttons.count();
    const measured = [];

    for (let index = 0; index < count; index += 1) {
        const button = buttons.nth(index);
        await button.focus();
        const colors = await button.evaluate((element) => {
            const style = getComputedStyle(element);

            return {
                text: style.color,
                background: style.backgroundColor,
                focusRing: style.getPropertyValue('--tw-ring-color').trim(),
                label: element.textContent?.trim() ?? '',
            };
        });
        const ratio = contrastRatio(
            parseColor(colors.text),
            parseColor(colors.background),
        );

        measured.push({ ...colors, contrast: ratio });

        if (ratio < 4.5) {
            report.failures.push(
                `${theme} destructive contrast below 4.5:1 for ${colors.label}`,
            );
        }
    }

    record(
        `${theme} destructive-button text contrast`,
        { count, buttons: measured },
        count > 0 && measured.every((button) => button.contrast >= 4.5),
    );
}

async function checkDesktopSidebar(page, theme, width) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${baseURL}/admin/homepage`);
    await setTheme(page, theme);
    const sidebar = page.locator('[data-slot="sidebar"].group');

    if ((await sidebar.getAttribute('data-collapsible')) !== 'icon') {
        await page.locator('[data-sidebar="trigger"]').click();
    }

    await page.waitForFunction(
        () =>
            document
                .querySelector('[data-slot="sidebar"].group')
                ?.getAttribute('data-collapsible') === 'icon',
    );

    const content = page.locator('[data-slot="sidebar-content"]').first();
    const metrics = await content.evaluate((element) => {
        const buttons = [
            ...element.querySelectorAll('[data-slot="sidebar-menu-button"]'),
        ];
        const boxes = buttons
            .map((button) => button.getBoundingClientRect())
            .filter((box) => box.height > 0);

        return {
            overflowY: getComputedStyle(element).overflowY,
            centers: boxes.map((box) =>
                Number((box.top + box.height / 2).toFixed(1)),
            ),
            labels: buttons.map((button) => button.textContent?.trim() ?? ''),
            scrollHeight: element.scrollHeight,
            clientHeight: element.clientHeight,
        };
    });
    const gaps = metrics.centers
        .slice(1)
        .map((center, index) =>
            Number((center - metrics.centers[index]).toFixed(1)),
        );
    const regularSpacing = gaps.every((gap) => gap === 44);
    const scrollable = metrics.overflowY === 'auto';

    await content.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });
    const finalItemsVisible = await content.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const items = [
            ...element.querySelectorAll('[data-slot="sidebar-menu-button"]'),
        ];
        const last = items.at(-1)?.getBoundingClientRect();

        return Boolean(
            last && last.top >= bounds.top && last.bottom <= bounds.bottom,
        );
    });

    record(
        `${theme} collapsed sidebar spacing at ${width}px`,
        { ...metrics, gaps, regularSpacing, scrollable, finalItemsVisible },
        regularSpacing && scrollable && finalItemsVisible,
    );

    await content.evaluate((element) => {
        element.scrollTop = 0;
    });
    await saveScreenshot(page, `sidebar-collapsed-${theme}-${width}.png`);
}

async function checkMobileDrawer(page, theme, width) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${baseURL}/admin/homepage`);
    await setTheme(page, theme);
    await page.locator('[data-sidebar="trigger"]').click();
    const drawer = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    const overlay = page.locator(
        '[data-slot="sheet-overlay"][data-state="open"]',
    );
    await overlay.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
        const element = document.querySelector(
            '[data-slot="sheet-overlay"][data-state="open"]',
        );

        return element && Number(getComputedStyle(element).opacity) >= 0.999;
    });
    await page.waitForFunction(() => {
        const element = document.querySelector(
            '[data-slot="sidebar"][data-mobile="true"]',
        );

        return element && element.getBoundingClientRect().left >= -0.5;
    });
    await drawer.waitFor({ state: 'visible' });
    const metrics = await drawer.evaluate((element) => {
        const style = getComputedStyle(element);
        const content = element.querySelector('[data-slot="sidebar-content"]');
        const contentStyle = content ? getComputedStyle(content) : null;

        return {
            background: style.backgroundColor,
            opacity: style.opacity,
            backdropFilter: style.backdropFilter,
            state: element.getAttribute('data-state'),
            zIndex: Number(style.zIndex),
            paddingBottom: style.paddingBottom,
            overflowY: contentStyle?.overflowY ?? null,
            safeAreaPadding: contentStyle?.paddingBottom ?? null,
        };
    });
    const overlayMetrics = await overlay.evaluate((element) => {
        const style = getComputedStyle(element);

        return {
            background: style.backgroundColor,
            opacity: style.opacity,
            zIndex: Number(style.zIndex),
        };
    });
    const opaque =
        metrics.opacity === '1' && metrics.background !== 'rgba(0, 0, 0, 0)';
    const drawerStyleIsOpaque =
        opaque && metrics.backdropFilter === 'none' && metrics.state === 'open';
    const scrollable = metrics.overflowY === 'auto';
    const overlayStacking =
        metrics.zIndex > overlayMetrics.zIndex &&
        overlayMetrics.zIndex > 30 &&
        overlayMetrics.opacity === '1';

    record(
        `${theme} mobile drawer at ${width}px`,
        {
            ...metrics,
            overlay: overlayMetrics,
            drawerStyleIsOpaque,
            scrollable,
            overlayStacking,
        },
        drawerStyleIsOpaque && scrollable && overlayStacking,
    );

    if (width === 390) {
        await saveScreenshot(page, `mobile-drawer-${theme}-390.png`);
    }
}

await mkdir(screenshotDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    await page.goto(`${baseURL}/admin/login`);
    await page.locator('input[name="login"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL((url) => url.pathname === '/admin', {
        timeout: 20_000,
    });

    for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`${baseURL}/admin/homepage`);
        await setTheme(page, theme);
        await setLocale(page, 'en');
        await checkViewport(page, 1440, 'homepage');
        await checkDestructiveContrast(page, theme);

        const header = page.locator('[data-admin-topbar]');
        const screenshot = await page.screenshot();
        const headerRect = await header.boundingBox();

        if (!headerRect) {
            throw new Error('Admin top bar is not visible.');
        }

        const sidebarPixel = await colorAtScreenshotPixel(
            page,
            screenshot,
            10,
            2,
        );
        const headerPixel = await colorAtScreenshotPixel(
            page,
            screenshot,
            Math.min(1439, Math.round(headerRect.x + 10)),
            2,
        );
        const boundaryMatches = sidebarPixel.every(
            (channel, index) => Math.abs(channel - headerPixel[index]) <= 1,
        );

        record(
            `${theme} sidebar/header top pixel match`,
            { sidebarPixel, headerPixel, maximumChannelDifference: 1 },
            boundaryMatches,
        );
        await saveScreenshot(page, `homepage-${theme}-en-1440.png`);

        await page.goto(`${baseURL}/admin/settings`);
        await setTheme(page, theme);
        await saveScreenshot(page, `site-settings-${theme}-1440.png`);

        await checkDesktopSidebar(page, theme, 1440);
        await checkDesktopSidebar(page, theme, 768);

        for (const width of [390, 500, 700]) {
            await checkMobileDrawer(page, theme, width);
        }

        await page.goto(`${baseURL}/admin/personal-settings`);
        await setTheme(page, theme);

        for (const locale of ['en', 'bn']) {
            await setLocale(page, locale);
            await page.setViewportSize({ width: 390, height: 900 });
            await checkViewport(
                page,
                390,
                `personal-settings-${theme}-${locale}`,
            );
            await saveScreenshot(
                page,
                `personal-settings-${theme}-${locale}-390.png`,
                true,
            );
        }

        await setLocale(page, 'en');
        await page.setViewportSize({ width: 1440, height: 900 });
        await checkViewport(page, 1440, `personal-settings-${theme}-en`);
        await saveScreenshot(page, `personal-settings-${theme}-en-1440.png`);
    }

    await context.close();
} finally {
    await browser.close();
}

await writeFile(reportPath, `${JSON.stringify(report, null, 4)}\n`);
console.log(`Visibility audit written to ${reportPath}.`);
console.log(
    `${report.checks.length} checks; ${report.failures.length} failures.`,
);

if (report.failures.length > 0) {
    process.exitCode = 1;
}
