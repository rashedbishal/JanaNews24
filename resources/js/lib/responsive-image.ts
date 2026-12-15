type ResponsiveImageSource = {
    url: string | null;
    srcset?: string | null;
    width?: number | null;
    height?: number | null;
};

/**
 * The attributes that let the browser pick the smallest suitable file and
 * reserve the picture's space before it loads. `sizes` says how wide the
 * picture is drawn at each screen width.
 */
export function responsiveImageProps(
    image: ResponsiveImageSource,
    sizes: string,
) {
    return {
        src: image.url ?? undefined,
        srcSet: image.srcset ?? undefined,
        sizes: image.srcset ? sizes : undefined,
        width: image.width ?? undefined,
        height: image.height ?? undefined,
    };
}
