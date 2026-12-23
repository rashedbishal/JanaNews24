import { CharCounter, countCharacters } from '@/components/admin/char-counter';
import { serializeSnapshot } from '@/hooks/use-unsaved-changes-guard';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { useEffect, useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { TextareaField } from '@/components/admin/form-field';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { Input } from '@/components/ui/input';
import { Video as VideoIcon } from 'lucide-react';
import {
    destroy as deleteVideo,
    store,
    update,
} from '@/routes/admin/external-videos';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';

type Video = {
    id: number;
    provider: 'youtube' | 'facebook';
    provider_label: string;
    provider_video_id: string;
    original_url: string;
    title: string;
    description: string | null;
    caption: string | null;
    credit: string | null;
    thumbnail_media_id: number | null;
    thumbnail_url: string | null;
    articles_count: number;
};

function ExternalVideoEditor({ video }: { video: Video }) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const form = useForm<{
        title: string;
        description: string;
        caption: string;
        credit: string;
        thumbnail_media_id: number | null;
    }>({
        title: video.title,
        description: video.description ?? '',
        caption: video.caption ?? '',
        credit: video.credit ?? '',
        thumbnail_media_id: video.thumbnail_media_id,
    });
    useTrackUnsavedChanges(
        !form.processing &&
            serializeSnapshot(form.data) !==
                serializeSnapshot({
                    title: video.title,
                    description: video.description ?? '',
                    caption: video.caption ?? '',
                    credit: video.credit ?? '',
                    thumbnail_media_id: video.thumbnail_media_id,
                }),
    );

    useEffect(() => {
        form.setData({
            title: video.title,
            description: video.description ?? '',
            caption: video.caption ?? '',
            credit: video.credit ?? '',
            thumbnail_media_id: video.thumbnail_media_id,
        });
    }, [
        video.title,
        video.description,
        video.caption,
        video.credit,
        video.thumbnail_media_id,
    ]);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(update.url({ externalVideo: video.id }), {
            preserveScroll: true,
        });
    }

    function chooseThumbnail(selection: MediaPickerItem | MediaPickerItem[]) {
        if (!Array.isArray(selection)) {
            form.setData('thumbnail_media_id', selection.id);
        }
    }

    return (
        <article
            data-admin-external-video
            data-provider={video.provider}
            className="space-y-4 rounded-lg border p-4"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">
                        <span
                            data-admin-provider-icon
                            data-provider={video.provider}
                        >
                            <VideoIcon className="size-4" />
                        </span>
                        {video.provider_label} ·{' '}
                        {t('media.message_ce158dce20', {
                            count: video.articles_count,
                        })}
                    </p>
                    <a
                        href={video.original_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline"
                    >
                        {t('media.message_067111f523')}
                    </a>
                </div>
                {hasPermission('videos.delete') &&
                    (video.articles_count > 0 ? (
                        <Button
                            type="button"
                            variant="destructive-outline"
                            size="sm"
                            disabled
                            data-admin-video-delete-disabled
                            title={t('media.external_video_delete_disabled')}
                        >
                            {t('media.message_8fe6f2ab05')}
                        </Button>
                    ) : (
                        <ConfirmDialog
                            trigger={
                                <Button
                                    type="button"
                                    variant="destructive-outline"
                                    size="sm"
                                >
                                    {t('media.message_8fe6f2ab05')}
                                </Button>
                            }
                            title={t('media.message_e6602b7a36')}
                            description={t('media.message_dd56c42f03')}
                            confirmLabel={t('media.message_3b9ded0d60')}
                            onConfirm={() =>
                                router.delete(
                                    deleteVideo.url({
                                        externalVideo: video.id,
                                    }),
                                    { preserveScroll: true },
                                )
                            }
                        />
                    ))}
            </div>
            {hasPermission('videos.edit') && (
                <form
                    data-admin-external-video-form
                    onSubmit={submit}
                    className="grid gap-4 md:grid-cols-2"
                >
                    <div className="grid gap-2">
                        <label htmlFor={`video-title-${video.id}`}>
                            {t('media.message_7b78b0f03c')}
                        </label>
                        <Input
                            id={`video-title-${video.id}`}
                            value={form.data.title}
                            onChange={(event) =>
                                form.setData('title', event.currentTarget.value)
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
                        <label htmlFor={`video-credit-${video.id}`}>
                            {t('media.message_aa6bb378c9')}
                        </label>
                        <Input
                            id={`video-credit-${video.id}`}
                            value={form.data.credit}
                            onChange={(event) =>
                                form.setData(
                                    'credit',
                                    event.currentTarget.value,
                                )
                            }
                            maxLength={100}
                        />
                        <CharCounter
                            count={countCharacters(form.data.credit)}
                            max={100}
                        />
                    </div>
                    <div className="grid gap-2">
                        <TextareaField
                            id={`video-caption-${video.id}`}
                            name={`caption-${video.id}`}
                            label={t('media.message_4ec8ac8437')}
                            maxLength={300}
                            value={form.data.caption}
                            onChange={(event) =>
                                form.setData(
                                    'caption',
                                    event.currentTarget.value,
                                )
                            }
                        />
                    </div>
                    <div className="grid gap-2">
                        <TextareaField
                            id={`video-description-${video.id}`}
                            name={`description-${video.id}`}
                            label={t('media.message_7a8a660435')}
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
                    <div className="flex flex-wrap items-center gap-3 md:col-span-2">
                        {video.thumbnail_url && (
                            <img
                                data-admin-video-thumbnail
                                src={video.thumbnail_url}
                                alt=""
                                className="aspect-video w-48 rounded-xl object-cover"
                            />
                        )}
                        <ThumbnailPicker onSelect={chooseThumbnail} />
                        <Button type="submit" disabled={form.processing}>
                            {t('media.message_2753e9d591')}
                        </Button>
                    </div>
                </form>
            )}
        </article>
    );
}

function ThumbnailPicker({
    onSelect,
}: {
    onSelect: (selection: MediaPickerItem | MediaPickerItem[]) => void;
}) {
    const { t } = useT();
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(true)}
            >
                {t('media.message_cde51fbabe')}
            </Button>
            <MediaPicker
                open={open}
                onOpenChange={setOpen}
                onSelect={(selection) => {
                    onSelect(selection);
                    setOpen(false);
                }}
                type="image"
            />
        </>
    );
}

