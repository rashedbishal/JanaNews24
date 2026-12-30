import { PageHeader } from '@/components/admin/page-header';
import { Head, Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LayoutDashboard } from 'lucide-react';
import { StatusBadge } from '@/components/admin/status-badge';
import {
    index as articlesIndex,
    show as showArticle,
} from '@/routes/admin/articles';
import { index as analyticsIndex } from '@/routes/admin/analytics';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';

type DashboardArticle = {
    id: number;
    title: string;
    status?: ArticleStatus;
    author_name: string | null;
    category_name?: string | null;
    published_at?: string | null;
    go_live_at?: string | null;
};

type DashboardWidgets = {
    direct_posting?: {
        counts: {
            scheduled: number;
            published: number;
            archived: number;
            posted_today: number;
        };
        recent_articles: DashboardArticle[];
        scheduled_articles: DashboardArticle[];
        latest_live: DashboardArticle[];
    };
    comments_pending?: number;
    top_articles?: {
        articles: {
            id: number;
            title: string;
            views: number;
            category: string | null;
            author: string | null;
        }[];
    };
};

type Props = {
    widgets: DashboardWidgets;
};

function Metric({
    label,
    value,
    emphasis = 'normal',
}: {
    label: string;
    value: number;
    emphasis?: 'normal' | 'primary';
}) {
    const { formatNumber } = useT();
    return (
        <div
            data-admin-stat
            data-emphasis={emphasis}
            className="rounded-lg border p-4"
        >
            <p className="text-sm text-muted-foreground">{label}</p>
            <p data-admin-stat-value className="mt-1 text-2xl font-semibold">
                {formatNumber(value)}
            </p>
        </div>
    );
}

