import { Head, Link, router } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import CategoryController from '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/CategoryController';
import { create, destroy, reorder } from '@/routes/admin/categories';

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
    return (
        <SortableList
            items={categories}
            postUrl={reorder.url()}
            renderItem={(category) => (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 font-medium">
                                <span>{category.name}</span>
                                <span className="rounded bg-muted px-2 py-0.5 text-xs">
                                    {category.kind_label}
                                </span>
                                {!category.is_active && (
                                    <span className="rounded bg-destructive/10 px-2 py-0.5 text-xs text-destructive">
                                        নিষ্ক্রিয়
                                    </span>
                                )}
                            </div>
                            <p className="text-xs break-all text-muted-foreground">
                                {category.slug}
                                {category.route_key &&
                                    ` · ${category.route_key}`}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link
                                    href={CategoryController.edit({
                                        category: category.id,
                                    })}
                                >
                                    সম্পাদনা
                                </Link>
                            </Button>
                            {category.can_delete ? (
                                <ConfirmDialog
                                    trigger={
                                        <Button variant="destructive" size="sm">
                                            মুছুন
                                        </Button>
                                    }
                                    title="বিভাগ মুছে ফেলবেন?"
                                    description="এই কাজটি ফিরিয়ে নেওয়া যাবে না।"
                                    confirmLabel="বিভাগ মুছুন"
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
                                    title="সন্তান বা সংবাদ থাকলে বিভাগ মুছবেন না; নিষ্ক্রিয় করুন।"
                                >
                                    ব্যবহৃত
                                </Button>
                            )}
                        </div>
                    </div>
                    {category.children.length > 0 && (
                        <div className="border-l pl-4">
                            <CategoryGroup categories={category.children} />
                        </div>
                    )}
                </div>
            )}
        />
    );
}

export default function CategoriesIndex({
    categories,
}: {
    categories: Category[];
}) {
    const tree = makeTree(categories);

    return (
        <>
            <Head title="বিভাগ ব্যবস্থাপনা" />
            <div className="space-y-6">
                <PageHeader
                    title="বিভাগ ব্যবস্থাপনা"
                    description="বিভাগগুলো সাজান, সম্পাদনা করুন অথবা নিষ্ক্রিয় করুন।"
                    actions={
                        <Button asChild>
                            <Link href={create()}>নতুন বিভাগ</Link>
                        </Button>
                    }
                />
                {tree.length > 0 ? (
                    <CategoryGroup categories={tree} />
                ) : (
                    <EmptyState title="কোনো বিভাগ নেই" />
                )}
            </div>
        </>
    );
}
