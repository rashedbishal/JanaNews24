import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SeoMetadata } from '@/types/public';

vi.mock('@inertiajs/react', () => ({
    Head: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

import { SeoHead } from '@/components/public/seo-head';

describe('public SEO head', () => {
    it('omits empty descriptions and logo metadata instead of rendering null text', () => {
        const seo: SeoMetadata = {
            title: 'প্রচ্ছদ',
            site_name: 'JanaNews24',
            description: '',
            canonical: 'https://jananews24.test/',
            type: 'website',
            image: null,
            json_ld: { '@context': 'https://schema.org' },
        };
        const markup = renderToStaticMarkup(<SeoHead seo={seo} />);

        expect(markup).not.toContain('name="description"');
        expect(markup).not.toContain('property="og:description"');
        expect(markup).not.toContain('property="og:image"');
        expect(markup).not.toContain('name="twitter:description"');
        expect(markup).not.toContain('name="twitter:image"');
        expect(markup).not.toContain('null');
        expect(markup).toContain('name="twitter:card" content="summary"');
    });
});
