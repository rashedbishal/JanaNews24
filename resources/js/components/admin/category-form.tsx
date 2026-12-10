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

const kindOptions = [
    { value: 'editorial', label: 'সম্পাদকীয় বিভাগ' },
    { value: 'system_view', label: 'সিস্টেম ভিউ' },
];

const routeKeyOptions = [
    { value: 'home', label: 'প্রচ্ছদ' },
    { value: 'latest', label: 'সর্বশেষ' },
    { value: 'breaking', label: 'ব্রেকিং নিউজ' },
    { value: 'photos', label: 'ছবি' },
    { value: 'videos', label: 'ভিডিও' },
];

function slugFromEnglish(value: string): string {
    return value
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export function CategoryForm({ category, parentOptions, imageOptions }: Props) {
    const slugWasEdited = useRef(false);
    const [slug, setSlug] = useState(category?.slug ?? '');
    const isEditing = category !== undefined;
    const action = isEditing
        ? CategoryController.update.form({ category: category.id })
        : CategoryController.store.form();

    return (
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
                            maxLength={100}
                            defaultValue={category?.name ?? ''}
                            error={errors.name}
                        />
                        <TextField
                            id="name_en"
                            name="name_en"
                            label="ইংরেজি নাম"
                            maxLength={100}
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
                            id="kind"
                            name="kind"
                            label="ধরন"
                            required
                            defaultValue={category?.kind ?? 'editorial'}
                            options={kindOptions}
                            error={errors.kind}
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                            id="parent_id"
                            name="parent_id"
                            label="অভিভাবক বিভাগ"
                            defaultValue={
                                category?.parent_id
                                    ? String(category.parent_id)
                                    : ''
                            }
                            options={parentOptions.map((option) => ({
                                value: String(option.id),
                                label: option.label,
                            }))}
                            placeholder="মূল বিভাগ"
                            error={errors.parent_id}
                        />
                        <SelectField
                            id="route_key"
                            name="route_key"
                            label="রুট কী"
                            defaultValue={category?.route_key ?? ''}
                            options={routeKeyOptions}
                            placeholder="শুধু সিস্টেম ভিউয়ের জন্য"
                            error={errors.route_key}
                        />
                    </div>

                    <SelectField
                        id="image_media_id"
                        name="image_media_id"
                        label="বিভাগের ছবি"
                        defaultValue={
                            category?.image_media_id
                                ? String(category.image_media_id)
                                : ''
                        }
                        options={imageOptions}
                        placeholder="ছবি নির্বাচন করুন"
                        error={errors.image_media_id}
                    />

                    <TextareaField
                        id="description"
                        name="description"
                        label="বিবরণ"
                        rows={4}
                        defaultValue={category?.description ?? ''}
                        error={errors.description}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <SwitchField
                            id="show_in_menu"
                            name="show_in_menu"
                            label="নেভিগেশনে দেখান"
                            defaultChecked={category?.show_in_menu ?? true}
                            error={errors.show_in_menu}
                        />
                        <SwitchField
                            id="is_active"
                            name="is_active"
                            label="সক্রিয়"
                            defaultChecked={category?.is_active ?? true}
                            error={errors.is_active}
                        />
                    </div>

                    <Button disabled={processing}>
                        {processing
                            ? 'সংরক্ষণ হচ্ছে…'
                            : isEditing
                              ? 'বিভাগ হালনাগাদ করুন'
                              : 'বিভাগ তৈরি করুন'}
                    </Button>
                </>
            )}
        </Form>
    );
}
