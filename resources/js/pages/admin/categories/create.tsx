import { Head, Link } from '@inertiajs/react';
import { CategoryForm } from '@/components/admin/category-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/categories';

type Props = {
    parentOptions: { id: number; label: string }[];
    imageOptions: { value: string; label: string }[];
};

export default function CreateCategory(props: Props) {
    return (
        <>
            <Head title="নতুন বিভাগ" />
            <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                    title="নতুন বিভাগ"
                    breadcrumbs={[
                        { title: 'বিভাগ', href: index().url },
                        { title: 'নতুন বিভাগ' },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>ফিরে যান</Link>
                        </Button>
                    }
                />
                <CategoryForm {...props} />
            </div>
        </>
    );
}
