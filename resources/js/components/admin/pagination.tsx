import { Link } from '@inertiajs/react';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';

type Props = Pick<Paginated<unknown>, 'links' | 'from' | 'to' | 'total'>;

function labelText(label: string, previous: string, next: string): string {
    if (label === '&laquo; Previous') {
        return previous;
    }

    if (label === 'Next &raquo;') {
        return next;
    }

    return label;
}

export function Pagination({ links, from, to, total }: Props) {
    const { t } = useT();

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
                {from ?? 0}–{to ?? 0} / {total}
            </p>
            <nav
                className="admin-pagination flex flex-wrap gap-1"
                aria-label={t('common.pagination')}
            >
                {links.map((link, index) =>
                    link.url ? (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url}
                            preserveScroll
                            preserveState
                            aria-current={link.active ? 'page' : undefined}
                            className={`rounded border px-3 py-1.5 ${
                                link.active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                            }`}
                        >
                            {labelText(
                                link.label,
                                t('common.previous'),
                                t('common.next'),
                            )}
                        </Link>
                    ) : (
                        <span
                            key={`${link.label}-${index}`}
                            aria-disabled="true"
                            className="rounded border px-3 py-1.5 text-muted-foreground"
                        >
                            {labelText(
                                link.label,
                                t('common.previous'),
                                t('common.next'),
                            )}
                        </span>
                    ),
                )}
            </nav>
        </div>
    );
}
