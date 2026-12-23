import {
    CharCounter,
    CountedInput,
    useCharCount,
} from '@/components/admin/char-counter';
import { textareaClass } from '@/lib/control-styles';
import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { Form, Head, Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import InputError from '@/components/input-error';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { send } from '@/routes/verification';
import { useT } from '@/i18n';
import { useInitials } from '@/hooks/use-initials';
import { PersonalSettingsNav } from '@/components/admin/personal-settings-nav';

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
    status?: string;
};

export default function Profile({ profile, mustVerifyEmail, status }: Props) {
    const bioCounter = useCharCount(undefined, profile.bio);
    const { t } = useT();
    const getInitials = useInitials();
    return (
        <>
            <Head title={t('settings.message_c3ad4a96f7')} />
            <div className="space-y-6" data-admin-personal-settings>
                <Heading
                    as="h1"
                    variant="small"
                    title={t('settings.message_61a4e809f8')}
                    description={t('settings.message_043889e95c')}
                />
                <div data-admin-personal-settings-layout>
                    <PersonalSettingsNav active="profile" />
                    <Form
                        {...ProfileController.update.form()}
                        options={{ preserveScroll: true }}
                        setDefaultsOnSuccess
                        data-admin-settings-card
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
                                            {t('settings.message_5da65472dc')}
                                        </Label>
                                        <CountedInput
                                            id="name"
                                            name="name"
                                            maxLength={150}
                                            defaultValue={profile.name}
                                            autoComplete="name"
                                            required
                                        />
                                        <InputError message={errors.name} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="email">
                                            {t('settings.message_7ebc664245')}
                                        </Label>
                                        <CountedInput
                                            id="email"
                                            name="email"
                                            maxLength={191}
                                            type="email"
                                            defaultValue={profile.email ?? ''}
                                            autoComplete="email"
                                        />
                                        <InputError message={errors.email} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="phone">
                                            {t('settings.message_a17db48d67')}
                                        </Label>
                                        <CountedInput
                                            id="phone"
                                            name="phone"
                                            maxLength={20}
                                            type="tel"
                                            defaultValue={profile.phone ?? ''}
                                            autoComplete="tel"
                                        />
                                        <InputError message={errors.phone} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="designation">
                                            {t('settings.message_207b2ff771')}
                                        </Label>
                                        <CountedInput
                                            id="designation"
                                            name="designation"
                                            maxLength={150}
                                            defaultValue={
                                                profile.designation ?? ''
                                            }
                                        />
                                        <InputError
                                            message={errors.designation}
                                        />
                                    </div>
                                </div>
                                {mustVerifyEmail &&
                                    profile.email_verified_at === null && (
                                        <p
                                            data-admin-profile-verify
                                            className="text-sm text-muted-foreground"
                                        >
                                            {t('settings.message_f5692e567c')}{' '}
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
                                        {t('settings.message_6c6ab0ac17')}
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
                                            ? t('settings.message_5b795f76d2')
                                            : t('settings.message_0b7db6a6a2')}
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </div>
            </div>
        </>
    );
}
