import { sameInstant } from '@/lib/unsaved-changes';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { useEffect, useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import {
    DateTimeField,
    SwitchField,
    TextField,
} from '@/components/admin/form-field';
import { PageHeader } from '@/components/admin/page-header';
import {
    PublishedArticleSearch,
    type PublishedArticleOption,
} from '@/components/admin/published-article-search';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import {
    store as breakingStore,
    reorder as breakingReorder,
} from '@/routes/admin/breaking-news';
import {
    destroy as breakingDestroy,
    update as breakingUpdate,
} from '@/routes/admin/breaking-news';
import { breaking as publicBreaking } from '@/routes/public';
import { useT, type TranslationKey } from '@/i18n';

type BreakingItem = {
    id: number;
    article_id: number;
    article_title: string;
    article_slug: string | null;
    article_status: string | null;
    headline_override: string | null;
    display_order: number;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
};

type BreakingFormData = {
    article_id: number | null;
    headline_override: string;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
};

type BreakingStatus = 'live' | 'scheduled' | 'expired' | 'inactive';

const breakingStatusKeys = {
    live: 'noticeStrips.status.live',
    scheduled: 'noticeStrips.status.scheduled',
    expired: 'noticeStrips.status.expired',
    inactive: 'noticeStrips.status.inactive',
} as const satisfies Record<BreakingStatus, TranslationKey>;

function breakingStatus(item: BreakingItem): BreakingStatus {
    if (!item.is_active) {
        return 'inactive';
    }

    const now = Date.now();

    if (item.ends_at !== null && Date.parse(item.ends_at) < now) {
        return 'expired';
    }

    if (item.starts_at !== null && Date.parse(item.starts_at) > now) {
        return 'scheduled';
    }

    return 'live';
}

function BreakingItemEditor({ item }: { item: BreakingItem }) {
    const { t, formatDateTime, formatNumber } = useT();
    const { hasPermission } = useAdminPermissions();
    const status = breakingStatus(item);
    const [selectedArticle, setSelectedArticle] =
        useState<PublishedArticleOption | null>(
            item.article_slug
                ? {
                      id: item.article_id,
                      title: item.article_title,
                      slug: item.article_slug,
                      published_at: null,
                  }
                : null,
        );
    const form = useForm<BreakingFormData>({
        article_id: item.article_id,
        headline_override: item.headline_override ?? '',
        starts_at: item.starts_at,
        ends_at: item.ends_at,
        is_active: item.is_active,
    });
    useTrackUnsavedChanges(
        !form.processing &&
            (form.data.article_id !== item.article_id ||
                form.data.headline_override !==
                    (item.headline_override ?? '') ||
                form.data.is_active !== item.is_active ||
                !sameInstant(form.data.starts_at, item.starts_at) ||
                !sameInstant(form.data.ends_at, item.ends_at)),
    );

    useEffect(() => {
        form.setData({
            article_id: item.article_id,
            headline_override: item.headline_override ?? '',
            starts_at: item.starts_at,
            ends_at: item.ends_at,
            is_active: item.is_active,
        });
        setSelectedArticle(
            item.article_slug
                ? {
                      id: item.article_id,
                      title: item.article_title,
                      slug: item.article_slug,
                      published_at: null,
                  }
                : null,
        );
    }, [
        item.article_id,
        item.article_title,
        item.article_slug,
        item.headline_override,
        item.starts_at,
        item.ends_at,
        item.is_active,
    ]);

    function update(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(breakingUpdate.url({ breakingNews: item.id }), {
            preserveScroll: true,
        });
    }

    return (
        <section
            data-admin-breaking-item
            data-entry-status={status}
            className="space-y-4 rounded-lg border bg-card p-5"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div data-admin-breaking-item-heading>
                    <p data-admin-breaking-headline className="font-semibold">
                        {item.headline_override || item.article_title}
                    </p>
                    {item.headline_override && (
                        <p
                            data-admin-breaking-article-title
                            className="text-sm text-muted-foreground"
                        >
                            {item.article_title}
                        </p>
                    )}
                    <div data-admin-breaking-meta>
                        <span
                            data-admin-breaking-status
                            className="admin-status-pill"
                            data-status={status}
                        >
                            {t(breakingStatusKeys[status])}
                        </span>
                        {item.starts_at && (
                            <span data-admin-breaking-window>
                                {t('breakingNews.message_167a4a1ece')}:{' '}
                                {formatDateTime(item.starts_at)}
                            </span>
                        )}
                        {item.ends_at && (
                            <span data-admin-breaking-window>
                                {t('breakingNews.message_5f5c63c0c6')}:{' '}
                                {formatDateTime(item.ends_at)}
                            </span>
                        )}
                    </div>
                    {item.article_status !== 'published' && (
                        <p
                            data-admin-breaking-unpublished-warning
                            className="admin-warning-text mt-1 text-sm"
                        >
                            {t('breakingNews.message_818488d330')}
                        </p>
                    )}
                </div>
                {hasPermission('breaking_news.delete') && (
                    <ConfirmDialog
                        trigger={
                            <Button
                                type="button"
                                variant="destructive-outline"
                                size="sm"
                            >
                                {t('breakingNews.message_6c31f3d41d')}
                            </Button>
                        }
                        title={t('breakingNews.message_18768c64ac')}
                        description={t('breakingNews.message_fcc5db300a')}
                        confirmLabel={t('breakingNews.message_fdbec5947d')}
                        onConfirm={() =>
                            router.delete(
                                breakingDestroy.url({ breakingNews: item.id }),
                            )
                        }
                    />
                )}
            </div>

            {hasPermission('breaking_news.edit') && (
                <form onSubmit={update} className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3 md:col-span-2">
                        <p
                            data-admin-breaking-article-label
                            className="text-sm font-medium"
                        >
                            {t('breakingNews.message_b765d00825')}
                        </p>
                        {selectedArticle && (
                            <p
                                data-admin-breaking-selected-article
                                className="rounded border bg-muted/40 p-3 text-sm"
                            >
                                {t('breakingNews.message_1f7911ee45', {
                                    title: selectedArticle.title,
                                })}
                            </p>
                        )}
                        <PublishedArticleSearch
                            onSelect={(article) => {
                                setSelectedArticle(article);
                                form.setData('article_id', article.id);
                            }}
                        />
                        {form.errors.article_id && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {form.errors.article_id}
                            </p>
                        )}
                    </div>
                    <div data-admin-breaking-headline-field>
                        <TextField
                            id={`breaking-${item.id}-headline`}
                            name="headline_override"
                            label={t('breakingNews.message_59dd469552')}
                            value={form.data.headline_override}
                            error={form.errors.headline_override}
                            onChange={(event) =>
                                form.setData(
                                    'headline_override',
                                    event.currentTarget.value,
                                )
                            }
                            maxLength={120}
                        />
                        <p aria-live="polite" data-admin-breaking-counter>
                            {formatNumber(form.data.headline_override.length)}/
                            {formatNumber(120)}
                        </p>
                    </div>
                    <SwitchField
                        id={`breaking-${item.id}-active`}
                        name="is_active"
                        label={t('breakingNews.message_0d0b7388ca')}
                        checked={form.data.is_active}
                        onChange={(event) =>
                            form.setData(
                                'is_active',
                                event.currentTarget.checked,
                            )
                        }
                    />
                    <DateTimeField
                        id={`breaking-${item.id}-starts-at`}
                        name="starts_at"
                        label={t('breakingNews.message_167a4a1ece')}
                        value={form.data.starts_at}
                        onChange={(value) => form.setData('starts_at', value)}
                    />
                    <DateTimeField
                        id={`breaking-${item.id}-ends-at`}
                        name="ends_at"
                        label={t('breakingNews.message_5f5c63c0c6')}
                        value={form.data.ends_at}
                        onChange={(value) => form.setData('ends_at', value)}
                    />
                    {form.errors.ends_at && (
                        <p role="alert" className="text-sm text-destructive">
                            {form.errors.ends_at}
                        </p>
                    )}
                    <div className="md:col-span-2">
                        <Button type="submit" disabled={form.processing}>
                            {t('breakingNews.message_5f44318a23')}
                        </Button>
                    </div>
                </form>
            )}
        </section>
    );
}

