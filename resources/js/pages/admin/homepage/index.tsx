import { useEffect, useState, type FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import {
    DateTimeField,
    SelectField,
    SwitchField,
    TextField,
    TextareaField,
} from '@/components/admin/form-field';
import { PageHeader } from '@/components/admin/page-header';
import { PublishedArticleSearch } from '@/components/admin/published-article-search';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import { store as sectionStore } from '@/routes/admin/homepage-sections';
import {
    destroy as sectionDestroy,
    reorder as sectionReorder,
    update as sectionUpdate,
} from '@/routes/admin/homepage-sections';
import {
    destroy as itemDestroy,
    update as itemUpdate,
} from '@/routes/admin/homepage-items';
import {
    reorder as itemReorder,
    store as itemStore,
} from '@/routes/admin/homepage-sections/items';
import { home as publicHome } from '@/routes/public';

type CategoryOption = { id: number; name: string };
type Choice = { value: string; label: string };

type HomepageItemData = {
    id: number;
    article_id: number;
    title: string;
    slug: string | null;
    status: string | null;
    display_order: number;
    is_featured: boolean;
    starts_at: string | null;
    ends_at: string | null;
};

type HomepageSectionData = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    layout_type: string;
    source_type: 'manual' | 'latest' | 'category';
    source_category_id: number | null;
    source_category_name: string | null;
    display_order: number;
    max_items: number;
    is_active: boolean;
    items: HomepageItemData[];
};

type SectionFormData = {
    name: string;
    slug: string;
    description: string;
    layout_type: string;
    source_type: 'manual' | 'latest' | 'category';
    source_category_id: number | null;
    max_items: number;
    is_active: boolean;
};

type ItemFormData = {
    is_featured: boolean;
    starts_at: string | null;
    ends_at: string | null;
};

function homepageSource(value: string): SectionFormData['source_type'] {
    return value === 'category' || value === 'latest' ? value : 'manual';
}

function toSectionForm(section: HomepageSectionData): SectionFormData {
    return {
        name: section.name,
        slug: section.slug,
        description: section.description ?? '',
        layout_type: section.layout_type,
        source_type: section.source_type,
        source_category_id: section.source_category_id,
        max_items: section.max_items,
        is_active: section.is_active,
    };
}

function HomepageItemEditor({ item }: { item: HomepageItemData }) {
    const [error, setError] = useState('');
    const form = useForm<ItemFormData>({
        is_featured: item.is_featured,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
    });

    useEffect(() => {
        form.setData({
            is_featured: item.is_featured,
            starts_at: item.starts_at,
            ends_at: item.ends_at,
        });
    }, [item.is_featured, item.starts_at, item.ends_at]);

    return (
        <div className="space-y-4 rounded-md border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="font-medium">{item.title}</p>
                    {item.slug && (
                        <p className="text-xs text-muted-foreground">
                            /news/{item.article_id}/{item.slug}
                        </p>
                    )}
                    {item.status !== 'published' && (
                        <p className="mt-1 text-sm text-amber-700">
                            সংবাদটি বর্তমানে প্রকাশিত নয়, তাই জনসাধারণের হোমপেজে দেখা যাবে
                            না।
                        </p>
                    )}
                </div>
                <ConfirmDialog
                    trigger={
                        <Button type="button" variant="destructive" size="sm">
                            সরান
                        </Button>
                    }
                    title="সংবাদটি সেকশন থেকে সরাবেন?"
                    description="সংবাদটি মুছে যাবে না; শুধু এই হোমপেজ সেকশন থেকে সরানো হবে।"
                    confirmLabel="সেকশন থেকে সরান"
                    onConfirm={() =>
                        router.delete(itemDestroy.url({ item: item.id }))
                    }
                />
            </div>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setError('');
                    form.patch(itemUpdate.url({ item: item.id }), {
                        preserveScroll: true,
                        onError: (errors) =>
                            setError(
                                Object.values(errors).find(
                                    (message): message is string =>
                                        typeof message === 'string',
                                ) ?? 'আইটেমটি হালনাগাদ করা যায়নি।',
                            ),
                    });
                }}
                className="grid gap-4 md:grid-cols-2"
            >
                <SwitchField
                    id={`homepage-item-${item.id}-featured`}
                    name="is_featured"
                    label="বিশেষ সংবাদ হিসেবে দেখান"
                    checked={form.data.is_featured}
                    onChange={(event) =>
                        form.setData('is_featured', event.currentTarget.checked)
                    }
                    hint="একটি সেকশনে একটিমাত্র বিশেষ সংবাদ রাখা যাবে।"
                />
                <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                    <DateTimeField
                        id={`homepage-item-${item.id}-starts-at`}
                        name="starts_at"
                        label="দেখানো শুরু (ঢাকা সময়)"
                        value={form.data.starts_at}
                        onChange={(value) => form.setData('starts_at', value)}
                    />
                    <DateTimeField
                        id={`homepage-item-${item.id}-ends-at`}
                        name="ends_at"
                        label="দেখানো শেষ (ঢাকা সময়)"
                        value={form.data.ends_at}
                        onChange={(value) => form.setData('ends_at', value)}
                    />
                </div>
                {error && (
                    <p
                        role="alert"
                        className="text-sm text-destructive md:col-span-2"
                    >
                        {error}
                    </p>
                )}
                <div className="md:col-span-2">
                    <Button type="submit" size="sm" disabled={form.processing}>
                        পরিবর্তন সংরক্ষণ
                    </Button>
                </div>
            </form>
        </div>
    );
}

