import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { Check, FileText, Image, Upload, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { MediaImage } from '@/components/admin/media-image';
import { picker, store } from '@/routes/admin/media';

export type MediaPickerItem = {
    id: number;
    url: string;
    variants: Record<string, string>;
    alt: string | null;
    caption: string | null;
    credit: string | null;
    width: number | null;
    height: number | null;
    media_type: 'image' | 'video' | 'document';
    original_name: string;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (selection: MediaPickerItem | MediaPickerItem[]) => void;
    multiple?: boolean;
    type?: MediaPickerItem['media_type'];
};

type PickerResponse = {
    data: MediaPickerItem[];
    current_page: number;
    last_page: number;
    can_upload: boolean;
};

function parseResponse(value: unknown): PickerResponse {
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
        throw new Error('মিডিয়া তালিকার সার্ভার প্রতিক্রিয়া সঠিক নয়।');
    }

    const data = value.data.map(parseItem);

    return {
        data,
        current_page: value.current_page,
        last_page: value.last_page,
        can_upload: value.can_upload,
    };
}

function parseItem(value: unknown): MediaPickerItem {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('id' in value) ||
        typeof value.id !== 'number' ||
        !('url' in value) ||
        typeof value.url !== 'string' ||
        !('variants' in value) ||
        typeof value.variants !== 'object' ||
        value.variants === null ||
        !('media_type' in value) ||
        (value.media_type !== 'image' &&
            value.media_type !== 'video' &&
            value.media_type !== 'document') ||
        !('original_name' in value) ||
        typeof value.original_name !== 'string' ||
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
        throw new Error('মিডিয়া তালিকার কোনো ফাইলের তথ্য সঠিক নয়।');
    }

    const variants: Record<string, string> = {};

    for (const [key, url] of Object.entries(value.variants)) {
        if (typeof url !== 'string') {
            throw new Error('মিডিয়া ভ্যারিয়েন্টের URL সঠিক নয়।');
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

    if (type === 'document') {
        return (
            <FileText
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
                        throw new Error('মিডিয়া তালিকা লোড করা যায়নি।');
                    }

                    return parseResponse(await response.json());
                })
                .then((response) => {
                    setItems(response.data);
                    setLastPage(response.last_page);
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
                        cause instanceof Error
                            ? cause.message
                            : 'মিডিয়া তালিকা লোড করা যায়নি।',
                    );
                })
                .finally(() => setLoading(false));
        }, 250);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, page, search, tab, type]);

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

    function uploadFiles(files: FileList | null): void {
        if (!files || files.length === 0) {
            return;
        }

        setUploading(true);
        router.post(
            store.url(),
            { files: Array.from(files) },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setError(null);
                    setTab('library');
                    setPage(1);
                    setSearch('');
                },
                onError: (errors) => {
                    const message = Object.values(errors).join(' ');
                    setError(message || 'ফাইল আপলোড করা যায়নি।');
                    toast.error(message || 'ফাইল আপলোড করা যায়নি।');
                },
                onFinish: () => setUploading(false),
            },
        );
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
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>মিডিয়া নির্বাচন</DialogTitle>
                    <DialogDescription>
                        লাইব্রেরি থেকে একটি বা একাধিক মিডিয়া নির্বাচন করুন।
                    </DialogDescription>
                </DialogHeader>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant={tab === 'library' ? 'default' : 'outline'}
                        onClick={() => setTab('library')}
                    >
                        লাইব্রেরি
                    </Button>
                    {canUpload && (
                        <Button
                            type="button"
                            variant={tab === 'upload' ? 'default' : 'outline'}
                            onClick={() => setTab('upload')}
                        >
                            <Upload />
                            আপলোড
                        </Button>
                    )}
                </div>
                {tab === 'upload' ? (
                    <>
                        <label className="grid min-h-48 cursor-pointer place-items-center rounded-lg border border-dashed p-6 text-center">
                            <span className="space-y-2">
                                <Upload className="mx-auto size-8 text-muted-foreground" />
                                <span className="block font-medium">
                                    {uploading
                                        ? 'আপলোড হচ্ছে…'
                                        : 'ফাইল নির্বাচন করুন'}
                                </span>
                                <span className="block text-sm text-muted-foreground">
                                    JPG, PNG, WebP, GIF, MP4, WebM বা PDF
                                </span>
                            </span>
                            <input
                                type="file"
                                multiple
                                disabled={uploading}
                                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf"
                                className="sr-only"
                                onChange={(event) =>
                                    uploadFiles(event.currentTarget.files)
                                }
                            />
                        </label>
                        {error && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {error}
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        <Input
                            type="search"
                            value={search}
                            placeholder="নাম, ক্যাপশন বা বিকল্প লেখা খুঁজুন"
                            onChange={(event) => {
                                setSearch(event.currentTarget.value);
                                setPage(1);
                            }}
                        />
                        {error && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {error}
                            </p>
                        )}
                        {loading ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                মিডিয়া লোড হচ্ছে…
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                {items.map((item) => {
                                    const isSelected = selected.some(
                                        (entry) => entry.id === item.id,
                                    );

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() =>
                                                toggleSelection(item)
                                            }
                                            className={`overflow-hidden rounded-md border text-left ${
                                                isSelected
                                                    ? 'border-primary ring-2 ring-primary'
                                                    : 'hover:border-muted-foreground'
                                            }`}
                                        >
                                            <span className="grid aspect-video place-items-center bg-muted">
                                                {item.media_type === 'image' ? (
                                                    <MediaImage
                                                        src={item.url}
                                                        variants={item.variants}
                                                        alt={
                                                            item.alt ??
                                                            item.original_name
                                                        }
                                                        className="size-full object-cover"
                                                    />
                                                ) : (
                                                    <TypeIcon
                                                        type={item.media_type}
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
                                disabled={page <= 1 || loading}
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                            >
                                আগের
                            </Button>
                            <span className="text-sm text-muted-foreground">
                                পৃষ্ঠা {page} / {lastPage}
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={page >= lastPage || loading}
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                            >
                                পরের
                            </Button>
                        </div>
                    </>
                )}
                <div className="flex justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        বাতিল
                    </Button>
                    {tab === 'library' && (
                        <Button
                            type="button"
                            disabled={selected.length === 0}
                            onClick={confirmSelection}
                        >
                            নির্বাচন করুন ({selected.length})
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
