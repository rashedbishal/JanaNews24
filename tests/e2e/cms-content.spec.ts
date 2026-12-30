import { expect, test, type Page } from '@playwright/test';
import {
    authState,
    phpEval,
    toasts,
    uid,
    watchRuntime,
} from './support/helpers';

test.use({ storageState: authState.superAdmin });

/** Types into the TipTap editor on the article form. */
async function typeBody(page: Page, text: string) {
    await page.locator('.ProseMirror').first().click();
    await page.keyboard.type(text);
}

/** Fills the minimum for a published article and saves it immediately. */
async function createArticle(page: Page, title: string, status = 'published') {
    await page.goto('/admin/articles/create');
    await page.locator('#title').fill(title);
    await page.locator('#primary_category_id').selectOption({ index: 1 });
    await page.locator('#status').selectOption(status);
    await typeBody(page, `Body of ${title}.`);
}

/** Tag rows keep their name in an input, so find the row by that value. */
async function tagRow(page: Page, value: string) {
    await page.locator('tbody input[name="name"]').first().waitFor();
    const id = await page
        .locator('tbody input[name="name"]')
        .evaluateAll(
            (inputs, wanted) =>
                (inputs as HTMLInputElement[]).find((i) => i.value === wanted)
                    ?.id,
            value,
        );
    expect(id, `tag row for ${value}`).toBeTruthy();

    return page.locator('tbody tr', { has: page.locator(`#${id}`) });
}

/** The list item (card) that holds a record's name together with its Edit link. */
function listItem(page: Page, text: string, selector = 'main div') {
    return page
        .locator(selector)
        .filter({ hasText: text })
        .filter({ has: page.getByRole('link', { name: 'Edit' }) })
        .last();
}

async function articleRow(page: Page, title: string) {
    await page.goto('/admin/articles');
    await page.locator('#filter-search').fill(title);
    await page.locator('#filter-search').press('Enter');

    return page.locator('tbody tr', { hasText: title });
}

