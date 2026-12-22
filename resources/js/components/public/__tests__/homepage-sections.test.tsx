import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { HomepageSection, PublicArticleCard } from '@/types/public';

vi.mock('@inertiajs/react', () => ({
    Link: ({
        href,
        children,
        className,
    }: {
        href: string;
        children: ReactNode;
        className?: string;
    }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
    usePage: () => ({
        props: {
            publicSite: { server_time: '2026-12-22T00:00:00Z' },
        },
    }),
}));

vi.mock('@/components/public/ad-slot', () => ({
    AdSlot: () => null,
}));

vi.mock('@/components/public/news-timeline', () => ({
    NewsTimeline: () => null,
}));

vi.mock('@/hooks/use-public-format', () => ({
    usePublicFormat: () => ({
        digits: (value: number) => String(value),
    }),
}));

vi.mock('@/routes/public/articles', () => ({
    show: ({ id, slug }: { id: number; slug: string }) => `/news/${id}/${slug}`,
}));

vi.mock('@/routes/public/categories', () => ({
    show: ({ slug }: { slug: string }) => `/category/${slug}`,
}));

import { HomepageSections } from '@/components/public/homepage-sections';

const card = (id: number, title: string): PublicArticleCard => ({
    id,
    title,
    slug: `article-${id}`,
    summary: null,
    published_at: null,
    is_sponsored: false,
    category: null,
    author: null,
    featured_image: null,
});

const section = (
    id: number,
    layout_type: string,
    source_type: HomepageSection['source_type'] = 'manual',
): HomepageSection => ({
    id,
    name: `Section ${id}`,
    slug: `section-${id}`,
    layout_type,
    source_type,
    featured_article_id: null,
    source_category:
        source_type === 'category'
            ? { name: `Category ${id}`, slug: `category-${id}` }
            : null,
    items: [card(id, `Story ${id}`)],
});

describe('HomepageSections SSR rendering', () => {
    it('renders every supported layout and tolerates missing images and long Bangla headlines', () => {
        const longBanglaTitle = 'দীর্ঘ শিরোনাম '.repeat(30);
        const layouts: HomepageSection[] = [
            section(1, 'lead'),
            section(2, 'grid'),
            section(3, 'grid-4'),
            section(4, 'list'),
            section(5, 'category-block'),
            section(6, 'ticker-list'),
        ];
        layouts[1] = section(2, 'grid', 'category');
        layouts[2].items = [
            {
                ...card(3, longBanglaTitle),
                featured_image: null,
            },
        ];
        layouts[4].items[0].featured_image = {
            url: '/media/missing/homepage.webp',
            alt: 'Missing image',
        };

        const markup = renderToStaticMarkup(
            <HomepageSections sections={layouts} />,
        );

        expect(markup).toContain('Story 1');
        expect(markup).toContain('Story 6');
        expect(markup).toContain(longBanglaTitle);
        expect(markup).toContain('src="/media/missing/homepage.webp"');
    });

    it('renders empty homepage and empty sections without broken markup', () => {
        const emptySection = section(1, 'list');
        emptySection.items = [];

        const noSections = renderToStaticMarkup(
            <HomepageSections sections={[]} />,
        );
        const noItems = renderToStaticMarkup(
            <HomepageSections sections={[emptySection]} />,
        );

        expect(noSections).toContain('কোনো প্রকাশিত সংবাদ নেই');
        expect(noItems).toContain('কোনো প্রকাশিত সংবাদ নেই');
    });
});
