import { useT } from '@/i18n';
import { TextareaField, TextField } from '@/components/admin/form-field';
import type { SectionProps } from './types';

export function SeoSection({
    draft,
    update,
    errorFor,
    articleId,
}: SectionProps & { articleId?: number }) {
    const { t } = useT();

    return (
        <section
            data-admin-article-card="seo"
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">
                {t('articles.message_10d7e1e827')}
            </h2>
            <TextField
                id="meta_title"
                name="meta_title"
                label={t('articles.message_648abe003b')}
                maxLength={70}
                value={draft.meta_title}
                onChange={(event) =>
                    update('meta_title', event.currentTarget.value)
                }
                error={errorFor('meta_title')}
            />
            <TextareaField
                id="meta_description"
                name="meta_description"
                label={t('articles.message_3ef2bcd9f7')}
                rows={2}
                maxLength={160}
                value={draft.meta_description}
                onChange={(event) =>
                    update('meta_description', event.currentTarget.value)
                }
                error={errorFor('meta_description')}
            />
            <TextField
                id="canonical_url"
                name="canonical_url"
                label={t('articles.message_80b5fe56b9')}
                type="url"
                maxLength={500}
                value={draft.canonical_url}
                onChange={(event) =>
                    update('canonical_url', event.currentTarget.value)
                }
                error={errorFor('canonical_url')}
            />
            <div
                data-admin-seo-preview
                className="rounded-md border bg-muted/30 p-3"
            >
                <p className="admin-seo-preview-url truncate text-sm">
                    {draft.canonical_url ||
                        `/news/${articleId ?? '…'}/${draft.slug || t('articles.message_89f51623e7')}`}
                </p>
                <p className="mt-1 line-clamp-1 font-medium">
                    {draft.meta_title ||
                        draft.title ||
                        t('articles.message_1e3475191c')}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {draft.meta_description ||
                        draft.summary ||
                        t('articles.message_3d2afaf653')}
                </p>
            </div>
        </section>
    );
}
