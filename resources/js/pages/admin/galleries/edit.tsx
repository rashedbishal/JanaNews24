import { CharCounter, countCharacters } from '@/components/admin/char-counter';
import { serializeSnapshot } from '@/hooks/use-unsaved-changes-guard';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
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
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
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
import { useT } from '@/i18n';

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
    status: 'draft' | 'published' | 'archived';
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
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const form = useForm<{ caption: string }>({
        caption: item.caption ?? '',
    });
    useTrackUnsavedChanges(
        form.data.caption !== (item.caption ?? '') && !form.processing,
    );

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
        <div
            data-admin-gallery-item-content
            className="flex flex-col gap-3 sm:flex-row"
        >
            <img
                data-admin-gallery-item-image
                src={item.url}
                alt={item.alt ?? ''}
                className="aspect-square size-24 rounded object-cover"
            />
            <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm text-muted-foreground">
                    {item.credit ||
                        t('galleries.message_e164b75989', {
                            p0: item.media_id,
                        })}
                </p>
                {hasPermission('galleries.items.edit') && (
                    <form onSubmit={save} className="grid gap-1">
                        <div className="flex gap-2">
                            <Input
                                value={form.data.caption}
                                onChange={(event) =>
                                    form.setData(
                                        'caption',
                                        event.currentTarget.value,
                                    )
                                }
                                maxLength={300}
                                aria-label={t('galleries.message_2a2b9d5613')}
                                placeholder={t('galleries.message_2a2b9d5613')}
                            />
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing}
                            >
                                {t('galleries.message_a84738fef8')}
                            </Button>
                        </div>
                        <CharCounter
                            count={countCharacters(form.data.caption)}
                            max={300}
                        />
                    </form>
                )}
            </div>
            {hasPermission('galleries.items.remove') && (
                <ConfirmDialog
                    trigger={
                        <Button
                            type="button"
                            variant="destructive-outline"
                            size="sm"
                        >
                            {t('galleries.message_6829f55db4')}
                        </Button>
                    }
                    title={t('galleries.message_4b71bc5e68')}
                    description={t('galleries.message_2793a86738')}
                    confirmLabel={t('galleries.message_2903211a22')}
                    onConfirm={() =>
                        router.delete(
                            removeGalleryItem.url({
                                gallery: galleryId,
                                item: item.id,
                            }),
                        )
                    }
                />
            )}
        </div>
    );
}

