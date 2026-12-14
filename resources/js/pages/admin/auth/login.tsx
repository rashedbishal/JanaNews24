import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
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
            <div className="flex justify-end">
                <AdminLocaleToggle />
            </div>
            <Form
                {...login.store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="login">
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
                            />
                            <InputError message={errors.login} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label htmlFor="password">
                                    {t('auth.password')}
                                </Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="ml-auto inline-block py-0.5 text-sm"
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
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center gap-3">
                            <Checkbox id="remember" name="remember" />
                            <Label htmlFor="remember">
                                {t('auth.rememberLogin')}
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            {t('auth.login')}
                        </Button>
                    </div>
                )}
            </Form>
            {status && (
                <p className="text-center text-sm font-medium text-green-600">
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
