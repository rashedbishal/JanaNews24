import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MediaImage } from '@/components/admin/media-image';

describe('MediaImage', () => {
    it('builds a srcset from variant URLs', () => {
        const markup = renderToStaticMarkup(
            <MediaImage
                src="/storage/original.jpg"
                variants={{
                    '320': '/storage/image-320.webp',
                    '1600': 'https://cdn.example.test/image-1600.webp',
                }}
            />,
        );

        expect(markup).toContain(
            'srcSet="/storage/image-320.webp 320w, https://cdn.example.test/image-1600.webp 1600w"',
        );
    });

    it.each([
        ['missing variants', undefined],
        ['empty variants', {}],
        ['bare storage paths', { '1600': 'media/2026/12/image-1600.webp' }],
    ])('falls back to the original image with %s', (_description, variants) => {
        const markup = renderToStaticMarkup(
            <MediaImage src="/storage/original.jpg" variants={variants} />,
        );

        expect(markup).toContain('src="/storage/original.jpg"');
        expect(markup).not.toContain('<source');
        expect(markup).not.toContain('srcSet=');
    });

    it('ignores legacy JPEG variant keys', () => {
        const markup = renderToStaticMarkup(
            <MediaImage
                src="/storage/original.jpg"
                variants={{
                    '1024_jpeg': '/storage/image-1024.jpg',
                }}
            />,
        );

        expect(markup).toContain('src="/storage/original.jpg"');
        expect(markup).not.toContain('image-1024.jpg');
        expect(markup).not.toContain('<source');
    });
});
