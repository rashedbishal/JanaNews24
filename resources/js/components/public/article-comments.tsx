import { useState } from 'react';
import { Form, Link } from '@inertiajs/react';
import CommentController from '@/actions/App/Domains/Engagement/Http/Controllers/Public/CommentController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Paginated } from '@/types';
import type { ReaderSummary } from '@/types/public';

type CommentItem = {
    id: number;
    name: string;
    body: string;
    created_at: string | null;
    replies: Omit<CommentItem, 'replies'>[];
};

type Props = {
    articleId: number;
    comments: Paginated<CommentItem>;
    enabled: boolean;
    reader: ReaderSummary | null;
};

function CommentForm({
    articleId,
    parentId,
    reader,
}: {
    articleId: number;
    parentId?: number;
    reader: ReaderSummary | null;
}) {
    return (
        <Form
            {...CommentController.store.form({ id: articleId })}
            options={{ preserveScroll: true }}
            resetOnSuccess
            className="space-y-3 rounded-md border p-4"
        >
            {({ processing, errors }) => (
                <>
                    {parentId !== undefined && (
                        <input
                            type="hidden"
                            name="parent_id"
                            value={parentId}
                        />
                    )}
                    <input
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="absolute -left-[10000px] h-px w-px overflow-hidden"
                    />
                    {!reader && (
                        <>
                            <div className="grid gap-2">
                                <Label
                                    htmlFor={`comment-name-${parentId ?? 'new'}`}
                                >
                                    নাম
                                </Label>
                                <Input
                                    id={`comment-name-${parentId ?? 'new'}`}
                                    name="name"
                                    autoComplete="name"
                                    maxLength={150}
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label
                                    htmlFor={`comment-email-${parentId ?? 'new'}`}
                                >
                                    ইমেইল (প্রকাশিত হবে না)
                                </Label>
                                <Input
                                    id={`comment-email-${parentId ?? 'new'}`}
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    maxLength={191}
                                    required
                                />
                                <InputError message={errors.email} />
                            </div>
                        </>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor={`comment-body-${parentId ?? 'new'}`}>
                            মন্তব্য
                        </Label>
                        <textarea
                            id={`comment-body-${parentId ?? 'new'}`}
                            name="body"
                            required
                            maxLength={5000}
                            rows={4}
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        />
                        <InputError message={errors.body} />
                        <InputError message={errors.parent_id} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                        মন্তব্য প্রকাশের আগে সম্পাদকীয় পর্যালোচনা করা হবে।
                    </p>
                    <Button type="submit" disabled={processing}>
                        {processing ? 'পাঠানো হচ্ছে…' : 'মন্তব্য পাঠান'}
                    </Button>
                </>
            )}
        </Form>
    );
}

export function ArticleComments({
    articleId,
    comments,
    enabled,
    reader,
}: Props) {
    const [replyTo, setReplyTo] = useState<number | null>(null);

    return (
        <section
            aria-labelledby="article-comments-heading"
            className="space-y-5 border-t pt-6"
        >
            <h2 id="article-comments-heading" className="text-xl font-bold">
                পাঠকের মন্তব্য ({comments.total})
            </h2>
            {enabled && reader && !reader.email_verified ? (
                <p className="rounded-md bg-muted p-4 text-sm">
                    মন্তব্য করতে আগে আপনার ইমেইল যাচাই করুন।
                </p>
            ) : enabled ? (
                <CommentForm articleId={articleId} reader={reader} />
            ) : (
                <p className="rounded-md bg-muted p-4 text-sm">
                    এই সংবাদে মন্তব্য গ্রহণ বন্ধ রয়েছে।
                </p>
            )}

            {comments.data.length ? (
                <div className="space-y-5">
                    {comments.data.map((comment) => (
                        <article
                            key={comment.id}
                            className="space-y-3 rounded-md border p-4"
                        >
                            <header className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="font-semibold">
                                    {comment.name}
                                </h3>
                                {comment.created_at && (
                                    <time
                                        dateTime={comment.created_at}
                                        className="text-xs text-muted-foreground"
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
                            </header>
                            <p className="break-words whitespace-pre-wrap">
                                {comment.body}
                            </p>
                            {enabled && (!reader || reader.email_verified) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        setReplyTo(
                                            replyTo === comment.id
                                                ? null
                                                : comment.id,
                                        )
                                    }
                                >
                                    উত্তর দিন
                                </Button>
                            )}
                            {replyTo === comment.id && (
                                <CommentForm
                                    articleId={articleId}
                                    parentId={comment.id}
                                    reader={reader}
                                />
                            )}
                            {comment.replies.map((reply) => (
                                <div
                                    key={reply.id}
                                    className="ml-4 space-y-2 border-l-2 pl-4 sm:ml-8"
                                >
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <h4 className="font-semibold">
                                            {reply.name}
                                        </h4>
                                        {reply.created_at && (
                                            <time
                                                dateTime={reply.created_at}
                                                className="text-xs text-muted-foreground"
                                            >
                                                {new Date(
                                                    reply.created_at,
                                                ).toLocaleString('bn-BD', {
                                                    timeZone: 'Asia/Dhaka',
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short',
                                                })}
                                            </time>
                                        )}
                                    </div>
                                    <p className="break-words whitespace-pre-wrap">
                                        {reply.body}
                                    </p>
                                </div>
                            ))}
                        </article>
                    ))}
                    <nav
                        aria-label="মন্তব্যের পৃষ্ঠা"
                        className="flex flex-wrap gap-2"
                    >
                        {comments.links.map((link, index) =>
                            link.url ? (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url}
                                    aria-current={
                                        link.active ? 'page' : undefined
                                    }
                                    className="rounded border px-3 py-1.5 text-sm hover:bg-muted"
                                >
                                    {link.label === '&laquo; Previous'
                                        ? 'আগের'
                                        : link.label === 'Next &raquo;'
                                          ? 'পরের'
                                          : link.label}
                                </Link>
                            ) : null,
                        )}
                    </nav>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">
                    এখনো কোনো অনুমোদিত মন্তব্য নেই।
                </p>
            )}
        </section>
    );
}
