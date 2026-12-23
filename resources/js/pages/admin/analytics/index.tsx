import { PageHeader } from '@/components/admin/page-header';
import { Head } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/admin/empty-state';
import { BarChart3 } from 'lucide-react';
import { useT } from '@/i18n';

type ArticleMetric = {
    id: number;
    title: string;
    views: number;
    category: string | null;
    author: string | null;
};

type Breakdown = {
    name: string;
    views: number;
};

type Props = {
    top_articles: {
        '24h': ArticleMetric[];
        '7d': ArticleMetric[];
        '30d': ArticleMetric[];
    };
    views_by_day: { date: string; views: number }[];
    by_category: Breakdown[];
    by_device: Breakdown[];
    by_referrer: Breakdown[];
    by_author: Breakdown[];
};

function ArticleList({
    title,
    articles,
}: {
    title: string;
    articles: ArticleMetric[];
}) {
    const { t, formatNumber } = useT();
    const maxViews = Math.max(1, ...articles.map((article) => article.views));
    return (
        <Card data-admin-analytics-card="articles">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {articles.length ? (
                    <ol data-admin-analytics-rows>
                        {articles.map((article, index) => (
                            <li key={article.id} data-admin-analytics-row>
                                <span data-admin-analytics-rank>
                                    {index + 1}
                                </span>
                                <div data-admin-analytics-row-content>
                                    <div data-admin-analytics-row-heading>
                                        <div className="min-w-0">
                                            <p data-admin-analytics-title>
                                                {article.title}
                                            </p>
                                            <p data-admin-analytics-caption>
                                                {[
                                                    article.category,
                                                    article.author,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ') ||
                                                    t(
                                                        'analytics.message_6b122db3fc',
                                                    )}
                                            </p>
                                        </div>
                                        <span data-admin-analytics-value>
                                            {formatNumber(article.views)}
                                        </span>
                                    </div>
                                    <div
                                        data-admin-analytics-inline-track
                                        aria-hidden="true"
                                    >
                                        <span
                                            style={{
                                                width: `${Math.min(100, Math.max(0, (article.views / maxViews) * 100))}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <EmptyState
                        title={t('analytics.message_47b172be3e')}
                        icon={BarChart3}
                    />
                )}
            </CardContent>
        </Card>
    );
}

function BreakdownCard({ title, rows }: { title: string; rows: Breakdown[] }) {
    const { t, formatNumber } = useT();
    const maxViews = Math.max(1, ...rows.map((row) => row.views));
    return (
        <Card data-admin-analytics-card="breakdown">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {rows.length ? (
                    <ol data-admin-analytics-rows>
                        {rows.map((row, index) => (
                            <li key={row.name} data-admin-analytics-row>
                                <span data-admin-analytics-rank>
                                    {index + 1}
                                </span>
                                <div data-admin-analytics-row-content>
                                    <div data-admin-analytics-row-heading>
                                        <span data-admin-analytics-title>
                                            {row.name}
                                        </span>
                                        <span data-admin-analytics-value>
                                            {formatNumber(row.views)}
                                        </span>
                                    </div>
                                    <div
                                        data-admin-analytics-inline-track
                                        aria-hidden="true"
                                    >
                                        <span
                                            style={{
                                                width: `${Math.min(100, Math.max(0, (row.views / maxViews) * 100))}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <EmptyState
                        title={t('analytics.message_64cb63c314')}
                        icon={BarChart3}
                    />
                )}
            </CardContent>
        </Card>
    );
}

export default function AnalyticsIndex({
    top_articles,
    views_by_day,
    by_category,
    by_device,
    by_referrer,
    by_author,
}: Props) {
    const { t, formatNumber, formatDate } = useT();
    const peakViews = Math.max(0, ...views_by_day.map((day) => day.views));
    const maxViews = Math.max(1, peakViews);
    const firstDay = views_by_day[0];
    const lastDay = views_by_day.at(-1);

    return (
        <>
            <Head title={t('analytics.message_1c7a5f9b17')} />
            <div data-admin-analytics className="space-y-6">
                <PageHeader
                    title={t('analytics.message_1c7a5f9b17')}
                    description={t('analytics.message_937c22f0aa')}
                />

                <Card data-admin-analytics-card="daily-views">
                    <CardHeader>
                        <CardTitle>
                            {t('analytics.message_ebd8dfb3d4')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {views_by_day.length ? (
                            <>
                                <div
                                    role="img"
                                    aria-label={t(
                                        'analytics.message_ba4cad789a',
                                    )}
                                    data-admin-analytics-chart
                                >
                                    {views_by_day.map((day) => (
                                        <div
                                            key={day.date}
                                            title={`${formatDate(day.date)}: ${formatNumber(day.views)}`}
                                            data-admin-analytics-day
                                        >
                                            <div
                                                data-admin-analytics-daily-bar
                                                style={{
                                                    height:
                                                        day.views > 0
                                                            ? `${Math.max(2, (day.views / maxViews) * 100)}%`
                                                            : '0%',
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div data-admin-analytics-chart-labels>
                                    <span>
                                        {firstDay && formatDate(firstDay.date)}
                                    </span>
                                    <span>
                                        {lastDay
                                            ? formatDate(lastDay.date)
                                            : ''}
                                        {lastDay && (
                                            <>
                                                {' '}
                                                {t(
                                                    'analytics.message_60df922155',
                                                )}{' '}
                                                {formatNumber(peakViews)}
                                            </>
                                        )}
                                    </span>
                                </div>
                            </>
                        ) : (
                            <EmptyState
                                title={t('analytics.message_47b172be3e')}
                                icon={BarChart3}
                            />
                        )}
                        {/* The bars above are a picture; this table gives screen readers the numbers. */}
                        <table
                            data-admin-analytics-chart-table
                            className="sr-only"
                        >
                            <caption>
                                {t('analytics.message_ba4cad789a')}
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">
                                        {t('analytics.table.date')}
                                    </th>
                                    <th scope="col">
                                        {t('analytics.table.views')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {views_by_day.map((day) => (
                                    <tr key={day.date}>
                                        <th scope="row">
                                            {formatDate(day.date)}
                                        </th>
                                        <td>{formatNumber(day.views)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                <div className="grid gap-4 xl:grid-cols-3">
                    <ArticleList
                        title={t('analytics.message_88a2744619')}
                        articles={top_articles['24h']}
                    />
                    <ArticleList
                        title={t('analytics.message_3c84b4d0ac')}
                        articles={top_articles['7d']}
                    />
                    <ArticleList
                        title={t('analytics.message_fe3ba9280a')}
                        articles={top_articles['30d']}
                    />
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <BreakdownCard
                        title={t('analytics.message_6af2b9e711')}
                        rows={by_category}
                    />
                    <BreakdownCard
                        title={t('analytics.message_5352de43ca')}
                        rows={by_device}
                    />
                    <BreakdownCard
                        title={t('analytics.message_e7f0c4de4f')}
                        rows={by_referrer}
                    />
                    <BreakdownCard
                        title={t('analytics.message_f11ed89625')}
                        rows={by_author}
                    />
                </div>
            </div>
        </>
    );
}