function SectionEditor({
    section,
    categories,
    layoutOptions,
    sourceOptions,
}: {
    section: HomepageSectionData;
    categories: CategoryOption[];
    layoutOptions: Choice[];
    sourceOptions: Choice[];
}) {
    const [itemError, setItemError] = useState('');
    const form = useForm<SectionFormData>(toSectionForm(section));
    const categoryOptions = categories.map((category) => ({
        value: String(category.id),
        label: category.name,
    }));

    useEffect(() => {
        form.setData(toSectionForm(section));
    }, [
        section.name,
        section.slug,
        section.description,
        section.layout_type,
        section.source_type,
        section.source_category_id,
        section.max_items,
        section.is_active,
    ]);

    function updateSection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(sectionUpdate.url({ section: section.id }), {
            preserveScroll: true,
        });
    }

    return (
        <section className="space-y-5 rounded-lg border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">{section.name}</h2>
                    <p className="text-sm text-muted-foreground">
                        {section.source_category_name
                            ? `বিভাগ: ${section.source_category_name}`
                            : section.source_type === 'manual'
                              ? 'সম্পাদকের নির্বাচন'
                              : section.source_type === 'latest'
                                ? 'সর্বশেষ প্রকাশিত সংবাদ'
                                : 'বিভাগভিত্তিক সংবাদ'}
                        {' · '}
                        {section.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </p>
                </div>
                <ConfirmDialog
                    trigger={
                        <Button type="button" variant="destructive" size="sm">
                            সেকশন মুছুন
                        </Button>
                    }
                    title="হোমপেজ সেকশন মুছবেন?"
                    description="এই সেকশনের সব ম্যানুয়াল প্লেসমেন্টও সরানো হবে। সংবাদগুলো মুছে যাবে না।"
                    confirmLabel="সেকশন মুছুন"
                    onConfirm={() =>
                        router.delete(
                            sectionDestroy.url({ section: section.id }),
                        )
                    }
                />
            </div>

            <form
                onSubmit={updateSection}
                className="grid gap-4 md:grid-cols-2"
            >
                <TextField
                    id={`section-${section.id}-name`}
                    name="name"
                    label="সেকশনের নাম"
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) =>
                        form.setData('name', event.currentTarget.value)
                    }
                    required
                />
                <TextField
                    id={`section-${section.id}-slug`}
                    name="slug"
                    label="স্লাগ"
                    value={form.data.slug}
                    error={form.errors.slug}
                    onChange={(event) =>
                        form.setData('slug', event.currentTarget.value)
                    }
                    required
                />
                <SelectField
                    id={`section-${section.id}-layout`}
                    name="layout_type"
                    label="লেআউট"
                    value={form.data.layout_type}
                    options={layoutOptions}
                    error={form.errors.layout_type}
                    onChange={(event) => {
                        const layout = event.currentTarget.value;
                        form.setData({
                            ...form.data,
                            layout_type: layout,
                            max_items:
                                layout === 'lead'
                                    ? Math.min(form.data.max_items, 5)
                                    : form.data.max_items,
                        });
                    }}
                    required
                />
                <SelectField
                    id={`section-${section.id}-source`}
                    name="source_type"
                    label="সংবাদের উৎস"
                    value={form.data.source_type}
                    options={sourceOptions}
                    error={form.errors.source_type}
                    onChange={(event) => {
                        const source = homepageSource(
                            event.currentTarget.value,
                        );
                        form.setData({
                            ...form.data,
                            source_type: source,
                            source_category_id:
                                source === 'category'
                                    ? form.data.source_category_id
                                    : null,
                        });
                    }}
                    required
                />
                {form.data.source_type === 'category' && (
                    <SelectField
                        id={`section-${section.id}-category`}
                        name="source_category_id"
                        label="বিভাগ"
                        value={String(form.data.source_category_id ?? '')}
                        options={categoryOptions}
                        error={form.errors.source_category_id}
                        onChange={(event) =>
                            form.setData(
                                'source_category_id',
                                event.currentTarget.value
                                    ? Number(event.currentTarget.value)
                                    : null,
                            )
                        }
                        required
                    />
                )}
                <TextField
                    id={`section-${section.id}-max-items`}
                    name="max_items"
                    label="সর্বোচ্চ সংবাদ"
                    type="number"
                    min={1}
                    max={form.data.layout_type === 'lead' ? 5 : 100}
                    value={form.data.max_items}
                    error={form.errors.max_items}
                    onChange={(event) =>
                        form.setData(
                            'max_items',
                            Number(event.currentTarget.value),
                        )
                    }
                    required
                />
                <SwitchField
                    id={`section-${section.id}-active`}
                    name="is_active"
                    label="সেকশন সক্রিয়"
                    checked={form.data.is_active}
                    onChange={(event) =>
                        form.setData('is_active', event.currentTarget.checked)
                    }
                />
                <TextareaField
                    id={`section-${section.id}-description`}
                    name="description"
                    label="বিবরণ"
                    value={form.data.description}
                    error={form.errors.description}
                    onChange={(event) =>
                        form.setData('description', event.currentTarget.value)
                    }
                    className="md:col-span-2"
                />
                {form.errors.layout_type && (
                    <p
                        role="alert"
                        className="text-sm text-destructive md:col-span-2"
                    >
                        {form.errors.layout_type}
                    </p>
                )}
                <div className="md:col-span-2">
                    <Button type="submit" disabled={form.processing}>
                        সেকশন সংরক্ষণ
                    </Button>
                </div>
            </form>

            {section.source_type !== 'latest' && (
                <div className="space-y-3 rounded-md bg-muted/40 p-4">
                    <h3 className="font-medium">প্রকাশিত সংবাদ যোগ করুন</h3>
                    <PublishedArticleSearch
                        onSelect={(article) => {
                            setItemError('');
                            router.post(
                                itemStore.url({ section: section.id }),
                                { article_id: article.id },
                                {
                                    preserveScroll: true,
                                    onError: (errors) =>
                                        setItemError(
                                            errors.article_id ??
                                                'সংবাদটি যোগ করা যায়নি।',
                                        ),
                                },
                            );
                        }}
                    />
                    {itemError && (
                        <p role="alert" className="text-sm text-destructive">
                            {itemError}
                        </p>
                    )}
                </div>
            )}

            <div className="space-y-3">
                <h3 className="font-medium">
                    সেকশনের সংবাদ ({section.items.length})
                </h3>
                {section.items.length > 0 ? (
                    <SortableList
                        items={section.items}
                        postUrl={itemReorder.url({ section: section.id })}
                        renderItem={(item) => (
                            <HomepageItemEditor item={item} />
                        )}
                    />
                ) : (
                    <p className="rounded border border-dashed p-5 text-center text-sm text-muted-foreground">
                        এই সেকশনে কোনো ম্যানুয়াল সংবাদ নেই।
                    </p>
                )}
            </div>
        </section>
    );
}

