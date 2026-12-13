import { Head, Link, router } from '@inertiajs/react';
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
import { ArticleCorrectionForm } from '@/components/admin/article-correction-form';
import { edit, index, startEdit } from '@/routes/admin/articles';
import { index as revisionsIndex } from '@/routes/admin/articles/revisions';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';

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
    canStartPublishedEdit: boolean;
    canCorrect: boolean;
    corrections: {
        id: number;
        correction_note: string;
        previous_text: string | null;
        corrected_text: string | null;
        is_public: boolean;
        corrected_by: string | null;
        created_at: string | null;
    }[];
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
    canStartPublishedEdit,
    canCorrect,
    corrections,
    workflow,
    publication,
}: Props) {
    const { t } = useT();
    return (
        <>
            <Head title={revision.title} />
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHeader
                    title={t('articles.message_9d0b93b8ee')}
                    breadcrumbs={[
                        {
                            title: t('articles.message_37452fe790'),
                            href: index().url,
                        },
                        { title: revision.title },
                    ]}
                    actions={
                        <div className="flex items-center gap-2">
                            {canEdit && (
                                <Button asChild>
                                    <Link
                                        href={edit.url({ article: article.id })}
                                    >
                                        {t('articles.message_89d284e641')}
                                    </Link>
                                </Button>
                            )}
                            {canStartPublishedEdit && (
                                <Button
                                    onClick={() =>
                                        router.post(
                                            startEdit.url({
                                                article: article.id,
                                            }),
                                        )
                                    }
                                >
                                    {t('articles.message_10f7757d54')}
                                </Button>
                            )}
                            <Button variant="outline" asChild>
                                <Link
                                    href={
                                        revisionsIndex({
                                            article: article.id,
                                        }).url
                                    }
                                >
                                    {t('articles.message_2eb342579e')}
                                </Link>
                            </Button>
                            {canCorrect && (
                                <ArticleCorrectionForm articleId={article.id} />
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
                            <span>
                                {t('articles.message_eae38f44f4')}
                                {revision.version_number}
                            </span>
                            <span>·</span>
                            <span>
                                {t('articles.message_f95a458e2b')}
                                {article.author_name ?? '—'}
                            </span>
                            <span>·</span>
                            <span>
                                {revision.category_name ??
                                    t('articles.message_8bb8e658ce')}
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
                            <h2 className="font-semibold">
                                {t('articles.message_bd5f1e7928')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.categories_snapshot
                                    .map((category) => category.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_ec68846ba3')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.tags_snapshot
                                    .map((tag) => tag.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_b854d1f8f4')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {revision.authors_snapshot
                                    .map((author) => author.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_3aca3dabe4')}
                            </h2>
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
                            {t('articles.message_d550b41ee8')}
                            {revision.sponsor_name}
                        </p>
                    )}
                </article>
                {corrections.length > 0 && (
                    <section className="space-y-3 rounded-lg border p-5">
                        <h2 className="text-lg font-semibold">
                            {t('articles.message_e55b330178')}
                        </h2>
                        {corrections.map((correction) => (
                            <article
                                key={correction.id}
                                className="rounded-md bg-muted p-3"
                            >
                                <p>{correction.correction_note}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {correction.is_public
                                        ? t('articles.message_1fd3532fbe')
                                        : t('articles.message_78afec8acf')}
                                    {' · '}
                                    {correction.corrected_by ?? '—'}
                                </p>
                            </article>
                        ))}
                    </section>
                )}
            </div>
        </>
    );
}
