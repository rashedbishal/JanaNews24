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

const moderationStatuses: { value: CommentStatus; label: string }[] = [
    { value: 'approved', label: 'অনুমোদন' },
    { value: 'rejected', label: 'প্রত্যাখ্যান' },
    { value: 'spam', label: 'স্প্যাম' },
    { value: 'hidden', label: 'লুকানো' },
];

export default function CommentsIndex({
    comments,
    filters,
    counts,
    statuses,
}: Props) {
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
            <Head title="মন্তব্য মডারেশন" />
            <div className="space-y-6">
                <PageHeader
                    title="মন্তব্য মডারেশন"
                    description="পাঠকের মন্তব্য যাচাই, অনুমোদন ও পরিচালনা করুন।"
                />

                <nav aria-label="মন্তব্যের অবস্থা" className="flex flex-wrap gap-2">
                    {[
                        { value: 'all', label: 'সব', count: counts.all ?? 0 },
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
                            মন্তব্য, নাম, ইমেইল বা সংবাদ খুঁজুন
                        </Label>
                        <Input
                            id="comment-search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            maxLength={100}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="article-filter">সংবাদ আইডি</Label>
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
                            খুঁজুন
                        </Button>
                    </div>
                </form>

                {selectedIds.length > 0 && (
                    <section className="flex flex-wrap items-end gap-3 rounded-lg border border-primary/40 p-4">
                        <div className="grid gap-2">
                            <Label htmlFor="bulk-status">নির্বাচিত মন্তব্য</Label>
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
                            <Label htmlFor="bulk-note">মডারেশন নোট</Label>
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
                            {selectedIds.length}টি মন্তব্যে প্রয়োগ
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
                    <Label htmlFor="select-page">এই পৃষ্ঠার সব মন্তব্য</Label>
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
                                        aria-label={`মন্তব্য ${comment.id} নির্বাচন`}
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
                                                {comment.status_label}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            সংবাদ: {comment.article_title} · #
                                            {comment.article_id}
                                            {comment.parent_id !== null &&
                                                ` · মন্তব্য #${comment.parent_id}-এর উত্তর`}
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
                                                {new Date(
                                                    comment.created_at,
                                                ).toLocaleString('bn-BD', {
                                                    timeZone: 'Asia/Dhaka',
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short',
                                                })}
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
                                                    মন্তব্যের অবস্থা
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
                                                    মডারেশন নোট
                                                </Label>
                                                <Input
                                                    id={`note-${comment.id}`}
                                                    name="note"
                                                    defaultValue={
                                                        comment.moderation_note ??
                                                        ''
                                                    }
                                                    maxLength={500}
                                                    placeholder="ঐচ্ছিক মডারেশন নোট"
                                                />
                                            </div>
                                            <Button
                                                type="submit"
                                                variant="outline"
                                            >
                                                সংরক্ষণ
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
                        এই ফিল্টারে কোনো মন্তব্য পাওয়া যায়নি।
                    </p>
                )}
            </div>
        </>
    );
}
