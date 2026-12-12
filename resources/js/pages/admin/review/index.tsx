import { Head, Link } from '@inertiajs/react';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/review';
import type { ArticleStatus, Paginated } from '@/types';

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

function formatDhakaDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('bn-BD', {
              timeZone: 'Asia/Dhaka',
              dateStyle: 'medium',
              timeStyle: 'short',
          })
        : '—';
}

export default function ReviewQueue({ articles, tab, tabs }: Props) {
    return (
        <>
            <Head title="সম্পাদকীয় পর্যালোচনা" />
            <div className="mx-auto max-w-7xl space-y-6">
                <PageHeader
                    title="সম্পাদকীয় পর্যালোচনা"
                    description="জমা হওয়া সংবাদ দাবি করুন, পর্যালোচনা করুন এবং সিদ্ধান্ত নিন।"
                />

                <nav
                    aria-label="পর্যালোচনা তালিকা"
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
                        title="পর্যালোচনার জন্য কোনো সংবাদ নেই"
                        description="এই তালিকায় নতুন সংবাদ এলে এখানে দেখা যাবে।"
                    />
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 font-medium">
                                        শিরোনাম
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        লেখক
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        দাবিদার
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        সময়সীমা
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        অবস্থা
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
                                                জমা:{' '}
                                                {formatDhakaDate(
                                                    article.submitted_at,
                                                )}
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
                                            {formatDhakaDate(
                                                article.review_deadline_at,
                                            )}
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