export default function HomepageIndex({
    sections,
    categories,
    layoutOptions,
    sourceOptions,
}: {
    sections: HomepageSectionData[];
    categories: CategoryOption[];
    layoutOptions: Choice[];
    sourceOptions: Choice[];
}) {
    const form = useForm<SectionFormData>({
        name: '',
        slug: '',
        description: '',
        layout_type: 'lead',
        source_type: 'manual',
        source_category_id: null,
        max_items: 5,
        is_active: true,
    });

    function createSection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(sectionStore.url(), {
            onSuccess: () => form.reset(),
        });
    }

    return (
        <>
            <Head title="হোমপেজ কিউরেশন" />
            <div className="space-y-6">
                <PageHeader
                    title="হোমপেজ কিউরেশন"
                    description="হোমপেজ সেকশন, সংবাদক্রম, ফিচার ও প্রকাশের সময় নিয়ন্ত্রণ করুন।"
                    actions={
                        <Button variant="outline" asChild>
                            <Link
                                href={publicHome()}
                                target="_blank"
                                rel="noreferrer"
                            >
                                লাইভ হোমপেজ দেখুন
                            </Link>
                        </Button>
                    }
                />

                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="text-lg font-semibold">নতুন সেকশন</h2>
                    <form
                        onSubmit={createSection}
                        className="grid gap-4 md:grid-cols-2"
                    >
                        <TextField
                            id="new-section-name"
                            name="name"
                            label="সেকশনের নাম"
                            value={form.data.name}
                            error={form.errors.name}
                            onChange={(event) =>
                                form.setData('name', event.currentTarget.value)
                            }
                            required
                        />
                        <TextField
                            id="new-section-slug"
                            name="slug"
                            label="স্লাগ"
                            value={form.data.slug}
                            error={form.errors.slug}
                            onChange={(event) =>
                                form.setData('slug', event.currentTarget.value)
                            }
                            required
                        />
                        <SelectField
                            id="new-section-layout"
                            name="layout_type"
                            label="লেআউট"
                            value={form.data.layout_type}
                            options={layoutOptions}
                            error={form.errors.layout_type}
                            onChange={(event) => {
                                const layout = event.currentTarget.value;
                                form.setData({
                                    ...form.data,
                                    layout_type: layout,
                                    max_items:
                                        layout === 'lead'
                                            ? Math.min(form.data.max_items, 5)
                                            : form.data.max_items,
                                });
                            }}
                            required
                        />
                        <SelectField
                            id="new-section-source"
                            name="source_type"
                            label="সংবাদের উৎস"
                            value={form.data.source_type}
                            options={sourceOptions}
                            error={form.errors.source_type}
                            onChange={(event) => {
                                const source = homepageSource(
                                    event.currentTarget.value,
                                );
                                form.setData({
                                    ...form.data,
                                    source_type: source,
                                    source_category_id:
                                        source === 'category'
                                            ? form.data.source_category_id
                                            : null,
                                });
                            }}
                            required
                        />
                        {form.data.source_type === 'category' && (
                            <SelectField
                                id="new-section-category"
                                name="source_category_id"
                                label="বিভাগ"
                                value={String(
                                    form.data.source_category_id ?? '',
                                )}
                                options={categories.map((category) => ({
                                    value: String(category.id),
                                    label: category.name,
                                }))}
                                error={form.errors.source_category_id}
                                onChange={(event) =>
                                    form.setData(
                                        'source_category_id',
                                        event.currentTarget.value
                                            ? Number(event.currentTarget.value)
                                            : null,
                                    )
                                }
                                required
                            />
                        )}
                        <TextField
                            id="new-section-max-items"
                            name="max_items"
                            label="সর্বোচ্চ সংবাদ"
                            type="number"
                            min={1}
                            max={form.data.layout_type === 'lead' ? 5 : 100}
                            value={form.data.max_items}
                            error={form.errors.max_items}
                            onChange={(event) =>
                                form.setData(
                                    'max_items',
                                    Number(event.currentTarget.value),
                                )
                            }
                            required
                        />
                        <SwitchField
                            id="new-section-active"
                            name="is_active"
                            label="সেকশন সক্রিয়"
                            checked={form.data.is_active}
                            onChange={(event) =>
                                form.setData(
                                    'is_active',
                                    event.currentTarget.checked,
                                )
                            }
                        />
                        <TextareaField
                            id="new-section-description"
                            name="description"
                            label="বিবরণ"
                            value={form.data.description}
                            error={form.errors.description}
                            onChange={(event) =>
                                form.setData(
                                    'description',
                                    event.currentTarget.value,
                                )
                            }
                            className="md:col-span-2"
                        />
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="md:col-span-2 md:justify-self-start"
                        >
                            সেকশন যোগ করুন
                        </Button>
                    </form>
                </section>

                {sections.length > 0 ? (
                    <SortableList
                        items={sections}
                        postUrl={sectionReorder.url()}
                        renderItem={(section) => (
                            <SectionEditor
                                section={section}
                                categories={categories}
                                layoutOptions={layoutOptions}
                                sourceOptions={sourceOptions}
                            />
                        )}
                    />
                ) : (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        এখনো কোনো হোমপেজ সেকশন তৈরি হয়নি।
                    </p>
                )}
            </div>
        </>
    );
}
