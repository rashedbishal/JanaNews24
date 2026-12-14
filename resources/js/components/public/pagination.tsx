import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';

type Props = {
    links: { url: string | null; label: string; active: boolean }[];
    /** Names the navigation landmark. */
    label: string;
    /** Show unavailable Previous and Next as dimmed text instead of hiding them. */
    showUnavailable?: boolean;
    className?: string;
};

export function paginationLabel(label: string): string {
    if (label.includes('Previous')) {
        return 'আগের';
    }

    if (label.includes('Next')) {
        return 'পরের';
    }

    return label.replaceAll('&laquo;', '').replaceAll('&raquo;', '').trim();
}

export function PublicPagination({
    links,
    label,
    showUnavailable = false,
    className,
}: Props) {
    return (
        <nav
            aria-label={label}
            className={cn('flex flex-wrap justify-center gap-2', className)}
        >
            {links.map((link, index) =>
                link.url ? (
                    <Link
                        key={`${link.label}-${index}`}
                        href={link.url}
                        aria-current={link.active ? 'page' : undefined}
                        className={`rounded border px-3 py-2 text-sm ${
                            link.active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'hover:bg-muted'
                        }`}
                    >
                        {paginationLabel(link.label)}
                    </Link>
                ) : showUnavailable ? (
                    <span
                        key={`${link.label}-${index}`}
                        aria-disabled="true"
                        className="rounded border px-3 py-2 text-sm opacity-50"
                    >
                        {paginationLabel(link.label)}
                    </span>
                ) : null,
            )}
        </nav>
    );
}
