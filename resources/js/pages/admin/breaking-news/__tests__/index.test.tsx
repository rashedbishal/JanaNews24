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
});
