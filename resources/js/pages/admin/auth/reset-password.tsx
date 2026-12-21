import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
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
            <Head title={t('auth.message_b5689b3c2f')} />
            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">
                                {t('auth.message_86940c8927')}
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                readOnly
                            />
                            <InputError message={errors.email} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                {t('auth.message_b5689b3c2f')}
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
                                placeholder={t('auth.message_b5689b3c2f')}
                            />
                            <PasswordRulesChecklist
                                password={password}
                                rules={passwordRules}
                            />
                            <InputError message={errors.password} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                {t('auth.message_d2feec02dd')}
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder={t('auth.message_a532c1fcf1')}
                            />
                            <InputError
                                message={errors.password_confirmation}
                            />
                        </div>
                        <Button className="w-full" disabled={processing}>
                            {processing && <Spinner />}
                            {t('auth.message_5a313f5c45')}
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
