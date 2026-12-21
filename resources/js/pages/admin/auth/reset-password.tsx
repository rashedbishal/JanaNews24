import { Form, Head } from '@inertiajs/react';
import {
    AuthErrorAlert,
    AuthFieldError,
} from '@/components/admin/auth-feedback';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { update } from '@/routes/password';
import { useT } from '@/i18n';
import {
    PasswordRulesChecklist,
    type PasswordRules,
} from '@/components/admin/password-rules';
import { useState } from 'react';

type Props = {
    token: string;
    email: string;
    passwordRules: PasswordRules;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const { t } = useT();
    const [password, setPassword] = useState('');
    return (
        <>
            <Head title={t('auth.resetPasswordTitle')} />
            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-5">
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
                                value={email}
                                readOnly
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? 'reset-email-error'
                                        : undefined
                                }
                                className="h-11 rounded-lg"
                            />
                            <AuthFieldError
                                id="reset-email-error"
                                message={errors.email}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label
                                htmlFor="password"
                                className="text-sm font-medium"
                            >
                                {t('auth.newPassword')}
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                autoFocus
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                placeholder={t('auth.newPassword')}
                                className="h-11 rounded-lg placeholder:text-muted-foreground/70"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? 'reset-password-error'
                                        : undefined
                                }
                            />
                            <PasswordRulesChecklist
                                password={password}
                                rules={passwordRules}
                            />
                            <AuthFieldError
                                id="reset-password-error"
                                message={errors.password}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label
                                htmlFor="password_confirmation"
                                className="text-sm font-medium"
                            >
                                {t('auth.confirmPassword')}
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder={t('auth.confirmPassword')}
                                className="h-11 rounded-lg placeholder:text-muted-foreground/70"
                                aria-invalid={Boolean(
                                    errors.password_confirmation,
                                )}
                                aria-describedby={
                                    errors.password_confirmation
                                        ? 'password-confirmation-error'
                                        : undefined
                                }
                            />
                            <AuthFieldError
                                id="password-confirmation-error"
                                message={errors.password_confirmation}
                            />
                        </div>
                        <AuthErrorAlert message={errors.token} />
                        <Button
                            className="h-11 w-full rounded-lg"
                            disabled={processing}
                            aria-busy={processing}
                        >
                            {processing && <Spinner />}
                            {t('auth.changePassword')}
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'auth.resetPasswordTitle',
    description: 'auth.resetPasswordDescription',
};