function ArticleList({
    title,
    articles,
}: {
    title: string;
    articles: DashboardArticle[];
}) {
    const { t, formatDateTime } = useT();
    return (
        <section className="space-y-3" data-admin-list-section>
            <h2 className="font-medium" data-admin-list-heading>
                {title}
            </h2>
            {articles.length > 0 ? (
                <ul className="admin-inset-list">
                    {articles.map((article) => {
                        const date =
                            article.status === 'scheduled'
                                ? article.go_live_at
                                : article.published_at;

                        return (
                            <li
                                key={article.id}
                                data-admin-article-row
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                            >
                                <Link
                                    href={
                                        showArticle({
                                            article: article.id,
                                        }).url
                                    }
                                    className="min-w-0 flex-1 basis-full font-medium break-words hover:underline lg:basis-0 lg:truncate"
                                >
                                    {article.title}
                                </Link>
                                {article.status && (
                                    <StatusBadge
                                        kind="article"
                                        status={article.status}
                                    />
                                )}
                                {date && (
                                    <time className="text-muted-foreground">
                                        {formatDateTime(date)}
                                    </time>
                                )}
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-sm text-muted-foreground">
                    {t('articles.direct.noArticles')}
                </p>
            )}
        </section>
    );
}

export default function Dashboard({ widgets }: Props) {
    const { t, formatNumber } = useT();
    const { hasPermission } = useAdminPermissions();
    const direct = widgets.direct_posting;
    const hasSupportingWidgets =
        widgets.comments_pending !== undefined || Boolean(widgets.top_articles);

    return (
        <>
            <Head title={t('common.message_08f615a91e')} />
            <div className="space-y-6" data-admin-dashboard>
                <PageHeader
                    title={t('common.message_7770861f44')}
                    description={t('articles.direct.dashboardDescription')}
                    actions={
                        hasPermission('articles.view') ? (
                            <Link
                                href={articlesIndex().url}
                                className="text-sm text-primary hover:underline"
                            >
                                {t('articles.direct.allArticles')}
                            </Link>
                        ) : undefined
                    }
                />

                {!direct &&
                    widgets.comments_pending === undefined &&
                    !widgets.top_articles && (
                        <Card data-admin-dashboard-empty>
                            <CardContent>
                                <span data-admin-dashboard-empty-icon>
                                    <LayoutDashboard aria-hidden="true" />
                                </span>
                                <div>
                                    <h2>{t('common.message_7770861f44')}</h2>
                                    <p>
                                        {t(
                                            'articles.direct.dashboardDescription',
                                        )}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                {direct && (
                    <div
                        data-admin-stat-strip
                        className="admin-kpi-strip grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                    >
                        <Metric
                            label={t('status.article.published')}
                            value={direct.counts.published}
                            emphasis="primary"
                        />
                        <Metric
                            label={t('status.article.scheduled')}
                            value={direct.counts.scheduled}
                        />
                        <Metric
                            label={t('articles.direct.postedToday')}
                            value={direct.counts.posted_today}
                        />
                        <Metric
                            label={t('status.article.archived')}
                            value={direct.counts.archived}
                        />
                    </div>
                )}

                {(direct || hasSupportingWidgets) && (
                    <div
                        data-admin-dashboard-content
                        data-has-primary={Boolean(direct)}
                        data-has-support={hasSupportingWidgets}
                        className={
                            direct && hasSupportingWidgets
                                ? 'grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.85fr)]'
                                : hasSupportingWidgets
                                  ? 'grid grid-cols-1 gap-4 lg:grid-cols-2'
                                  : 'grid grid-cols-1 gap-4'
                        }
                    >
                        {direct && (
                            <Card data-admin-dashboard-card="primary">
                                <CardHeader>
                                    <CardTitle>
                                        {t('articles.direct.recentArticles')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <ArticleList
                                        title={t(
                                            'articles.direct.scheduledArticles',
                                        )}
                                        articles={direct.scheduled_articles}
                                    />
                                    <ArticleList
                                        title={t('articles.direct.latestLive')}
                                        articles={direct.latest_live}
                                    />
                                    <ArticleList
                                        title={t(
                                            'articles.direct.recentArticles',
                                        )}
                                        articles={direct.recent_articles}
                                    />
                                </CardContent>
                            </Card>
                        )}
                        {hasSupportingWidgets && (
                            <div
                                data-admin-dashboard-support
                                className={
                                    direct
                                        ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1'
                                        : 'grid grid-cols-1 gap-4 sm:grid-cols-2'
                                }
                            >
                                {widgets.comments_pending !== undefined && (
                                    <Card data-admin-dashboard-card="support">
                                        <CardHeader>
                                            <CardTitle>
                                                {t('common.message_29ec7e3495')}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <Metric
                                                label={t(
                                                    'common.message_2f6100d21d',
                                                )}
                                                value={widgets.comments_pending}
                                            />
                                        </CardContent>
                                    </Card>
                                )}
                                {widgets.top_articles && (
                                    <Card data-admin-dashboard-card="support">
                                        <CardHeader>
                                            <CardTitle>
                                                {t('common.message_45df002dc6')}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-3 text-sm">
                                            {widgets.top_articles.articles
                                                .length ? (
                                                <ol className="admin-inset-list">
                                                    {widgets.top_articles.articles.map(
                                                        (article) => (
                                                            <li
                                                                key={article.id}
                                                                className="flex justify-between gap-3"
                                                            >
                                                                <span className="truncate">
                                                                    {
                                                                        article.title
                                                                    }
                                                                </span>
                                                                <span className="shrink-0">
                                                                    {formatNumber(
                                                                        article.views,
                                                                    )}
                                                                </span>
                                                            </li>
                                                        ),
                                                    )}
                                                </ol>
                                            ) : (
                                                <p className="text-muted-foreground">
                                                    {t(
                                                        'common.message_2812f87f89',
                                                    )}
                                                </p>
                                            )}
                                            <Link
                                                href={analyticsIndex().url}
                                                className="inline-block text-primary hover:underline"
                                            >
                                                {t('common.message_38a5778c69')}
                                            </Link>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
