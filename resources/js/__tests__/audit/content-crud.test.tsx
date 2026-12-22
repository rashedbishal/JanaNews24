import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
    }),
}));

vi.mock('@/components/admin/form-field', () => ({
    SelectField: ({
        id,
        label,
        error,
    }: {
        id: string;
        label: ReactNode;
        error?: string;
    }) => (
        <label htmlFor={id}>
            {label}
            {error ? <span>{error}</span> : null}
        </label>
    ),
    SwitchField: ({ id, label }: { id: string; label: ReactNode }) => (
        <label htmlFor={id}>{label}</label>
    ),
    TextField: ({
        id,
        label,
        error,
    }: {
        id: string;
        label: ReactNode;
        error?: string;
    }) => (
        <label htmlFor={id}>
            {label}
            {error ? <span>{error}</span> : null}
        </label>
    ),
}));

vi.mock('@/components/admin/status-badge', () => ({
    StatusBadge: () => <span>Status</span>,
}));

import { PublicationSection } from '@/components/admin/article-sections/publication-section';
import type { DraftData } from '@/components/admin/article-sections/types';

describe('content CRUD frontend audit regressions', () => {
    it('renders published and scheduled publication fields distinctly', () => {
        const draft: DraftData = {
            title: 'Audit',
            slug: 'audit',
            subtitle: '',
            summary: '',
            body: { type: 'doc', content: [] },
            primary_category_id: '1',
            secondary_category_ids: [],
            tag_ids: [],
            authors: [],
            featured_media_id: null,
            featured_image_caption: '',
            featured_image_credit: '',
            attached_media: [],
            locations: [],
            meta_title: '',
            meta_description: '',
            canonical_url: '',
            is_sponsored: false,
            sponsor_name: '',
            allow_comments: true,
            priority: 0,
            status: 'scheduled',
            published_at: '2026-12-21T10:00',
            go_live_at: '2026-12-22T10:00',
        };

        const scheduledMarkup = renderToStaticMarkup(
            <PublicationSection
                draft={draft}
                update={() => undefined}
                errorFor={() => undefined}
                status="scheduled"
                isEditing={false}
            >
                <button type="button">Save</button>
            </PublicationSection>,
        );

        expect(scheduledMarkup).toContain('go_live_at');
        expect(scheduledMarkup).toContain('published_at');
    });

    it('renders article sort controls in the article index source', () => {
        const source = readFileSync(
            'resources/js/pages/admin/articles/index.tsx',
            'utf8',
        );

        expect(source).toContain("sortKey: 'title'");
        expect(source).toContain("sortKey: 'published_at'");
        expect(source).toContain("sortKey: 'go_live_at'");
        expect(source).toContain("sortKey: 'updated_at'");
        expect(source).toContain("sortKey: 'created_at'");
        expect(source).toContain('sort={{');
    });
});
