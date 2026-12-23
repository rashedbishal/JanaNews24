import { sameInstant } from '@/lib/unsaved-changes';
import { serializeSnapshot } from '@/hooks/use-unsaved-changes-guard';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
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
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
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
import { useT } from '@/i18n';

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
    source_category_warning?: boolean;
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

const EMPTY_SECTION: SectionFormData = {
    name: '',
    slug: '',
    description: '',
    layout_type: 'lead',
    source_type: 'manual',
    source_category_id: null,
    max_items: 5,
    is_active: true,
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
    const { t, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();
    const [error, setError] = useState('');
    const outsideWindow =
        (item.starts_at !== null && Date.parse(item.starts_at) > Date.now()) ||
        (item.ends_at !== null && Date.parse(item.ends_at) < Date.now());
    const form = useForm<ItemFormData>({
        is_featured: item.is_featured,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
    });
    useTrackUnsavedChanges(
        !form.processing &&
            (form.data.is_featured !== item.is_featured ||
                !sameInstant(form.data.starts_at, item.starts_at) ||
                !sameInstant(form.data.ends_at, item.ends_at)),
    );

    useEffect(() => {
        form.setData({
            is_featured: item.is_featured,
            starts_at: item.starts_at,
            ends_at: item.ends_at,
        });
    }, [item.is_featured, item.starts_at, item.ends_at]);

    return (
        <div
            data-admin-homepage-item
            data-outside-window={outsideWindow}
            className="space-y-4 rounded-md border p-4"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div data-admin-homepage-item-heading>
                    <p className="font-medium">{item.title}</p>
                    {item.slug && (
                        <p className="text-xs text-muted-foreground">
                            /news/{item.article_id}/{item.slug}
                        </p>
                    )}
                    {item.status !== 'published' && (
                        <p
                            data-admin-homepage-unpublished-warning
                            className="admin-warning-text mt-1 text-sm"
                        >
                            {t('homepage.message_9bd83161be')}
                        </p>
                    )}
                </div>
                {hasPermission('homepage.items.remove') && (
                    <ConfirmDialog
                        trigger={
                            <Button
                                type="button"
                                variant="destructive-outline"
                                size="sm"
                            >
                                {t('homepage.message_c29c7d58b7')}
                            </Button>
                        }
                        title={t('homepage.message_8f3bf4dbce')}
                        description={t('homepage.message_dfb797b405')}
                        confirmLabel={t('homepage.message_f3311049f1')}
                        onConfirm={() =>
                            router.delete(itemDestroy.url({ item: item.id }))
                        }
                    />
                )}
            </div>
            {(item.starts_at || item.ends_at) && (
                <div data-admin-homepage-item-window>
                    {item.starts_at && (
                        <span data-window-outside={outsideWindow}>
                            {t('homepage.message_2a629dc62e')}:{' '}
                            {formatDateTime(item.starts_at)}
                        </span>
                    )}
                    {item.ends_at && (
                        <span data-window-outside={outsideWindow}>
                            {t('homepage.message_c48b9f07cc')}:{' '}
                            {formatDateTime(item.ends_at)}
                        </span>
                    )}
                </div>
            )}
            {hasPermission('homepage.items.edit') && (
                <form
                    data-admin-homepage-item-form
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
                                    ) ?? t('homepage.message_4862dea4b9'),
                                ),
                        });
                    }}
                    className="grid gap-4 md:grid-cols-2"
                >
                    <SwitchField
                        id={`homepage-item-${item.id}-featured`}
                        name="is_featured"
                        label={t('homepage.message_0936d96d78')}
                        checked={form.data.is_featured}
                        onChange={(event) =>
                            form.setData(
                                'is_featured',
                                event.currentTarget.checked,
                            )
                        }
                        hint={t('homepage.message_76843e8b5c')}
                    />
                    <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                        <DateTimeField
                            id={`homepage-item-${item.id}-starts-at`}
                            name="starts_at"
                            label={t('homepage.message_2a629dc62e')}
                            value={form.data.starts_at}
                            onChange={(value) =>
                                form.setData('starts_at', value)
                            }
                        />
                        <DateTimeField
                            id={`homepage-item-${item.id}-ends-at`}
                            name="ends_at"
                            label={t('homepage.message_c48b9f07cc')}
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
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                        >
                            {t('homepage.message_2918987cee')}
                        </Button>
                    </div>
                </form>
            )}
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
    const { t, formatNumber } = useT();
    const { hasPermission } = useAdminPermissions();
    const [itemError, setItemError] = useState('');
    const form = useForm<SectionFormData>(toSectionForm(section));
    useTrackUnsavedChanges(
        !form.processing &&
            serializeSnapshot(form.data) !==
                serializeSnapshot(toSectionForm(section)),
    );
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
    const layoutLabel =
        layoutOptions.find((option) => option.value === section.layout_type)
            ?.label ?? section.layout_type;

    function updateSection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(sectionUpdate.url({ section: section.id }), {
            preserveScroll: true,
        });
    }

    return (
        <section
            data-admin-homepage-section
            data-source-type={section.source_type}
            data-active={section.is_active}
            className="space-y-5 rounded-lg border bg-card p-5"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2
                            data-admin-homepage-section-title
                            className="text-lg font-semibold"
                        >
                            {section.name}
                        </h2>
                        <span data-admin-homepage-layout-pill>
                            {layoutLabel}
                        </span>
                        {section.source_category_warning && (
                            <span
                                data-admin-homepage-source-warning
                                role="status"
                                className="admin-warning-notice"
                            >
                                {t('homepage.sourceCategoryWarning')}
                            </span>
                        )}
                    </div>
                    <p
                        data-admin-homepage-section-summary
                        className="text-sm text-muted-foreground"
                    >
                        <span data-admin-homepage-source-pill>
                            {section.source_category_name
                                ? t('homepage.message_4e7dadc871', {
                                      p0: section.source_category_name,
                                  })
                                : section.source_type === 'manual'
                                  ? t('homepage.message_c7eba1f356')
                                  : section.source_type === 'latest'
                                    ? t('homepage.message_d6f213ed46')
                                    : t('homepage.message_160bafab70')}
                        </span>
                        {' · '}
                        <span
                            data-admin-homepage-active-pill
                            data-active={section.is_active}
                        >
                            {section.is_active
                                ? t('homepage.message_8c163a06d1')
                                : t('homepage.message_cfbb9a4516')}
                        </span>
                    </p>
                </div>
                {hasPermission('homepage.sections.delete') && (
                    <ConfirmDialog
                        trigger={
                            <Button
                                type="button"
                                variant="destructive-outline"
                                size="sm"
                            >
                                {t('homepage.message_f66dfbafc0')}
                            </Button>
                        }
                        title={t('homepage.message_2ed4218052')}
                        description={t('homepage.message_d9bc1c2ba0')}
                        confirmLabel={t('homepage.message_f66dfbafc0')}
                        onConfirm={() =>
                            router.delete(
                                sectionDestroy.url({ section: section.id }),
                            )
                        }
                    />
                )}
            </div>

            {hasPermission('homepage.sections.edit') && (
                <form
                    data-admin-homepage-section-form
                    onSubmit={updateSection}
                    className="grid gap-4 md:grid-cols-2"
                >
                    <TextField
                        id={`section-${section.id}-name`}
                        name="name"
                        label={t('homepage.message_c65ed0c744')}
                        maxLength={60}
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
                        label={t('homepage.message_170462686e')}
                        maxLength={191}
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
                        label={t('homepage.message_9183aa79e8')}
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
                        label={t('homepage.message_4a7ba28199')}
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
                            label={t('homepage.message_da0f13746a')}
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
                        label={t('homepage.message_a17d640d6a')}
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
                        label={t('homepage.message_930d6d7294')}
                        checked={form.data.is_active}
                        onChange={(event) =>
                            form.setData(
                                'is_active',
                                event.currentTarget.checked,
                            )
                        }
                    />
                    <TextareaField
                        id={`section-${section.id}-description`}
                        name="description"
                        label={t('homepage.message_9d7271cfe2')}
                        maxLength={200}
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
                            {t('homepage.message_e3d19af760')}
                        </Button>
                    </div>
                </form>
            )}

            {hasPermission('homepage.items.add') &&
                section.source_type !== 'latest' && (
                    <div
                        data-admin-homepage-add-story
                        className="space-y-3 rounded-md bg-muted/40 p-4"
                    >
                        <h3 className="font-medium">
                            {t('homepage.message_d1c7989019')}
                        </h3>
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
                                                    t(
                                                        'homepage.message_1d9bc10126',
                                                    ),
                                            ),
                                    },
                                );
                            }}
                        />
                        {itemError && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {itemError}
                            </p>
                        )}
                    </div>
                )}

            <div data-admin-homepage-item-list>
                <div data-admin-homepage-item-list-heading>
                    <h3 className="font-medium">
                        {t('homepage.message_bec6b680c2', {
                            count: section.items.length,
                        })}
                    </h3>
                    <span
                        data-admin-homepage-item-count
                        data-at-limit={
                            section.items.length >= section.max_items
                        }
                    >
                        {formatNumber(section.items.length)} /{' '}
                        {formatNumber(section.max_items)}
                    </span>
                </div>
                {section.items.length > 0 &&
                hasPermission('homepage.items.reorder') ? (
                    <SortableList
                        items={section.items}
                        postUrl={itemReorder.url({ section: section.id })}
                        renderItem={(item) => (
                            <HomepageItemEditor item={item} />
                        )}
                    />
                ) : section.items.length > 0 ? (
                    <div className="space-y-3">
                        {section.items.map((item) => (
                            <HomepageItemEditor key={item.id} item={item} />
                        ))}
                    </div>
                ) : (
                    <p
                        data-admin-homepage-empty-items
                        className="rounded border border-dashed p-5 text-center text-sm text-muted-foreground"
                    >
                        {t('homepage.message_d91bacf2c1')}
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
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const form = useForm<SectionFormData>(EMPTY_SECTION);
    useTrackUnsavedChanges(
        !form.processing &&
            serializeSnapshot(form.data) !== serializeSnapshot(EMPTY_SECTION),
    );

    function createSection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(sectionStore.url(), {
            onSuccess: () => form.reset(),
        });
    }

    return (
        <>
            <Head title={t('homepage.message_8878037efc')} />
            <div data-admin-homepage className="space-y-6">
                <PageHeader
                    title={t('homepage.message_8878037efc')}
                    description={t('homepage.message_9b2b9ee33a')}
                    actions={
                        <Button variant="outline" asChild>
                            <Link
                                href={publicHome()}
                                target="_blank"
                                rel="noreferrer"
                            >
                                {t('homepage.message_b994ae0fcb')}
                            </Link>
                        </Button>
                    }
                />

                {hasPermission('homepage.sections.create') && (
                    <section
                        data-admin-homepage-create
                        className="space-y-4 rounded-lg border p-5"
                    >
                        <h2 className="text-lg font-semibold">
                            {t('homepage.message_49f152c05e')}
                        </h2>
                        <form
                            onSubmit={createSection}
                            className="grid gap-4 md:grid-cols-2"
                        >
                            <TextField
                                id="new-section-name"
                                name="name"
                                label={t('homepage.message_c65ed0c744')}
                                maxLength={60}
                                value={form.data.name}
                                error={form.errors.name}
                                onChange={(event) =>
                                    form.setData(
                                        'name',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <TextField
                                id="new-section-slug"
                                name="slug"
                                label={t('homepage.message_170462686e')}
                                maxLength={191}
                                value={form.data.slug}
                                error={form.errors.slug}
                                onChange={(event) =>
                                    form.setData(
                                        'slug',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <SelectField
                                id="new-section-layout"
                                name="layout_type"
                                label={t('homepage.message_9183aa79e8')}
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
                                                ? Math.min(
                                                      form.data.max_items,
                                                      5,
                                                  )
                                                : form.data.max_items,
                                    });
                                }}
                                required
                            />
                            <SelectField
                                id="new-section-source"
                                name="source_type"
                                label={t('homepage.message_4a7ba28199')}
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
                                    label={t('homepage.message_da0f13746a')}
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
                                                ? Number(
                                                      event.currentTarget.value,
                                                  )
                                                : null,
                                        )
                                    }
                                    required
                                />
                            )}
                            <TextField
                                id="new-section-max-items"
                                name="max_items"
                                label={t('homepage.message_a17d640d6a')}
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
                                label={t('homepage.message_930d6d7294')}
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
                                label={t('homepage.message_9d7271cfe2')}
                                maxLength={200}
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
                                {t('homepage.message_622215576d')}
                            </Button>
                        </form>
                    </section>
                )}

                <div data-admin-homepage-sections>
                    {sections.length > 0 ? (
                        hasPermission('homepage.sections.reorder') ? (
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
                            <div className="space-y-4">
                                {sections.map((section) => (
                                    <SectionEditor
                                        key={section.id}
                                        section={section}
                                        categories={categories}
                                        layoutOptions={layoutOptions}
                                        sourceOptions={sourceOptions}
                                    />
                                ))}
                            </div>
                        )
                    ) : (
                        <p
                            data-admin-homepage-empty
                            className="rounded-lg border border-dashed p-8 text-center text-muted-foreground"
                        >
                            {t('homepage.message_8cff6a8d7d')}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
