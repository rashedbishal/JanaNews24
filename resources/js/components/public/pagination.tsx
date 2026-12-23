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

type PaginationLink = Props['links'][number];

function visiblePageLinks(links: PaginationLink[]): (PaginationLink | null)[] {
    const pageLinks = links.filter((link) => /^\d+$/.test(link.label));

    if (pageLinks.length <= 5) {
        return pageLinks;
    }

    const currentIndex = pageLinks.findIndex((link) => link.active);
    const currentPage = currentIndex >= 0 ? currentIndex + 1 : 1;
    const lastPage = pageLinks.length;
    const visible = new Set<number>([1, lastPage]);

    if (currentPage <= 2) {
        visible.add(2);
        visible.add(3);
    } else if (currentPage >= lastPage - 1) {
        visible.add(lastPage - 2);
        visible.add(lastPage - 1);
    } else {
        visible.add(currentPage - 1);
        visible.add(currentPage);
        visible.add(currentPage + 1);
    }

    const result: (PaginationLink | null)[] = [];
    let previousPage = 0;

    [...visible]
        .sort((a, b) => a - b)
        .forEach((page) => {
            if (page - previousPage > 1) {
                result.push(null);
            }

            result.push(pageLinks[page - 1]);
            previousPage = page;
        });

    return result;
}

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
    const previous = links.find((link) => link.label.includes('Previous'));
    const next = links.find((link) => link.label.includes('Next'));
    const pages = visiblePageLinks(links);

    const renderLink = (link: PaginationLink, index: number) =>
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
        ) : null;

    return (
        <nav
            aria-label={label}
            className={cn('flex flex-wrap justify-center gap-2', className)}
        >
            {previous && renderLink(previous, 0)}
            {pages.map((link, index) =>
                link ? (
                    renderLink(link, index + 1)
                ) : (
                    <span
                        key={`ellipsis-${index}`}
                        aria-hidden="true"
                        className="px-1 py-2 text-sm"
                    >
                        …
                    </span>
                ),
            )}
            {next && renderLink(next, pages.length + 1)}
        </nav>
    );
}
