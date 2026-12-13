import { Head, Link } from '@inertiajs/react';
import { ContributorForm } from '@/components/admin/contributor-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/contributors';
import { useT } from '@/i18n';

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
    const { t } = useT();
    return (
        <>
            <Head
                title={t('contributors.message_d484eaa41c', {
                    p0: contributor.name,
                })}
            />
            <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                    title={t('contributors.message_bb3081e140')}
                    breadcrumbs={[
                        {
                            title: t('contributors.message_dea85ad0c9'),
                            href: index().url,
                        },
                        { title: contributor.name },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                {t('contributors.message_d17981bcfe')}
                            </Link>
                        </Button>
                    }
                />
                <ContributorForm contributor={contributor} {...options} />
            </div>
        </>
    );
}
