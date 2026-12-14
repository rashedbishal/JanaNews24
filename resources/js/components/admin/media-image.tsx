import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
    src: string;
    variants?: Record<string, string>;
};

/** A bare storage path would resolve against the current page and break. */
function isUrl(value: string): boolean {
    return /^(https?:\/\/|\/|data:|blob:)/.test(value);
}

export function MediaImage({
    src,
    variants = {},
    sizes,
    className,
    ...props
}: Props) {
    const sources = Object.entries(variants)
        .filter(([width, url]) => /^\d+$/.test(width) && isUrl(url))
        .sort(([first], [second]) => Number(first) - Number(second));
    const webpSrcSet = sources
        .map(([width, url]) => `${url} ${width}w`)
        .join(', ');
    const jpeg = variants['1024_jpeg'];
    const jpegFallback = jpeg && isUrl(jpeg) ? jpeg : undefined;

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
