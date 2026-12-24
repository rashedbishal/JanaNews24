import { useRef, useState } from 'react';
import { Form, Head, Link } from '@inertiajs/react';
import { KeyRound, Sun, UserRound } from 'lucide-react';
import { useT } from '@/i18n';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import {
    CountedInput,
    CharCounter,
    useCharCount,
} from '@/components/admin/char-counter';
import {
    PasswordRulesChecklist,
    type PasswordRules,
} from '@/components/admin/password-rules';
import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import InputError from '@/components/input-error';
import Heading from '@/components/heading';
import PasswordInput from '@/components/password-input';
import AppearanceTabs from '@/components/appearance-tabs';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { textareaClass } from '@/lib/control-styles';
import { send } from '@/routes/verification';
import { update as updatePassword } from '@/routes/admin/settings/password';
import { useInitials } from '@/hooks/use-initials';

type Props = {
    profile: {
        name: string;
        email: string | null;
        phone: string | null;
        designation: string | null;
        bio: string | null;
        email_verified_at: string | null;
    };
    mustVerifyEmail: boolean;
    passwordRules: PasswordRules;
    status?: string;
};

export default function PersonalSettings({
    profile,
    mustVerifyEmail,
    passwordRules,
    status,
}: Props) {
    const { t } = useT();
    const getInitials = useInitials();
    const bioCounter = useCharCount(undefined, profile.bio);
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [password, setPassword] = useState('');

    return (
        <>
            <Head title={t('settings.personal.navigation')} />
            <div className="space-y-6" data-admin-personal-settings>
                <div data-admin-personal-settings-body>
                    <Heading
                        as="h1"
                        variant="small"
                        title={t('settings.personal.navigation')}
                        description={t('settings.personal.description')}
                    />
                    <div data-admin-personal-settings-content>
                        <section
                            data-admin-settings-card
                            aria-labelledby="personal-profile-title"
                        >
                            <header data-admin-personal-section-header>
                                <span
                                    data-admin-personal-section-icon
                                    aria-hidden="true"
                                >
                                    <UserRound />
                                </span>
                                <h2
                                    id="personal-profile-title"
                                    className="text-base font-semibold"
                                >
                                    {t('settings.personal.profile')}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.message_043889e95c')}
                                </p>
                            </header>
                            <Form
                                {...ProfileController.update.form()}
                                options={{ preserveScroll: true }}
                                setDefaultsOnSuccess
                                data-admin-settings-form
                            >
                                {({ processing, errors }) => (
                                    <>
                                        <TrackFormChanges />
                                        <div
                                            data-admin-profile-avatar
                                            aria-hidden="true"
                                        >
                                            {getInitials(profile.name)}
                                        </div>
                                        <div data-admin-profile-fields>
                                            <div className="grid gap-2">
                                                <Label htmlFor="name">
                                                    {t(
                                                        'settings.message_5da65472dc',
                                                    )}
                                                </Label>
                                                <CountedInput
                                                    id="name"
                                                    name="name"
                                                    maxLength={150}
                                                    defaultValue={profile.name}
                                                    autoComplete="name"
                                                    required
                                                />
                                                <InputError
                                                    message={errors.name}
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="email">
                                                    {t(
                                                        'settings.message_7ebc664245',
                                                    )}
                                                </Label>
                                                <CountedInput
                                                    id="email"
                                                    name="email"
                                                    maxLength={191}
                                                    type="email"
                                                    defaultValue={
                                                        profile.email ?? ''
                                                    }
                                                    autoComplete="email"
                                                />
                                                <InputError
                                                    message={errors.email}
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="phone">
                                                    {t(
                                                        'settings.message_a17db48d67',
                                                    )}
                                                </Label>
                                                <CountedInput
                                                    id="phone"
                                                    name="phone"
                                                    maxLength={20}
                                                    type="tel"
                                                    defaultValue={
                                                        profile.phone ?? ''
                                                    }
                                                    autoComplete="tel"
                                                />
                                                <InputError
                                                    message={errors.phone}
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="designation">
                                                    {t(
                                                        'settings.message_207b2ff771',
                                                    )}
                                                </Label>
                                                <CountedInput
                                                    id="designation"
                                                    name="designation"
                                                    maxLength={150}
                                                    defaultValue={
                                                        profile.designation ??
                                                        ''
                                                    }
                                                />
                                                <InputError
                                                    message={errors.designation}
                                                />
                                            </div>
                                        </div>
                                        {mustVerifyEmail &&
                                            profile.email_verified_at ===
                                                null && (
                                                <p
                                                    data-admin-profile-verify
                                                    className="text-sm text-muted-foreground"
                                                >
                                                    {t(
                                                        'settings.message_f5692e567c',
                                                    )}{' '}
                                                    <Link
                                                        href={send()}
                                                        method="post"
                                                        as="button"
                                                        className="underline"
                                                    >
                                                        {t(
                                                            'settings.message_120cfb2369',
                                                        )}
                                                    </Link>
                                                    {status ===
                                                        'verification-link-sent' && (
                                                        <span className="mt-2 block text-green-600">
                                                            {t(
                                                                'settings.message_5aeebc45ef',
                                                            )}
                                                        </span>
                                                    )}
                                                </p>
                                            )}
                                        <div
                                            data-admin-profile-bio
                                            className="grid gap-2"
                                        >
                                            <Label htmlFor="bio">
                                                {t(
                                                    'settings.message_6c6ab0ac17',
                                                )}
                                            </Label>
                                            <textarea
                                                id="bio"
                                                name="bio"
                                                defaultValue={profile.bio ?? ''}
                                                rows={5}
                                                maxLength={500}
                                                onInput={bioCounter.onInput}
                                                className={textareaClass}
                                            />
                                            <CharCounter
                                                count={bioCounter.count}
                                                max={500}
                                            />
                                            <InputError message={errors.bio} />
                                        </div>
                                        <div data-admin-settings-actions>
                                            <Button disabled={processing}>
                                                {processing
                                                    ? t(
                                                          'settings.message_5b795f76d2',
                                                      )
                                                    : t(
                                                          'settings.message_0b7db6a6a2',
                                                      )}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </section>
                        <section
                            data-admin-settings-card
                            aria-labelledby="personal-password-title"
                        >
                            <header data-admin-personal-section-header>
                                <span
                                    data-admin-personal-section-icon
                                    aria-hidden="true"
                                >
                                    <KeyRound />
                                </span>
                                <h2
                                    id="personal-password-title"
                                    className="text-base font-semibold"
                                >
                                    {t('settings.personal.password')}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.message_0794e6abbd')}
                                </p>
                            </header>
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
                                data-admin-settings-form
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <TrackFormChanges />
                                        <div data-admin-password-fields>
                                            <div className="grid gap-2">
                                                <Label htmlFor="current_password">
                                                    {t(
                                                        'settings.message_a5873a70bc',
                                                    )}
                                                </Label>
                                                <PasswordInput
                                                    id="current_password"
                                                    ref={currentPasswordInput}
                                                    name="current_password"
                                                    autoComplete="current-password"
                                                />
                                                <InputError
                                                    message={
                                                        errors.current_password
                                                    }
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="password">
                                                    {t(
                                                        'settings.message_6da0312d8a',
                                                    )}
                                                </Label>
                                                <PasswordInput
                                                    id="password"
                                                    ref={passwordInput}
                                                    name="password"
                                                    autoComplete="new-password"
                                                    value={password}
                                                    onChange={(event) =>
                                                        setPassword(
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                                <PasswordRulesChecklist
                                                    password={password}
                                                    rules={passwordRules}
                                                />
                                                <InputError
                                                    message={errors.password}
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label htmlFor="password_confirmation">
                                                    {t(
                                                        'settings.message_edc4a4e0a5',
                                                    )}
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
                                                {t(
                                                    'settings.message_3874778c37',
                                                )}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </section>
                        <section
                            data-admin-settings-card
                            aria-labelledby="personal-appearance-title"
                        >
                            <header data-admin-personal-section-header>
                                <span
                                    data-admin-personal-section-icon
                                    aria-hidden="true"
                                >
                                    <Sun />
                                </span>
                                <h2
                                    id="personal-appearance-title"
                                    className="text-base font-semibold"
                                >
                                    {t('settings.personal.appearance')}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.message_cf90d06911')}
                                </p>
                            </header>
                            <AppearanceTabs />
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}
