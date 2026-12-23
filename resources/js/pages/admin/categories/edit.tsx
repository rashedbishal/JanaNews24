import { Head, Link } from '@inertiajs/react';
import { CategoryForm } from '@/components/admin/category-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/categories';
import { useT } from '@/i18n';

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
    const { t } = useT();
    return (
        <>
            <Head
                title={t('categories.message_be1d09a14d', {
                    p0: category.name,
                })}
            />
            <div
                data-admin-category-page
                className="mx-auto max-w-3xl space-y-6"
            >
                <PageHeader
                    title={t('categories.message_f50c17379d')}
                    breadcrumbs={[
                        {
                            title: t('categories.message_1b86f54ad0'),
                            href: index().url,
                        },
                        { title: category.name },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                {t('categories.message_61a8d7c16d')}
                            </Link>
                        </Button>
                    }
                />
                <CategoryForm category={category} {...options} />
            </div>
        </>
    );
}
