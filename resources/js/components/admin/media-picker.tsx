import { requestErrorMessage } from '@/lib/request-error';
import { useEffect, useRef, useState } from 'react';
import { Check, Image, Upload, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AdminAnimatedTabs } from '@/components/admin/animated-tabs';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { MediaImage } from '@/components/admin/media-image';
import {
    areMediaUploadFilesValid,
    isValidMediaId,
    mediaUploadAccept,
    type UploadableMediaType,
} from '@/lib/media-validation';
import { picker } from '@/routes/admin/media';
import { useMediaUpload } from '@/hooks/use-media-upload';
import { useT } from '@/i18n';

export type MediaPickerItem = {
    id: number;
    url: string;
    variants: Record<string, string>;
    alt: string | null;
    caption: string | null;
    credit: string | null;
    width: number | null;
    height: number | null;
    media_type: UploadableMediaType;
    original_name: string;
    file_size: number;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (selection: MediaPickerItem | MediaPickerItem[]) => void;
    multiple?: boolean;
    type: UploadableMediaType;
};

type PickerResponse = {
    data: MediaPickerItem[];
    current_page: number;
    last_page: number;
    can_upload: boolean;
};

function parseResponse(
    value: unknown,
    t: ReturnType<typeof useT>['t'],
): PickerResponse {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('data' in value) ||
        !Array.isArray(value.data) ||
        !('current_page' in value) ||
        typeof value.current_page !== 'number' ||
        !('last_page' in value) ||
        typeof value.last_page !== 'number' ||
        !('can_upload' in value) ||
        typeof value.can_upload !== 'boolean'
    ) {
        throw new Error(t('media.error.invalidList'));
    }

    const data = value.data.map((item) => parseItem(item, t));

    return {
        data,
        current_page: value.current_page,
        last_page: value.last_page,
        can_upload: value.can_upload,
    };
}

function parseItem(
    value: unknown,
    t: ReturnType<typeof useT>['t'],
): MediaPickerItem {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('id' in value) ||
        !isValidMediaId(value.id) ||
        !('url' in value) ||
        typeof value.url !== 'string' ||
        !('variants' in value) ||
        typeof value.variants !== 'object' ||
        value.variants === null ||
        !('media_type' in value) ||
        (value.media_type !== 'image' && value.media_type !== 'video') ||
        !('original_name' in value) ||
        typeof value.original_name !== 'string' ||
        !('file_size' in value) ||
        typeof value.file_size !== 'number' ||
        !('width' in value) ||
        (value.width !== null && typeof value.width !== 'number') ||
        !('height' in value) ||
        (value.height !== null && typeof value.height !== 'number') ||
        !('alt' in value) ||
        (value.alt !== null && typeof value.alt !== 'string') ||
        !('caption' in value) ||
        (value.caption !== null && typeof value.caption !== 'string') ||
        !('credit' in value) ||
        (value.credit !== null && typeof value.credit !== 'string')
    ) {
        throw new Error(t('media.error.invalidItem'));
    }

    const variants: Record<string, string> = {};

    for (const [key, url] of Object.entries(value.variants)) {
        if (typeof url !== 'string') {
            throw new Error(t('media.error.invalidVariant'));
        }

        variants[key] = url;
    }

    return {
        id: value.id,
        url: value.url,
        variants,
        alt: value.alt,
        caption: value.caption,
        credit: value.credit,
        width: value.width,
        height: value.height,
        media_type: value.media_type,
        original_name: value.original_name,
        file_size: value.file_size,
    };
}

function TypeIcon({ type }: { type: MediaPickerItem['media_type'] }) {
    if (type === 'video') {
        return (
            <Video
                aria-hidden="true"
                className="size-8 text-muted-foreground"
            />
        );
    }

    return (
        <Image aria-hidden="true" className="size-8 text-muted-foreground" />
    );
}

