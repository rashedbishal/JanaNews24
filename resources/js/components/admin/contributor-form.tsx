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
    user_id: number | null;
    is_active: boolean;
};

type Props = {
    contributor?: Contributor;
    contributorTypes: { value: string; label: string }[];
    userOptions: { id: number; label: string }[];
    profileImageName: string | null;
};

export function ContributorForm({
    contributor,
    contributorTypes,
    userOptions,
    profileImageName,
}: Props) {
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
                className="space-y-5 rounded-lg border p-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextField
                                id="name"
                                name="name"
                                label="নাম"
                                required
                                maxLength={150}
                                defaultValue={contributor?.name ?? ''}
                                error={errors.name}
                            />
                            <TextField
                                id="name_en"
                                name="name_en"
                                label="ইংরেজি নাম"
                                maxLength={150}
                                defaultValue={contributor?.name_en ?? ''}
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
                            <TextField
                                id="slug"
                                name="slug"
                                label="স্লাগ"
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
                                label="অবদানকারীর ধরন"
                                required
                                defaultValue={
                                    contributor?.contributor_type ?? ''
                                }
                                options={contributorTypes}
                                error={errors.contributor_type}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextField
                                id="designation"
                                name="designation"
                                label="পদবি"
                                maxLength={150}
                                defaultValue={contributor?.designation ?? ''}
                                error={errors.designation}
                            />
                            <SelectField
                                id="user_id"
                                name="user_id"
                                label="সংযুক্ত কর্মী"
                                defaultValue={
                                    contributor?.user_id
                                        ? String(contributor.user_id)
                                        : ''
                                }
                                options={userOptions.map((user) => ({
                                    value: String(user.id),
                                    label: user.label,
                                }))}
                                placeholder="কোনো কর্মী সংযুক্ত নয়"
                                error={errors.user_id}
                            />
                        </div>

                        <TextareaField
                            id="bio"
                            name="bio"
                            label="পরিচিতি"
                            rows={5}
                            defaultValue={contributor?.bio ?? ''}
                            error={errors.bio}
                        />

                        <div className="grid gap-2">
                            <span className="text-sm font-medium">
                                প্রোফাইল ছবি
                            </span>
                            <input
                                type="hidden"
                                name="profile_media_id"
                                value={profileMediaId ?? ''}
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
                            ) : null}
                            <p className="text-sm text-muted-foreground">
                                {selectedImageName
                                    ? `নির্বাচিত ছবি: ${selectedImageName}`
                                    : 'কোনো ছবি নির্বাচন করা হয়নি।'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setImagePickerOpen(true)}
                                >
                                    ছবি নির্বাচন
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
                                        ছবি সরান
                                    </Button>
                                )}
                            </div>
                            {errors.profile_media_id && (
                                <p className="text-sm text-destructive">
                                    {errors.profile_media_id}
                                </p>
                            )}
                        </div>

                        <SwitchField
                            id="is_active"
                            name="is_active"
                            label="সক্রিয়"
                            defaultChecked={contributor?.is_active ?? true}
                            error={errors.is_active}
                        />

                        <Button disabled={processing}>
                            {processing
                                ? 'সংরক্ষণ হচ্ছে…'
                                : isEditing
                                  ? 'অবদানকারী হালনাগাদ করুন'
                                  : 'অবদানকারী তৈরি করুন'}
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

                    setProfileMediaId(image.id);
                    setSelectedImage(image);
                }}
            />
        </>
    );
}
