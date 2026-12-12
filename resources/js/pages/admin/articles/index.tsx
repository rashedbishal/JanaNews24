import { Head, Link } from '@inertiajs/react';
import { Plus, Newspaper } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { create, index } from '@/routes/admin/articles';
import type { ArticleStatus, Paginated } from '@/types';

type ArticleRow = {
    id: number;
    title: string;
    slug: string | null;
    status: ArticleStatus;
    author_name: string | null;
    category_name: string | null;
    version_number: number | null;
    updated_at: string | null;
    edit_url: string;
    show_url: string;
};

type Props = {
    articles: Paginated<ArticleRow>;
    filters: Record<string, string>;
    canSeeAll: boolean;
    statusOptions: { value: ArticleStatus; label: string }[];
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
    const filterDefinitions: FilterDefinition[] = [
        {
            key: 'scope',
            label: 'তালিকা',
            type: 'select',
            options: [
                { value: 'mine_drafts', label: 'আমার খসড়া' },
                { value: 'mine', label: 'আমার সংবাদ' },
                ...(canSeeAll ? [{ value: 'all', label: 'সব সংবাদ' }] : []),
            ],
        },
        {
            key: 'status',
            label: 'অবস্থা',
            type: 'select',
            options: statusOptions.map(({ value, label }) => ({
                value,
                label,
            })),
        },
        {
            key: 'category_id',
            label: 'বিভাগ',
            type: 'select',
            options: categoryOptions.map(({ id, name }) => ({
                value: String(id),
                label: name,
            })),
        },
        {
            key: 'author_id',
            label: 'লেখক',
            type: 'select',
            options: authorOptions.map(({ id, name }) => ({
                value: String(id),
                label: name,
            })),
        },
        { key: 'date_from', label: 'শুরুর তারিখ', type: 'date' },
        { key: 'date_to', label: 'শেষের তারিখ', type: 'date' },
        {
            key: 'search',
            label: 'শিরোনাম খুঁজুন',
            type: 'search',
            placeholder: 'শিরোনামের অংশ লিখুন',
        },
    ];

    return (
        <>
            <Head title="সংবাদ ব্যবস্থাপনা" />
            <div className="mx-auto max-w-7xl space-y-6">
                <PageHeader
                    title="সংবাদ"
                    description="খসড়া তৈরি, সম্পাদনা ও অবস্থা অনুযায়ী সংবাদ দেখুন।"
                    actions={
                        <Button asChild>
                            <Link href={create().url}>
                                <Plus className="mr-2 size-4" />
                                নতুন সংবাদ
                            </Link>
                        </Button>
                    }
                />
                <FilterBar
                    url={index().url}
                    filters={filterDefinitions}
                    initialValues={filters}
                />

                {articles.data.length === 0 ? (
                    <EmptyState
                        title="কোনো সংবাদ পাওয়া যায়নি"
                        description="ফিল্টার পরিবর্তন করুন অথবা নতুন সংবাদ তৈরি করুন।"
                        icon={Newspaper}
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
                                        বিভাগ
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        লেখক
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        অবস্থা
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        সংস্করণ
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        হালনাগাদ
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {articles.data.map((article) => (
                                    <tr key={article.id} className="border-t">
                                        <td className="max-w-md px-4 py-3">
                                            <Link
                                                href={article.edit_url}
                                                className="font-medium hover:underline"
                                            >
                                                {article.title}
                                            </Link>
                                            {article.slug && (
                                                <p className="truncate text-xs text-muted-foreground">
                                                    /{article.slug}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.category_name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.author_name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                kind="article"
                                                status={article.status}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            {article.version_number ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {article.updated_at
                                                ? new Date(
                                                      article.updated_at,
                                                  ).toLocaleString('bn-BD', {
                                                      timeZone: 'Asia/Dhaka',
                                                  })
                                                : '—'}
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
