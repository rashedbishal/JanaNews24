import { Head, Link } from '@inertiajs/react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { PageHeader } from '@/components/admin/page-header';
import { index } from '@/routes/admin/articles/revisions';
import { index as articlesIndex } from '@/routes/admin/articles';

type Props = {
    article: { id: number; title: string };
    revision: {
        id: number;
        version_number: number;
        status: string;
        change_type: string;
        title: string;
        slug: string | null;
        subtitle: string | null;
        summary: string | null;
        body: ArticleBodyContent;
        body_plain_text: string | null;
        categories_snapshot: {
            id: number;
            name: string;
            slug: string;
            is_primary: boolean;
        }[];
        tags_snapshot: { id: number; name: string; slug: string }[];
        authors_snapshot: {
            contributor_id: number;
            name: string;
            slug: string;
            order: number;
            contribution: string | null;
        }[];
        edited_by: string | null;
        created_at: string | null;
        classification_remarks: string | null;
    };
};

export default function RevisionSnapshot({ article, revision }: Props) {
    return (
        <>
            <Head title={`v${revision.version_number} · ${article.title}`} />
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHeader
                    title={`সংস্করণ v${revision.version_number}`}
                    breadcrumbs={[
                        { title: 'সংবাদ', href: articlesIndex().url },
                        { title: article.title },
                        {
                            title: 'সংস্করণ ইতিহাস',
                            href: index({ article: article.id }).url,
                        },
                        { title: `v${revision.version_number}` },
                    ]}
                    actions={
                        <span className="text-sm text-muted-foreground">
                            {revision.status} · {revision.change_type}
                        </span>
                    }
                />
                <article className="space-y-6 rounded-lg border p-6">
                    <header className="space-y-2 border-b pb-5">
                        <p className="text-sm text-muted-foreground">
                            সম্পাদক: {revision.edited_by ?? '—'}
                        </p>
                        <h1 className="text-3xl font-bold">{revision.title}</h1>
                        {revision.subtitle && (
                            <p className="text-xl text-muted-foreground">
                                {revision.subtitle}
                            </p>
                        )}
                        {revision.summary && (
                            <p className="text-lg">{revision.summary}</p>
                        )}
                    </header>
                    <ArticleBody content={revision.body} />
                    <section className="border-t pt-4">
                        <h2 className="font-semibold">বিভাগ</h2>
                        <p>
                            {revision.categories_snapshot
                                .map((item) => item.name)
                                .join(' · ') || '—'}
                        </p>
                        <h2 className="mt-3 font-semibold">ট্যাগ</h2>
                        <p>
                            {revision.tags_snapshot
                                .map((item) => item.name)
                                .join(' · ') || '—'}
                        </p>
                        <h2 className="mt-3 font-semibold">বাইলাইন</h2>
                        <p>
                            {revision.authors_snapshot
                                .map((item) => item.name)
                                .join(' · ') || '—'}
                        </p>
                    </section>
                    {revision.classification_remarks && (
                        <p className="rounded-md bg-muted p-3">
                            সম্পাদনার কারণ: {revision.classification_remarks}
                        </p>
                    )}
                    <Link
                        className="text-primary underline"
                        href={index({ article: article.id }).url}
                    >
                        সংস্করণ ইতিহাসে ফিরুন
                    </Link>
                </article>
            </div>
        </>
    );
}
