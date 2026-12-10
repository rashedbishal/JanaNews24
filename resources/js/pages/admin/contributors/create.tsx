import { Head, Link } from '@inertiajs/react';
import { ContributorForm } from '@/components/admin/contributor-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/contributors';

type Props = {
    contributorTypes: { value: string; label: string }[];
    userOptions: { id: number; label: string }[];
    profileImageName: string | null;
};

export default function CreateContributor(props: Props) {
    return (
        <>
            <Head title="নতুন অবদানকারী" />
            <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                    title="নতুন অবদানকারী"
                    breadcrumbs={[
                        { title: 'অবদানকারী', href: index().url },
                        { title: 'নতুন অবদানকারী' },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>ফিরে যান</Link>
                        </Button>
                    }
                />
                <ContributorForm {...props} />
            </div>
        </>
    );
}
