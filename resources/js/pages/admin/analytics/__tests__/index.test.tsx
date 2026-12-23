import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
        formatNumber: (value: number) => String(value),
        formatDate: (value: string) => value,
    }),
}));

import AnalyticsIndex from '@/pages/admin/analytics';

describe('AnalyticsIndex empty data', () => {
    it('shows the existing no-views state without a fabricated peak', () => {
        const markup = renderToStaticMarkup(
            <AnalyticsIndex
                top_articles={{ '24h': [], '7d': [], '30d': [] }}
                views_by_day={[]}
                by_category={[]}
                by_device={[]}
                by_referrer={[]}
                by_author={[]}
            />,
        );

        expect(markup).toContain('analytics.message_47b172be3e');
        expect(markup).not.toContain('data-admin-analytics-chart=""');
        expect(markup).not.toContain('analytics.message_60df922155');
    });
});
