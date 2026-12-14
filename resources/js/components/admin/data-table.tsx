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
        <div className="space-y-4">
            <div
                className="relative overflow-x-auto rounded-lg border"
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
