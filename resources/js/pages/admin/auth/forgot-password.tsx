import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import {
    AuthErrorAlert,
    AuthFieldError,
} from '@/components/admin/auth-feedback';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { email } from '@/routes/password';
import { login } from '@/routes';
import { useT } from '@/i18n';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useT();
    return (
        <>
            <Head title={t('auth.forgotPasswordTitle')} />
            {status && (
                <p
                    role="status"
                    aria-live="polite"
                    className="rounded-lg border border-green-600/30 bg-green-600/5 p-3 text-sm leading-relaxed text-green-800 dark:text-green-300"
                >
                    {status}
                </p>
            )}
            <Form {...email.form()} className="space-y-6">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label
                                htmlFor="email"
                                className="text-sm font-medium"
                            >
                                {t('auth.emailAddress')}
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                autoFocus
                                placeholder={t('auth.emailPlaceholder')}
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email ? 'email-error' : undefined
                                }
                                className="h-11 rounded-lg placeholder:text-muted-foreground/70"
                            />
                            <AuthFieldError
                                id="email-error"
                                message={errors.email}
                            />
                        </div>
                        <AuthErrorAlert message={errors.error} />
                        <Button
                            className="h-11 w-full rounded-lg"
                            disabled={processing}
                            aria-busy={processing}
                        >
                            {processing && (
                                <LoaderCircle className="size-4 animate-spin" />
                            )}
                            {t('auth.sendRecoveryLink')}
                        </Button>
                    </>
                )}
            </Form>
            <p className="text-center text-sm text-muted-foreground">
                <TextLink href={login()} className="text-sm leading-relaxed">
                    {t('auth.backToLogin')}
                </TextLink>
            </p>
        </>
    );
}

ForgotPassword.layout = {
    title: 'auth.forgotPasswordTitle',
    description: 'auth.forgotPasswordDescription',
};
