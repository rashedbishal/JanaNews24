import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps, ReactNode } from 'react';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children }: { href: string; children: ReactNode }) => (
        <a href={href}>{children}</a>
    ),
    router: {
        delete: vi.fn(),
        get: vi.fn(),
        post: vi.fn(),
    },
}));

vi.mock('@/components/admin/confirm-dialog', () => ({
    ConfirmDialog: ({ trigger }: { trigger: ReactNode }) => trigger,
}));

vi.mock('@/components/admin/empty-state', () => ({
    EmptyState: () => null,
}));

vi.mock('@/components/admin/filter-bar', () => ({
    FilterBar: () => null,
}));

vi.mock('@/components/admin/page-header', () => ({
    PageHeader: () => null,
}));

vi.mock('@/components/admin/pagination', () => ({
    Pagination: () => null,
}));

vi.mock('@/components/admin/status-badge', () => ({
    StatusBadge: () => null,
}));

vi.mock('@/hooks/use-admin-permissions', () => ({
    useAdminPermissions: () => ({
        hasPermission: (permission: string) => permission === 'articles.delete',
    }),
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
        formatDateTime: (value: string) => value,
    }),
}));

vi.mock('@/routes/admin/articles', () => ({
    create: () => ({ url: '/admin/articles/create' }),
    destroy: {
        url: ({ article }: { article: number }) => `/admin/articles/${article}`,
    },
    index: () => ({ url: '/admin/articles' }),
    restoreDeleted: {
        url: ({ article }: { article: number }) =>
            `/admin/articles/${article}/restore-deleted`,
    },
}));

import ArticlesIndex from '@/pages/admin/articles';

type Props = ComponentProps<typeof ArticlesIndex>;

const row = (
    id: number,
    status: Props['articles']['data'][number]['status'],
) => ({
    id,
    title: `Article ${id}`,
    slug: `article-${id}`,
    status,
    author_name: 'Reporter',
    byline: 'Reporter',
    category_name: 'News',
    published_at: null,
    go_live_at: null,
    content_updated_at: null,
    created_at: null,
    updated_at: null,
    deleted_at: null,
    edit_url: null,
    show_url: null,
});

function renderPage(
    view: 'active' | 'deleted',
    canDelete: boolean,
    data: Props['articles']['data'],
) {
    return renderToStaticMarkup(
        <ArticlesIndex
            articles={{
                data,
                current_page: 1,
                last_page: 1,
                per_page: 20,
                total: data.length,
                from: data.length > 0 ? 1 : null,
                to: data.length > 0 ? data.length : null,
                links: [],
            }}
            filters={{
                view,
                sort: 'title',
                direction: 'asc',
                scope: 'all',
            }}
            canSeeAll
            canDelete={canDelete}
            statusOptions={[]}
            categoryOptions={[]}
            authorOptions={[]}
        />,
    );
}

describe('ArticlesIndex deletion and sorting controls', () => {
    it('shows delete only for archived rows and exposes accessible sortable headers', () => {
        const markup = renderPage('active', true, [
            row(1, 'archived'),
            row(2, 'published'),
        ]);

        expect(markup.match(/>articles\.delete<\/button>/g)).toHaveLength(2);
        expect(markup).toContain('aria-sort="ascending"');
        expect(markup).toContain('type="button"');
    });

    it('shows restore in the deleted tab and hides deletion controls without permission', () => {
        const deletedMarkup = renderPage('deleted', true, [row(3, 'archived')]);
        const unauthorizedMarkup = renderPage('active', false, [
            row(4, 'archived'),
        ]);

        expect(deletedMarkup).toContain('articles.restore');
        expect(deletedMarkup).not.toContain('>articles.delete</button>');
        expect(unauthorizedMarkup).not.toContain('>articles.delete</button>');
        expect(unauthorizedMarkup).not.toContain('articles.deletedTab');
    });
});
