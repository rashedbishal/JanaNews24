import { Head, Link, router } from '@inertiajs/react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { PageHeader } from '@/components/admin/page-header';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { StatusBadge } from '@/components/admin/status-badge';
import { ArticlePublicationPanel } from '@/components/admin/article-publication-panel';
import { Button } from '@/components/ui/button';
import { ArticleCorrectionForm } from '@/components/admin/article-correction-form';
import { destroy, edit, index } from '@/routes/admin/articles';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';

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
        published_at?: string | null;
        content_updated_at?: string | null;
    };
    content: {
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
    canCorrect: boolean;
    canDelete: boolean;
    corrections: {
        id: number;
        correction_note: string;
        previous_text: string | null;
        corrected_text: string | null;
        is_public: boolean;
        corrected_by: string | null;
        created_at: string | null;
    }[];
    publication: {
        go_live_at?: string | null;
        can: {
            publish: boolean;
            archive: boolean;
        };
    };
};

export default function ShowArticle({
    article,
    content,
    canEdit,
    canCorrect,
    canDelete,
    corrections,
    publication,
}: Props) {
    const { t, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();
    return (
        <>
            <Head title={content.title} />
            <div
                data-admin-article-show
                className="mx-auto max-w-5xl space-y-6"
            >
                <PageHeader
                    title={t('articles.message_9d0b93b8ee')}
                    breadcrumbs={[
                        {
                            title: t('articles.message_37452fe790'),
                            href: index().url,
                        },
                        { title: content.title },
                    ]}
                    actions={
                        <div className="admin-article-actions flex flex-wrap items-center gap-2">
                            {canEdit && hasPermission('articles.edit') && (
                                <Button asChild>
                                    <Link
                                        href={edit.url({ article: article.id })}
                                    >
                                        {t('articles.message_89d284e641')}
                                    </Link>
                                </Button>
                            )}
                            {canCorrect &&
                                hasPermission('articles.correct') && (
                                    <ArticleCorrectionForm
                                        articleId={article.id}
                                    />
                                )}
                            {article.status === 'archived' &&
                                canDelete &&
                                hasPermission('articles.delete') && (
                                    <ConfirmDialog
                                        trigger={
                                            <Button
                                                type="button"
                                                variant="destructive-outline"
                                            >
                                                {t('articles.delete')}
                                            </Button>
                                        }
                                        title={t('articles.deleteConfirmTitle')}
                                        description={t(
                                            'articles.deleteConfirmDescription',
                                        )}
                                        confirmLabel={t('articles.delete')}
                                        onConfirm={() =>
                                            router.delete(
                                                destroy.url({
                                                    article: article.id,
                                                }),
                                            )
                                        }
                                    />
                                )}
                            <StatusBadge
                                kind="article"
                                status={article.status}
                            />
                        </div>
                    }
                />

                <ArticlePublicationPanel
                    articleId={article.id}
                    status={article.status}
                    scheduledAt={publication.go_live_at ?? null}
                    can={{
                        publish:
                            publication.can.publish &&
                            hasPermission('articles.edit'),
                        archive:
                            publication.can.archive &&
                            hasPermission('articles.archive'),
                    }}
                />

                <article
                    data-admin-article-preview
                    className="space-y-6 rounded-lg border p-6 break-words"
                >
                    <header className="space-y-3 border-b pb-5">
                        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                            <span>
                                {t('articles.message_f95a458e2b', {
                                    name: article.author_name ?? '—',
                                })}
                            </span>
                            <span>·</span>
                            <span>
                                {content.category_name ??
                                    t('articles.message_8bb8e658ce')}
                            </span>
                        </div>
                        <h2 className="text-3xl font-bold">{content.title}</h2>
                        {article.published_at && (
                            <p className="text-sm text-muted-foreground">
                                {t('articles.direct.publicDate')} ·{' '}
                                {formatDateTime(article.published_at)}
                                {article.content_updated_at &&
                                    article.content_updated_at >
                                        article.published_at && (
                                        <>
                                            {' · '}
                                            {t(
                                                'articles.direct.updatedAt',
                                            )} ·{' '}
                                            {formatDateTime(
                                                article.content_updated_at,
                                            )}
                                        </>
                                    )}
                            </p>
                        )}
                        {content.subtitle && (
                            <p className="text-xl text-muted-foreground">
                                {content.subtitle}
                            </p>
                        )}
                        {content.summary && (
                            <p className="text-lg">{content.summary}</p>
                        )}
                    </header>

                    <ArticleBody
                        content={content.body}
                        relatedPrefix={t('editor.relatedPrefix')}
                    />

                    <section
                        data-admin-article-metadata
                        className="grid gap-4 border-t pt-5 sm:grid-cols-2"
                    >
                        <div>
                            <h2 className="font-semibold">
                                {t('table.category')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {content.categories_snapshot
                                    .map((category) => category.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_ec68846ba3')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {content.tags_snapshot
                                    .map((tag) => tag.name)
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.byline')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {content.authors_snapshot
                                    .map((author) => author.name)
                                    .join(' · ') || t('articles.noByline')}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_3aca3dabe4')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {content.locations_snapshot
                                    .map((location) =>
                                        Object.values(location.names).join(
                                            ', ',
                                        ),
                                    )
                                    .join(' · ') || '—'}
                            </p>
                        </div>
                    </section>

                    {content.is_sponsored && (
                        <p className="rounded-md bg-muted p-3 text-sm">
                            {t('articles.message_d550b41ee8', {
                                name: content.sponsor_name ?? '',
                            })}
                        </p>
                    )}
                </article>
                {corrections.length > 0 && (
                    <section
                        data-admin-article-corrections
                        className="space-y-3 rounded-lg border p-5"
                    >
                        <h2 className="text-lg font-semibold">
                            {t('articles.message_e55b330178')}
                        </h2>
                        {corrections.map((correction) => (
                            <article
                                key={correction.id}
                                data-admin-correction-item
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
