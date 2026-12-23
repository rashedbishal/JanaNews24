import { Head, Link } from '@inertiajs/react';
import { CategoryForm } from '@/components/admin/category-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/categories';
import { useT } from '@/i18n';

type Props = {
    parentOptions: { id: number; label: string }[];
    imageOptions: { value: string; label: string }[];
};

export default function CreateCategory(props: Props) {
    const { t } = useT();
    return (
        <>
            <Head title={t('categories.message_abef3ce479')} />
            <div
                data-admin-category-page
                className="mx-auto max-w-3xl space-y-6"
            >
                <PageHeader
                    title={t('categories.message_abef3ce479')}
                    breadcrumbs={[
                        {
                            title: t('categories.message_1b86f54ad0'),
                            href: index().url,
                        },
                        { title: t('categories.message_abef3ce479') },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                {t('categories.message_61a8d7c16d')}
                            </Link>
                        </Button>
                    }
                />
                <CategoryForm {...props} />
            </div>
        </>
    );
}