export function MediaPicker({
    open,
    onOpenChange,
    onSelect,
    multiple = false,
    type,
}: Props) {
    const { t } = useT();
    const uploader = useMediaUpload();
    const [items, setItems] = useState<MediaPickerItem[]>([]);
    const [selected, setSelected] = useState<MediaPickerItem[]>([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [canUpload, setCanUpload] = useState(false);
    const [tab, setTab] = useState<'library' | 'upload'>('library');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const previousPageRef = useRef<HTMLButtonElement>(null);
    const nextPageRef = useRef<HTMLButtonElement>(null);

    const focusAfterPageChange = useRef<HTMLButtonElement | null>(null);

    // A disabled button cannot hold focus. When a page change reaches the
    // first or last page, hand focus to the other page button once it has
    // re-rendered as enabled.
    const goToPage = (target: number) => {
        if (target <= 1) {
            focusAfterPageChange.current = nextPageRef.current;
        } else if (target >= lastPage) {
            focusAfterPageChange.current = previousPageRef.current;
        }

        setPage(target);
    };

    useEffect(() => {
        focusAfterPageChange.current?.focus();
        focusAfterPageChange.current = null;
    }, [page]);

    useEffect(() => {
        if (!open || tab !== 'library') {
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setLoading(true);
            setError(null);
            fetch(
                picker.url({
                    query: {
                        q: search || undefined,
                        type,
                        page,
                    },
                }),
                {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                },
            )
                .then(async (response) => {
                    if (!response.ok) {
                        throw new Error(t('media.message_f69141ca95'));
                    }

                    return parseResponse(await response.json(), t);
                })
                .then((response) => {
                    setItems(response.data);
                    setLastPage(response.last_page);

                    if (page > response.last_page) {
                        setPage(Math.max(1, response.last_page));
                    }
                    setCanUpload(response.can_upload);
                })
                .catch((cause: unknown) => {
                    if (
                        cause instanceof DOMException &&
                        cause.name === 'AbortError'
                    ) {
                        return;
                    }

                    setError(
                        requestErrorMessage(
                            cause,
                            t('media.message_f69141ca95'),
                            t('common.error.offline'),
                        ),
                    );
                })
                .finally(() => setLoading(false));
        }, 250);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, page, search, tab, type, reloadKey]);

    function toggleSelection(item: MediaPickerItem): void {
        if (!multiple) {
            setSelected([item]);
            return;
        }

        setSelected((current) =>
            current.some((selectedItem) => selectedItem.id === item.id)
                ? current.filter((selectedItem) => selectedItem.id !== item.id)
                : [...current, item],
        );
    }

    function confirmSelection(): void {
        if (selected.length === 0) {
            return;
        }

        const selection = selected[0];

        if (!selection) {
            return;
        }

        onSelect(multiple ? selected : selection);
        onOpenChange(false);
        setSelected([]);
    }

    async function uploadFiles(files: FileList | null): Promise<void> {
        if (!files || files.length === 0) {
            const message = t('media.error.chooseFile');
            setError(message);
            toast.error(message);

            return;
        }

        const selectedFiles = Array.from(files);

        if (!areMediaUploadFilesValid(selectedFiles, type)) {
            const message = t('media.error.invalidFileType');
            setError(message);
            toast.error(message);

            return;
        }

        setUploading(true);
        try {
            for (const file of selectedFiles) {
                await uploader.upload(file, type);
            }

            setError(null);
            setTab('library');
            setPage(1);
            setSearch('');
        } catch (cause) {
            const message = requestErrorMessage(
                cause,
                t('media.message_cb95e21af7'),
                t('common.error.offline'),
            );

            setError(message);
            toast.error(message);
        } finally {
            setUploading(false);
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                onOpenChange(nextOpen);
                if (!nextOpen) {
                    setSelected([]);
                }
            }}
        >
            <DialogContent
                closeLabel={t('common.close')}
                data-admin-media-picker
                data-selection-mode={multiple ? 'multiple' : 'single'}
                className="admin-article-dialog admin-media-picker max-h-[90vh] overflow-y-auto sm:max-w-4xl"
            >
                <DialogHeader>
                    <DialogTitle>{t('media.message_b0e2e4884b')}</DialogTitle>
                    <DialogDescription>
                        {t('media.message_becc1589c5')}
                    </DialogDescription>
                </DialogHeader>
                <AdminAnimatedTabs
                    data-admin-media-picker-tabs
                    className="flex gap-2"
                >
                    <Button
                        type="button"
                        variant={tab === 'library' ? 'default' : 'outline'}
                        data-admin-tab-trigger
                        data-active={tab === 'library'}
                        onClick={() => setTab('library')}
                    >
                        {t('media.message_a90b21b053')}
                    </Button>
                    {canUpload && (
                        <Button
                            type="button"
                            variant={tab === 'upload' ? 'default' : 'outline'}
                            data-admin-tab-trigger
                            data-active={tab === 'upload'}
                            onClick={() => setTab('upload')}
                        >
                            <Upload />
                            {t('media.message_faa9383d4f')}
                        </Button>
                    )}
                </AdminAnimatedTabs>
                <div
                    key={tab}
                    data-admin-tab-content
                    data-admin-media-picker-body
                >
                    {tab === 'upload' ? (
                        <>
                            <label
                                data-admin-media-upload-zone
                                className="grid min-h-48 cursor-pointer place-items-center rounded-lg border border-dashed p-6 text-center transition-[color,box-shadow] has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50"
                            >
                                <span className="space-y-2">
                                    <Upload className="mx-auto size-8 text-muted-foreground" />
                                    <span className="block font-medium">
                                        {uploading
                                            ? t('media.message_07b050ba63')
                                            : t('media.message_0eb5c867cd')}
                                    </span>
                                    <span className="block text-sm text-muted-foreground">
                                        {t('media.message_87d48fa808')}
                                    </span>
                                    <span className="block text-sm text-muted-foreground">
                                        {t('media.upload.maxSize', {
                                            limit:
                                                type === 'image'
                                                    ? uploader.limits.imageMb
                                                    : uploader.limits.videoMb,
                                        })}
                                    </span>
                                    <span className="block text-sm text-muted-foreground">
                                        {t('media.upload.resumableHint')}
                                    </span>
                                </span>
                                <input
                                    type="file"
                                    multiple
                                    disabled={uploading}
                                    accept={mediaUploadAccept(type)}
                                    className="sr-only"
                                    onChange={(event) => {
                                        void uploadFiles(
                                            event.currentTarget.files,
                                        );
                                        event.currentTarget.value = '';
                                    }}
                                />
                            </label>
                            {error && (
                                <p
                                    role="alert"
                                    data-admin-media-picker-error
                                    className="text-sm text-destructive"
                                >
                                    {error}
                                </p>
                            )}
                            {uploading && (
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
                                        aria-label={t(
                                            'media.upload.progressLabel',
                                        )}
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
                        </>
                    ) : (
                        <>
                            <Input
                                data-admin-media-picker-search
                                type="search"
                                value={search}
                                placeholder={t('media.message_bf19455c31')}
                                onChange={(event) => {
                                    setSearch(event.currentTarget.value);
                                    setPage(1);
                                }}
                            />
                            {error && (
                                <div className="flex flex-wrap items-center gap-3">
                                    <p
                                        role="alert"
                                        data-admin-media-picker-error
                                        className="text-sm text-destructive"
                                    >
                                        {error}
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setReloadKey((key) => key + 1)
                                        }
                                    >
                                        {t('common.retry')}
                                    </Button>
                                </div>
                            )}
                            {loading && items.length === 0 ? (
                                <p
                                    data-admin-media-picker-loading
                                    className="py-8 text-center text-sm text-muted-foreground"
                                >
                                    {t('media.message_9cd4ae314f')}
                                </p>
                            ) : (
                                // Keep the current page on screen while the next
                                // one loads, so the dialog does not jump and the
                                // focused Next or Previous button keeps its focus.
                                <div
                                    data-admin-media-picker-grid
                                    aria-busy={loading}
                                    className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 md:grid-cols-4 ${
                                        loading
                                            ? 'pointer-events-none opacity-50'
                                            : ''
                                    }`}
                                >
                                    {items.map((item) => {
                                        const isSelected = selected.some(
                                            (entry) => entry.id === item.id,
                                        );

                                        return (
                                            <button
                                                key={item.id}
                                                data-media-type={
                                                    item.media_type
                                                }
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() =>
                                                    toggleSelection(item)
                                                }
                                                className={`overflow-hidden rounded-md border text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                                                    isSelected
                                                        ? 'border-primary ring-2 ring-primary'
                                                        : 'hover:border-muted-foreground'
                                                }`}
                                            >
                                                <span className="grid aspect-video place-items-center bg-muted">
                                                    {item.media_type ===
                                                    'image' ? (
                                                        <MediaImage
                                                            src={item.url}
                                                            variants={
                                                                item.variants
                                                            }
                                                            alt={
                                                                item.alt ??
                                                                item.original_name
                                                            }
                                                            className="size-full object-cover"
                                                        />
                                                    ) : (
                                                        <TypeIcon
                                                            type={
                                                                item.media_type
                                                            }
                                                        />
                                                    )}
                                                </span>
                                                <span className="flex items-center justify-between gap-2 p-2 text-xs">
                                                    <span className="truncate">
                                                        {item.original_name}
                                                    </span>
                                                    {isSelected && (
                                                        <Check className="size-4 shrink-0" />
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                            <div className="flex items-center justify-between gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    ref={previousPageRef}
                                    disabled={page <= 1}
                                    onClick={() => goToPage(page - 1)}
                                >
                                    {t('media.message_d82d03a996')}
                                </Button>
                                <span
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    {t('media.message_af08a86351', {
                                        page,
                                        lastPage,
                                    })}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    ref={nextPageRef}
                                    disabled={page >= lastPage}
                                    onClick={() => goToPage(page + 1)}
                                >
                                    {t('media.message_d10b6abf02')}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
                <div
                    data-admin-media-picker-footer
                    className="flex justify-end gap-2"
                >
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t('media.message_f9ea4afb04')}
                    </Button>
                    {tab === 'library' && (
                        <Button
                            type="button"
                            disabled={selected.length === 0}
                            onClick={confirmSelection}
                        >
                            {t('media.message_296cf9a844', {
                                count: selected.length,
                            })}
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
