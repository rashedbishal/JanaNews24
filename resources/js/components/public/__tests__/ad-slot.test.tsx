import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({
        props: {
            adPlacements: {
                mobile_sticky_bottom: [
                    {
                        id: 9,
                        title: 'Sticky advertisement',
                        type: 'html_code',
                        width: 360,
                        height: 100,
                        image_url: null,
                        target_url: null,
                        html_code: '<b>Sticky</b>',
                        network: null,
                    },
                ],
                home_top: [
                    {
                        id: 8,
                        title: 'HTML advertisement',
                        type: 'html_code',
                        width: 1200,
                        height: 120,
                        image_url: null,
                        target_url: null,
                        html_code: '<script>unsafe()</script><b>Campaign</b>',
                        network: null,
                    },
                ],
            },
        },
    }),
}));

import { AdSlot } from '@/components/public/ad-slot';

describe('AdSlot', () => {
    it('labels HTML ads, reserves configured space, and isolates creative markup', () => {
        const markup = renderToStaticMarkup(<AdSlot placementKey="home_top" />);

        expect(markup).toContain('বিজ্ঞাপন');
        expect(markup).toContain('min-height:144px');
        expect(markup).toContain('sandbox=""');
        expect(markup).toContain('width="1200"');
        expect(markup).toContain('height="120"');
        expect(markup).not.toContain('allow-scripts');
    });

    it('offers a close button on the mobile sticky slot only', () => {
        const close = 'বিজ্ঞাপন বন্ধ করুন';
        const render = (placementKey: string) =>
            renderToStaticMarkup(
                <AdSlot placementKey={placementKey} onClose={() => {}} />,
            );

        expect(render('mobile_sticky_bottom')).toContain(close);
        expect(render('home_top')).not.toContain(close);
    });

    it('renders no slot when there are no active placements', () => {
        expect(
            renderToStaticMarkup(<AdSlot placementKey="article_bottom" />),
        ).toBe('');
    });
});
