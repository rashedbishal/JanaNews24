import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { useRef, useState } from 'react';
import { Form } from '@inertiajs/react';
import ContributorController from '@/actions/App/Domains/Contributors/Http/Controllers/Admin/ContributorController';
import { MediaImage } from '@/components/admin/media-image';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import {
    SelectField,
    SwitchField,
    TextareaField,
    TextField,
} from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { slugFromEnglish } from '@/lib/slug';
import { useT } from '@/i18n';

type Contributor = {
    id: number;
    name: string;
    name_en: string | null;
    slug: string;
    designation: string | null;
    bio: string | null;
    profile_media_id: number | null;
    profile_image_name: string | null;
    contributor_type: string;
    is_active: boolean;
};

type Props = {
    contributor?: Contributor;
    contributorTypes: { value: string; label: string }[];
    profileImageName: string | null;
};

export function ContributorForm({
    contributor,
    contributorTypes,
    profileImageName,
}: Props) {
    const { t } = useT();
    const slugWasEdited = useRef(false);
    const [slug, setSlug] = useState(contributor?.slug ?? '');
    const [imagePickerOpen, setImagePickerOpen] = useState(false);
    const [profileMediaId, setProfileMediaId] = useState<number | null>(
        contributor?.profile_media_id ?? null,
    );
    const [selectedImage, setSelectedImage] = useState<MediaPickerItem | null>(
        null,
    );
    const isEditing = contributor !== undefined;
    const selectedImageName = selectedImage?.original_name ?? profileImageName;
    const action = isEditing
        ? ContributorController.update.form({ contributor: contributor.id })
        : ContributorController.store.form();

    return (
        <>
            <Form
                {...action}
                options={{ preserveScroll: true }}
                setDefaultsOnSuccess
                data-admin-contributor-form
                className="space-y-5 rounded-lg border p-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TrackFormChanges
                            dirty={
                                profileMediaId !==
                                (contributor?.profile_media_id ?? null)
                            }
                        />
                        <div data-admin-contributor-form-grid>
                            <section
                                data-admin-contributor-profile
                                className="space-y-4"
                            >
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        id="name"
                                        name="name"
                                        label={t(
                                            'contributors.message_1efe6d9fa7',
                                        )}
                                        required
                                        maxLength={80}
                                        defaultValue={contributor?.name ?? ''}
                                        error={errors.name}
                                    />
                                    <TextField
                                        id="name_en"
                                        name="name_en"
                                        label={t(
                                            'contributors.message_47638f35c9',
                                        )}
                                        maxLength={80}
                                        defaultValue={
                                            contributor?.name_en ?? ''
                                        }
                                        error={errors.name_en}
                                        onChange={(event) => {
                                            if (!slugWasEdited.current) {
                                                setSlug(
                                                    slugFromEnglish(
                                                        event.currentTarget
                                                            .value,
                                                    ),
                                                );
                                            }
                                        }}
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        id="slug"
                                        name="slug"
                                        label={t(
                                            'contributors.message_c3a279a4f5',
                                        )}
                                        required
                                        maxLength={191}
                                        value={slug}
                                        error={errors.slug}
                                        onChange={(event) => {
                                            slugWasEdited.current = true;
                                            setSlug(event.currentTarget.value);
                                        }}
                                    />
                                    <SelectField
                                        id="contributor_type"
                                        name="contributor_type"
                                        label={t(
                                            'contributors.message_9b0e611936',
                                        )}
                                        required
                                        defaultValue={
                                            contributor?.contributor_type ?? ''
                                        }
                                        options={contributorTypes}
                                        error={errors.contributor_type}
                                    />
                                </div>

                                <TextField
                                    id="designation"
                                    name="designation"
                                    label={t('contributors.message_fef05f9a46')}
                                    maxLength={80}
                                    defaultValue={
                                        contributor?.designation ?? ''
                                    }
                                    error={errors.designation}
                                />
                            </section>

                            <div
                                data-admin-contributor-side
                                className="space-y-4"
                            >
                                <section data-admin-contributor-bio>
                                    <TextareaField
                                        id="bio"
                                        name="bio"
                                        label={t(
                                            'contributors.message_be2be9b5e6',
                                        )}
                                        rows={5}
                                        maxLength={600}
                                        defaultValue={contributor?.bio ?? ''}
                                        error={errors.bio}
                                    />
                                </section>

                                <section
                                    data-admin-contributor-photo
                                    className="grid gap-2"
                                >
                                    <span className="text-sm font-medium">
                                        {t('contributors.message_3519cfb00c')}
                                    </span>
                                    <input
                                        type="hidden"
                                        name="profile_media_id"
                                        value={profileMediaId ?? ''}
                                    />
                                    {selectedImage ? (
                                        <MediaImage
                                            data-admin-contributor-preview
                                            src={selectedImage.url}
                                            variants={selectedImage.variants}
                                            alt={
                                                selectedImage.alt ??
                                                selectedImage.original_name
                                            }
                                            className="size-24 rounded-full object-cover"
                                        />
                                    ) : null}
                                    <p className="text-sm text-muted-foreground">
                                        {selectedImageName
                                            ? t(
                                                  'contributors.message_5ed21018ab',
                                                  {
                                                      p0: selectedImageName,
                                                  },
                                              )
                                            : t(
                                                  'contributors.message_f32406f5c2',
                                              )}
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setImagePickerOpen(true)}
                                    >
                                        {t('contributors.message_7951d76659')}
                                    </Button>
                                    {profileMediaId !== null && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => {
                                                setProfileMediaId(null);
                                                setSelectedImage(null);
                                            }}
                                        >
                                            {t(
                                                'contributors.message_fe326b5d66',
                                            )}
                                        </Button>
                                    )}
                                    {errors.profile_media_id && (
                                        <p className="text-sm text-destructive">
                                            {errors.profile_media_id}
                                        </p>
                                    )}
                                </section>
                            </div>
                            <div data-admin-contributor-active>
                                <SwitchField
                                    id="is_active"
                                    name="is_active"
                                    label={t('contributors.message_e6396cce8d')}
                                    defaultChecked={
                                        contributor?.is_active ?? true
                                    }
                                    error={errors.is_active}
                                />
                            </div>
                        </div>

                        <div data-admin-contributor-submit>
                            <Button disabled={processing}>
                                {processing
                                    ? t('contributors.message_b8be733ef4')
                                    : isEditing
                                      ? t('contributors.message_de4f76b9ca')
                                      : t('contributors.message_c2f8072d2f')}
                            </Button>
                        </div>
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

                    setProfileMediaId(image.id);
                    setSelectedImage(image);
                }}
            />
        </>
    );
}
