import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
    src: string;
    variants?: Record<string, string>;
};

export function MediaImage({
    src,
    variants = {},
    sizes,
    className,
    ...props
}: Props) {
    const sources = Object.entries(variants)
        .filter(([width]) => /^\d+$/.test(width))
        .sort(([first], [second]) => Number(first) - Number(second));
    const webpSrcSet = sources
        .map(([width, url]) => `${url} ${width}w`)
        .join(', ');
    const jpegFallback = variants['1024_jpeg'];

    return (
        <picture>
            {webpSrcSet && (
                <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
            )}
            <img
                src={jpegFallback ?? src}
                srcSet={jpegFallback ? `${jpegFallback} 1024w` : undefined}
                sizes={sizes}
                loading="lazy"
                className={className}
                {...props}
            />
        </picture>
    );
}
