import { Head, Link, router } from '@inertiajs/react';
import { Plus, Newspaper } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { EmptyState } from '@/components/admin/empty-state';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { AdminAnimatedTabs } from '@/components/admin/animated-tabs';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import {
    create,
    destroy,
    index,
    restoreDeleted,
} from '@/routes/admin/articles';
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
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
    edit_url: string | null;
    show_url: string | null;
};

type DirectArticleStatus = Extract<
    ArticleStatus,
    'scheduled' | 'published' | 'archived'
>;

type Props = {
    articles: Paginated<ArticleRow>;
    filters: Record<string, string> & {
        view: 'active' | 'deleted';
        sort:
            | 'published_at'
            | 'go_live_at'
            | 'updated_at'
            | 'created_at'
            | 'title';
        direction: 'asc' | 'desc';
    };
    canSeeAll: boolean;
    canDelete: boolean;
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
    canDelete,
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
            sortKey: 'title',
            cell: (article) => (
                <div className="max-w-md">
                    {article.edit_url && article.show_url ? (
                        <Link
                            href={
                                hasPermission('articles.edit')
                                    ? article.edit_url
                                    : article.show_url
                            }
                            className="admin-article-title line-clamp-2 block font-medium hover:underline"
                        >
                            {article.title}
                        </Link>
                    ) : (
                        <span className="admin-article-title line-clamp-2 block font-medium">
                            {article.title}
                        </span>
                    )}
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
            header: t('articles.sort.publishedAt'),
            sortKey: 'published_at',
            cell: (article) =>
                article.published_at
                    ? formatDateTime(article.published_at)
                    : '—',
        },
        {
            id: 'go-live',
            header: t('articles.sort.goLiveAt'),
            sortKey: 'go_live_at',
            cell: (article) =>
                article.go_live_at ? formatDateTime(article.go_live_at) : '—',
        },
        {
            id: 'updated',
            header: t('articles.sort.updatedAt'),
            sortKey: 'updated_at',
            cell: (article) =>
                article.updated_at ? formatDateTime(article.updated_at) : '—',
        },
        {
            id: 'created',
            header: t('articles.sort.createdAt'),
            sortKey: 'created_at',
            cell: (article) =>
                article.created_at ? formatDateTime(article.created_at) : '—',
        },
    ];

    return (
        <>
            <Head title={t('articles.message_511bfcb64c')} />
            <div
                data-admin-articles-index
                className="mx-auto max-w-7xl space-y-6"
            >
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
                {canDelete && (
                    <AdminAnimatedTabs
                        className="admin-article-view-tabs flex flex-wrap gap-2"
                        role="tablist"
                    >
                        <Button
                            type="button"
                            variant={
                                filters.view === 'active'
                                    ? 'default'
                                    : 'outline'
                            }
                            role="tab"
                            data-admin-tab-trigger
                            aria-selected={filters.view === 'active'}
                            onClick={() =>
                                router.get(
                                    index().url,
                                    { ...filters, view: 'active' },
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            {t('articles.activeTab')}
                        </Button>
                        <Button
                            type="button"
                            variant={
                                filters.view === 'deleted'
                                    ? 'default'
                                    : 'outline'
                            }
                            role="tab"
                            data-admin-tab-trigger
                            aria-selected={filters.view === 'deleted'}
                            onClick={() =>
                                router.get(
                                    index().url,
                                    { ...filters, view: 'deleted' },
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            {t('articles.deletedTab')}
                        </Button>
                    </AdminAnimatedTabs>
                )}
                <FilterBar
                    url={index().url}
                    filters={filterDefinitions}
                    initialValues={filters}
                />

                <div key={filters.view} data-admin-tab-content>
                    <DataTable
                        paginator={articles}
                        columns={columns}
                        rowKey={(article) => article.id}
                        sort={{
                            url: index().url,
                            query: filters,
                            sort: filters.sort,
                            direction: filters.direction,
                        }}
                        rowActions={
                            canDelete
                                ? (article) =>
                                      filters.view === 'deleted' ? (
                                          <Button
                                              type="button"
                                              size="sm"
                                              onClick={() =>
                                                  router.post(
                                                      restoreDeleted.url({
                                                          article: article.id,
                                                      }),
                                                  )
                                              }
                                          >
                                              {t('articles.restore')}
                                          </Button>
                                      ) : article.status === 'archived' ? (
                                          <ConfirmDialog
                                              trigger={
                                                  <Button
                                                      type="button"
                                                      size="sm"
                                                      variant="destructive-outline"
                                                  >
                                                      {t('articles.delete')}
                                                  </Button>
                                              }
                                              title={t(
                                                  'articles.deleteConfirmTitle',
                                              )}
                                              description={t(
                                                  'articles.deleteConfirmDescription',
                                              )}
                                              confirmLabel={t(
                                                  'articles.delete',
                                              )}
                                              onConfirm={() =>
                                                  router.delete(
                                                      destroy.url({
                                                          article: article.id,
                                                      }),
                                                  )
                                              }
                                          />
                                      ) : null
                                : undefined
                        }
                        emptyState={
                            <EmptyState
                                title={t('articles.message_78a064ad35')}
                                description={t('articles.message_5ac0e2f168')}
                                icon={Newspaper}
                            />
                        }
                    />
                </div>
            </div>
        </>
    );
}
