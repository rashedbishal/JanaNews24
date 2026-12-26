import { toBanglaDigits } from '@/lib/bangla';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { selectClass } from '@/lib/control-styles';
import { useState, type FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { AdminAnimatedTabs } from '@/components/admin/animated-tabs';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/admin/status-badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/admin/pagination';
import {
    bulk as bulkRoute,
    index as indexRoute,
    update as updateRoute,
} from '@/routes/admin/comments';
import type { CommentStatus, Paginated } from '@/types';
import { useT } from '@/i18n';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';

type CommentRow = {
    id: number;
    article_id: number;
    article_title: string;
    parent_id: number | null;
    parent_excerpt: string | null;
    name: string;
    email: string | null;
    body: string;
    status: CommentStatus;
    status_label: string;
    moderation_note: string | null;
    moderator_name: string | null;
    created_at: string | null;
};

type Props = {
    comments: Paginated<CommentRow>;
    filters: {
        status: string;
        search: string;
        article_id: number | null;
    };
    counts: Record<string, number>;
    statuses: { value: CommentStatus; label: string }[];
    bulk_limit: number;
};

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    return parts.length > 1
        ? parts
              .slice(0, 2)
              .map((part) => Array.from(part)[0] ?? '')
              .join('')
        : Array.from(name.trim()).slice(0, 2).join('');
}

export function formatRelativeTime(value: string, locale: string): string {
    const difference = Date.parse(value) - Date.now();

    if (!Number.isFinite(difference)) {
        return value;
    }

    const seconds = Math.abs(difference) / 1000;
    const [unit, divisor] =
        seconds < 60
            ? (['second', 1] as const)
            : seconds < 3600
              ? (['minute', 60] as const)
              : seconds < 86400
                ? (['hour', 3600] as const)
                : seconds < 2592000
                  ? (['day', 86400] as const)
                  : seconds < 31536000
                    ? (['month', 2592000] as const)
                    : (['year', 31536000] as const);

    return new Intl.RelativeTimeFormat(locale === 'bn' ? 'bn' : 'en', {
        numeric: 'auto',
    }).format(Math.round(difference / 1000 / divisor), unit);
}

function ModerationForm({
    comment,
    statuses,
}: {
    comment: { id: number; status: string; moderation_note: string | null };
    statuses: { value: CommentStatus; label: string }[];
}) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const initial = {
        status: comment.status === 'pending' ? 'approved' : comment.status,
        note: comment.moderation_note ?? '',
    };
    const [values, setValues] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [processing, setProcessing] = useState(false);
    useTrackUnsavedChanges(
        !processing &&
            (values.status !== saved.status || values.note !== saved.note),
    );

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        router.patch(updateRoute({ comment: comment.id }).url, values, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setSaved(values),
        });
    }

    if (!hasPermission('comments.moderate')) {
        return null;
    }

    return (
        <form
            data-admin-comment-moderation
            onSubmit={submit}
            className="grid gap-3 border-t pt-3 sm:grid-cols-[12rem_1fr_auto]"
        >
            <div className="grid gap-1">
                <Label htmlFor={`status-${comment.id}`} className="sr-only">
                    {t('comments.message_7aa2c28d8d')}
                </Label>
                <select
                    id={`status-${comment.id}`}
                    value={values.status}
                    onChange={(event) =>
                        setValues({ ...values, status: event.target.value })
                    }
                    className={selectClass}
                >
                    {statuses.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </select>
            </div>
            <div className="grid gap-1">
                <Label htmlFor={`note-${comment.id}`} className="sr-only">
                    {t('comments.message_f6445cc4c0')}
                </Label>
                <Input
                    id={`note-${comment.id}`}
                    value={values.note}
                    onChange={(event) =>
                        setValues({ ...values, note: event.target.value })
                    }
                    maxLength={500}
                    placeholder={t('comments.message_d4fd501e54')}
                />
            </div>
            <Button type="submit" variant="outline" disabled={processing}>
                {t('comments.message_f0f7c2d0fb')}
            </Button>
        </form>
    );
}

