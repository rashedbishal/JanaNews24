import { useState, type FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/admin/pagination';
import {
    bulk as bulkRoute,
    index as indexRoute,
    update as updateRoute,
} from '@/routes/admin/comments';
import type { CommentStatus, Paginated } from '@/types';
import { useT, type TranslationKey } from '@/i18n';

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
};

export default function CommentsIndex({
    comments,
    filters,
    counts,
    statuses,
}: Props) {
    const { t, formatDateTime } = useT();
    const commentStatusKeys: Record<CommentStatus, TranslationKey> = {
        pending: 'status.comment.pending',
        approved: 'status.comment.approved',
        rejected: 'status.comment.rejected',
        spam: 'status.comment.spam',
        hidden: 'status.comment.hidden',
    };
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
        setSelectedIds((ids) =>
            ids.includes(commentId)
                ? ids.filter((id) => id !== commentId)
                : [...ids, commentId],
        );
    }

    function moderateOne(
        commentId: number,
        status: string,
        note: string,
    ): void {
        router.patch(
            updateRoute({ comment: commentId }).url,
            { status, note },
            { preserveScroll: true },
        );
    }

    function moderateSelected(): void {
        router.post(
            bulkRoute().url,
            {
                comment_ids: selectedIds,
                status: bulkStatus,
                note: bulkNote,
            },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    }

    return (
        <>
            <Head title={t('comments.message_b23fdff299')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('comments.message_b23fdff299')}
                    description={t('comments.message_477bca8d38')}
                />

                <nav
                    aria-label={t('comments.message_7aa2c28d8d')}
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
                            className={`rounded-md border px-3 py-2 text-sm ${
                                filters.status === tab.value
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                            }`}
                        >
                            {tab.label} ({tab.count})
                        </Link>
                    ))}
                </nav>

                <form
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

                {selectedIds.length > 0 && (
                    <section className="flex flex-wrap items-end gap-3 rounded-lg border border-primary/40 p-4">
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
                                className="h-9 rounded-md border bg-background px-3 text-sm"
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
                    </section>
                )}

                <div className="flex items-center gap-2 text-sm">
                    <input
                        id="select-page"
                        type="checkbox"
                        checked={
                            comments.data.length > 0 &&
                            comments.data.every((comment) =>
                                selectedIds.includes(comment.id),
                            )
                        }
                        onChange={(event) =>
                            setSelectedIds((ids) =>
                                event.target.checked
                                    ? Array.from(
                                          new Set([
                                              ...ids,
                                              ...comments.data.map(
                                                  (comment) => comment.id,
                                              ),
                                          ]),
                                      )
                                    : ids.filter(
                                          (id) =>
                                              !comments.data.some(
                                                  (comment) =>
                                                      comment.id === id,
                                              ),
                                      ),
                            )
                        }
                    />
                    <Label htmlFor="select-page">
                        {t('comments.message_5a2007924d')}
                    </Label>
                </div>

                {comments.data.length ? (
                    <div className="space-y-4">
                        {comments.data.map((comment) => (
                            <article
                                key={comment.id}
                                className="space-y-4 rounded-lg border p-4"
                            >
                                <div className="flex items-start gap-3">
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
                                        className="mt-1"
                                    />
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <h2 className="font-semibold">
                                                {comment.name}
                                                {comment.email && (
                                                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                                                        {comment.email}
                                                    </span>
                                                )}
                                            </h2>
                                            <span className="rounded-full bg-muted px-2 py-1 text-xs">
                                                {t(
                                                    commentStatusKeys[
                                                        comment.status
                                                    ],
                                                )}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {t('comments.message_e68bc94bb3', {
                                                title: comment.article_title,
                                            })}{' '}
                                            · #{comment.article_id}
                                            {comment.parent_id !== null &&
                                                t(
                                                    'comments.message_0770b9b571',
                                                    { p0: comment.parent_id },
                                                )}
                                        </p>
                                        {comment.parent_excerpt && (
                                            <blockquote className="border-l-2 pl-3 text-sm text-muted-foreground">
                                                {comment.parent_excerpt}
                                            </blockquote>
                                        )}
                                        <p className="break-words whitespace-pre-wrap">
                                            {comment.body}
                                        </p>
                                        {comment.created_at && (
                                            <time
                                                dateTime={comment.created_at}
                                                className="block text-xs text-muted-foreground"
                                            >
                                                {formatDateTime(
                                                    comment.created_at,
                                                )}
                                            </time>
                                        )}
                                        <form
                                            onSubmit={(event) => {
                                                event.preventDefault();
                                                const statusField =
                                                    event.currentTarget.elements.namedItem(
                                                        'status',
                                                    );
                                                const noteField =
                                                    event.currentTarget.elements.namedItem(
                                                        'note',
                                                    );

                                                if (
                                                    statusField instanceof
                                                        HTMLSelectElement &&
                                                    noteField instanceof
                                                        HTMLInputElement
                                                ) {
                                                    moderateOne(
                                                        comment.id,
                                                        statusField.value,
                                                        noteField.value,
                                                    );
                                                }
                                            }}
                                            className="grid gap-3 border-t pt-3 sm:grid-cols-[12rem_1fr_auto]"
                                        >
                                            <div className="grid gap-1">
                                                <Label
                                                    htmlFor={`status-${comment.id}`}
                                                    className="sr-only"
                                                >
                                                    {t(
                                                        'comments.message_7aa2c28d8d',
                                                    )}
                                                </Label>
                                                <select
                                                    id={`status-${comment.id}`}
                                                    name="status"
                                                    defaultValue={
                                                        comment.status ===
                                                        'pending'
                                                            ? 'approved'
                                                            : comment.status
                                                    }
                                                    className="h-9 rounded-md border bg-background px-3 text-sm"
                                                >
                                                    {moderationStatuses.map(
                                                        (status) => (
                                                            <option
                                                                key={
                                                                    status.value
                                                                }
                                                                value={
                                                                    status.value
                                                                }
                                                            >
                                                                {status.label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </div>
                                            <div className="grid gap-1">
                                                <Label
                                                    htmlFor={`note-${comment.id}`}
                                                    className="sr-only"
                                                >
                                                    {t(
                                                        'comments.message_f6445cc4c0',
                                                    )}
                                                </Label>
                                                <Input
                                                    id={`note-${comment.id}`}
                                                    name="note"
                                                    defaultValue={
                                                        comment.moderation_note ??
                                                        ''
                                                    }
                                                    maxLength={500}
                                                    placeholder={t(
                                                        'comments.message_d4fd501e54',
                                                    )}
                                                />
                                            </div>
                                            <Button
                                                type="submit"
                                                variant="outline"
                                            >
                                                {t(
                                                    'comments.message_f0f7c2d0fb',
                                                )}
                                            </Button>
                                        </form>
                                    </div>
                                </div>
                            </article>
                        ))}
                        <Pagination {...comments} />
                    </div>
                ) : (
                    <p className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
                        {t('comments.message_401f4f4a50')}
                    </p>
                )}
            </div>
        </>
    );
}
