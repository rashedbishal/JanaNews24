import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { update as updatePassword } from '@/routes/admin/settings/password';
import { useT } from '@/i18n';
import {
    PasswordRulesChecklist,
    type PasswordRules,
} from '@/components/admin/password-rules';
import { useState } from 'react';
import { PersonalSettingsNav } from '@/components/admin/personal-settings-nav';

type Props = {
    passwordRules: PasswordRules;
};

export default function Password({ passwordRules }: Props) {
    const { t } = useT();
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [password, setPassword] = useState('');

    return (
        <>
            <Head title={t('settings.message_240d7ddbae')} />
            <section className="space-y-6" data-admin-personal-settings>
                <Heading
                    as="h1"
                    variant="small"
                    title={t('settings.message_240d7ddbae')}
                    description={t('settings.message_0794e6abbd')}
                />
                <div data-admin-personal-settings-layout>
                    <PersonalSettingsNav active="password" />
                    <Form
                        {...updatePassword.form()}
                        options={{ preserveScroll: true }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        setDefaultsOnSuccess
                        onError={(errors) => {
                            if (errors.password) {
                                passwordInput.current?.focus();
                            }
                            if (errors.current_password) {
                                currentPasswordInput.current?.focus();
                            }
                        }}
                        data-admin-settings-card
                    >
                        {({ errors, processing }) => (
                            <>
                                <TrackFormChanges />
                                <div data-admin-password-fields>
                                    <div className="grid gap-2">
                                        <Label htmlFor="current_password">
                                            {t('settings.message_a5873a70bc')}
                                        </Label>
                                        <PasswordInput
                                            id="current_password"
                                            ref={currentPasswordInput}
                                            name="current_password"
                                            autoComplete="current-password"
                                        />
                                        <InputError
                                            message={errors.current_password}
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password">
                                            {t('settings.message_6da0312d8a')}
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            ref={passwordInput}
                                            name="password"
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(event) =>
                                                setPassword(event.target.value)
                                            }
                                        />
                                        <PasswordRulesChecklist
                                            password={password}
                                            rules={passwordRules}
                                        />
                                        <InputError message={errors.password} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password_confirmation">
                                            {t('settings.message_edc4a4e0a5')}
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            name="password_confirmation"
                                            autoComplete="new-password"
                                        />
                                        <InputError
                                            message={
                                                errors.password_confirmation
                                            }
                                        />
                                    </div>
                                </div>
                                <div data-admin-settings-actions>
                                    <Button disabled={processing}>
                                        {t('settings.message_3874778c37')}
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </div>
            </section>
        </>
    );
}
