import { Head, Link } from '@inertiajs/react';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/review';
import type { ArticleStatus, Paginated } from '@/types';
import { useT } from '@/i18n';

type ReviewTab = 'waiting' | 'mine' | 'all' | 'overdue';

type ReviewRow = {
    id: number;
    title: string;
    status: ArticleStatus;
    author_name: string | null;
    assigned_editor_name: string | null;
    review_deadline_at: string | null;
    submitted_at: string | null;
    show_url: string;
};

type Props = {
    articles: Paginated<ReviewRow>;
    tab: ReviewTab;
    tabs: { value: ReviewTab; label: string }[];
    canReassign: boolean;
};

export default function ReviewQueue({ articles, tab, tabs }: Props) {
    const { t, formatDateTime } = useT();
    return (
        <>
            <Head title={t('review.message_7b5cf59246')} />
            <div className="mx-auto max-w-7xl space-y-6">
                <PageHeader
                    title={t('review.message_7b5cf59246')}
                    description={t('review.message_9df6c25434')}
                />

                <nav
                    aria-label={t('review.message_2d2a31dd67')}
                    className="flex flex-wrap gap-2 border-b pb-3"
                >
                    {tabs.map((item) => (
                        <Button
                            key={item.value}
                            asChild
                            variant={tab === item.value ? 'default' : 'outline'}
                            size="sm"
                        >
                            <Link
                                href={
                                    index({
                                        query: { tab: item.value },
                                    }).url
                                }
                            >
                                {item.label}
                            </Link>
                        </Button>
                    ))}
                </nav>

                {articles.data.length === 0 ? (
                    <EmptyState
                        title={t('review.message_f222bd2fdf')}
                        description={t('review.message_e1aa123f68')}
                    />
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 font-medium">
                                        {t('review.message_f6aef8d1c1')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('review.message_c396455c86')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('review.message_1dd2ef3b61')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('review.message_ee8da5046e')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('review.message_6f7881618d')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {articles.data.map((article) => (
                                    <tr key={article.id} className="border-t">
                                        <td className="max-w-md px-4 py-3">
                                            <Link
                                                href={article.show_url}
                                                className="font-medium hover:underline"
                                            >
                                                {article.title}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {t('review.message_2d881cf714')}{' '}
                                                {article.submitted_at
                                                    ? formatDateTime(
                                                          article.submitted_at,
                                                      )
                                                    : '—'}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.author_name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.assigned_editor_name ??
                                                '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.review_deadline_at
                                                ? formatDateTime(
                                                      article.review_deadline_at,
                                                  )
                                                : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                kind="article"
                                                status={article.status}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <Pagination
                    links={articles.links}
                    from={articles.from}
                    to={articles.to}
                    total={articles.total}
                />
            </div>
        </>
    );
}
