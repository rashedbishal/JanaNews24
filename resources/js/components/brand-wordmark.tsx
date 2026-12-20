// Set on the element, not in the stylesheet: the dev server serves CSS from
// Vite's own address, where files in `public/` do not exist.
const MASK = 'url(/brand/wordmark.webp)';

/**
 * The newspaper's wordmark. The file is one flat colour, so it is used as a
 * mask and painted here: brand green on light backgrounds, white on dark ones.
 * To change the logo, replace `public/brand/wordmark.webp` and keep the ratio
 * below in step with the new picture.
 */
export default function BrandWordmark({
    name,
    className = '',
}: {
    name: string;
    className?: string;
}) {
    return (
        <span
            role="img"
            aria-label={name}
            style={{ maskImage: MASK }}
            className={`block aspect-[238/55] shrink-0 bg-[#0c8f45] mask-contain mask-left mask-no-repeat [print-color-adjust:exact] dark:bg-white forced-colors:bg-[CanvasText] ${className}`}
        />
    );
}
