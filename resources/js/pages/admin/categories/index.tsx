import { Head, Link, router } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import { LockKeyhole } from 'lucide-react';
import CategoryController from '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/CategoryController';
import { create, destroy, reorder } from '@/routes/admin/categories';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { useT } from '@/i18n';

type Category = {
    id: number;
    parent_id: number | null;
    name: string;
    name_en: string | null;
    slug: string;
    kind: 'editorial' | 'system_view';
    kind_label: string;
    route_key: string | null;
    display_order: number;
    show_in_menu: boolean;
    is_active: boolean;
    is_system?: boolean;
    can_delete: boolean;
};

type CategoryNode = Category & { children: CategoryNode[] };

function makeTree(
    categories: Category[],
    parentId: number | null = null,
): CategoryNode[] {
    return categories
        .filter((category) => category.parent_id === parentId)
        .map((category) => ({
            ...category,
            children: makeTree(categories, category.id),
        }));
}

function CategoryGroup({ categories }: { categories: CategoryNode[] }) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const renderCategory = (category: CategoryNode) => {
        const isSystem =
            category.is_system === true || category.kind === 'system_view';

        return (
            <div
                key={category.id}
                data-admin-category-node
                data-system-view={isSystem}
                className="space-y-3"
            >
                <div
                    data-admin-category-row
                    className="flex flex-wrap items-start justify-between gap-3"
                >
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-medium">
                            <span
                                data-admin-category-name
                                title={category.name}
                            >
                                {category.name}
                            </span>
                            {isSystem && (
                                <span
                                    data-admin-category-system-badge
                                    className="admin-neutral-pill"
                                    title={t('categories.systemReadOnlyHint')}
                                >
                                    <LockKeyhole className="size-3.5" />
                                    {t('categories.systemBadge')}
                                </span>
                            )}
                            {category.show_in_menu && (
                                <span data-admin-category-menu>
                                    {t('categories.message_3c56a4d01e')}
                                </span>
                            )}
                            <span
                                data-admin-category-kind
                                className="rounded bg-muted px-2 py-0.5 text-xs"
                            >
                                {category.kind_label}
                            </span>
                            {!category.is_active && (
                                <span data-admin-category-inactive>
                                    {t('categories.message_a631dde1f8')}
                                </span>
                            )}
                        </div>
                        {category.name_en && (
                            <p
                                data-admin-category-name-en
                                className="text-sm text-muted-foreground"
                            >
                                {category.name_en}
                            </p>
                        )}
                        <div data-admin-category-metadata>
                            <code data-admin-category-slug>
                                {category.slug}
                            </code>
                            {category.route_key && (
                                <code data-admin-category-route>
                                    {category.route_key}
                                </code>
                            )}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {hasPermission('categories.edit') && (
                            <Button variant="outline" size="sm" asChild>
                                <Link
                                    href={CategoryController.edit({
                                        category: category.id,
                                    })}
                                >
                                    {t('categories.message_8964270e4a')}
                                </Link>
                            </Button>
                        )}
                        {hasPermission('categories.delete') &&
                            !isSystem &&
                            (category.can_delete ? (
                                <ConfirmDialog
                                    trigger={
                                        <Button
                                            variant="destructive-outline"
                                            size="sm"
                                        >
                                            {t('categories.message_97eba56279')}
                                        </Button>
                                    }
                                    title={t('categories.message_da68738e5e')}
                                    description={t(
                                        'categories.message_bcb08e6c47',
                                    )}
                                    confirmLabel={t(
                                        'categories.message_e317b331c6',
                                    )}
                                    onConfirm={() =>
                                        router.delete(
                                            destroy.url({
                                                category: category.id,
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
                                    data-admin-category-delete-blocked
                                    title={t('categories.message_d60ec6994c')}
                                >
                                    {t('categories.message_06275aab87')}
                                </Button>
                            ))}
                    </div>
                </div>
                {category.children.length > 0 && (
                    <div data-admin-category-children className="border-l pl-4">
                        <CategoryGroup categories={category.children} />
                    </div>
                )}
            </div>
        );
    };

    return hasPermission('categories.reorder') ? (
        <SortableList
            items={categories}
            postUrl={reorder.url()}
            renderItem={renderCategory}
        />
    ) : (
        <div className="space-y-3">
            {categories.map((category) => renderCategory(category))}
        </div>
    );
}

export default function CategoriesIndex({
    categories,
}: {
    categories: Category[];
}) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const tree = makeTree(categories);

    return (
        <>
            <Head title={t('categories.message_49b2ccff5d')} />
            <div className="space-y-6" data-admin-categories-index>
                <PageHeader
                    title={t('categories.message_49b2ccff5d')}
                    description={t('categories.message_c103e9e214')}
                    actions={
                        hasPermission('categories.create') ? (
                            <Button asChild>
                                <Link href={create()}>
                                    {t('categories.message_abef3ce479')}
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />
                {tree.length > 0 ? (
                    <div data-admin-category-tree>
                        <CategoryGroup categories={tree} />
                    </div>
                ) : (
                    <div data-admin-category-empty>
                        <EmptyState
                            title={t('categories.message_b60df7b6c3')}
                        />
                    </div>
                )}
            </div>
        </>
    );
}