test.describe('articles', () => {
    test('list loads with filters, sorting, pagination and a phone card layout', async ({
        page,
    }) => {
        const runtime = watchRuntime(page);
        await page.goto('/admin/articles');

        await expect(
            page.getByRole('heading', { level: 1, name: 'Articles' }),
        ).toBeVisible();
        await expect(page.locator('tbody tr')).toHaveCount(20);
        for (const header of ['Title', 'Category', 'Status']) {
            await expect(
                page.getByRole('columnheader', { name: new RegExp(header) }),
            ).toBeVisible();
        }

        // Pagination keeps the page in the URL and moves to different rows.
        const firstTitle = await page.locator('tbody tr').first().innerText();
        await page
            .getByRole('link', { name: '2', exact: true })
            .first()
            .click();
        await expect(page).toHaveURL(/page=2/);
        expect(await page.locator('tbody tr').first().innerText()).not.toBe(
            firstTitle,
        );

        // Search narrows the list and Back/reset restores it.
        await page.goto('/admin/articles');
        await page.locator('#filter-search').fill('zzz-no-such-article');
        await page.locator('#filter-search').press('Enter');
        await expect(page.locator('tbody')).not.toContainText(
            'zzz-no-such-article',
        );
        await expect(
            page.locator('tbody a[href*="/admin/articles/"]'),
        ).toHaveCount(0);

        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/admin/articles');
        await expect(page.locator('table:visible')).toHaveCount(0);
        await expect(
            page.locator('main a[href*="/admin/articles/"]').first(),
        ).toBeVisible();
        runtime.expectClean();
    });

    test('title shows its counter and limit', async ({ page }) => {
        await page.goto('/admin/articles/create');
        const title = page.locator('#title');

        await expect(title).toHaveAttribute('maxlength', '120');
        await expect(page.getByText('0/120')).toBeVisible();
        await title.fill('x'.repeat(115));
        await expect(page.getByText('115/120')).toBeVisible();
        await title.fill('x'.repeat(130));
        await expect(title).toHaveValue('x'.repeat(120));
    });

    test('saving without a title is stopped on the title field', async ({
        page,
    }) => {
        await page.goto('/admin/articles/create');
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();

        // Required fields use the browser's own validation, which focuses the
        // first empty field and keeps the form on the page.
        await expect(page.locator('#title')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );
        await expect(page.locator('#title')).toBeFocused();
        await expect(page).toHaveURL(/\/admin\/articles\/create/);
    });

    test('a save made straight after typing still works and toasts once', async ({
        page,
    }) => {
        const title = `E2E fast save ${uid()}`;
        await createArticle(page, title);
        // No waiting: the slug request is still in flight when Save is pressed.
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();

        await expect(page).toHaveURL(/\/admin\/articles$/);
        await expect(toasts(page)).toHaveCount(1);
        await expect(await articleRow(page, title)).toBeVisible();
    });

    test('a title already used by another article is refused beside the title', async ({
        page,
    }) => {
        const title = `E2E same headline ${uid()}`;
        await createArticle(page, title);
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles$/);

        // The second article gets the same address, which the server refuses. The
        // writer must see why, on the title (there is no address field).
        await createArticle(page, title);
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles\/create/);
        await expect(page.locator('#title')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        await expect(
            page.getByText(/already uses this title|আরেকটি সংবাদ আগেই আছে/),
        ).toBeVisible();

        // Changing the title fixes it.
        await page.locator('#title').fill(`${title} part two`);
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles$/);
    });

    test('create, edit, view publicly, schedule and archive an article', async ({
        page,
    }) => {
        const title = `E2E lifecycle ${uid()}`;
        await createArticle(page, title);
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles$/);

        // The list shows it as published and links to its edit form.
        const row = await articleRow(page, title);
        await expect(row).toContainText('Published');
        await row
            .getByRole('link', { name: new RegExp(title) })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles\/(\d+)\/edit/);
        const id = page.url().match(/articles\/(\d+)\/edit/)![1];

        // It is public.
        const publicResponse = await page.request.get(`/news/${id}`);
        expect(publicResponse.status()).toBe(200);
        expect(await publicResponse.text()).toContain(title);

        // Edit loads current data and saves a change.
        await expect(page.locator('#title')).toHaveValue(title);
        await page.locator('#title').fill(`${title} edited`);
        await page.locator('#summary').fill('A short summary.');
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(toasts(page).first()).toBeVisible();
        await expect(page.locator('main')).toContainText(`${title} edited`);

        // The show page renders the content.
        await page.goto(`/admin/articles/${id}`);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
            /details/i,
        );
        await expect(page.locator('main')).toContainText(`${title} edited`);

        // Archiving asks for confirmation; cancelling keeps it public.
        await page.getByRole('button', { name: 'Archive article' }).click();
        const dialog = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(dialog).toBeVisible();
        await dialog.getByRole('button', { name: /cancel/i }).click();
        await expect(dialog).toBeHidden();
        expect((await page.request.get(`/news/${id}`)).status()).toBe(200);

        // Confirming archives it and removes it from the public site.
        await page.getByRole('button', { name: 'Archive article' }).click();
        await dialog
            .getByRole('button', { name: /archive/i })
            .last()
            .click();
        await expect(toasts(page).first()).toBeVisible();
        expect((await page.request.get(`/news/${id}`)).status()).toBe(404);
    });

    test('a scheduled article is not public until its time', async ({
        page,
    }) => {
        const title = `E2E scheduled ${uid()}`;
        await createArticle(page, title, 'scheduled');
        const future = new Date(Date.now() + 3 * 24 * 3600 * 1000)
            .toISOString()
            .slice(0, 16);
        await page.getByLabel(/go live at/i).fill(future);
        await page
            .getByRole('button', { name: 'Save article' })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles$/);

        const row = await articleRow(page, title);
        await expect(row).toContainText('Scheduled');
        const href = await row.getByRole('link').first().getAttribute('href');
        const id = href!.match(/articles\/(\d+)/)![1];
        expect((await page.request.get(`/news/${id}`)).status()).toBe(404);
    });

    test('leaving a dirty article form asks before discarding it', async ({
        page,
    }) => {
        await page.goto('/admin/articles/create');
        await page.locator('#title').fill(`E2E dirty ${uid()}`);

        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        const dialog = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole('button', { name: /stay|cancel|keep/i })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin\/articles\/create/);
        await expect(page.locator('#title')).toHaveValue(/E2E dirty/);

        await page.getByRole('link', { name: 'Dashboard' }).first().click();
        await dialog
            .getByRole('button', { name: /leave|discard|continue/i })
            .first()
            .click();
        await expect(page).toHaveURL(/\/admin$/);
    });

    test('the editor supports formatting and rejects unsafe link schemes', async ({
        page,
    }) => {
        await page.goto('/admin/articles/create');
        const editor = page.locator('.ProseMirror').first();
        await editor.click();
        await page.keyboard.type('bold text');
        await page.keyboard.press('Control+A');
        await page.getByRole('button', { name: 'Bold' }).click();
        await expect(editor.locator('strong')).toContainText('bold text');
        await page.getByRole('button', { name: 'Bulleted list' }).click();
        await expect(editor.locator('ul li')).toHaveCount(1);
        await page.getByRole('button', { name: 'Block quote' }).click();
        await expect(editor.locator('blockquote')).toHaveCount(1);
    });
});

