import { Head, Link } from '@inertiajs/react';
import { dashboard } from '@/routes/admin';
import { useT } from '@/i18n';

type Props = {
    message: string;
};

export default function Forbidden({ message }: Props) {
    const { t } = useT();

    return (
        <>
            <Head title={t('access.forbiddenTitle')} />
            <main className="mx-auto flex min-h-96 max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
                <h1 className="text-2xl font-semibold">
                    {t('access.forbiddenTitle')}
                </h1>
                <p className="text-muted-foreground">{message}</p>
                <Link
                    href={dashboard()}
                    className="text-primary underline underline-offset-4"
                >
                    {t('access.backToDashboard')}
                </Link>
            </main>
        </>
    );
}
