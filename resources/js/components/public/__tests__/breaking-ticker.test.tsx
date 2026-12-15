import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Link: ({
        href,
        children,
        ...rest
    }: {
        href: string;
        children: React.ReactNode;
    }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

import { BreakingTicker } from '@/components/public/breaking-ticker';

const items = [
    { id: 1, headline: 'First headline', href: '/news/1/first' },
    { id: 2, headline: 'Second headline', href: '/news/2/second' },
];

describe('BreakingTicker', () => {
    it('renders nothing when there is no breaking news', () => {
        expect(renderToStaticMarkup(<BreakingTicker items={[]} />)).toBe('');
    });

    it('is a full-width red bar with white text and no pause button', () => {
        const markup = renderToStaticMarkup(<BreakingTicker items={items} />);

        expect(markup).toContain('bg-flag');
        expect(markup).toContain('text-white');
        expect(markup).not.toContain('max-w-7xl');
        expect(markup).not.toContain('<button');
        expect(markup).toContain('First headline');
    });
});
