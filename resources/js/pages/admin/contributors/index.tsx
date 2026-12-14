import { useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import ContributorController from '@/actions/App/Domains/Contributors/Http/Controllers/Admin/ContributorController';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { create, destroy, index } from '@/routes/admin/contributors';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';

type Contributor = {
    id: number;
    name: string;
    name_en: string | null;
    slug: string;
    designation: string | null;
    contributor_type: string;
    type_label: string;
    is_active: boolean;
    user_name: string | null;
    profile_image_name: string | null;
    can_delete: boolean;
};

type Props = {
    contributors: Paginated<Contributor>;
    filters: { type: string; active: string; linked: string };
    contributorTypes: { value: string; label: string }[];
};

export default function ContributorsIndex({
    contributors,
    filters,
    contributorTypes,
}: Props) {
    const { t } = useT();
    const definitions = useMemo<FilterDefinition[]>(
        () => [
            {
                key: 'type',
                label: t('contributors.message_d60fbfee0f'),
                type: 'select',
                options: contributorTypes,
            },
            {
                key: 'active',
                label: t('contributors.message_ff47a18568'),
                type: 'select',
                options: [
                    {
                        value: 'active',
                        label: t('contributors.message_e6396cce8d'),
                    },
                    {
                        value: 'inactive',
                        label: t('contributors.message_9c9bd1b02b'),
                    },
                ],
            },
            {
                key: 'linked',
                label: t('contributors.message_617340a1a7'),
                type: 'select',
                options: [
                    {
                        value: 'linked',
                        label: t('contributors.message_131bff49a4'),
                    },
                    {
                        value: 'unlinked',
                        label: t('contributors.message_2a96bbb8ec'),
                    },
                ],
            },
        ],
        [contributorTypes],
    );
    const columns = useMemo<DataTableColumn<Contributor>[]>(
        () => [
            {
                id: 'contributor',
                header: t('contributors.message_dea85ad0c9'),
                cell: (contributor) => (
                    <div className="space-y-1">
                        <div className="font-medium">{contributor.name}</div>
                        <div className="text-muted-foreground">
                            {contributor.name_en ?? contributor.slug}
                        </div>
                        {contributor.designation && (
                            <div className="text-xs text-muted-foreground">
                                {contributor.designation}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                id: 'type',
                header: t('contributors.message_d60fbfee0f'),
                cell: (contributor) => contributor.type_label,
            },
            {
                id: 'user',
                header: t('contributors.message_8ba3c0fea8'),
                cell: (contributor) =>
                    contributor.user_name ??
                    t('contributors.message_2a96bbb8ec'),
            },
            {
                id: 'status',
                header: t('contributors.message_ff47a18568'),
                cell: (contributor) =>
                    contributor.is_active
                        ? t('contributors.message_e6396cce8d')
                        : t('contributors.message_9c9bd1b02b'),
            },
        ],
        [],
    );

    return (
        <>
            <Head title={t('contributors.message_319e30161e')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('contributors.message_319e30161e')}
                    description={t('contributors.message_a7bd4a17d1')}
                    actions={
                        <Button asChild>
                            <Link href={create()}>
                                {t('contributors.message_7cccf163b9')}
                            </Link>
                        </Button>
                    }
                />

                <FilterBar
                    url={index.url()}
                    filters={definitions}
                    initialValues={filters}
                />

                <DataTable
                    paginator={contributors}
                    columns={columns}
                    rowKey={(contributor) => contributor.id}
                    rowActions={(contributor) => (
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link
                                    href={ContributorController.edit({
                                        contributor: contributor.id,
                                    })}
                                >
                                    {t('contributors.message_7e03d38e99')}
                                </Link>
                            </Button>
                            {contributor.can_delete ? (
                                <ConfirmDialog
                                    trigger={
                                        <Button
                                            variant="destructive-outline"
                                            size="sm"
                                        >
                                            {t(
                                                'contributors.message_a75e6d2b44',
                                            )}
                                        </Button>
                                    }
                                    title={t('contributors.message_807efb5a07')}
                                    description={t(
                                        'contributors.message_d365fad968',
                                    )}
                                    confirmLabel={t(
                                        'contributors.message_a75e6d2b44',
                                    )}
                                    onConfirm={() =>
                                        router.delete(
                                            destroy.url({
                                                contributor: contributor.id,
                                            }),
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled
                                    title={t('contributors.message_9ba64a8d40')}
                                >
                                    {t('contributors.message_bf14c1327f')}
                                </Button>
                            )}
                        </div>
                    )}
                />
            </div>
        </>
    );
}