export default function GalleryEdit({ gallery }: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const galleryStatusKeys = {
        draft: 'status.gallery.draft',
        published: 'status.gallery.published',
        archived: 'status.gallery.archived',
    } as const;
    const form = useForm<GalleryForm>({
        title: gallery.title,
        slug: gallery.slug,
        description: gallery.description ?? '',
        cover_media_id: gallery.cover_media_id,
    });
    const [coverPickerOpen, setCoverPickerOpen] = useState(false);
    const [itemsPickerOpen, setItemsPickerOpen] = useState(false);
    useTrackUnsavedChanges(
        !form.processing &&
            serializeSnapshot(form.data) !==
                serializeSnapshot({
                    title: gallery.title,
                    slug: gallery.slug,
                    description: gallery.description ?? '',
                    cover_media_id: gallery.cover_media_id,
                }),
    );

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
            <Head
                title={t('galleries.message_49870f2c6a', { p0: gallery.title })}
            />
            <div className="space-y-6" data-admin-gallery-editor>
                <div data-admin-gallery-page-header>
                    <PageHeader
                        title={gallery.title}
                        description={t('galleries.message_c54a2c6b92', {
                            p0: t(galleryStatusKeys[gallery.status]),
                        })}
                        breadcrumbs={[
                            {
                                title: t('galleries.message_3ac23aff2d'),
                                href: index().url,
                            },
                            { title: gallery.title },
                        ]}
                        actions={
                            <div className="flex flex-wrap gap-2">
                                {hasPermission('galleries.publish') && (
                                    <Button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                publish.url({
                                                    gallery: gallery.id,
                                                }),
                                            )
                                        }
                                        disabled={
                                            gallery.status === 'published'
                                        }
                                    >
                                        {t('galleries.message_d32d3caa5b')}
                                    </Button>
                                )}
                                {hasPermission('galleries.archive') && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            router.post(
                                                archive.url({
                                                    gallery: gallery.id,
                                                }),
                                            )
                                        }
                                        disabled={gallery.status === 'archived'}
                                    >
                                        {t('galleries.message_2bff747077')}
                                    </Button>
                                )}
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
                                            {t('galleries.message_51b7628f64')}
                                        </a>
                                    </Button>
                                )}
                            </div>
                        }
                    />
                </div>
                {hasPermission('galleries.edit') && (
                    <form
                        data-admin-gallery-details
                        onSubmit={submit}
                        className="grid max-w-3xl gap-4 rounded-lg border p-4"
                    >
                        <div className="grid gap-2">
                            <label htmlFor="gallery-title">
                                {t('galleries.message_3d26e770ac')}
                            </label>
                            <Input
                                id="gallery-title"
                                value={form.data.title}
                                onChange={(event) =>
                                    form.setData(
                                        'title',
                                        event.currentTarget.value,
                                    )
                                }
                                maxLength={120}
                                aria-invalid={Boolean(form.errors.title)}
                            />
                            <CharCounter
                                count={countCharacters(form.data.title)}
                                max={120}
                            />
                            {form.errors.title && (
                                <p className="text-sm text-destructive">
                                    {form.errors.title}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <label htmlFor="gallery-slug">
                                {t('galleries.message_fe4e2063bd')}
                            </label>
                            <Input
                                id="gallery-slug"
                                value={form.data.slug}
                                onChange={(event) =>
                                    form.setData(
                                        'slug',
                                        event.currentTarget.value,
                                    )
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
                                label={t('galleries.message_e9a22eb8ea')}
                                maxLength={1000}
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
                                {t('galleries.message_e9d7616d4f')}
                            </Button>
                            {form.errors.cover_media_id && (
                                <p className="text-sm text-destructive">
                                    {form.errors.cover_media_id}
                                </p>
                            )}
                        </div>
                        <div>
                            <Button type="submit" disabled={form.processing}>
                                {t('galleries.message_77ca67ddf1')}
                            </Button>
                        </div>
                    </form>
                )}

                <section data-admin-gallery-photos className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-semibold">
                                {t('galleries.message_97de0673f1')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {t('galleries.message_b32e0e843f')}
                            </p>
                        </div>
                        {hasPermission('galleries.items.add') && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setItemsPickerOpen(true)}
                            >
                                {t('galleries.message_614da2debf')}
                            </Button>
                        )}
                    </div>
                    {gallery.items.length > 0 &&
                    hasPermission('galleries.items.reorder') ? (
                        <div data-admin-gallery-items>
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
                        </div>
                    ) : gallery.items.length > 0 ? (
                        <div data-admin-gallery-items className="space-y-3">
                            {gallery.items.map((item) => (
                                <GalleryItemEditor
                                    key={item.id}
                                    item={item}
                                    galleryId={gallery.id}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                            {t('galleries.message_dd2c97abca')}
                        </p>
                    )}
                </section>
                <div
                    data-admin-gallery-actions
                    className="flex flex-wrap items-center gap-3"
                >
                    {hasPermission('galleries.delete') && (
                        <ConfirmDialog
                            trigger={
                                <Button variant="destructive">
                                    {t('galleries.message_d4dee7dc37')}
                                </Button>
                            }
                            title={t('galleries.message_6866ff87f4')}
                            description={t('galleries.message_8123a47426')}
                            confirmLabel={t('galleries.message_d4dee7dc37')}
                            onConfirm={() =>
                                router.delete(
                                    destroy.url({ gallery: gallery.id }),
                                )
                            }
                        />
                    )}
                    <Button asChild variant="outline">
                        <Link href={index()}>
                            {t('galleries.message_a59021c073')}
                        </Link>
                    </Button>
                </div>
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
