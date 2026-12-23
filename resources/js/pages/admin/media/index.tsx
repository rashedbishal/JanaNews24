import { CharCounter, countCharacters } from '@/components/admin/char-counter';
import { textareaClass } from '@/lib/control-styles';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { requestErrorMessage } from '@/lib/request-error';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { FileText, Image, Pencil, Upload, Video } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { EmptyState } from '@/components/admin/empty-state';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { MediaImage } from '@/components/admin/media-image';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { index, update, destroy } from '@/routes/admin/media';
import {
    areMediaUploadFilesValid,
    mediaUploadAccept,
    type UploadableMediaType,
} from '@/lib/media-validation';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';
import { useMediaUpload } from '@/hooks/use-media-upload';

type MediaItem = {
    id: number;
    url: string;
    variants: Record<string, string>;
    original_name: string;
    file_name: string;
    media_type: 'image' | 'video' | 'document';
    type_label: string;
    mime_type: string;
    file_size: number;
    width: number | null;
    height: number | null;
    alt_text: string | null;
    caption: string | null;
    credit: string | null;
    uploader_name: string | null;
    can_edit: boolean;
    created_at: string | null;
};

type Props = {
    media: Paginated<MediaItem>;
    filters: { type: string; search: string };
    mediaTypes: { value: string; label: string }[];
    canUpload: boolean;
    canDelete: boolean;
};

const icons = {
    image: Image,
    video: Video,
    document: FileText,
};

function formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaIndex({
    media,
    filters,
    mediaTypes,
    canUpload,
    canDelete,
}: Props) {
    const { t } = useT();
    const uploader = useMediaUpload();
    const filterDefinitions = useMemo<FilterDefinition[]>(
        () => [
            {
                key: 'search',
                label: t('media.message_a48bdb8136'),
                type: 'search',
                placeholder: t('media.message_6d8a29477f'),
            },
            {
                key: 'type',
                label: t('media.message_d80ff07c93'),
                type: 'select',
                options: mediaTypes,
            },
        ],
        [mediaTypes],
    );
    // The browser keeps its own file list; a new key empties it again.
    const [fileInputKey, setFileInputKey] = useState(0);
    const fileInput = useRef<HTMLInputElement>(null);
    const uploadForm = useForm<{
        type: UploadableMediaType;
        files: File[];
    }>({ type: 'image', files: [] });
    const [clientUploadError, setClientUploadError] = useState<string | null>(
        null,
    );
    const uploadError =
        clientUploadError ??
        uploadForm.errors.files ??
        Object.entries(uploadForm.errors).find(([key]) =>
            key.startsWith('files.'),
        )?.[1];
    const metadataForm = useForm<{
        alt_text: string;
        caption: string;
        credit: string;
    }>({ alt_text: '', caption: '', credit: '' });
    const [editing, setEditing] = useState<MediaItem | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    useTrackUnsavedChanges(
        editOpen &&
            editing !== null &&
            !metadataForm.processing &&
            (metadataForm.data.alt_text !== (editing.alt_text ?? '') ||
                metadataForm.data.caption !== (editing.caption ?? '') ||
                metadataForm.data.credit !== (editing.credit ?? '')),
    );

    function upload(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (
            !areMediaUploadFilesValid(
                uploadForm.data.files,
                uploadForm.data.type,
            )
        ) {
            setClientUploadError(
                uploadForm.data.files.length === 0
                    ? t('media.error.chooseFile')
                    : t('media.error.invalidFileType'),
            );

            return;
        }

        setClientUploadError(null);
        void (async () => {
            setClientUploadError(null);
            try {
                for (const file of uploadForm.data.files) {
                    await uploader.upload(file, uploadForm.data.type);
                }
                uploadForm.reset();
                setFileInputKey((key) => key + 1);
                toast.success(t('media.upload.complete'));
                router.reload({ only: ['media'] });
            } catch (cause) {
                setClientUploadError(
                    requestErrorMessage(
                        cause,
                        t('media.message_cb95e21af7'),
                        t('common.error.offline'),
                    ),
                );
            }
        })();
    }

    function edit(item: MediaItem): void {
        setEditing(item);
        metadataForm.setData({
            alt_text: item.alt_text ?? '',
            caption: item.caption ?? '',
            credit: item.credit ?? '',
        });
        setEditOpen(true);
    }

    function saveMetadata(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (!editing) {
            return;
        }

        metadataForm.put(update.url({ media: editing.id }), {
            preserveScroll: true,
            onSuccess: () => setEditOpen(false),
        });
    }

    return (
        <>
            <Head title={t('media.message_05dfa686bb')} />
            <div className="space-y-6" data-admin-media-library>
                <PageHeader
                    title={t('media.message_05dfa686bb')}
                    description={t('media.message_fc8f06839c')}
                    breadcrumbs={[{ title: t('media.message_05dfa686bb') }]}
                />

                {canUpload && (
                    <form
                        onSubmit={upload}
                        data-admin-media-upload
                        className="flex flex-wrap items-end gap-3 rounded-lg border p-4"
                    >
                        <div className="grid min-w-64 flex-1 gap-2">
                            <label
                                htmlFor="media-files"
                                className="text-sm font-medium"
                            >
                                {t('media.message_eaff0dc838')}
                            </label>
                            <div
                                role="group"
                                aria-label={t('media.message_d80ff07c93')}
                                className="flex gap-2"
                            >
                                <Button
                                    type="button"
                                    variant={
                                        uploadForm.data.type === 'image'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    aria-pressed={
                                        uploadForm.data.type === 'image'
                                    }
                                    onClick={() => {
                                        uploadForm.setData('type', 'image');
                                        uploadForm.setData('files', []);
                                        setFileInputKey((key) => key + 1);
                                        setClientUploadError(null);
                                    }}
                                >
                                    <Image />
                                    {t('media.upload.image')}
                                </Button>
                                <Button
                                    type="button"
                                    variant={
                                        uploadForm.data.type === 'video'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    aria-pressed={
                                        uploadForm.data.type === 'video'
                                    }
                                    onClick={() => {
                                        uploadForm.setData('type', 'video');
                                        uploadForm.setData('files', []);
                                        setFileInputKey((key) => key + 1);
                                        setClientUploadError(null);
                                    }}
                                >
                                    <Video />
                                    {t('media.upload.video')}
                                </Button>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => fileInput.current?.click()}
                                >
                                    <Upload />
                                    {t('media.upload.choose')}
                                </Button>
                                <span
                                    className="text-sm text-muted-foreground"
                                    aria-live="polite"
                                >
                                    {uploadForm.data.files.length === 0
                                        ? t('media.upload.noneChosen')
                                        : uploadForm.data.files.length === 1
                                          ? uploadForm.data.files[0].name
                                          : t('media.upload.chosenCount', {
                                                count: uploadForm.data.files
                                                    .length,
                                            })}
                                </span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {t('media.upload.resumableHint')}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {t('media.upload.maxSize', {
                                    limit:
                                        uploadForm.data.type === 'image'
                                            ? uploader.limits.imageMb
                                            : uploader.limits.videoMb,
                                })}
                            </p>
                            <Input
                                key={fileInputKey}
                                ref={fileInput}
                                id="media-files"
                                className="sr-only"
                                type="file"
                                multiple
                                accept={mediaUploadAccept(uploadForm.data.type)}
                                onChange={(event) => {
                                    const files = Array.from(
                                        event.currentTarget.files ?? [],
                                    );
                                    event.currentTarget.value = '';
                                    uploadForm.setData('files', files);
                                    setClientUploadError(
                                        files.length > 0 &&
                                            !areMediaUploadFilesValid(
                                                files,
                                                uploadForm.data.type,
                                            )
                                            ? t('media.error.invalidFileType')
                                            : null,
                                    );
                                }}
                                aria-invalid={Boolean(uploadError)}
                            />
                            {uploadError && (
                                <p
                                    data-admin-media-upload-error
                                    className="text-sm text-destructive"
                                >
                                    {uploadError}
                                </p>
                            )}
                            {uploader.uploading && (
                                <div
                                    data-admin-media-upload-progress
                                    className="space-y-2"
                                    aria-live="polite"
                                >
                                    <div className="flex items-center justify-between gap-3 text-sm">
                                        <span>
                                            {t('media.upload.progress', {
                                                percent: uploader.percent,
                                            })}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {t('media.upload.speed', {
                                                speed: Math.round(
                                                    uploader.bytesPerSecond /
                                                        1024,
                                                ),
                                            })}
                                        </span>
                                    </div>
                                    <progress
                                        className="h-2 w-full accent-primary"
                                        max={100}
                                        value={uploader.percent}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={uploader.cancel}
                                    >
                                        {t('media.upload.cancel')}
                                    </Button>
                                </div>
                            )}
                        </div>
                        <Button
                            type="submit"
                            disabled={
                                uploader.uploading ||
                                uploadForm.data.files.length === 0
                            }
                        >
                            <Upload />
                            {uploader.uploading
                                ? t('media.message_07b050ba63')
                                : t('media.message_faa9383d4f')}
                        </Button>
                    </form>
                )}

                <FilterBar
                    url={index.url()}
                    filters={filterDefinitions}
                    initialValues={filters}
                />

                {media.data.length === 0 ? (
                    <EmptyState
                        title={t('media.message_3c2587ebf2')}
                        description={t('media.message_50637980c1')}
                        icon={Image}
                    />
                ) : (
                    <>
                        <div
                            data-admin-media-grid
                            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                        >
                            {media.data.map((item) => {
                                const Icon = icons[item.media_type];

                                return (
                                    <Card
                                        key={item.id}
                                        data-admin-media-tile={item.media_type}
                                        className="overflow-hidden py-0"
                                    >
                                        <div
                                            data-admin-media-preview
                                            className="relative grid aspect-[4/3] place-items-center bg-muted"
                                        >
                                            {item.media_type === 'image' ? (
                                                <MediaImage
                                                    src={item.url}
                                                    variants={item.variants}
                                                    alt={
                                                        item.alt_text ??
                                                        item.original_name
                                                    }
                                                    className="size-full object-cover"
                                                />
                                            ) : (
                                                <Icon className="size-12 text-muted-foreground" />
                                            )}
                                            <p
                                                data-admin-media-preview-name
                                                className="truncate"
                                                title={item.original_name}
                                            >
                                                {item.original_name}
                                            </p>
                                        </div>
                                        <CardContent
                                            data-admin-media-tile-content
                                            className="space-y-3 p-4"
                                        >
                                            <div
                                                data-admin-media-meta
                                                className="min-w-0"
                                            >
                                                <p className="text-xs text-muted-foreground">
                                                    <span data-admin-media-type>
                                                        {item.type_label}
                                                    </span>
                                                    {' · '}
                                                    {formatSize(item.file_size)}
                                                    {item.width && item.height
                                                        ? ` · ${item.width} × ${item.height}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <div
                                                data-admin-media-actions
                                                className="flex flex-wrap justify-end gap-2"
                                            >
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <a
                                                        href={item.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        {t(
                                                            'media.message_658a637f9e',
                                                        )}
                                                    </a>
                                                </Button>
                                                {item.can_edit && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            edit(item)
                                                        }
                                                    >
                                                        <Pencil />
                                                        {t(
                                                            'media.message_d02c1de037',
                                                        )}
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <ConfirmDialog
                                                        trigger={
                                                            <Button
                                                                variant="destructive-outline"
                                                                size="sm"
                                                            >
                                                                {t(
                                                                    'media.message_3b9a69b6e0',
                                                                )}
                                                            </Button>
                                                        }
                                                        title={t(
                                                            'media.message_3422571c1c',
                                                        )}
                                                        description={t(
                                                            'media.message_1ec73f578a',
                                                        )}
                                                        confirmLabel={t(
                                                            'media.message_3b9a69b6e0',
                                                        )}
                                                        onConfirm={() =>
                                                            router.delete(
                                                                destroy.url({
                                                                    media: item.id,
                                                                }),
                                                                {
                                                                    preserveScroll: true,
                                                                    onError: (
                                                                        errors,
                                                                    ) =>
                                                                        toast.error(
                                                                            Object.values(
                                                                                errors,
                                                                            ).join(
                                                                                ' ',
                                                                            ) ||
                                                                                t(
                                                                                    'media.message_dd4a21db82',
                                                                                ),
                                                                        ),
                                                                },
                                                            )
                                                        }
                                                    />
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                        <Pagination {...media} />
                    </>
                )}
            </div>

            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent
                    closeLabel={t('common.close')}
                    className="admin-media-details"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('media.message_dcd34d20b7')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('media.message_df50349ba8')}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={saveMetadata} className="space-y-4">
                        <div className="grid gap-2">
                            <label
                                htmlFor="media-alt"
                                className="text-sm font-medium"
                            >
                                {t('media.message_c65bf6d490')}
                            </label>
                            <Input
                                id="media-alt"
                                value={metadataForm.data.alt_text}
                                onChange={(event) =>
                                    metadataForm.setData(
                                        'alt_text',
                                        event.currentTarget.value,
                                    )
                                }
                                maxLength={200}
                                aria-invalid={Boolean(
                                    metadataForm.errors.alt_text,
                                )}
                            />
                            <CharCounter
                                count={countCharacters(
                                    metadataForm.data.alt_text,
                                )}
                                max={200}
                            />
                            {metadataForm.errors.alt_text && (
                                <p className="text-sm text-destructive">
                                    {metadataForm.errors.alt_text}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <label
                                htmlFor="media-caption"
                                className="text-sm font-medium"
                            >
                                {t('media.message_4ec8ac8437')}
                            </label>
                            <textarea
                                id="media-caption"
                                value={metadataForm.data.caption}
                                onChange={(event) =>
                                    metadataForm.setData(
                                        'caption',
                                        event.currentTarget.value,
                                    )
                                }
                                className={textareaClass}
                                maxLength={500}
                                aria-invalid={Boolean(
                                    metadataForm.errors.caption,
                                )}
                            />
                            <CharCounter
                                count={countCharacters(
                                    metadataForm.data.caption,
                                )}
                                max={500}
                            />
                            {metadataForm.errors.caption && (
                                <p className="text-sm text-destructive">
                                    {metadataForm.errors.caption}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <label
                                htmlFor="media-credit"
                                className="text-sm font-medium"
                            >
                                {t('media.message_59c85bd886')}
                            </label>
                            <Input
                                id="media-credit"
                                value={metadataForm.data.credit}
                                onChange={(event) =>
                                    metadataForm.setData(
                                        'credit',
                                        event.currentTarget.value,
                                    )
                                }
                                maxLength={100}
                                aria-invalid={Boolean(
                                    metadataForm.errors.credit,
                                )}
                            />
                            <CharCounter
                                count={countCharacters(
                                    metadataForm.data.credit,
                                )}
                                max={100}
                            />
                            {metadataForm.errors.credit && (
                                <p className="text-sm text-destructive">
                                    {metadataForm.errors.credit}
                                </p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button
                                type="submit"
                                disabled={metadataForm.processing || !editing}
                            >
                                {t('media.message_62465ce8b0')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
