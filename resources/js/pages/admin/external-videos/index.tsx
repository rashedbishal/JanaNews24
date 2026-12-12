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
import { Input } from '@/components/ui/input';
import {
    destroy as deleteVideo,
    store,
    update,
} from '@/routes/admin/external-videos';
import type { Paginated } from '@/types';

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
        <article className="space-y-4 rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {video.provider_label} · {video.articles_count}টি সংবাদের
                        সঙ্গে যুক্ত
                    </p>
                    <a
                        href={video.original_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline"
                    >
                        মূল ভিডিও দেখুন
                    </a>
                </div>
                <ConfirmDialog
                    trigger={
                        <Button type="button" variant="destructive" size="sm">
                            সরান
                        </Button>
                    }
                    title="ভিডিও রেকর্ডটি সরাবেন?"
                    description="এই এমবেড সরানো হবে। এটি যুক্ত করা সংবাদে আর ভিডিওটি দেখানো হবে না।"
                    confirmLabel="ভিডিও সরান"
                    onConfirm={() =>
                        router.delete(
                            deleteVideo.url({ externalVideo: video.id }),
                            { preserveScroll: true },
                        )
                    }
                />
            </div>
            <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                    <label htmlFor={`video-title-${video.id}`}>শিরোনাম</label>
                    <Input
                        id={`video-title-${video.id}`}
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
                    <label htmlFor={`video-credit-${video.id}`}>ক্রেডিট</label>
                    <Input
                        id={`video-credit-${video.id}`}
                        value={form.data.credit}
                        onChange={(event) =>
                            form.setData('credit', event.currentTarget.value)
                        }
                    />
                </div>
                <div className="grid gap-2">
                    <TextareaField
                        id={`video-caption-${video.id}`}
                        name={`caption-${video.id}`}
                        label="ক্যাপশন"
                        value={form.data.caption}
                        onChange={(event) =>
                            form.setData('caption', event.currentTarget.value)
                        }
                    />
                </div>
                <div className="grid gap-2">
                    <TextareaField
                        id={`video-description-${video.id}`}
                        name={`description-${video.id}`}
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
                <div className="flex flex-wrap items-center gap-3 md:col-span-2">
                    {video.thumbnail_url && (
                        <img
                            src={video.thumbnail_url}
                            alt=""
                            className="size-20 rounded object-cover"
                        />
                    )}
                    <ThumbnailPicker onSelect={chooseThumbnail} />
                    <Button type="submit" disabled={form.processing}>
                        পরিবর্তন সংরক্ষণ
                    </Button>
                </div>
            </form>
        </article>
    );
}

function ThumbnailPicker({
    onSelect,
}: {
    onSelect: (selection: MediaPickerItem | MediaPickerItem[]) => void;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(true)}
            >
                থাম্বনেইল নির্বাচন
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
    const addForm = useForm<{ url: string }>({ url: '' });

    function addVideo(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        addForm.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    }

    return (
        <>
            <Head title="বহিঃস্থ ভিডিও" />
            <div className="space-y-6">
                <PageHeader
                    title="বহিঃস্থ ভিডিও"
                    description="সংবাদে যুক্ত অনুমোদিত YouTube ও Facebook ভিডিও পরিচালনা করুন।"
                    breadcrumbs={[
                        { title: 'মিডিয়া' },
                        { title: 'বহিঃস্থ ভিডিও' },
                    ]}
                />
                <form
                    onSubmit={addVideo}
                    className="flex flex-wrap items-end gap-3 rounded-lg border p-4"
                >
                    <div className="grid min-w-64 flex-1 gap-2">
                        <label htmlFor="external-video-url">
                            YouTube বা Facebook ভিডিও লিংক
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
                        ভিডিও যোগ করুন
                    </Button>
                </form>
                {videos.data.length === 0 ? (
                    <EmptyState
                        title="কোনো ভিডিও রেকর্ড নেই"
                        description="YouTube বা Facebook লিংক যোগ করলে ভিডিও এখানে দেখা যাবে।"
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
