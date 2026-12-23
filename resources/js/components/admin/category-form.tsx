import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { useRef, useState } from 'react';
import { Form } from '@inertiajs/react';
import CategoryController from '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/CategoryController';
import { Button } from '@/components/ui/button';
import {
    SelectField,
    SwitchField,
    TextareaField,
    TextField,
} from '@/components/admin/form-field';
import { MediaImage } from '@/components/admin/media-image';
import { LockKeyhole } from 'lucide-react';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { slugFromEnglish } from '@/lib/slug';
import { useT } from '@/i18n';

type Category = {
    id: number;
    parent_id: number | null;
    name: string;
    name_en: string | null;
    slug: string;
    description: string | null;
    image_media_id: number | null;
    kind: 'editorial' | 'system_view';
    route_key: string | null;
    show_in_menu: boolean;
    is_active: boolean;
};

type Props = {
    category?: Category;
    parentOptions: { id: number; label: string }[];
    imageOptions: { value: string; label: string }[];
};

export function CategoryForm({ category, parentOptions, imageOptions }: Props) {
    const { t } = useT();
    const kindOptions = [
        { value: 'editorial', label: t('categories.kind.editorial') },
        { value: 'system_view', label: t('categories.kind.systemView') },
    ];
    const routeKeyOptions = [
        { value: 'home', label: t('categories.route.home') },
        { value: 'latest', label: t('categories.route.latest') },
        { value: 'breaking', label: t('categories.route.breaking') },
        { value: 'photos', label: t('categories.route.photos') },
        { value: 'videos', label: t('categories.route.videos') },
    ];
    const slugWasEdited = useRef(false);
    const [slug, setSlug] = useState(category?.slug ?? '');
    const [imagePickerOpen, setImagePickerOpen] = useState(false);
    const [selectedImageId, setSelectedImageId] = useState<number | null>(
        category?.image_media_id ?? null,
    );
    const [selectedImage, setSelectedImage] = useState<MediaPickerItem | null>(
        null,
    );
    const isEditing = category !== undefined;
    const isSystemView = isEditing && category.kind === 'system_view';
    const selectedImageLabel =
        selectedImage?.original_name ??
        imageOptions.find(
            (option) => option.value === String(selectedImageId ?? ''),
        )?.label ??
        null;
    const action = isEditing
        ? CategoryController.update.form({ category: category.id })
        : CategoryController.store.form();

    return (
        <>
            <Form
                {...action}
                options={{ preserveScroll: true }}
                setDefaultsOnSuccess
                data-admin-category-form
                className="space-y-5 rounded-lg border p-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TrackFormChanges
                            dirty={
                                selectedImageId !==
                                (category?.image_media_id ?? null)
                            }
                        />
                        {isSystemView && (
                            <div
                                role="note"
                                data-admin-category-system-notice
                                className="admin-warning-notice flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm"
                            >
                                <span className="admin-warning-pill rounded border px-2 py-0.5 text-xs font-medium">
                                    <LockKeyhole className="size-3.5" />
                                    {t('categories.systemBadge')}
                                </span>
                                <span>
                                    {t('categories.systemFieldsLocked')}
                                </span>
                            </div>
                        )}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextField
                                id="name"
                                name="name"
                                label={t('categories.message_5c513e479e')}
                                required
                                maxLength={40}
                                defaultValue={category?.name ?? ''}
                                error={errors.name}
                            />
                            <TextField
                                id="name_en"
                                name="name_en"
                                label={t('categories.message_ffd9e2869a')}
                                maxLength={40}
                                defaultValue={category?.name_en ?? ''}
                                error={errors.name_en}
                                onChange={(event) => {
                                    if (!slugWasEdited.current) {
                                        setSlug(
                                            slugFromEnglish(
                                                event.currentTarget.value,
                                            ),
                                        );
                                    }
                                }}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            {isSystemView && (
                                <>
                                    <input
                                        type="hidden"
                                        name="slug"
                                        value={category.slug}
                                    />
                                    <input
                                        type="hidden"
                                        name="kind"
                                        value={category.kind}
                                    />
                                    <input
                                        type="hidden"
                                        name="parent_id"
                                        value={
                                            category.parent_id
                                                ? String(category.parent_id)
                                                : ''
                                        }
                                    />
                                    <input
                                        type="hidden"
                                        name="route_key"
                                        value={category.route_key ?? ''}
                                    />
                                </>
                            )}
                            <TextField
                                id="slug"
                                name="slug"
                                label={t('categories.message_85b02d189a')}
                                required
                                maxLength={191}
                                value={slug}
                                disabled={isSystemView}
                                error={errors.slug}
                                onChange={(event) => {
                                    slugWasEdited.current = true;
                                    setSlug(event.currentTarget.value);
                                }}
                            />
                            <SelectField
                                id="kind"
                                name="kind"
                                label={t('categories.message_23ce3dd042')}
                                required
                                defaultValue={category?.kind ?? 'editorial'}
                                disabled={isSystemView}
                                options={kindOptions}
                                error={errors.kind}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SelectField
                                id="parent_id"
                                name="parent_id"
                                label={t('categories.message_3e3f44c02c')}
                                defaultValue={
                                    category?.parent_id
                                        ? String(category.parent_id)
                                        : ''
                                }
                                disabled={isSystemView}
                                options={parentOptions.map((option) => ({
                                    value: String(option.id),
                                    label: option.label,
                                }))}
                                placeholder={t('categories.message_ca1cfd9174')}
                                error={errors.parent_id}
                            />
                            <SelectField
                                id="route_key"
                                name="route_key"
                                label={t('categories.message_b345013ac2')}
                                defaultValue={category?.route_key ?? ''}
                                disabled={isSystemView}
                                options={routeKeyOptions}
                                placeholder={t('categories.message_a014feedab')}
                                error={errors.route_key}
                            />
                        </div>

                        <div data-admin-category-image className="grid gap-2">
                            <span className="text-sm font-medium">
                                {t('categories.message_062c33af45')}
                            </span>
                            <input
                                type="hidden"
                                name="image_media_id"
                                value={selectedImageId ?? ''}
                            />
                            {selectedImage ? (
                                <MediaImage
                                    src={selectedImage.url}
                                    variants={selectedImage.variants}
                                    alt={
                                        selectedImage.alt ??
                                        selectedImage.original_name
                                    }
                                    className="max-h-48 w-fit rounded-md object-contain"
                                />
                            ) : selectedImageLabel ? (
                                <p className="text-sm text-muted-foreground">
                                    {t('categories.message_8938fc605f', {
                                        name: selectedImageLabel,
                                    })}
                                </p>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    {t('categories.message_9ab5abb658')}
                                </p>
                            )}
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setImagePickerOpen(true)}
                                >
                                    {t('categories.message_b1e06c06a6')}
                                </Button>
                                {selectedImageId !== null && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => {
                                            setSelectedImageId(null);
                                            setSelectedImage(null);
                                        }}
                                    >
                                        {t('categories.message_88f916a54d')}
                                    </Button>
                                )}
                            </div>
                            {errors.image_media_id && (
                                <p className="text-sm text-destructive">
                                    {errors.image_media_id}
                                </p>
                            )}
                        </div>

                        <TextareaField
                            id="description"
                            name="description"
                            label={t('categories.message_3f880371b2')}
                            rows={4}
                            maxLength={300}
                            defaultValue={category?.description ?? ''}
                            error={errors.description}
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SwitchField
                                id="show_in_menu"
                                name="show_in_menu"
                                label={t('categories.message_3c56a4d01e')}
                                defaultChecked={category?.show_in_menu ?? true}
                                error={errors.show_in_menu}
                            />
                            <SwitchField
                                id="is_active"
                                name="is_active"
                                label={t('categories.message_3469d98d6a')}
                                defaultChecked={category?.is_active ?? true}
                                error={errors.is_active}
                            />
                        </div>

                        <Button disabled={processing}>
                            {processing
                                ? t('categories.message_bf515606ef')
                                : isEditing
                                  ? t('categories.message_e5d4afecb9')
                                  : t('categories.message_ec0ff2ad73')}
                        </Button>
                    </>
                )}
            </Form>
            <MediaPicker
                open={imagePickerOpen}
                onOpenChange={setImagePickerOpen}
                type="image"
                onSelect={(selection) => {
                    const image = Array.isArray(selection)
                        ? selection[0]
                        : selection;

                    if (!image) {
                        return;
                    }

                    setSelectedImageId(image.id);
                    setSelectedImage(image);
                }}
            />
        </>
    );
}
