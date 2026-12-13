import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NoticeStrip } from '@/components/public/notice-strip';
import type { NoticeStripItem } from '@/types/public';

const item: NoticeStripItem = {
    id: 1,
    content: {
        type: 'doc',
        content: [
            {
                type: 'paragraph',
                content: [
                    {
                        type: 'text',
                        text: 'Public announcement',
                        marks: [{ type: 'bold' }],
                    },
                ],
            },
        ],
    },
    text: 'Public announcement',
    speed: 'normal',
    pixels_per_second: 40,
};

describe('public notice strip', () => {
    it('renders the announcement text in server-rendered HTML without duplicate announcements', () => {
        const html = renderToStaticMarkup(<NoticeStrip items={[item]} />);

        expect(html).toContain('role="region"');
        expect(html).toContain('aria-live="off"');
        expect(html).toContain('<strong>Public announcement</strong>');
        expect(html).toContain('aria-hidden="true"');
    });

    it('does not render a strip without live notices', () => {
        expect(renderToStaticMarkup(<NoticeStrip items={[]} />)).toBe('');
    });
});