export default function BreakingNewsIndex({
    items,
}: {
    items: BreakingItem[];
}) {
    const { t, formatNumber } = useT();
    const { hasPermission } = useAdminPermissions();
    const [selectedArticle, setSelectedArticle] =
        useState<PublishedArticleOption | null>(null);
    const form = useForm<BreakingFormData>({
        article_id: null,
        headline_override: '',
        starts_at: null,
        ends_at: null,
        is_active: true,
    });
    useTrackUnsavedChanges(
        !form.processing &&
            (form.data.article_id !== null ||
                form.data.headline_override !== '' ||
                form.data.starts_at !== null ||
                form.data.ends_at !== null ||
                !form.data.is_active),
    );

    function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(breakingStore.url(), {
            onSuccess: () => {
                form.reset();
                setSelectedArticle(null);
            },
        });
    }

    return (
        <>
            <Head title={t('breakingNews.message_fe6bc2c866')} />
            <div data-admin-breaking-news className="space-y-6">
                <PageHeader
                    title={t('breakingNews.message_78ebfc6952')}
                    description={t('breakingNews.message_7b4235f9a3')}
                    actions={
                        <Button variant="outline" asChild>
                            <a
                                href={publicBreaking().url}
                                target="_blank"
                                rel="noreferrer"
                            >
                                {t('breakingNews.message_1b2aef37e4')}
                            </a>
                        </Button>
                    }
                />

                {hasPermission('breaking_news.create') && (
                    <section
                        data-admin-breaking-create
                        className="space-y-4 rounded-lg border p-5"
                    >
                        <h2 className="text-lg font-semibold">
                            {t('breakingNews.message_992698d052')}
                        </h2>
                        <form
                            onSubmit={create}
                            className="grid gap-4 md:grid-cols-2"
                        >
                            <div className="space-y-3 md:col-span-2">
                                {selectedArticle && (
                                    <p
                                        data-admin-breaking-selected-article
                                        className="rounded border bg-muted/40 p-3 text-sm"
                                    >
                                        {t('breakingNews.message_1f7911ee45', {
                                            title: selectedArticle.title,
                                        })}
                                    </p>
                                )}
                                <PublishedArticleSearch
                                    onSelect={(article) => {
                                        setSelectedArticle(article);
                                        form.setData('article_id', article.id);
                                    }}
                                />
                                {form.errors.article_id && (
                                    <p
                                        role="alert"
                                        className="text-sm text-destructive"
                                    >
                                        {form.errors.article_id}
                                    </p>
                                )}
                            </div>
                            <div data-admin-breaking-headline-field>
                                <TextField
                                    id="new-breaking-headline"
                                    name="headline_override"
                                    label={t('breakingNews.message_59dd469552')}
                                    value={form.data.headline_override}
                                    error={form.errors.headline_override}
                                    onChange={(event) =>
                                        form.setData(
                                            'headline_override',
                                            event.currentTarget.value,
                                        )
                                    }
                                    maxLength={120}
                                />
                                <p
                                    aria-live="polite"
                                    data-admin-breaking-counter
                                >
                                    {formatNumber(
                                        form.data.headline_override.length,
                                    )}
                                    /{formatNumber(120)}
                                </p>
                            </div>
                            <SwitchField
                                id="new-breaking-active"
                                name="is_active"
                                label={t('breakingNews.message_0d0b7388ca')}
                                checked={form.data.is_active}
                                onChange={(event) =>
                                    form.setData(
                                        'is_active',
                                        event.currentTarget.checked,
                                    )
                                }
                            />
                            <DateTimeField
                                id="new-breaking-starts-at"
                                name="starts_at"
                                label={t('breakingNews.message_167a4a1ece')}
                                value={form.data.starts_at}
                                onChange={(value) =>
                                    form.setData('starts_at', value)
                                }
                            />
                            <DateTimeField
                                id="new-breaking-ends-at"
                                name="ends_at"
                                label={t('breakingNews.message_5f5c63c0c6')}
                                value={form.data.ends_at}
                                onChange={(value) =>
                                    form.setData('ends_at', value)
                                }
                            />
                            {form.errors.ends_at && (
                                <p
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {form.errors.ends_at}
                                </p>
                            )}
                            <Button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    form.data.article_id === null
                                }
                                className="md:col-span-2 md:justify-self-start"
                            >
                                {t('breakingNews.message_152abf4ad0')}
                            </Button>
                        </form>
                    </section>
                )}

                <div data-admin-breaking-items>
                    {items.length > 0 ? (
                        hasPermission('breaking_news.reorder') ? (
                            <SortableList
                                items={items}
                                postUrl={breakingReorder.url()}
                                renderItem={(item) => (
                                    <BreakingItemEditor item={item} />
                                )}
                            />
                        ) : (
                            <div className="space-y-4">
                                {items.map((item) => (
                                    <BreakingItemEditor
                                        key={item.id}
                                        item={item}
                                    />
                                ))}
                            </div>
                        )
                    ) : (
                        <p
                            data-admin-breaking-empty
                            className="rounded-lg border border-dashed p-8 text-center text-muted-foreground"
                        >
                            {t('breakingNews.message_289543c6cf')}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