type Props = {
    videos: Paginated<Video>;
};

export default function ExternalVideosIndex({ videos }: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const addForm = useForm<{ url: string }>({ url: '' });
    useTrackUnsavedChanges(addForm.data.url !== '' && !addForm.processing);

    function addVideo(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        addForm.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    }

    return (
        <>
            <Head title={t('media.message_8bf51bdd28')} />
            <div className="space-y-6" data-admin-external-videos>
                <PageHeader
                    title={t('media.message_8bf51bdd28')}
                    description={t('media.message_bb448deb01')}
                    breadcrumbs={[
                        { title: t('media.message_48ef08231d') },
                        { title: t('media.message_8bf51bdd28') },
                    ]}
                />
                {hasPermission('videos.create') && (
                    <form
                        data-admin-external-video-create
                        onSubmit={addVideo}
                        className="flex flex-wrap items-end gap-3 rounded-lg border p-4"
                    >
                        <div className="grid min-w-64 flex-1 gap-2">
                            <label htmlFor="external-video-url">
                                {t('media.message_756d2798e6')}
                            </label>
                            <Input
                                id="external-video-url"
                                type="url"
                                value={addForm.data.url}
                                onChange={(event) =>
                                    addForm.setData(
                                        'url',
                                        event.currentTarget.value,
                                    )
                                }
                                aria-invalid={Boolean(addForm.errors.url)}
                                placeholder="https://youtu.be/..."
                            />
                            {addForm.errors.url && (
                                <p className="text-sm text-destructive">
                                    {addForm.errors.url}
                                </p>
                            )}
                        </div>
                        <Button type="submit" disabled={addForm.processing}>
                            {t('media.message_f55792f477')}
                        </Button>
                    </form>
                )}
                {videos.data.length === 0 ? (
                    <EmptyState
                        title={t('media.message_258497fd3f')}
                        description={t('media.message_e084b310ef')}
                    />
                ) : (
                    <div className="space-y-4">
                        {videos.data.map((video) => (
                            <ExternalVideoEditor key={video.id} video={video} />
                        ))}
                    </div>
                )}
                <Pagination {...videos} />
            </div>
        </>
    );
}
