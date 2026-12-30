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
                sidebar_1: [
                    {
                        id: 10,
                        title: 'Banner with phone picture',
                        type: 'image_banner',
                        width: 970,
                        height: 250,
                        image_url: '/media/wide.webp',
                        mobile_image_url: '/media/phone.webp',
                        mobile_width: 640,
                        mobile_height: 200,
                        target_url: 'https://example.com/',
                        html_code: null,
                        network: null,
                    },
                ],
                sidebar_2: [
                    {
                        id: 11,
                        title: 'Banner without phone picture',
                        type: 'image_banner',
                        width: 970,
                        height: 250,
                        image_url: '/media/wide.webp',
                        target_url: 'https://example.com/',
                        html_code: null,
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

    it('swaps to the phone picture on narrow screens when one is set', () => {
        const markup = renderToStaticMarkup(
            <AdSlot placementKey="sidebar_1" />,
        );

        expect(markup).toContain('<picture>');
        expect(markup).toContain('media="(max-width: 639px)"');
        expect(markup).toContain('srcSet="/media/phone.webp"');
        expect(markup).toContain('src="/media/wide.webp"');
    });

    it('never lets a picture grow taller than its slot, so a wrong shape cannot push the page down', () => {
        const markup = renderToStaticMarkup(
            <AdSlot placementKey="sidebar_2" />,
        );

        // sidebar_2 is 970x250: that is the tallest the picture may become.
        expect(markup).toContain('max-height:250px');

        // With a taller phone picture, the phone picture sets the limit.
        expect(
            renderToStaticMarkup(<AdSlot placementKey="sidebar_1" />),
        ).toContain('max-height:250px');
    });

    it('keeps one picture for every screen when no phone picture is set', () => {
        const markup = renderToStaticMarkup(
            <AdSlot placementKey="sidebar_2" />,
        );

        expect(markup).not.toContain('<source');
        expect(markup).toContain('src="/media/wide.webp"');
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
