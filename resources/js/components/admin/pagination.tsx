import { Link } from '@inertiajs/react';
import type { Paginated } from '@/types';

type Props = Pick<Paginated<unknown>, 'links' | 'from' | 'to' | 'total'>;

function labelText(label: string): string {
    if (label === '&laquo; Previous') {
        return 'আগের';
    }

    if (label === 'Next &raquo;') {
        return 'পরের';
    }

    return label;
}

export function Pagination({ links, from, to, total }: Props) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
                {from ?? 0}–{to ?? 0} / {total}
            </p>
            <nav className="flex gap-1" aria-label="পৃষ্ঠা নির্বাচন">
                {links.map((link, index) =>
                    link.url ? (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url}
                            preserveScroll
                            aria-current={link.active ? 'page' : undefined}
                            className={`rounded border px-3 py-1.5 ${
                                link.active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                            }`}
                        >
                            {labelText(link.label)}
                        </Link>
                    ) : (
                        <span
                            key={`${link.label}-${index}`}
                            aria-disabled="true"
                            className="rounded border px-3 py-1.5 text-muted-foreground"
                        >
                            {labelText(link.label)}
                        </span>
                    ),
                )}
            </nav>
        </div>
    );
}
