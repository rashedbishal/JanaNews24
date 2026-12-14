export const MAIN_CONTENT_ID = 'main-content';

/** First tab stop on a page: jumps past the header and navigation. */
export function SkipLink({ label }: { label: string }) {
    return (
        <a
            href={`#${MAIN_CONTENT_ID}`}
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-lg"
        >
            {label}
        </a>
    );
}
