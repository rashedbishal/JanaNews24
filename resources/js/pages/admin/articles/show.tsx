import { Head, Link } from '@inertiajs/react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { PageHeader } from '@/components/admin/page-header';
import { StatusBadge } from '@/components/admin/status-badge';
import {
    ArticleWorkflowPanel,
    type ArticleWorkflowData,
} from '@/components/admin/article-workflow-panel';
import { ArticlePublicationPanel } from '@/components/admin/article-publication-panel';
import { Button } from '@/components/ui/button';
import { edit, index } from '@/routes/admin/articles';
import type { ArticleStatus } from '@/types';

type SnapshotCategory = {
    id: number;
    name: string;
    slug: string;
    is_primary: boolean;
};

type Props = {
    article: {
        id: number;
        status: ArticleStatus;
        author_name: string | null;
        updated_at: string | null;
    };
    revision: {
        version_number: number;
        title: string;
        slug: string | null;
        subtitle: string | null;
        summary: string | null;
        body: ArticleBodyContent;
        body_plain_text: string | null;
        category_name: string | null;
        categories_snapshot: SnapshotCategory[];
        tags_snapshot: { id: number; name: string; slug: string }[];
        authors_snapshot: {
            contributor_id: number;
            name: string;
            slug: string;
            order: number;
            contribution: string | null;
        }[];
        locations_snapshot: {
            division_id: number;
            district_id: number | null;
            upazila_id: number | null;
            names: Record<string, string>;
        }[];
        meta_title: string | null;
        meta_description: string | null;
        canonical_url: string | null;
        is_sponsored: boolean;
        sponsor_name: string | null;
    };
    canEdit: boolean;
    workflow: ArticleWorkflowData;
    publication: {
        scheduled_at: string | null;
        can: {
            publish: boolean;
            schedule: boolean;
            unschedule: boolean;
            archive: boolean;
            restore: boolean;
            invalidateApproval: boolean;
        };
    };
};

export default function ShowArticle({
    article,
    revision,
    canEdit,
    workflow,
    publication,
}: Props) {
    return (
        <>
            <Head title={revision.title} />
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHeader
                    title="সংবাদের বিবরণ"
                    breadcrumbs={[
                        { title: 'সংবাদ', href: index().url },
                        { title: revision.title },
                    ]}
                    actions={
                        <div className="flex items-center gap-2">
                            {canEdit && (
                                <Button asChild>
                                    <Link
                                        href={edit.url({ article: article.id })}
                                    >
                                        খসড়া সম্পাদনা
                                    </Link>
                                </Button>
                            )}
                            <StatusBadge
                                kind="article"
                                status={article.status}
                            />
                        </div>
                    }
                />

                <ArticleWorkflowPanel
                    articleId={article.id}
                    workflow={workflow}
                />
                <ArticlePublicationPanel
                    articleId={article.id}
                    status={article.status}
                    scheduledAt={publication.scheduled_at}
                    can={publication.can}
                />

                <article className="space-y-6 rounded-lg border p-6">
                    <header className="space-y-3 border-b pb-5">
                        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                            <span>সংস্করণ {revision.version_number}</span>
                            <span>·</span>
                            <span>লেখক: {article.author_name ?? '—'}</span>
                            <span>·</span>
                            <span>
                                {revision.category_name ?? 'বিভাগ নির্ধারিত নয়'}
                            </span>
                        </div>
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

                    <section className="grid gap-4 border-t pt-5 sm:grid-cols-2">
                        <div>
                            <h2 className="font-semibold">বিভাগ</h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.categories_snapshot
                                    .map((category) => category.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">ট্যাগ</h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.tags_snapshot
                                    .map((tag) => tag.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">বাইলাইন</h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.authors_snapshot
                                    .map((author) => author.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">অবস্থান</h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.locations_snapshot
                                    .map((location) =>
                                        Object.values(location.names).join(
                                            ', ',
                                        ),
                                    )
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                    </section>

                    {revision.is_sponsored && (
                        <p className="rounded-md bg-muted p-3 text-sm">
                            স্পনসরকৃত সংবাদ · {revision.sponsor_name}
                        </p>
                    )}
                </article>
            </div>
        </>
    );
}
