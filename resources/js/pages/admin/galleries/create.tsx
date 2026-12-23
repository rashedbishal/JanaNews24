import { CharCounter, countCharacters } from '@/components/admin/char-counter';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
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
import { useT } from '@/i18n';

type GalleryForm = {
    title: string;
    slug: string;
    description: string;
    cover_media_id: number | null;
};

export default function GalleryCreate() {
    const { t } = useT();
    const form = useForm<GalleryForm>({
        title: '',
        slug: '',
        description: '',
        cover_media_id: null,
    });
    const [pickerOpen, setPickerOpen] = useState(false);
    useTrackUnsavedChanges(form.isDirty && !form.processing);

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
            <Head title={t('galleries.message_bc08bab33c')} />
            <div className="space-y-6" data-admin-gallery-editor>
                <PageHeader
                    title={t('galleries.message_bc08bab33c')}
                    breadcrumbs={[
                        {
                            title: t('galleries.message_3ac23aff2d'),
                            href: index().url,
                        },
                        { title: t('galleries.message_bc08bab33c') },
                    ]}
                />
                <form
                    data-admin-gallery-details
                    onSubmit={submit}
                    className="max-w-3xl space-y-5"
                >
                    <div className="grid gap-2">
                        <label htmlFor="gallery-title">
                            {t('galleries.message_3d26e770ac')}
                        </label>
                        <Input
                            id="gallery-title"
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
                        <label htmlFor="gallery-slug">
                            {t('galleries.message_fe4e2063bd')}
                        </label>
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
                    <div className="space-y-2">
                        <p className="text-sm font-medium">
                            {t('galleries.message_8c23c773ef')}
                        </p>
                        {form.data.cover_media_id ? (
                            <p className="text-sm text-muted-foreground">
                                {t('galleries.message_3bf20b4343', {
                                    id: form.data.cover_media_id,
                                })}
                            </p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {t('galleries.message_6d3b8a13de')}
                            </p>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPickerOpen(true)}
                        >
                            {t('galleries.message_e9d7616d4f')}
                        </Button>
                    </div>
                    <div className="flex gap-3">
                        <Button type="submit" disabled={form.processing}>
                            {t('galleries.message_b5be2198bb')}
                        </Button>
                        <Button asChild type="button" variant="outline">
                            <Link href={index()}>
                                {t('galleries.message_101aa1c20d')}
                            </Link>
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
