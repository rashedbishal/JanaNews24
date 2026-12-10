import { Head, Link } from '@inertiajs/react';
import { CategoryForm } from '@/components/admin/category-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/categories';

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
    category: Category;
    parentOptions: { id: number; label: string }[];
    imageOptions: { value: string; label: string }[];
};

export default function EditCategory({ category, ...options }: Props) {
    return (
        <>
            <Head title={`বিভাগ · ${category.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                    title="বিভাগ সম্পাদনা"
                    breadcrumbs={[
                        { title: 'বিভাগ', href: index().url },
                        { title: category.name },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>ফিরে যান</Link>
                        </Button>
                    }
                />
                <CategoryForm category={category} {...options} />
            </div>
        </>
    );
}
