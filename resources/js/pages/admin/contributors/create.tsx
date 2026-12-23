import { Head, Link } from '@inertiajs/react';
import { ContributorForm } from '@/components/admin/contributor-form';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/admin/contributors';
import { useT } from '@/i18n';

type Props = {
    contributorTypes: { value: string; label: string }[];
    profileImageName: string | null;
};

export default function CreateContributor(props: Props) {
    const { t } = useT();
    return (
        <>
            <Head title={t('contributors.message_7cccf163b9')} />
            <div
                data-admin-contributor-page
                className="mx-auto max-w-6xl space-y-6"
            >
                <PageHeader
                    title={t('contributors.message_7cccf163b9')}
                    breadcrumbs={[
                        {
                            title: t('contributors.message_dea85ad0c9'),
                            href: index().url,
                        },
                        { title: t('contributors.message_7cccf163b9') },
                    ]}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                {t('contributors.message_d17981bcfe')}
                            </Link>
                        </Button>
                    }
                />
                <ContributorForm {...props} />
            </div>
        </>
    );
}
