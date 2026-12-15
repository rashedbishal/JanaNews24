import { PageHeader } from '@/components/admin/page-header';
import { Head } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {articles.length ? (
                    <ol className="space-y-3">
                        {articles.map((article, index) => (
                            <li
                                key={article.id}
                                className="flex items-start justify-between gap-3 border-b pb-3 last:border-0"
                            >
                                <div className="flex min-w-0 gap-3">
                                    <span className="text-muted-foreground">
                                        {index + 1}.
                                    </span>
                                    <div className="min-w-0">
                                        <p className="font-medium">
                                            {article.title}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {[article.category, article.author]
                                                .filter(Boolean)
                                                .join(' · ') ||
                                                t(
                                                    'analytics.message_6b122db3fc',
                                                )}
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 font-semibold">
                                    {formatNumber(article.views)}
                                </span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {t('analytics.message_47b172be3e')}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

function BreakdownCard({ title, rows }: { title: string; rows: Breakdown[] }) {
    const { t, formatNumber } = useT();
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {rows.length ? (
                    <ol className="space-y-2">
                        {rows.map((row) => (
                            <li
                                key={row.name}
                                className="flex justify-between gap-3 text-sm"
                            >
                                <span className="truncate">{row.name}</span>
                                <span className="shrink-0 font-medium">
                                    {formatNumber(row.views)}
                                </span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {t('analytics.message_64cb63c314')}
                    </p>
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
    const maxViews = Math.max(1, ...views_by_day.map((day) => day.views));
    const lastDay = views_by_day.at(-1);

    return (
        <>
            <Head title={t('analytics.message_1c7a5f9b17')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('analytics.message_1c7a5f9b17')}
                    description={t('analytics.message_937c22f0aa')}
                />

                <Card>
                    <CardHeader>
                        <CardTitle>
                            {t('analytics.message_ebd8dfb3d4')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div
                            role="img"
                            aria-label={t('analytics.message_ba4cad789a')}
                            className="flex h-48 items-end gap-1 border-b"
                        >
                            {views_by_day.map((day) => (
                                <div
                                    key={day.date}
                                    title={`${day.date}: ${day.views}`}
                                    className="flex h-full flex-1 items-end"
                                >
                                    <div
                                        className="w-full rounded-t bg-primary"
                                        style={{
                                            height: `${Math.max(2, (day.views / maxViews) * 100)}%`,
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                        {/* The bars above are a picture; this table gives screen readers the numbers. */}
                        <table className="sr-only">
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
                        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                            <span>
                                {views_by_day[0]
                                    ? formatDate(views_by_day[0].date)
                                    : ''}
                            </span>
                            <span>
                                {lastDay ? formatDate(lastDay.date) : ''}{' '}
                                {t('analytics.message_60df922155')}{' '}
                                {formatNumber(maxViews)}
                            </span>
                        </div>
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
