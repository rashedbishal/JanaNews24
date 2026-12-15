import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    confirm as confirmTwoFactor,
    disable,
    enable,
    regenerateRecoveryCodes,
} from '@/routes/two-factor';
import { update as updatePassword } from '@/routes/admin/settings/password';
import { useT } from '@/i18n';

type Props = {
    passwordRules: string;
    canManageTwoFactor: boolean;
    twoFactorEnabled?: boolean;
    requiresConfirmation?: boolean;
    twoFactorQrCode?: string | null;
    twoFactorSecretKey?: string | null;
    recoveryCodes?: string[];
    status?: string;
    staffLoginMode: 'off' | 'optional' | 'required';
};

export default function Security(props: Props) {
    const { t } = useT();
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title={t('settings.message_889e2c59b4')} />
            <div className="space-y-10">
                {props.staffLoginMode === 'off' && (
                    <p className="rounded-md border p-3 text-sm text-muted-foreground">
                        {t('settings.security.staffDisabledNote')}
                    </p>
                )}
                {props.staffLoginMode === 'required' && (
                    <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
                        {t('settings.security.requiredWarning')}
                    </p>
                )}
                <p className="text-sm text-muted-foreground">
                    {t('settings.security.recoveryReminder')}
                </p>
                <section className="space-y-6">
                    <Heading
                        as="h1"
                        variant="small"
                        title={t('settings.message_240d7ddbae')}
                        description={t('settings.message_0794e6abbd')}
                    />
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
                            if (errors.password) passwordInput.current?.focus();
                            if (errors.current_password)
                                currentPasswordInput.current?.focus();
                        }}
                        className="space-y-6"
                    >
                        {({ errors, processing }) => (
                            <>
                                <TrackFormChanges />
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
                                        passwordrules={props.passwordRules}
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
                                        passwordrules={props.passwordRules}
                                    />
                                    <InputError
                                        message={errors.password_confirmation}
                                    />
                                </div>
                                <Button disabled={processing}>
                                    {t('settings.message_3874778c37')}
                                </Button>
                            </>
                        )}
                    </Form>
                </section>

                {props.canManageTwoFactor && (
                    <section className="space-y-6 border-t pt-8">
                        <Heading
                            variant="small"
                            title={t('settings.message_50bc1b8529')}
                            description={t('settings.message_de4bb590b0')}
                        />
                        {props.twoFactorEnabled ? (
                            <div className="space-y-4">
                                <p className="text-sm text-green-700 dark:text-green-400">
                                    {t('settings.message_cd26b8889c')}
                                </p>
                                <ul className="grid gap-2 rounded-md border p-4 font-mono text-sm sm:grid-cols-2">
                                    {(props.recoveryCodes ?? []).map((code) => (
                                        <li key={code}>{code}</li>
                                    ))}
                                </ul>
                                <div className="flex flex-wrap gap-3">
                                    <Form {...regenerateRecoveryCodes.form()}>
                                        <Button variant="outline">
                                            {t('settings.message_a135e3e0cb')}
                                        </Button>
                                    </Form>
                                    <Form {...disable.form()}>
                                        <Button variant="destructive">
                                            {t('settings.message_7e53df5bd9')}
                                        </Button>
                                    </Form>
                                </div>
                            </div>
                        ) : props.twoFactorQrCode &&
                          props.twoFactorSecretKey ? (
                            <div className="space-y-4">
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.message_ea933f209e')}
                                </p>
                                <img
                                    src={`data:image/svg+xml;base64,${props.twoFactorQrCode}`}
                                    alt={t('settings.message_963580e393')}
                                    className="size-48 rounded border bg-white p-2"
                                />
                                <code className="block rounded bg-muted p-3 text-sm break-all">
                                    {props.twoFactorSecretKey}
                                </code>
                                {props.requiresConfirmation && (
                                    <Form
                                        {...confirmTwoFactor.form()}
                                        className="grid max-w-sm gap-3"
                                    >
                                        {({ errors, processing }) => (
                                            <>
                                                <Label htmlFor="code">
                                                    {t(
                                                        'settings.message_ba7a0e9600',
                                                    )}
                                                </Label>
                                                <Input
                                                    id="code"
                                                    name="code"
                                                    inputMode="numeric"
                                                    autoComplete="one-time-code"
                                                />
                                                <InputError
                                                    message={errors.code}
                                                />
                                                <Button disabled={processing}>
                                                    {t(
                                                        'settings.message_02dca79da2',
                                                    )}
                                                </Button>
                                            </>
                                        )}
                                    </Form>
                                )}
                            </div>
                        ) : (
                            <Form {...enable.form()}>
                                <Button>
                                    {t('settings.message_2828a53876')}
                                </Button>
                            </Form>
                        )}
                    </section>
                )}
            </div>
        </>
    );
}
