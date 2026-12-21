import { Form, Head } from '@inertiajs/react';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import {
    AuthErrorAlert,
    AuthFieldError,
} from '@/components/admin/auth-feedback';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n';
import login from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const { t } = useT();

    return (
        <>
            <Head title={t('auth.loginTitle')} />
            <Form
                {...login.store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-5">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="login"
                                className="text-sm font-medium"
                            >
                                {t('auth.emailOrPhone')}
                            </Label>
                            <Input
                                id="login"
                                type="text"
                                name="login"
                                required
                                autoFocus
                                autoComplete="username"
                                placeholder={t('auth.emailOrPhone')}
                                aria-invalid={Boolean(errors.login)}
                                aria-describedby={
                                    errors.login ? 'login-error' : undefined
                                }
                                className="h-11 rounded-lg placeholder:text-muted-foreground/70"
                            />
                            <AuthFieldError
                                id="login-error"
                                message={errors.login}
                            />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <Label
                                    htmlFor="password"
                                    className="text-sm font-medium"
                                >
                                    {t('auth.password')}
                                </Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="text-sm leading-relaxed"
                                    >
                                        {t('auth.forgotPassword')}
                                    </TextLink>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder={t('auth.password')}
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? 'password-error'
                                        : undefined
                                }
                                className="h-11 rounded-lg placeholder:text-muted-foreground/70"
                            />
                            <AuthFieldError
                                id="password-error"
                                message={errors.password}
                            />
                        </div>

                        <div className="flex min-h-11 items-center gap-3">
                            <Checkbox
                                id="remember"
                                name="remember"
                                className="size-5"
                            />
                            <Label
                                htmlFor="remember"
                                className="flex min-h-11 cursor-pointer items-center py-2 text-sm leading-relaxed"
                            >
                                {t('auth.rememberLogin')}
                            </Label>
                        </div>

                        <AuthErrorAlert message={errors.login} />
                        <Button
                            type="submit"
                            className="h-11 w-full rounded-lg"
                            disabled={processing}
                            aria-busy={processing}
                        >
                            {processing && <Spinner />}
                            {t('auth.login')}
                        </Button>
                    </div>
                )}
            </Form>
            {status && (
                <p
                    role="status"
                    aria-live="polite"
                    className="rounded-lg border border-green-600/30 bg-green-600/5 p-3 text-sm leading-relaxed text-green-800 dark:text-green-300"
                >
                    {status}
                </p>
            )}
        </>
    );
}

Login.layout = {
    title: 'auth.loginTitle',
    description: 'auth.loginDescription',
};
