import { CountedInput } from '@/components/admin/char-counter';
import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { Form, Head, router } from '@inertiajs/react';
import { useMemo } from 'react';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import TagController from '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/TagController';
import { destroy, index, store } from '@/routes/admin/tags';
import type { Paginated } from '@/types';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { useT } from '@/i18n';

type Tag = {
    id: number;
    name: string;
    slug: string;
    articles_count: number;
};

type Props = {
    tags: Paginated<Tag>;
    filters: { search: string };
};

export default function TagsIndex({ tags, filters }: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const filterDefinitions = useMemo<FilterDefinition[]>(
        () => [
            {
                key: 'search',
                label: t('tags.message_b9b960db14'),
                type: 'search',
                placeholder: t('tags.message_e1126e7d4d'),
            },
        ],
        [],
    );
    const columns = useMemo<DataTableColumn<Tag>[]>(
        () => [
            {
                id: 'tag',
                header: t('tags.message_2029ef497e'),
                cell: (tag) =>
                    hasPermission('tags.edit') ? (
                        <Form
                            {...TagController.update.form({ tag: tag.id })}
                            options={{ preserveScroll: true }}
                            setDefaultsOnSuccess
                            data-admin-tag-edit
                            className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <TrackFormChanges />
                                    <div
                                        data-admin-tag-name-field
                                        className="grid gap-1"
                                    >
                                        <Label
                                            htmlFor={`tag-name-${tag.id}`}
                                            className="sr-only"
                                        >
                                            {t('tags.message_ecc6401d43')}
                                        </Label>
                                        <CountedInput
                                            id={`tag-name-${tag.id}`}
                                            name="name"
                                            defaultValue={tag.name}
                                            aria-label={t(
                                                'tags.message_5abfd90335',
                                            )}
                                            maxLength={40}
                                        />
                                        <InputError message={errors.name} />
                                    </div>
                                    <div
                                        data-admin-tag-slug-field
                                        className="grid gap-1"
                                    >
                                        <Label
                                            htmlFor={`tag-slug-${tag.id}`}
                                            className="sr-only"
                                        >
                                            {t('tags.message_18f1274835')}
                                        </Label>
                                        <Input
                                            id={`tag-slug-${tag.id}`}
                                            name="slug"
                                            defaultValue={tag.slug}
                                            aria-label={t(
                                                'tags.message_0ada291be1',
                                            )}
                                            maxLength={191}
                                            data-admin-tag-slug-input
                                            className="font-mono"
                                        />
                                        <InputError message={errors.slug} />
                                    </div>
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        disabled={processing}
                                        data-admin-tag-save
                                    >
                                        {t('tags.message_7692372e6f')}
                                    </Button>
                                </>
                            )}
                        </Form>
                    ) : (
                        <div data-admin-tag-readonly className="space-y-1">
                            <div className="font-medium">{tag.name}</div>
                            <code data-admin-tag-slug>{tag.slug}</code>
                        </div>
                    ),
            },
            {
                id: 'articles',
                header: t('tags.message_c33bbd9a99'),
                cell: (tag) => (
                    <span data-admin-tag-usage>{tag.articles_count}</span>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title={t('tags.message_aba19d20ac')} />
            <div className="space-y-6" data-admin-tags-index>
                <PageHeader
                    title={t('tags.message_aba19d20ac')}
                    description={t('tags.message_ac8b54fb8b')}
                />

                {hasPermission('tags.create') && (
                    <Form
                        {...store.form()}
                        options={{ preserveScroll: true }}
                        setDefaultsOnSuccess
                        data-admin-tag-create
                        className="grid gap-4 rounded-lg border p-4 md:grid-cols-[1fr_1fr_auto]"
                    >
                        {({ processing, errors }) => (
                            <>
                                <TrackFormChanges />
                                <div className="grid gap-2">
                                    <Label htmlFor="new-tag-name">
                                        {t('tags.message_8e7bacf27f')}
                                    </Label>
                                    <CountedInput
                                        id="new-tag-name"
                                        name="name"
                                        required
                                        maxLength={40}
                                        placeholder={t(
                                            'tags.message_5abfd90335',
                                        )}
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="new-tag-slug">
                                        {t('tags.message_18f1274835')}
                                    </Label>
                                    <Input
                                        id="new-tag-slug"
                                        name="slug"
                                        required
                                        maxLength={191}
                                        placeholder="latin-slug"
                                    />
                                    <InputError message={errors.slug} />
                                </div>
                                <div className="flex items-end">
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? t('tags.message_155c1488c1')
                                            : t('tags.message_3a37dcc63d')}
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                )}

                <div data-admin-tag-filter>
                    <FilterBar
                        url={index.url()}
                        filters={filterDefinitions}
                        initialValues={filters}
                    />
                </div>

                <div data-admin-tag-table>
                    <DataTable
                        paginator={tags}
                        columns={columns}
                        rowKey={(tag) => tag.id}
                        rowActions={(tag) =>
                            hasPermission('tags.delete') && (
                                <ConfirmDialog
                                    trigger={
                                        <Button
                                            variant="destructive-outline"
                                            size="sm"
                                        >
                                            {t('tags.message_3f3d80cbbe')}
                                        </Button>
                                    }
                                    title={t('tags.message_a60d9898f2')}
                                    description={t('tags.message_bdcc2ac9a1')}
                                    confirmLabel={t('tags.message_aac860698e')}
                                    onConfirm={() =>
                                        router.delete(
                                            destroy.url({ tag: tag.id }),
                                            {
                                                preserveScroll: true,
                                            },
                                        )
                                    }
                                />
                            )
                        }
                    />
                </div>
            </div>
        </>
    );
}
