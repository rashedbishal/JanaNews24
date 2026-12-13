import { Head, Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { index as analyticsIndex } from '@/routes/admin/analytics';
import { useT } from '@/i18n';

type DashboardWidgets = {
    my_articles?: {
        drafts: number;
        returned: number;
    };
    review?: {
        waiting: number;
        claimed_by_me: number;
        overdue: number;
    };
    publishing?: {
        approved: number;
        scheduled: {
            id: number;
            title: string;
            scheduled_at: string | null;
        }[];
    };
    published_today?: number;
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

function Metric({ label, value }: { label: string; value: number }) {
    const { formatNumber } = useT();
    return (
        <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{formatNumber(value)}</p>
        </div>
    );
}

export default function Dashboard({ widgets }: Props) {
    const { t, formatDateTime, formatNumber } = useT();
    return (
        <>
            <Head title={t('common.message_08f615a91e')} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {t('common.message_7770861f44')}
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        {t('common.message_2cb0fc67bd')}
                    </p>
                </div>

                {widgets.my_articles && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_3593417e55')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 sm:grid-cols-2">
                            <Metric
                                label={t('common.message_8a03f14e38')}
                                value={widgets.my_articles.drafts}
                            />
                            <Metric
                                label={t('common.message_9f98f07217')}
                                value={widgets.my_articles.returned}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.review && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_11fe28882d')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 sm:grid-cols-3">
                            <Metric
                                label={t('common.message_987d5c583f')}
                                value={widgets.review.waiting}
                            />
                            <Metric
                                label={t('common.message_83157dc11a')}
                                value={widgets.review.claimed_by_me}
                            />
                            <Metric
                                label={t('common.message_15c7fa7189')}
                                value={widgets.review.overdue}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.publishing && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_71de4930c9')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Metric
                                label={t('common.message_9e9b26ab3b')}
                                value={widgets.publishing.approved}
                            />
                            <div>
                                <h2 className="mb-2 text-sm font-medium">
                                    {t('common.message_15ca28a098')}
                                </h2>
                                {widgets.publishing.scheduled.length ? (
                                    <ul className="space-y-2">
                                        {widgets.publishing.scheduled.map(
                                            (article) => (
                                                <li
                                                    key={article.id}
                                                    className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm"
                                                >
                                                    <span>{article.title}</span>
                                                    <time className="text-muted-foreground">
                                                        {article.scheduled_at
                                                            ? formatDateTime(
                                                                  article.scheduled_at,
                                                              )
                                                            : t(
                                                                  'common.message_3eb00e3009',
                                                              )}
                                                    </time>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        {t('common.message_e26f25d94a')}
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {widgets.published_today !== undefined && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_d575c2215d')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Metric
                                label={t('common.message_f45988123a')}
                                value={widgets.published_today}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.comments_pending !== undefined && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_29ec7e3495')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Metric
                                label={t('common.message_2f6100d21d')}
                                value={widgets.comments_pending}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.top_articles && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_45df002dc6')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            {widgets.top_articles.articles.length ? (
                                <ol className="space-y-2">
                                    {widgets.top_articles.articles.map(
                                        (article) => (
                                            <li
                                                key={article.id}
                                                className="flex justify-between gap-3"
                                            >
                                                <span className="truncate">
                                                    {article.title}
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
                                    {t('common.message_2812f87f89')}
                                </p>
                            )}
                            <Link
                                href={analyticsIndex()}
                                className="inline-block text-primary hover:underline"
                            >
                                {t('common.message_38a5778c69')}
                            </Link>
                        </CardContent>
                    </Card>
                )}

                {Object.keys(widgets).length === 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_4abaa4c1af')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground">
                            {t('common.message_966612d0b0')}
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}
