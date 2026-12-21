import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';
import { useT } from '@/i18n';
import { AuthErrorAlert } from '@/components/admin/auth-feedback';

export default function VerifyEmail({ status }: { status?: string }) {
    const { t } = useT();
    return (
        <>
            <Head title={t('auth.verifyEmailTitle')} />
            {status === 'verification-link-sent' && (
                <p
                    role="status"
                    aria-live="polite"
                    className="rounded-lg border border-green-600/30 bg-green-600/5 p-3 text-sm leading-relaxed text-green-800 dark:text-green-300"
                >
                    {t('auth.verificationEmailSent')}
                </p>
            )}
            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing, errors }) => (
                    <>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            {t('auth.verifyEmailHelp')}
                        </p>
                        <AuthErrorAlert message={errors.error} />
                        <Button
                            disabled={processing}
                            variant="default"
                            className="h-11 w-full rounded-lg"
                            aria-busy={processing}
                        >
                            {processing && <Spinner />}
                            {t('auth.resendVerification')}
                        </Button>
                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            {t('auth.logout')}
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
