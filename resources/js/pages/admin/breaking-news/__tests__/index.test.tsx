import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    router: { delete: vi.fn() },
    useForm: () => ({
        data: {
            article_id: null,
            headline_override: '',
            starts_at: null,
            ends_at: null,
            is_active: true,
        },
        errors: {
            article_id: 'Article unavailable.',
            headline_override: 'Headline is too long.',
        },
        processing: false,
        setData: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        reset: vi.fn(),
    }),
}));

vi.mock('@/components/admin/unsaved-changes', () => ({
    useTrackUnsavedChanges: vi.fn(),
}));

vi.mock('@/components/admin/published-article-search', () => ({
    PublishedArticleSearch: () => <div>Article picker</div>,
}));

vi.mock('@/hooks/use-admin-permissions', () => ({
    useAdminPermissions: () => ({
        hasPermission: () => true,
    }),
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
        formatDateTime: (value: string) => value,
        formatNumber: (value: number) => String(value),
    }),
}));

vi.mock('@/routes/admin/breaking-news', () => ({
    store: { url: () => '/admin/breaking-news' },
    update: { url: () => '/admin/breaking-news/1' },
    destroy: { url: () => '/admin/breaking-news/1' },
    reorder: { url: () => '/admin/breaking-news/reorder' },
}));

vi.mock('@/routes/public', () => ({
    breaking: () => ({ url: '/breaking' }),
}));

import BreakingNewsIndex from '@/pages/admin/breaking-news';

describe('BreakingNewsIndex validation display', () => {
    it('renders article and headline validation errors without crashing', () => {
        const markup = renderToStaticMarkup(<BreakingNewsIndex items={[]} />);

        expect(markup).toContain('Article unavailable.');
        expect(markup).toContain('Headline is too long.');
        expect(markup).toContain('aria-invalid="true"');
    });

    it('shows the override headline and the existing schedule state labels', () => {
        const markup = renderToStaticMarkup(
            <BreakingNewsIndex
                items={[
                    {
                        id: 1,
                        article_id: 11,
                        article_title: 'Original title',
                        article_slug: 'original-title',
                        article_status: 'published',
                        headline_override: 'Override title',
                        display_order: 1,
                        starts_at: null,
                        ends_at: null,
                        is_active: true,
                    },
                    {
                        id: 2,
                        article_id: 12,
                        article_title: 'Scheduled article',
                        article_slug: 'scheduled-article',
                        article_status: 'published',
                        headline_override: null,
                        display_order: 2,
                        starts_at: new Date(Date.now() + 60_000).toISOString(),
                        ends_at: null,
                        is_active: true,
                    },
                    {
                        id: 3,
                        article_id: 13,
                        article_title: 'Ended article',
                        article_slug: 'ended-article',
                        article_status: 'published',
                        headline_override: null,
                        display_order: 3,
                        starts_at: null,
                        ends_at: new Date(Date.now() - 60_000).toISOString(),
                        is_active: true,
                    },
                    {
                        id: 4,
                        article_id: 14,
                        article_title: 'Inactive article',
                        article_slug: 'inactive-article',
                        article_status: 'published',
                        headline_override: null,
                        display_order: 4,
                        starts_at: null,
                        ends_at: null,
                        is_active: false,
                    },
                ]}
            />,
        );

        expect(markup).toContain('Override title');
        expect(markup).toContain('Original title');
        expect(markup).toContain('noticeStrips.status.live');
        expect(markup).toContain('noticeStrips.status.scheduled');
        expect(markup).toContain('noticeStrips.status.expired');
        expect(markup).toContain('noticeStrips.status.inactive');
    });
});
