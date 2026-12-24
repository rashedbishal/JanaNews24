import type { ReactNode } from 'react';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ArrowUpDown, LoaderCircle } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import { Pagination } from '@/components/admin/pagination';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';

export type DataTableColumn<Row> = {
    id: string;
    header: ReactNode;
    cell: (row: Row) => ReactNode;
    sortKey?: string;
};

type SortOptions = {
    url: string;
    query?: Record<string, string | number | boolean | null>;
    sort?: string | null;
    direction?: 'asc' | 'desc';
};

type Props<Row> = {
    paginator: Paginated<Row>;
    columns: DataTableColumn<Row>[];
    rowKey: (row: Row) => string | number;
    rowActions?: (row: Row) => ReactNode;
    emptyState?: ReactNode;
    loading?: boolean;
    sort?: SortOptions;
};

export function DataTable<Row>({
    paginator,
    columns,
    rowKey,
    rowActions,
    emptyState,
    loading = false,
    sort,
}: Props<Row>) {
    const columnCount = columns.length + (rowActions ? 1 : 0);
    const { t } = useT();

    function sortBy(key: string): void {
        if (!sort) {
            return;
        }

        const direction =
            sort.sort === key && sort.direction === 'asc' ? 'desc' : 'asc';

        router.get(
            sort.url,
            { ...sort.query, sort: key, direction },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }

    return (
        <div className="admin-data-table space-y-4">
            <div className="space-y-3" data-admin-data-table-cards>
                {sort && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-muted-foreground">
                            {t('table.sortBy')}
                        </span>
                        {columns
                            .filter((column) => column.sortKey)
                            .map((column) => {
                                const sortKey = column.sortKey as string;
                                const activeSort = sort.sort === sortKey;

                                return (
                                    <button
                                        key={column.id}
                                        type="button"
                                        onClick={() => sortBy(sortKey)}
                                        aria-pressed={activeSort}
                                        className="inline-flex min-h-8 items-center gap-1 rounded-md border px-2 aria-pressed:bg-muted aria-pressed:font-medium"
                                    >
                                        {column.header}
                                        {activeSort &&
                                            (sort.direction === 'desc' ? (
                                                <ArrowDown className="size-3.5" />
                                            ) : (
                                                <ArrowUp className="size-3.5" />
                                            ))}
                                    </button>
                                );
                            })}
                    </div>
                )}
                <ul className="admin-inset-list" aria-busy={loading}>
                    {paginator.data.map((row) => {
                        const [first, ...rest] = columns;

                        return (
                            <li
                                key={rowKey(row)}
                                className="space-y-3 rounded-lg border p-4"
                            >
                                <div className="min-w-0 break-words">
                                    {first?.cell(row)}
                                </div>
                                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                                    {rest.map((column) => (
                                        <div
                                            key={column.id}
                                            className="contents"
                                        >
                                            <dt className="text-muted-foreground">
                                                {column.header}
                                            </dt>
                                            <dd className="min-w-0 break-words">
                                                {column.cell(row)}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                                {rowActions && (
                                    <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                                        {rowActions(row)}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                    {paginator.data.length === 0 && (
                        <li className="rounded-lg border p-4">
                            {emptyState ?? (
                                <EmptyState title={t('table.empty')} />
                            )}
                        </li>
                    )}
                </ul>
            </div>
            <div
                className="relative hidden overflow-x-auto rounded-lg border"
                data-admin-data-table-grid
                aria-busy={loading}
            >
                <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-muted-foreground">
                        <tr>
                            {columns.map((column) => {
                                const sortKey = column.sortKey;
                                const activeSort = sort?.sort === sortKey;

                                return (
                                    <th
                                        key={column.id}
                                        scope="col"
                                        aria-sort={
                                            activeSort
                                                ? sort?.direction === 'desc'
                                                    ? 'descending'
                                                    : 'ascending'
                                                : 'none'
                                        }
                                        className="px-4 py-3 font-medium"
                                    >
                                        {sortKey && sort ? (
                                            <button
                                                type="button"
                                                onClick={() => sortBy(sortKey)}
                                                className="inline-flex items-center gap-2 hover:text-foreground"
                                            >
                                                {column.header}
                                                {activeSort ? (
                                                    sort.direction ===
                                                    'desc' ? (
                                                        <ArrowDown className="size-4" />
                                                    ) : (
                                                        <ArrowUp className="size-4" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="size-4" />
                                                )}
                                            </button>
                                        ) : (
                                            column.header
                                        )}
                                    </th>
                                );
                            })}
                            {rowActions && (
                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right"
                                >
                                    {t('table.actions')}
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {paginator.data.map((row) => (
                            <tr key={rowKey(row)}>
                                {columns.map((column) => (
                                    <td
                                        key={column.id}
                                        className="px-4 py-3 align-middle first:min-w-56"
                                    >
                                        {column.cell(row)}
                                    </td>
                                ))}
                                {rowActions && (
                                    <td className="px-4 py-3 text-right">
                                        {rowActions(row)}
                                    </td>
                                )}
                            </tr>
                        ))}
                        {paginator.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan={Math.max(columnCount, 1)}
                                    className="p-4"
                                >
                                    {emptyState ?? (
                                        <EmptyState title={t('table.empty')} />
                                    )}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                        <span
                            role="status"
                            className="inline-flex items-center gap-2 rounded-md bg-background px-3 py-2 text-sm shadow"
                        >
                            <LoaderCircle className="size-4 animate-spin" />
                            {t('table.loading')}
                        </span>
                    </div>
                )}
            </div>
            <Pagination
                links={paginator.links}
                from={paginator.from}
                to={paginator.to}
                total={paginator.total}
            />
        </div>
    );
}
