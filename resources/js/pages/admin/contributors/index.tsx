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
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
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
    profile_image_name: string | null;
    can_delete: boolean;
};

type Props = {
    contributors: Paginated<Contributor>;
    filters: { type: string; active: string };
    contributorTypes: { value: string; label: string }[];
};

function contributorInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const initials =
        words.length > 1
            ? words.slice(0, 2).map((word) => Array.from(word)[0] ?? '')
            : Array.from(words[0] ?? '').slice(0, 2);

    return initials.join('').toLocaleUpperCase();
}

export default function ContributorsIndex({
    contributors,
    filters,
    contributorTypes,
}: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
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
        ],
        [contributorTypes],
    );
    const columns = useMemo<DataTableColumn<Contributor>[]>(
        () => [
            {
                id: 'contributor',
                header: t('contributors.message_dea85ad0c9'),
                cell: (contributor) => (
                    <div
                        data-admin-contributor-row
                        className="flex items-center gap-3"
                    >
                        <span data-admin-contributor-avatar aria-hidden="true">
                            {contributorInitials(contributor.name)}
                        </span>
                        <div className="min-w-0 space-y-1">
                            <div className="font-medium">
                                {contributor.name}
                            </div>
                            <div
                                data-admin-contributor-name-en
                                className="text-muted-foreground"
                            >
                                {contributor.name_en ?? contributor.slug}
                            </div>
                            {contributor.designation && (
                                <div className="text-xs text-muted-foreground">
                                    {contributor.designation}
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                id: 'type',
                header: t('contributors.message_d60fbfee0f'),
                cell: (contributor) => (
                    <span
                        data-admin-contributor-type={
                            contributor.contributor_type
                        }
                    >
                        {contributor.type_label}
                    </span>
                ),
            },
            {
                id: 'status',
                header: t('contributors.message_ff47a18568'),
                cell: (contributor) => (
                    <span
                        data-admin-contributor-status={
                            contributor.is_active ? 'active' : 'inactive'
                        }
                    >
                        {contributor.is_active
                            ? t('contributors.message_e6396cce8d')
                            : t('contributors.message_9c9bd1b02b')}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title={t('contributors.message_319e30161e')} />
            <div className="space-y-6" data-admin-contributors-index>
                <PageHeader
                    title={t('contributors.message_319e30161e')}
                    description={t('contributors.message_a7bd4a17d1')}
                    actions={
                        hasPermission('contributors.create') ? (
                            <Button asChild>
                                <Link href={create()}>
                                    {t('contributors.message_7cccf163b9')}
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                <div data-admin-contributors-filter>
                    <FilterBar
                        url={index.url()}
                        filters={definitions}
                        initialValues={filters}
                    />
                </div>

                <div data-admin-contributors-table>
                    <DataTable
                        paginator={contributors}
                        columns={columns}
                        rowKey={(contributor) => contributor.id}
                        rowActions={(contributor) => (
                            <div className="flex justify-end gap-2">
                                {hasPermission('contributors.edit') && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link
                                            href={ContributorController.edit({
                                                contributor: contributor.id,
                                            })}
                                        >
                                            {t(
                                                'contributors.message_7e03d38e99',
                                            )}
                                        </Link>
                                    </Button>
                                )}
                                {hasPermission('contributors.delete') &&
                                contributor.can_delete ? (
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
                                        title={t(
                                            'contributors.message_807efb5a07',
                                        )}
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
                                ) : hasPermission('contributors.delete') ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        data-admin-contributor-delete-blocked
                                        title={t(
                                            'contributors.message_9ba64a8d40',
                                        )}
                                    >
                                        {t('contributors.message_bf14c1327f')}
                                    </Button>
                                ) : null}
                            </div>
                        )}
                    />
                </div>
            </div>
        </>
    );
}