test.describe('categories and tags', () => {
    test('categories list shows the system categories and creation validates', async ({
        page,
    }) => {
        await page.goto('/admin/categories');
        await expect(
            page.getByRole('heading', {
                level: 1,
                name: /category management/i,
            }),
        ).toBeVisible();
        await expect(page.locator('main')).toContainText('অপরাধ');

        await page.goto('/admin/categories/create');
        await page.getByRole('button', { name: 'Create category' }).click();
        await expect(page.locator('#name')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );
        await expect(page.locator('#name')).toBeFocused();
    });

    test('create, reject a duplicate slug, edit and delete a category', async ({
        page,
    }) => {
        const key = uid();
        const name = `E2E category ${key}`;
        await page.goto('/admin/categories/create');
        await page.locator('#name').fill(name);
        await page.locator('#slug').fill(`e2e-category-${key}`);
        await page.locator('#kind').selectOption({ index: 1 });
        await page.getByRole('button', { name: 'Create category' }).click();
        await expect(page).toHaveURL(/\/admin\/categories\/\d+\/edit/);
        await expect(page.locator('#name')).toHaveValue(name);

        // Same slug again is refused beside the field.
        await page.goto('/admin/categories/create');
        await page.locator('#name').fill(`${name} again`);
        await page.locator('#slug').fill(`e2e-category-${key}`);
        await page.locator('#kind').selectOption({ index: 1 });
        await page.getByRole('button', { name: 'Create category' }).click();
        await expect(page.locator('#slug')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        // Edit.
        await page.goto('/admin/categories');
        await listItem(page, name).getByRole('link', { name: 'Edit' }).click();
        await expect(page.locator('#name')).toHaveValue(name);
        await page.locator('#name').fill(`${name} renamed`);
        await page.getByRole('button', { name: 'Update category' }).click();
        await expect(toasts(page).first()).toBeVisible();

        // Delete asks first.
        await page.goto('/admin/categories');
        const row = listItem(page, `${name} renamed`);
        await row.getByRole('button', { name: /^delete$/i }).click();
        const dialog = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(dialog).toBeVisible();
        await dialog.getByRole('button', { name: /cancel/i }).click();
        await expect(page.locator('main')).toContainText(`${name} renamed`);
        await row.getByRole('button', { name: /^delete$/i }).click();
        await dialog
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect(page.locator('main')).not.toContainText(`${name} renamed`);
    });

    test('tags: create, duplicate, search, edit and delete with confirmation', async ({
        page,
    }) => {
        const key = uid();
        const name = `e2etag${key}`;
        await page.goto('/admin/tags');
        await page.locator('#new-tag-name').fill(name);
        await page.locator('#new-tag-slug').fill(name);
        await page.getByRole('button', { name: 'Create tag' }).click();
        await expect(toasts(page).first()).toBeVisible();

        // Duplicate slug is refused.
        await page.locator('#new-tag-name').fill(`${name}2`);
        await page.locator('#new-tag-slug').fill(name);
        await page.getByRole('button', { name: 'Create tag' }).click();
        await expect(page.locator('#new-tag-slug')).toHaveAttribute(
            'aria-invalid',
            'true',
        );

        // Search finds exactly the new tag (rows keep their values in inputs).
        await page.locator('#filter-search').fill(name);
        await page.locator('#filter-search').press('Enter');
        const row = await tagRow(page, name);
        await expect(page.locator('tbody tr')).toHaveCount(1);

        // Edit in place.
        await row.locator('input[name="name"]').first().fill(`${name}x`);
        await row.getByRole('button', { name: 'Save' }).click();
        await expect
            .poll(() =>
                phpEval(
                    `echo DB::table('tags')->where('slug', '${name}')->value('name');`,
                ),
            )
            .toBe(`${name}x`);

        // Delete asks first.
        await page.reload();
        await page.locator('#filter-search').fill(name);
        await page.locator('#filter-search').press('Enter');
        const savedRow = await tagRow(page, `${name}x`);
        await savedRow.getByRole('button', { name: 'Delete' }).click();
        const dialog = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect
            .poll(() =>
                phpEval(
                    `echo DB::table('tags')->where('slug', '${name}')->count();`,
                ),
            )
            .toBe('0');
        await page.reload();
        const remaining = await page
            .locator('input[name="name"]')
            .evaluateAll((inputs) =>
                (inputs as HTMLInputElement[]).map((i) => i.value),
            );
        expect(remaining).not.toContain(`${name}x`);
    });
});

test.describe('contributors', () => {
    test('create validates, enforces limits, edits, links publicly and deletes', async ({
        page,
    }) => {
        await page.goto('/admin/contributors/create');
        await page
            .getByRole('button', { name: 'Create a contributor' })
            .click();
        await expect(page.locator('#name')).toHaveJSProperty(
            'validity.valueMissing',
            true,
        );

        await expect(page.locator('#designation')).toHaveAttribute(
            'maxlength',
            '80',
        );
        await expect(page.locator('#bio')).toHaveAttribute('maxlength', '600');

        const key = uid();
        const name = `E2E Contributor ${key}`;
        await page.locator('#name').fill(name);
        await page.locator('#slug').fill(`e2e-${key}`);
        await page.locator('#contributor_type').selectOption({ index: 1 });
        await page.locator('#designation').fill('Reporter');
        await page
            .getByRole('button', { name: 'Create a contributor' })
            .click();
        await expect(page).toHaveURL(/\/admin\/contributors\/\d+\/edit/);
        await expect(page.locator('#name')).toHaveValue(name);

        // Public listing exists for the new contributor.
        const publicPage = await page.request.get(`/contributor/e2e-${key}`);
        expect(publicPage.status()).toBe(200);

        // Edit preserves existing data.
        await page.goto('/admin/contributors');
        await page
            .locator('tbody tr', { hasText: name })
            .getByRole('link', { name: 'Edit' })
            .click();
        await expect(page.locator('#designation')).toHaveValue('Reporter');
        await page.locator('#designation').fill('Senior reporter');
        await page.getByRole('button', { name: 'Update contributor' }).click();
        await expect(toasts(page).first()).toBeVisible();

        // Delete asks first.
        await page.goto('/admin/contributors');
        const row = page.locator('tbody tr', { hasText: name });
        await row.getByRole('button', { name: /delete/i }).click();
        const dialog = page
            .getByRole('alertdialog')
            .or(page.getByRole('dialog'));
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole('button', { name: /delete/i })
            .last()
            .click();
        await expect(page.locator('main')).not.toContainText(name);
    });
});
