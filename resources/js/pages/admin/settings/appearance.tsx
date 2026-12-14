import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { useT } from '@/i18n';

export default function Appearance() {
    const { t } = useT();
    return (
        <>
            <Head title={t('settings.message_a3cbc7ec1d')} />
            <div className="space-y-6">
                <Heading
                    as="h1"
                    variant="small"
                    title={t('settings.message_1ef83ffe99')}
                    description={t('settings.message_cf90d06911')}
                />
                <AppearanceTabs />
            </div>
        </>
    );
}
