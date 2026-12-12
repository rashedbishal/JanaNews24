import { useEffect, useState, type FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { TextareaField } from '@/components/admin/form-field';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    destroy,
    index,
    publish,
    archive,
    update,
} from '@/routes/admin/galleries';
import {
    destroy as removeGalleryItem,
    update as updateGalleryItem,
    store as addGalleryItems,
    reorder as reorderGalleryItems,
} from '@/routes/admin/galleries/items';
import { show as publicGallery } from '@/routes/public/gallery';

type GalleryItem = {
    id: number;
    media_id: number;
    url: string;
    alt: string | null;
    caption: string | null;
    credit: string | null;
};

type Gallery = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    cover_media_id: number | null;
    cover: { url: string; alt: string | null } | null;
    status: string;
    status_label: string;
    items: GalleryItem[];
};

type Props = { gallery: Gallery };

type GalleryForm = {
    title: string;
    slug: string;
    description: string;
    cover_media_id: number | null;
};

function GalleryItemEditor({
    item,
    galleryId,
}: {
    item: GalleryItem;
    galleryId: number;
}) {
    const form = useForm<{ caption: string }>({
        caption: item.caption ?? '',
    });

    useEffect(() => {
        form.setData('caption', item.caption ?? '');
    }, [item.caption]);

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.patch(
            updateGalleryItem.url({ gallery: galleryId, item: item.id }),
            {
                preserveScroll: true,
            },
        );
    }

    return (
        <div className="flex flex-col gap-3 sm:flex-row">
            <img
                src={item.url}
                alt={item.alt ?? ''}
                className="size-24 rounded object-cover"
            />
            <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm text-muted-foreground">
                    {item.credit || `মিডিয়া #${item.media_id}`}
                </p>
                <form onSubmit={save} className="flex gap-2">
                    <Input
                        value={form.data.caption}
                        onChange={(event) =>
                            form.setData('caption', event.currentTarget.value)
                        }
                        placeholder="ছবির ক্যাপশন"
                    />
                    <Button type="submit" size="sm" disabled={form.processing}>
                        সংরক্ষণ
                    </Button>
                </form>
            </div>
            <ConfirmDialog
                trigger={
                    <Button type="button" variant="destructive" size="sm">
                        সরান
                    </Button>
                }
                title="ছবিটি সরাবেন?"
                description="ছবিটি মিডিয়া লাইব্রেরি থেকে মুছবে না।"
                confirmLabel="গ্যালারি থেকে সরান"
                onConfirm={() =>
                    router.delete(
                        removeGalleryItem.url({
                            gallery: galleryId,
                            item: item.id,
                        }),
                    )
                }
            />
        </div>
    );
}

