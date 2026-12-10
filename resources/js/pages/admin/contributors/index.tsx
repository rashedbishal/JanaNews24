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
    const definitions = useMemo<FilterDefinition[]>(
        () => [
            {
                key: 'type',
                label: 'ধরন',
                type: 'select',
                options: contributorTypes,
            },
            {
                key: 'active',
                label: 'অবস্থা',
                type: 'select',
                options: [
                    { value: 'active', label: 'সক্রিয়' },
                    { value: 'inactive', label: 'নিষ্ক্রিয়' },
                ],
            },
            {
                key: 'linked',
                label: 'কর্মী সংযোগ',
                type: 'select',
                options: [
                    { value: 'linked', label: 'সংযুক্ত' },
                    { value: 'unlinked', label: 'সংযুক্ত নয়' },
                ],
            },
        ],
        [contributorTypes],
    );
    const columns = useMemo<DataTableColumn<Contributor>[]>(
        () => [
            {
                id: 'contributor',
                header: 'অবদানকারী',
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
                header: 'ধরন',
                cell: (contributor) => contributor.type_label,
            },
            {
                id: 'user',
                header: 'সংযুক্ত কর্মী',
                cell: (contributor) => contributor.user_name ?? 'সংযুক্ত নয়',
            },
            {
                id: 'status',
                header: 'অবস্থা',
                cell: (contributor) =>
                    contributor.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়',
            },
        ],
        [],
    );

    return (
        <>
            <Head title="অবদানকারী ব্যবস্থাপনা" />
            <div className="space-y-6">
                <PageHeader
                    title="অবদানকারী ব্যবস্থাপনা"
                    description="সংবাদে ব্যবহৃত পরিচয়, কর্মী সংযোগ ও সক্রিয় অবস্থা পরিচালনা করুন।"
                    actions={
                        <Button asChild>
                            <Link href={create()}>নতুন অবদানকারী</Link>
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
                                    সম্পাদনা
                                </Link>
                            </Button>
                            {contributor.can_delete ? (
                                <ConfirmDialog
                                    trigger={
                                        <Button variant="destructive" size="sm">
                                            মুছুন
                                        </Button>
                                    }
                                    title="অবদানকারী মুছে ফেলবেন?"
                                    description="প্রোফাইলটি তালিকা থেকে সরানো হবে, তবে রেকর্ড সংরক্ষিত থাকবে।"
                                    confirmLabel="মুছুন"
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
                                    title="প্রকাশিত সংবাদে ব্যবহৃত; মুছবেন না, নিষ্ক্রিয় করুন।"
                                >
                                    প্রকাশিত
                                </Button>
                            )}
                        </div>
                    )}
                />
            </div>
        </>
    );
}
