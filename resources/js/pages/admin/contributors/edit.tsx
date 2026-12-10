import { Head, Link } from '@inertiajs/react';
import { ContributorForm } from '@/components/admin/contributor-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/contributors';

type Contributor = {
    id: number;
    name: string;
    name_en: string | null;
    slug: string;
    designation: string | null;
    bio: string | null;
    profile_media_id: number | null;
    profile_image_name: string | null;
    contributor_type: string;
    user_id: number | null;
    is_active: boolean;
};

type Props = {
    contributor: Contributor;
    contributorTypes: { value: string; label: string }[];
    userOptions: { id: number; label: string }[];
    profileImageName: string | null;
};

export default function EditContributor({ contributor, ...options }: Props) {
    return (
        <>
            <Head title={`অবদানকারী · ${contributor.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                    title="অবদানকারী সম্পাদনা"
                    breadcrumbs={[
                        { title: 'অবদানকারী', href: index().url },
                        { title: contributor.name },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>ফিরে যান</Link>
                        </Button>
                    }
                />
                <ContributorForm contributor={contributor} {...options} />
            </div>
        </>
    );
}
