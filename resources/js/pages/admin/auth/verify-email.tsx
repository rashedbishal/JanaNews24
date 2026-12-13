import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';
import { useT } from '@/i18n';

export default function VerifyEmail({ status }: { status?: string }) {
    const { t } = useT();
    return (
        <>
            <Head title={t('auth.message_cbc0ebe2d1')} />
            {status === 'verification-link-sent' && (
                <p className="text-center text-sm font-medium text-green-600">
                    {t('auth.message_f719b63555')}
                </p>
            )}
            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <p className="text-sm text-muted-foreground">
                            {t('auth.message_09737192f6')}
                        </p>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            {t('auth.message_0623113b62')}
                        </Button>
                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            {t('auth.message_ce4da5d99d')}
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'auth.verifyEmailTitle',
    description: 'auth.verifyEmailDescription',
};