export default function GalleryEdit({ gallery }: Props) {
    const form = useForm<GalleryForm>({
        title: gallery.title,
        slug: gallery.slug,
        description: gallery.description ?? '',
        cover_media_id: gallery.cover_media_id,
    });
    const [coverPickerOpen, setCoverPickerOpen] = useState(false);
    const [itemsPickerOpen, setItemsPickerOpen] = useState(false);

    useEffect(() => {
        form.setData({
            title: gallery.title,
            slug: gallery.slug,
            description: gallery.description ?? '',
            cover_media_id: gallery.cover_media_id,
        });
    }, [
        gallery.title,
        gallery.slug,
        gallery.description,
        gallery.cover_media_id,
    ]);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(update.url({ gallery: gallery.id }), {
            preserveScroll: true,
        });
    }

    function selectCover(selection: MediaPickerItem | MediaPickerItem[]) {
        if (!Array.isArray(selection)) {
            form.setData('cover_media_id', selection.id);
        }

        setCoverPickerOpen(false);
    }

    function addItems(selection: MediaPickerItem | MediaPickerItem[]) {
        const selected = Array.isArray(selection) ? selection : [selection];
        const mediaIds = selected.map((item) => item.id);

        if (mediaIds.length > 0) {
            router.post(
                addGalleryItems.url({ gallery: gallery.id }),
                { media_ids: mediaIds },
                { preserveScroll: true },
            );
        }

        setItemsPickerOpen(false);
    }

    return (
        <>
            <Head title={`গ্যালারি: ${gallery.title}`} />
            <div className="space-y-6">
                <PageHeader
                    title={gallery.title}
                    description={`অবস্থা: ${gallery.status_label}`}
                    breadcrumbs={[
                        { title: 'গ্যালারি', href: index().url },
                        { title: gallery.title },
                    ]}
                    actions={
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                onClick={() =>
                                    router.post(
                                        publish.url({ gallery: gallery.id }),
                                    )
                                }
                                disabled={gallery.status === 'published'}
                            >
                                প্রকাশ
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    router.post(
                                        archive.url({ gallery: gallery.id }),
                                    )
                                }
                                disabled={gallery.status === 'archived'}
                            >
                                আর্কাইভ
                            </Button>
                            {gallery.status === 'published' && (
                                <Button asChild variant="outline">
                                    <a
                                        href={publicGallery.url({
                                            id: gallery.id,
                                            slug: gallery.slug,
                                        })}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        প্রকাশ্য গ্যালারি দেখুন
                                    </a>
                                </Button>
                            )}
                        </div>
                    }
                />
                <form
                    onSubmit={submit}
                    className="grid max-w-3xl gap-4 rounded-lg border p-4"
                >
                    <div className="grid gap-2">
                        <label htmlFor="gallery-title">শিরোনাম</label>
                        <Input
                            id="gallery-title"
                            value={form.data.title}
                            onChange={(event) =>
                                form.setData('title', event.currentTarget.value)
                            }
                            aria-invalid={Boolean(form.errors.title)}
                        />
                        {form.errors.title && (
                            <p className="text-sm text-destructive">
                                {form.errors.title}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-2">
                        <label htmlFor="gallery-slug">স্লাগ</label>
                        <Input
                            id="gallery-slug"
                            value={form.data.slug}
                            onChange={(event) =>
                                form.setData('slug', event.currentTarget.value)
                            }
                            aria-invalid={Boolean(form.errors.slug)}
                        />
                        {form.errors.slug && (
                            <p className="text-sm text-destructive">
                                {form.errors.slug}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-2">
                        <TextareaField
                            id="gallery-description"
                            name="description"
                            label="বিবরণ"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData(
                                    'description',
                                    event.currentTarget.value,
                                )
                            }
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        {gallery.cover && (
                            <img
                                src={gallery.cover.url}
                                alt={gallery.cover.alt ?? ''}
                                className="size-20 rounded object-cover"
                            />
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCoverPickerOpen(true)}
                        >
                            কভার ছবি নির্বাচন
                        </Button>
                        {form.errors.cover_media_id && (
                            <p className="text-sm text-destructive">
                                {form.errors.cover_media_id}
                            </p>
                        )}
                    </div>
                    <div>
                        <Button type="submit" disabled={form.processing}>
                            গ্যালারি সংরক্ষণ
                        </Button>
                    </div>
                </form>

                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-semibold">
                                গ্যালারির ছবি
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                টেনে ছবি সাজান; প্রতিটি ছবির ক্যাপশন সম্পাদনা করুন।
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setItemsPickerOpen(true)}
                        >
                            ছবি যোগ করুন
                        </Button>
                    </div>
                    {gallery.items.length > 0 ? (
                        <SortableList
                            items={gallery.items}
                            postUrl={reorderGalleryItems.url({
                                gallery: gallery.id,
                            })}
                            renderItem={(item) => (
                                <GalleryItemEditor
                                    item={item}
                                    galleryId={gallery.id}
                                />
                            )}
                        />
                    ) : (
                        <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                            এখনো কোনো ছবি যোগ করা হয়নি।
                        </p>
                    )}
                </section>
                <ConfirmDialog
                    trigger={<Button variant="destructive">গ্যালারি মুছুন</Button>}
                    title="গ্যালারি মুছবেন?"
                    description="গ্যালারি মুছে যাবে, তবে মিডিয়া লাইব্রেরির ছবিগুলো অক্ষত থাকবে।"
                    confirmLabel="গ্যালারি মুছুন"
                    onConfirm={() =>
                        router.delete(destroy.url({ gallery: gallery.id }))
                    }
                />
                <Button asChild variant="outline">
                    <Link href={index()}>গ্যালারি তালিকায় ফিরুন</Link>
                </Button>
            </div>
            <MediaPicker
                open={coverPickerOpen}
                onOpenChange={setCoverPickerOpen}
                onSelect={selectCover}
                type="image"
            />
            <MediaPicker
                open={itemsPickerOpen}
                onOpenChange={setItemsPickerOpen}
                onSelect={addItems}
                multiple
                type="image"
            />
        </>
    );
}
