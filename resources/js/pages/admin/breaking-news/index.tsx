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
import {
    store as breakingStore,
    reorder as breakingReorder,
} from '@/routes/admin/breaking-news';
import {
    destroy as breakingDestroy,
    update as breakingUpdate,
} from '@/routes/admin/breaking-news';
import { breaking as publicBreaking } from '@/routes/public';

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

function BreakingItemEditor({ item }: { item: BreakingItem }) {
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
        <section className="space-y-4 rounded-lg border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="font-semibold">{item.article_title}</p>
                    {item.article_status !== 'published' && (
                        <p className="mt-1 text-sm text-amber-700">
                            সংবাদটি আর প্রকাশিত নয়। ব্রেকিং নিউজে সক্রিয় রাখতে প্রকাশিত
                            সংবাদ নির্বাচন করুন অথবা এন্ট্রিটি সরান।
                        </p>
                    )}
                </div>
                <ConfirmDialog
                    trigger={
                        <Button type="button" variant="destructive" size="sm">
                            মুছুন
                        </Button>
                    }
                    title="ব্রেকিং নিউজ এন্ট্রি মুছবেন?"
                    description="শুধু ব্রেকিং নিউজের এন্ট্রিটি মুছবে; মূল সংবাদ অক্ষত থাকবে।"
                    confirmLabel="এন্ট্রি মুছুন"
                    onConfirm={() =>
                        router.delete(
                            breakingDestroy.url({ breakingNews: item.id }),
                        )
                    }
                />
            </div>

            <form onSubmit={update} className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3 md:col-span-2">
                    <p className="text-sm font-medium">সংবাদ নির্বাচন</p>
                    {selectedArticle && (
                        <p className="rounded border bg-muted/40 p-3 text-sm">
                            নির্বাচিত: {selectedArticle.title}
                        </p>
                    )}
                    <PublishedArticleSearch
                        onSelect={(article) => {
                            setSelectedArticle(article);
                            form.setData('article_id', article.id);
                        }}
                    />
                    {form.errors.article_id && (
                        <p role="alert" className="text-sm text-destructive">
                            {form.errors.article_id}
                        </p>
                    )}
                </div>
                <TextField
                    id={`breaking-${item.id}-headline`}
                    name="headline_override"
                    label="বিকল্প শিরোনাম (ঐচ্ছিক)"
                    value={form.data.headline_override}
                    error={form.errors.headline_override}
                    onChange={(event) =>
                        form.setData(
                            'headline_override',
                            event.currentTarget.value,
                        )
                    }
                    maxLength={500}
                />
                <SwitchField
                    id={`breaking-${item.id}-active`}
                    name="is_active"
                    label="ব্রেকিং নিউজ সক্রিয়"
                    checked={form.data.is_active}
                    onChange={(event) =>
                        form.setData('is_active', event.currentTarget.checked)
                    }
                />
                <DateTimeField
                    id={`breaking-${item.id}-starts-at`}
                    name="starts_at"
                    label="শুরুর সময় (ঢাকা সময়)"
                    value={form.data.starts_at}
                    onChange={(value) => form.setData('starts_at', value)}
                />
                <DateTimeField
                    id={`breaking-${item.id}-ends-at`}
                    name="ends_at"
                    label="শেষের সময় (ঢাকা সময়)"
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
                        এন্ট্রি সংরক্ষণ
                    </Button>
                </div>
            </form>
        </section>
    );
}

export default function BreakingNewsIndex({
    items,
}: {
    items: BreakingItem[];
}) {
    const [selectedArticle, setSelectedArticle] =
        useState<PublishedArticleOption | null>(null);
    const form = useForm<BreakingFormData>({
        article_id: null,
        headline_override: '',
        starts_at: null,
        ends_at: null,
        is_active: true,
    });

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
            <Head title="ব্রেকিং নিউজ ব্যবস্থাপনা" />
            <div className="space-y-6">
                <PageHeader
                    title="ব্রেকিং নিউজ"
                    description="প্রকাশিত সংবাদ নির্বাচন করে ব্রেকিং টিকার সাজান ও সময় নির্ধারণ করুন।"
                    actions={
                        <Button variant="outline" asChild>
                            <a
                                href={publicBreaking().url}
                                target="_blank"
                                rel="noreferrer"
                            >
                                লাইভ ব্রেকিং পৃষ্ঠা
                            </a>
                        </Button>
                    }
                />

                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="text-lg font-semibold">নতুন ব্রেকিং এন্ট্রি</h2>
                    <form
                        onSubmit={create}
                        className="grid gap-4 md:grid-cols-2"
                    >
                        <div className="space-y-3 md:col-span-2">
                            {selectedArticle && (
                                <p className="rounded border bg-muted/40 p-3 text-sm">
                                    নির্বাচিত: {selectedArticle.title}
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
                        <TextField
                            id="new-breaking-headline"
                            name="headline_override"
                            label="বিকল্প শিরোনাম (ঐচ্ছিক)"
                            value={form.data.headline_override}
                            error={form.errors.headline_override}
                            onChange={(event) =>
                                form.setData(
                                    'headline_override',
                                    event.currentTarget.value,
                                )
                            }
                            maxLength={500}
                        />
                        <SwitchField
                            id="new-breaking-active"
                            name="is_active"
                            label="ব্রেকিং নিউজ সক্রিয়"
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
                            label="শুরুর সময় (ঢাকা সময়)"
                            value={form.data.starts_at}
                            onChange={(value) =>
                                form.setData('starts_at', value)
                            }
                        />
                        <DateTimeField
                            id="new-breaking-ends-at"
                            name="ends_at"
                            label="শেষের সময় (ঢাকা সময়)"
                            value={form.data.ends_at}
                            onChange={(value) => form.setData('ends_at', value)}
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
                                form.processing || form.data.article_id === null
                            }
                            className="md:col-span-2 md:justify-self-start"
                        >
                            ব্রেকিং নিউজ যোগ করুন
                        </Button>
                    </form>
                </section>

                {items.length > 0 ? (
                    <SortableList
                        items={items}
                        postUrl={breakingReorder.url()}
                        renderItem={(item) => (
                            <BreakingItemEditor item={item} />
                        )}
                    />
                ) : (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        কোনো ব্রেকিং নিউজ এন্ট্রি নেই।
                    </p>
                )}
            </div>
        </>
    );
}