export default function CommentsIndex({
    comments,
    filters,
    counts,
    statuses,
    bulk_limit,
}: Props) {
    const { t, formatDateTime, locale } = useT();
    const { hasPermission } = useAdminPermissions();
    const moderationStatuses: { value: CommentStatus; label: string }[] = [
        { value: 'approved', label: t('status.comment.approved') },
        { value: 'rejected', label: t('status.comment.rejected') },
        { value: 'spam', label: t('status.comment.spam') },
        { value: 'hidden', label: t('status.comment.hidden') },
    ];
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [search, setSearch] = useState(filters.search);
    const [articleId, setArticleId] = useState(
        filters.article_id === null ? '' : String(filters.article_id),
    );
    const [bulkStatus, setBulkStatus] = useState<CommentStatus>('approved');
    const [bulkNote, setBulkNote] = useState('');
    const [bulkError, setBulkError] = useState<string | null>(null);
    const limitExceededMessage = t('comments.bulk.limitExceeded', {
        limit: bulk_limit,
    });
    useTrackUnsavedChanges(selectedIds.length > 0 && bulkNote !== '');

    function applyFilters(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        router.get(
            indexRoute().url,
            {
                status: filters.status,
                search,
                article_id: articleId || '',
            },
            { preserveState: true, replace: true },
        );
    }

    function toggleSelected(commentId: number): void {
        if (selectedIds.includes(commentId)) {
            setSelectedIds(selectedIds.filter((id) => id !== commentId));
            setBulkError(null);
        } else if (selectedIds.length >= bulk_limit) {
            setBulkError(limitExceededMessage);
        } else {
            setSelectedIds([...selectedIds, commentId]);
            setBulkError(null);
        }
    }

    function togglePageSelection(checked: boolean): void {
        const pageIds = comments.data.map((comment) => comment.id);

        if (!checked) {
            setSelectedIds(selectedIds.filter((id) => !pageIds.includes(id)));
            setBulkError(null);
            return;
        }

        const additions = pageIds.filter((id) => !selectedIds.includes(id));
        const nextIds = [...selectedIds, ...additions];
        setSelectedIds(nextIds.slice(0, bulk_limit));
        setBulkError(nextIds.length > bulk_limit ? limitExceededMessage : null);
    }

    function moderateSelected(): void {
        setBulkError(null);
        router.post(
            bulkRoute().url,
            {
                ids: selectedIds,
                status: bulkStatus,
                note: bulkNote,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedIds([]);
                    setBulkNote('');
                    setBulkError(null);
                },
                onError: (errors) =>
                    setBulkError(
                        Object.values(errors).find(
                            (message): message is string =>
                                typeof message === 'string',
                        ) ?? t('comments.bulk.invalid'),
                    ),
            },
        );
    }

    return (
        <>
            <Head title={t('comments.message_b23fdff299')} />
            <div
                data-admin-comments
                data-has-selection={selectedIds.length > 0}
                className="space-y-6"
            >
                <PageHeader
                    title={t('comments.message_b23fdff299')}
                    description={t('comments.message_477bca8d38')}
                />

                <AdminAnimatedTabs
                    role="navigation"
                    aria-label={t('comments.message_7aa2c28d8d')}
                    data-admin-comment-tabs
                    className="flex flex-wrap gap-2"
                >
                    {[
                        {
                            value: 'all',
                            label: t('comments.message_dab366a429'),
                            count: counts.all ?? 0,
                        },
                        ...statuses.map((status) => ({
                            ...status,
                            count: counts[status.value] ?? 0,
                        })),
                    ].map((tab) => (
                        <Link
                            key={tab.value}
                            href={
                                indexRoute({
                                    query: {
                                        status: tab.value,
                                        search: filters.search || undefined,
                                        article_id:
                                            filters.article_id ?? undefined,
                                    },
                                }).url
                            }
                            aria-current={
                                filters.status === tab.value
                                    ? 'page'
                                    : undefined
                            }
                            data-active={filters.status === tab.value}
                            data-admin-tab-trigger
                            data-comment-status-tab={tab.value}
                            className={`rounded-md px-3 py-2 text-sm ${
                                filters.status === tab.value
                                    ? 'text-foreground'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                data-admin-comment-tab-count={tab.value}
                                data-pending={tab.value === 'pending'}
                            >
                                {locale === 'bn'
                                    ? toBanglaDigits(tab.count)
                                    : tab.count}
                            </span>
                        </Link>
                    ))}
                </AdminAnimatedTabs>

                <form
                    data-admin-comments-filters
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_12rem_auto]"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="comment-search">
                            {t('comments.message_abdf276cb7')}
                        </Label>
                        <Input
                            id="comment-search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            maxLength={100}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="article-filter">
                            {t('comments.message_c53ea0481f')}
                        </Label>
                        <Input
                            id="article-filter"
                            type="number"
                            min={1}
                            value={articleId}
                            onChange={(event) =>
                                setArticleId(event.target.value)
                            }
                        />
                    </div>
                    <div className="flex items-end">
                        <Button type="submit" variant="outline">
                            {t('comments.message_528c8838b3')}
                        </Button>
                    </div>
                </form>

                {hasPermission('comments.moderate') &&
                    selectedIds.length > 0 && (
                        <section
                            data-admin-comments-bulk
                            data-cap-exceeded={
                                bulkError === limitExceededMessage
                            }
                            className="flex flex-wrap items-end gap-3 rounded-lg border border-primary/40 p-4"
                        >
                            <p data-admin-comments-selected-count>
                                {t('comments.bulk.selectedCount', {
                                    count: selectedIds.length,
                                })}
                            </p>
                            <div className="grid gap-2">
                                <Label htmlFor="bulk-status">
                                    {t('comments.message_24e97fe5af')}
                                </Label>
                                <select
                                    id="bulk-status"
                                    value={bulkStatus}
                                    onChange={(event) =>
                                        setBulkStatus(
                                            event.target.value as CommentStatus,
                                        )
                                    }
                                    className={selectClass}
                                >
                                    {moderationStatuses.map((status) => (
                                        <option
                                            key={status.value}
                                            value={status.value}
                                        >
                                            {status.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid min-w-56 flex-1 gap-2">
                                <Label htmlFor="bulk-note">
                                    {t('comments.message_f6445cc4c0')}
                                </Label>
                                <Input
                                    id="bulk-note"
                                    value={bulkNote}
                                    onChange={(event) =>
                                        setBulkNote(event.target.value)
                                    }
                                    maxLength={500}
                                />
                            </div>
                            <Button type="button" onClick={moderateSelected}>
                                {t('comments.message_c622e503d4', {
                                    count: selectedIds.length,
                                })}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setSelectedIds([]);
                                    setBulkNote('');
                                    setBulkError(null);
                                }}
                            >
                                {t('comments.bulk.clear')}
                            </Button>
                            {bulkError && (
                                <p
                                    data-admin-comments-bulk-error
                                    role="alert"
                                    className="basis-full text-sm text-destructive"
                                >
                                    {bulkError}
                                </p>
                            )}
                        </section>
                    )}

                <div className="flex min-h-6 items-center gap-2 text-sm">
                    {hasPermission('comments.moderate') && (
                        <>
                            <input
                                id="select-page"
                                type="checkbox"
                                data-admin-comments-select-page
                                className="size-4 accent-primary"
                                checked={
                                    comments.data.length > 0 &&
                                    comments.data.every((comment) =>
                                        selectedIds.includes(comment.id),
                                    )
                                }
                                onChange={(event) =>
                                    togglePageSelection(event.target.checked)
                                }
                            />
                            <Label htmlFor="select-page">
                                {t('comments.message_5a2007924d')}
                            </Label>
                        </>
                    )}
                </div>

                {comments.data.length ? (
                    <div
                        key={filters.status}
                        data-admin-tab-content
                        data-admin-comment-list
                    >
                        <div data-admin-comment-rows>
                            {comments.data.map((comment) => (
                                <article
                                    key={comment.id}
                                    data-admin-comment-row
                                    data-selected={selectedIds.includes(
                                        comment.id,
                                    )}
                                    data-reply={comment.parent_id !== null}
                                >
                                    <div data-admin-comment-row-layout>
                                        {hasPermission('comments.moderate') && (
                                            <input
                                                type="checkbox"
                                                aria-label={t(
                                                    'comments.message_9280d47e22',
                                                    { p0: comment.id },
                                                )}
                                                checked={selectedIds.includes(
                                                    comment.id,
                                                )}
                                                onChange={() =>
                                                    toggleSelected(comment.id)
                                                }
                                                className="m-1 size-4 accent-primary"
                                            />
                                        )}
                                        <span
                                            data-admin-comment-avatar
                                            aria-hidden="true"
                                        >
                                            {initials(comment.name)}
                                        </span>
                                        <div data-admin-comment-content>
                                            <div data-admin-comment-heading>
                                                <div data-admin-comment-author>
                                                    <h2>{comment.name}</h2>
                                                    {comment.email && (
                                                        <span
                                                            data-admin-comment-email
                                                        >
                                                            {comment.email}
                                                        </span>
                                                    )}
                                                </div>
                                                <StatusBadge
                                                    kind="comment"
                                                    status={comment.status}
                                                />
                                            </div>
                                            <p data-admin-comment-article>
                                                {t(
                                                    'comments.message_e68bc94bb3',
                                                    {
                                                        title: comment.article_title,
                                                    },
                                                )}{' '}
                                                · #{comment.article_id}
                                            </p>
                                            {comment.parent_id !== null && (
                                                <p data-admin-comment-reply>
                                                    {t(
                                                        'comments.message_0770b9b571',
                                                        {
                                                            p0: comment.parent_id,
                                                        },
                                                    )}
                                                </p>
                                            )}
                                            {comment.parent_excerpt && (
                                                <blockquote
                                                    data-admin-comment-parent
                                                >
                                                    {comment.parent_excerpt}
                                                </blockquote>
                                            )}
                                            <p data-admin-comment-body>
                                                {comment.body}
                                            </p>
                                            {comment.created_at && (
                                                <time
                                                    data-admin-comment-time
                                                    dateTime={
                                                        comment.created_at
                                                    }
                                                    title={formatDateTime(
                                                        comment.created_at,
                                                    )}
                                                >
                                                    {formatRelativeTime(
                                                        comment.created_at,
                                                        locale,
                                                    )}
                                                </time>
                                            )}
                                            <ModerationForm
                                                comment={comment}
                                                statuses={moderationStatuses}
                                            />
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                        <Pagination {...comments} />
                    </div>
                ) : (
                    <p
                        key={filters.status}
                        data-admin-tab-content
                        data-admin-comments-empty
                        className="rounded-lg border p-8 text-center text-sm text-muted-foreground"
                    >
                        {t('comments.message_401f4f4a50')}
                    </p>
                )}
            </div>
        </>
    );
}
