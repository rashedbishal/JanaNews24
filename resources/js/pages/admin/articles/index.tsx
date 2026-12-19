import { Head, Link } from '@inertiajs/react';
import { Plus, Newspaper } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { create, index } from '@/routes/admin/articles';
import type { ArticleStatus, Paginated } from '@/types';
import { useT } from '@/i18n';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';

type ArticleRow = {
    id: number;
    title: string;
    slug: string | null;
    status: ArticleStatus;
    author_name: string | null;
    byline: string;
    category_name: string | null;
    published_at: string | null;
    go_live_at: string | null;
    content_updated_at: string | null;
    edit_url: string;
    show_url: string;
};

type DirectArticleStatus = Extract<
    ArticleStatus,
    'scheduled' | 'published' | 'archived'
>;

type Props = {
    articles: Paginated<ArticleRow>;
    filters: Record<string, string>;
    canSeeAll: boolean;
    statusOptions: { value: DirectArticleStatus; label: string }[];
    categoryOptions: { id: number; name: string }[];
    authorOptions: { id: number; name: string }[];
};

export default function ArticlesIndex({
    articles,
    filters,
    canSeeAll,
    statusOptions,
    categoryOptions,
    authorOptions,
}: Props) {
    const { t, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();
    const statusLabels: Record<DirectArticleStatus, string> = {
        scheduled: t('status.article.scheduled'),
        published: t('status.article.published'),
        archived: t('status.article.archived'),
    };
    const filterDefinitions: FilterDefinition[] = [
        {
            key: 'scope',
            label: t('articles.message_98f742c382'),
            type: 'select',
            options: [
                { value: 'mine', label: t('articles.message_5ed5816e47') },
                ...(canSeeAll
                    ? [
                          {
                              value: 'all',
                              label: t('articles.message_7dca8035a3'),
                          },
                      ]
                    : []),
            ],
        },
        {
            key: 'status',
            label: t('articles.message_e2669a159f'),
            type: 'select',
            options: statusOptions.map(({ value }) => ({
                value,
                label: statusLabels[value],
            })),
        },
        {
            key: 'category_id',
            label: t('table.category'),
            type: 'select',
            options: categoryOptions.map(({ id, name }) => ({
                value: String(id),
                label: name,
            })),
        },
        {
            key: 'author_id',
            label: t('articles.creator'),
            type: 'select',
            options: authorOptions.map(({ id, name }) => ({
                value: String(id),
                label: name,
            })),
        },
        {
            key: 'date_from',
            label: t('articles.message_60668ce81a'),
            type: 'date',
        },
        {
            key: 'date_to',
            label: t('articles.message_42c6ee79ab'),
            type: 'date',
        },
        {
            key: 'search',
            label: t('articles.message_5118194a29'),
            type: 'search',
            placeholder: t('articles.message_b8337e55e9'),
        },
    ];

    const columns: DataTableColumn<ArticleRow>[] = [
        {
            id: 'title',
            header: t('articles.message_1e3475191c'),
            cell: (article) => (
                <div className="max-w-md">
                    <Link
                        href={
                            hasPermission('articles.edit')
                                ? article.edit_url
                                : article.show_url
                        }
                        className="font-medium hover:underline"
                    >
                        {article.title}
                    </Link>
                    {article.slug && (
                        <p className="truncate text-xs text-muted-foreground">
                            /{article.slug}
                        </p>
                    )}
                </div>
            ),
        },
        {
            id: 'category',
            header: t('table.category'),
            cell: (article) => article.category_name ?? '—',
        },
        {
            id: 'creator',
            header: t('articles.creator'),
            cell: (article) => article.author_name ?? '—',
        },
        {
            id: 'byline',
            header: t('articles.byline'),
            cell: (article) =>
                article.byline || (
                    <span className="text-muted-foreground">
                        {t('articles.noByline')}
                    </span>
                ),
        },
        {
            id: 'status',
            header: t('articles.message_e2669a159f'),
            cell: (article) => (
                <StatusBadge kind="article" status={article.status} />
            ),
        },
        {
            id: 'date',
            header: t('articles.direct.publicDate'),
            cell: (article) => {
                const date =
                    article.status === 'scheduled'
                        ? article.go_live_at
                        : article.published_at;

                return (
                    <span className="text-muted-foreground">
                        {date ? formatDateTime(date) : '—'}
                    </span>
                );
            },
        },
    ];

    return (
        <>
            <Head title={t('articles.message_511bfcb64c')} />
            <div className="mx-auto max-w-7xl space-y-6">
                <PageHeader
                    title={t('articles.message_37452fe790')}
                    description={t('articles.message_ae16ebafca')}
                    actions={
                        hasPermission('articles.create') ? (
                            <Button asChild>
                                <Link href={create().url}>
                                    <Plus className="mr-2 size-4" />
                                    {t('articles.message_fee0dbeabd')}
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />
                <FilterBar
                    url={index().url}
                    filters={filterDefinitions}
                    initialValues={filters}
                />

                <DataTable
                    paginator={articles}
                    columns={columns}
                    rowKey={(article) => article.id}
                    emptyState={
                        <EmptyState
                            title={t('articles.message_78a064ad35')}
                            description={t('articles.message_5ac0e2f168')}
                            icon={Newspaper}
                        />
                    }
                />
            </div>
        </>
    );
}
