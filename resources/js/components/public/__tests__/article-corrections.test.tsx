import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({
        props: {
            publicSite: {
                numerals: 'bn',
                day_periods: [],
            },
        },
    }),
}));

import { ArticleCorrections } from '@/components/public/article-corrections';

describe('ArticleCorrections', () => {
    it('formats the visible correction date in Bangla while keeping its machine timestamp ISO', () => {
        const markup = renderToStaticMarkup(
            <ArticleCorrections
                corrections={[
                    {
                        id: 1,
                        correction_note: 'তথ্য সংশোধন করা হয়েছে।',
                        previous_text: null,
                        corrected_text: null,
                        created_at: '2026-12-10T08:30:00Z',
                    },
                ]}
            />,
        );

        expect(markup).toContain('১০ ডিসেম্বর ২০২৬');
        expect(markup).toContain('dateTime="2026-12-10T08:30:00Z"');
    });
});
