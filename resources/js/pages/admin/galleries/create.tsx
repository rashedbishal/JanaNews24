import { useState, type FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { TextareaField } from '@/components/admin/form-field';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { index, store } from '@/routes/admin/galleries';

type GalleryForm = {
    title: string;
    slug: string;
    description: string;
    cover_media_id: number | null;
};

export default function GalleryCreate() {
    const form = useForm<GalleryForm>({
        title: '',
        slug: '',
        description: '',
        cover_media_id: null,
    });
    const [pickerOpen, setPickerOpen] = useState(false);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(store.url());
    }

    function selectCover(selection: MediaPickerItem | MediaPickerItem[]) {
        if (!Array.isArray(selection)) {
            form.setData('cover_media_id', selection.id);
        }

        setPickerOpen(false);
    }

    return (
        <>
            <Head title="নতুন গ্যালারি" />
            <div className="space-y-6">
                <PageHeader
                    title="নতুন গ্যালারি"
                    breadcrumbs={[
                        { title: 'গ্যালারি', href: index().url },
                        { title: 'নতুন গ্যালারি' },
                    ]}
                />
                <form onSubmit={submit} className="max-w-3xl space-y-5">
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
                    <div className="space-y-2">
                        <p className="text-sm font-medium">কভার ছবি</p>
                        {form.data.cover_media_id ? (
                            <p className="text-sm text-muted-foreground">
                                মিডিয়া #{form.data.cover_media_id} নির্বাচিত
                            </p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                কোনো কভার ছবি নির্বাচিত হয়নি।
                            </p>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPickerOpen(true)}
                        >
                            কভার ছবি নির্বাচন
                        </Button>
                    </div>
                    <div className="flex gap-3">
                        <Button type="submit" disabled={form.processing}>
                            গ্যালারি তৈরি
                        </Button>
                        <Button asChild type="button" variant="outline">
                            <Link href={index()}>বাতিল</Link>
                        </Button>
                    </div>
                </form>
            </div>
            <MediaPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                onSelect={selectCover}
                type="image"
            />
        </>
    );
}
