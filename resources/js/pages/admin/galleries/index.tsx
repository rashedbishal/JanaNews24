import { Head, Link } from '@inertiajs/react';
import { EmptyState } from '@/components/admin/empty-state';
import { FilterBar } from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { Card, CardContent } from '@/components/ui/card';
import {
    create,
    edit,
    index as galleriesIndex,
} from '@/routes/admin/galleries';
import type { Paginated } from '@/types';
import { useT, type TranslationKey } from '@/i18n';

type Gallery = {
    id: number;
    title: string;
    slug: string;
    status: 'draft' | 'published' | 'archived';
    items_count: number;
    cover_url: string | null;
    updated_at: string | null;
};

type Props = {
    galleries: Paginated<Gallery>;
    filters: { search: string };
};

export default function GalleryIndex({ galleries, filters }: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const isFiltered = filters.search !== '';
    const galleryStatusKeys: Record<Gallery['status'], TranslationKey> = {
        draft: 'status.gallery.draft',
        published: 'status.gallery.published',
        archived: 'status.gallery.archived',
    };
    return (
        <>
            <Head title={t('galleries.message_3ac23aff2d')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('galleries.message_3ac23aff2d')}
                    description={t('galleries.message_56cf4a6fb4')}
                    breadcrumbs={[
                        { title: t('galleries.message_ab73fccaad') },
                        { title: t('galleries.message_3ac23aff2d') },
                    ]}
                    actions={
                        hasPermission('galleries.create') ? (
                            <Button asChild>
                                <Link href={create()}>
                                    {t('galleries.message_bc08bab33c')}
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />
                <FilterBar
                    url={galleriesIndex().url}
                    initialValues={filters}
                    filters={[
                        {
                            key: 'search',
                            label: t('galleries.search'),
                            type: 'search',
                            placeholder: t('galleries.searchPlaceholder'),
                        },
                    ]}
                />
                {galleries.data.length === 0 ? (
                    <EmptyState
                        title={t(
                            isFiltered
                                ? 'galleries.noResults'
                                : 'galleries.message_f48783ecd6',
                        )}
                        description={
                            isFiltered
                                ? undefined
                                : t('galleries.message_191853673e')
                        }
                    />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {galleries.data.map((gallery) => (
                            <Card key={gallery.id} className="overflow-hidden">
                                {gallery.cover_url ? (
                                    <img
                                        src={gallery.cover_url}
                                        alt=""
                                        className="aspect-video w-full object-cover"
                                    />
                                ) : (
                                    <div className="grid aspect-video place-items-center bg-muted text-sm text-foreground/75">
                                        {t('galleries.message_9ce8c813d7')}
                                    </div>
                                )}
                                <CardContent className="space-y-3 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h2 className="font-semibold">
                                                {gallery.title}
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                {t(
                                                    'galleries.message_028226535f',
                                                    {
                                                        count: gallery.items_count,
                                                    },
                                                )}{' '}
                                                {t(
                                                    galleryStatusKeys[
                                                        gallery.status
                                                    ],
                                                )}
                                            </p>
                                        </div>
                                        {hasPermission('galleries.edit') && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={edit({
                                                        gallery: gallery.id,
                                                    })}
                                                >
                                                    {t(
                                                        'galleries.message_ac5940b5dd',
                                                    )}
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
                <Pagination {...galleries} />
            </div>
        </>
    );
}
