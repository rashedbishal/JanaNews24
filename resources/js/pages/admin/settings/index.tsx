import { CharCounter, countCharacters } from '@/components/admin/char-counter';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { MediaImage } from '@/components/admin/media-image';
import { selectClass } from '@/lib/control-styles';
import { serializeSnapshot } from '@/hooks/use-unsaved-changes-guard';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { useState, type FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import type { FormDataKeys } from '@inertiajs/core';
import type { JSONContent } from '@tiptap/core';
import { ArticleEditor } from '@/components/editor/article-editor';
import { PageHeader } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { update as updateSettings } from '@/routes/admin/settings';
import { useT } from '@/i18n';

type PageKey = 'about' | 'contact' | 'editorial_policy' | 'privacy_policy';
type GroupKey =
    | 'site'
    | 'contact'
    | 'social'
    | 'seo'
    | 'uploads'
    | 'comments'
    | 'display'
    | 'pages'
    | 'security';

type SettingsData = {
    site: { name: string; tagline: string; logo_media_id: number | null };
    contact: { address: string; phone: string; email: string };
    social: { facebook: string; youtube: string; x: string };
    seo: { default_meta_description: string; robots_rules: string };
    uploads: {
        max_image_mb: number | string;
        max_video_mb: number | string;
    };
    comments: { enabled: boolean };
    display: { numerals: 'bn' | 'en'; secondary_calendar: boolean };
    pages: Record<PageKey, { title: string; body: JSONContent }>;
    security: {
        staff_login_2fa: 'off' | 'optional' | 'required';
        reader_registration_2fa: boolean;
        reader_login_2fa: boolean;
        otp_expiry_minutes: number | string;
        otp_max_attempts: number | string;
        otp_resend_seconds: number | string;
    };
};

type SettingsForm = { group: GroupKey; settings: SettingsData };
type SettingsErrorKey = FormDataKeys<SettingsForm>;
type Props = { settings: SettingsData; mailConfigured: boolean };

export default function SiteSettingsIndex({ settings, mailConfigured }: Props) {
    const { t } = useT();
    const groups: { key: GroupKey; label: string }[] = [
        { key: 'site', label: t('settings.group.site') },
        { key: 'contact', label: t('settings.group.contact') },
        { key: 'social', label: t('settings.group.social') },
        { key: 'seo', label: t('settings.group.seo') },
        { key: 'uploads', label: t('settings.group.uploads') },
        { key: 'comments', label: t('settings.group.comments') },
        { key: 'display', label: t('settings.group.display') },
        { key: 'pages', label: t('settings.group.pages') },
        { key: 'security', label: t('settings.group.security') },
    ];
    const pageOptions: { key: PageKey; label: string }[] = [
        { key: 'about', label: t('settings.page.about') },
        { key: 'contact', label: t('settings.page.contact') },
        { key: 'editorial_policy', label: t('settings.page.editorial_policy') },
        { key: 'privacy_policy', label: t('settings.page.privacy_policy') },
    ];
    const form = useForm<SettingsForm>({ group: 'site', settings });
    const [activeGroup, setActiveGroup] = useState<GroupKey>('site');
    const [activePage, setActivePage] = useState<PageKey>('about');
    const activeSettings = form.data.settings;
    const [logoPickerOpen, setLogoPickerOpen] = useState(false);
    const [logo, setLogo] = useState<MediaPickerItem | null>(null);
    // Saving stores only the open group, so the others can stay unsaved.
    const [savedSettings, setSavedSettings] = useState(settings);
    useTrackUnsavedChanges(
        !form.processing &&
            serializeSnapshot(activeSettings) !==
                serializeSnapshot(savedSettings),
    );

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.setData('group', activeGroup);
        const group = activeGroup;
        const submitted = activeSettings[group];
        form.put(updateSettings().url, {
            preserveScroll: true,
            onSuccess: () =>
                setSavedSettings((saved) => ({
                    ...saved,
                    [group]: submitted,
                })),
        });
    }

    function updateSite(patch: Partial<SettingsData['site']>): void {
        form.setData('settings', {
            ...activeSettings,
            site: { ...activeSettings.site, ...patch },
        });
    }

    function updateContact(patch: Partial<SettingsData['contact']>): void {
        form.setData('settings', {
            ...activeSettings,
            contact: { ...activeSettings.contact, ...patch },
        });
    }

    function updateSocial(patch: Partial<SettingsData['social']>): void {
        form.setData('settings', {
            ...activeSettings,
            social: { ...activeSettings.social, ...patch },
        });
    }

    function updateSeo(patch: Partial<SettingsData['seo']>): void {
        form.setData('settings', {
            ...activeSettings,
            seo: { ...activeSettings.seo, ...patch },
        });
    }

    function updateUploads(patch: Partial<SettingsData['uploads']>): void {
        form.setData('settings', {
            ...activeSettings,
            uploads: { ...activeSettings.uploads, ...patch },
        });
    }

    function updateComments(patch: Partial<SettingsData['comments']>): void {
        form.setData('settings', {
            ...activeSettings,
            comments: { ...activeSettings.comments, ...patch },
        });
    }

    function updateDisplay(patch: Partial<SettingsData['display']>): void {
        form.setData('settings', {
            ...activeSettings,
            display: { ...activeSettings.display, ...patch },
        });
    }

    function updateSecurity(patch: Partial<SettingsData['security']>): void {
        form.setData('settings', {
            ...activeSettings,
            security: { ...activeSettings.security, ...patch },
        });
    }

    function updatePage(patch: Partial<SettingsData['pages'][PageKey]>): void {
        form.setData('settings', {
            ...activeSettings,
            pages: {
                ...activeSettings.pages,
                [activePage]: {
                    ...activeSettings.pages[activePage],
                    ...patch,
                },
            },
        });
    }

    function error(field: SettingsErrorKey): string | undefined {
        return form.errors[field];
    }

    return (
        <>
            <Head title={t('settings.message_904ca69398')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('settings.message_904ca69398')}
                    description={t('settings.message_38238b2c27')}
                />

                <div
                    role="tablist"
                    aria-label={t('settings.message_2d229df322')}
                    className="flex flex-wrap gap-2 border-b pb-3"
                >
                    {groups.map((group) => (
                        <button
                            key={group.key}
                            type="button"
                            role="tab"
                            aria-selected={activeGroup === group.key}
                            onClick={() => {
                                setActiveGroup(group.key);
                                form.setData('group', group.key);
                                form.clearErrors();
                            }}
                            className={`rounded-md px-3 py-2 text-sm ${
                                activeGroup === group.key
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                            }`}
                        >
                            {group.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={submit} className="max-w-4xl space-y-6">
                    {activeGroup === 'site' && (
                        <section className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="site-name">
                                    {t('settings.message_03b5f1150b')}
                                </Label>
                                <Input
                                    id="site-name"
                                    value={activeSettings.site.name}
                                    onChange={(event) =>
                                        updateSite({
                                            name: event.target.value,
                                        })
                                    }
                                    maxLength={60}
                                    required
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.site.name,
                                    )}
                                    max={60}
                                />
                                <InputError
                                    message={error('settings.site.name')}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-tagline">
                                    {t('settings.message_3cda3f0a9d')}
                                </Label>
                                <Input
                                    id="site-tagline"
                                    value={activeSettings.site.tagline}
                                    onChange={(event) =>
                                        updateSite({
                                            tagline: event.target.value,
                                        })
                                    }
                                    maxLength={120}
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.site.tagline,
                                    )}
                                    max={120}
                                />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <span className="text-sm font-medium">
                                    {t('settings.logo')}
                                </span>
                                {logo ? (
                                    <MediaImage
                                        src={logo.url}
                                        variants={logo.variants}
                                        alt={logo.alt ?? logo.original_name}
                                        className="max-h-32 w-fit rounded-md border object-contain"
                                    />
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        {activeSettings.site.logo_media_id
                                            ? t('settings.logoSelected', {
                                                  id: activeSettings.site
                                                      .logo_media_id,
                                              })
                                            : t('settings.logoNone')}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setLogoPickerOpen(true)}
                                    >
                                        {t('settings.logoChoose')}
                                    </Button>
                                </div>
                                <InputError
                                    message={error(
                                        'settings.site.logo_media_id',
                                    )}
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'contact' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="contact-email">
                                    {t('settings.message_8a121853ec')}
                                </Label>
                                <Input
                                    id="contact-email"
                                    type="email"
                                    value={activeSettings.contact.email}
                                    onChange={(event) =>
                                        updateContact({
                                            email: event.target.value,
                                        })
                                    }
                                    maxLength={191}
                                />
                                <InputError
                                    message={error('settings.contact.email')}
                                />
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.message_1ae6c1dde5')}
                                </p>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact-phone">
                                    {t('settings.message_4c530870ea')}
                                </Label>
                                <Input
                                    id="contact-phone"
                                    value={activeSettings.contact.phone}
                                    onChange={(event) =>
                                        updateContact({
                                            phone: event.target.value,
                                        })
                                    }
                                    maxLength={30}
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.contact.phone,
                                    )}
                                    max={30}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact-address">
                                    {t('settings.message_f89792b10a')}
                                </Label>
                                <textarea
                                    id="contact-address"
                                    value={activeSettings.contact.address}
                                    onChange={(event) =>
                                        updateContact({
                                            address: event.target.value,
                                        })
                                    }
                                    maxLength={250}
                                    rows={3}
                                    className="rounded-md border bg-background px-3 py-2 text-sm"
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.contact.address,
                                    )}
                                    max={250}
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'social' && (
                        <section className="grid gap-5">
                            {(
                                [
                                    ['facebook', 'Facebook'],
                                    ['youtube', 'YouTube'],
                                    ['x', 'X'],
                                ] as const
                            ).map(([key, label]) => (
                                <div key={key} className="grid gap-2">
                                    <Label htmlFor={`social-${key}`}>
                                        {label}
                                    </Label>
                                    <Input
                                        id={`social-${key}`}
                                        type="url"
                                        value={activeSettings.social[key]}
                                        onChange={(event) =>
                                            updateSocial({
                                                [key]: event.target.value,
                                            })
                                        }
                                        maxLength={255}
                                        placeholder="https://"
                                    />
                                    <InputError
                                        message={error(
                                            `settings.social.${key}`,
                                        )}
                                    />
                                </div>
                            ))}
                        </section>
                    )}

                    {activeGroup === 'seo' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="seo-description">
                                    {t('settings.message_8660110599')}
                                </Label>
                                <textarea
                                    id="seo-description"
                                    value={
                                        activeSettings.seo
                                            .default_meta_description
                                    }
                                    onChange={(event) =>
                                        updateSeo({
                                            default_meta_description:
                                                event.target.value,
                                        })
                                    }
                                    maxLength={160}
                                    rows={3}
                                    className="rounded-md border bg-background px-3 py-2 text-sm"
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.seo
                                            .default_meta_description,
                                    )}
                                    max={160}
                                />
                                <InputError
                                    message={error(
                                        'settings.seo.default_meta_description',
                                    )}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="robots-rules">
                                    {t('settings.message_1e5ab6d32b')}
                                </Label>
                                <textarea
                                    id="robots-rules"
                                    value={activeSettings.seo.robots_rules}
                                    onChange={(event) =>
                                        updateSeo({
                                            robots_rules: event.target.value,
                                        })
                                    }
                                    rows={6}
                                    className="rounded-md border bg-background px-3 py-2 font-mono text-sm"
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'uploads' && (
                        <section className="grid gap-5 sm:grid-cols-3">
                            {(
                                [
                                    [
                                        'max_image_mb',
                                        t('settings.message_55248e6eb2'),
                                    ],
                                    [
                                        'max_video_mb',
                                        t('settings.message_c8a0c858d4'),
                                    ],
                                ] as const
                            ).map(([key, label]) => (
                                <div key={key} className="grid gap-2">
                                    <Label htmlFor={`upload-${key}`}>
                                        {label}
                                    </Label>
                                    <Input
                                        id={`upload-${key}`}
                                        type="number"
                                        min={1}
                                        value={activeSettings.uploads[key]}
                                        onChange={(event) =>
                                            updateUploads({
                                                [key]: event.target.value,
                                            })
                                        }
                                        required
                                    />
                                    <InputError
                                        message={error(
                                            `settings.uploads.${key}`,
                                        )}
                                    />
                                </div>
                            ))}
                        </section>
                    )}

                    {activeGroup === 'comments' && (
                        <label className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={activeSettings.comments.enabled}
                                onChange={(event) =>
                                    updateComments({
                                        enabled: event.target.checked,
                                    })
                                }
                                className="size-4 accent-primary"
                            />
                            <span className="text-sm">
                                {t('settings.message_0a2e78a830')}
                            </span>
                        </label>
                    )}

                    {activeGroup === 'display' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="display-numerals">
                                    {t('settings.message_94ca4a28a6')}
                                </Label>
                                <select
                                    id="display-numerals"
                                    value={activeSettings.display.numerals}
                                    onChange={(event) =>
                                        updateDisplay({
                                            numerals:
                                                event.target.value === 'en'
                                                    ? 'en'
                                                    : 'bn',
                                        })
                                    }
                                    className={selectClass}
                                >
                                    <option value="bn">
                                        {t('settings.message_d1df923bc3')}
                                    </option>
                                    <option value="en">
                                        {t('settings.message_4982e2f333')}
                                    </option>
                                </select>
                            </div>
                            <label className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={
                                        activeSettings.display
                                            .secondary_calendar
                                    }
                                    onChange={(event) =>
                                        updateDisplay({
                                            secondary_calendar:
                                                event.target.checked,
                                        })
                                    }
                                    className="size-4 accent-primary"
                                />
                                <span className="text-sm">
                                    {t('settings.message_67a52b8609')}
                                </span>
                            </label>
                        </section>
                    )}

                    {activeGroup === 'security' && (
                        <section className="grid gap-6">
                            <fieldset className="grid gap-3">
                                <legend className="text-sm font-medium">
                                    {t('settings.security.staffLogin')}
                                </legend>
                                {(['off', 'optional', 'required'] as const).map(
                                    (mode) => (
                                        <label
                                            key={mode}
                                            className="flex items-start gap-3 rounded-md border p-3"
                                        >
                                            <input
                                                type="radio"
                                                name="staff-login-2fa"
                                                value={mode}
                                                checked={
                                                    activeSettings.security
                                                        .staff_login_2fa ===
                                                    mode
                                                }
                                                onChange={() =>
                                                    updateSecurity({
                                                        staff_login_2fa: mode,
                                                    })
                                                }
                                                className="mt-1 size-4 accent-primary"
                                            />
                                            <span>
                                                <span className="block text-sm font-medium">
                                                    {t(
                                                        `settings.security.staffLogin.${mode}`,
                                                    )}
                                                </span>
                                                <span className="block text-sm text-muted-foreground">
                                                    {t(
                                                        `settings.security.staffLogin.${mode}Description`,
                                                    )}
                                                </span>
                                            </span>
                                        </label>
                                    ),
                                )}
                            </fieldset>

                            {activeSettings.security.staff_login_2fa ===
                                'required' && (
                                <p
                                    role="alert"
                                    className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
                                >
                                    {t('settings.security.requiredWarning')}
                                </p>
                            )}

                            {!mailConfigured &&
                                (activeSettings.security
                                    .reader_registration_2fa ||
                                    activeSettings.security
                                        .reader_login_2fa) && (
                                    <p
                                        role="alert"
                                        className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                                    >
                                        {t('settings.security.mailWarning')}
                                    </p>
                                )}

                            {(
                                [
                                    [
                                        'reader_registration_2fa',
                                        t(
                                            'settings.security.readerRegistration',
                                        ),
                                        t(
                                            'settings.security.readerRegistrationDescription',
                                        ),
                                    ],
                                    [
                                        'reader_login_2fa',
                                        t('settings.security.readerLogin'),
                                        t(
                                            'settings.security.readerLoginDescription',
                                        ),
                                    ],
                                ] as const
                            ).map(([key, label, description]) => (
                                <label
                                    key={key}
                                    className="flex items-start gap-3"
                                >
                                    <input
                                        type="checkbox"
                                        checked={activeSettings.security[key]}
                                        onChange={(event) =>
                                            updateSecurity({
                                                [key]: event.target.checked,
                                            })
                                        }
                                        className="mt-1 size-4 accent-primary"
                                    />
                                    <span>
                                        <span className="block text-sm font-medium">
                                            {label}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {description}
                                        </span>
                                    </span>
                                </label>
                            ))}

                            <div className="grid gap-4 sm:grid-cols-3">
                                {(
                                    [
                                        [
                                            'otp_expiry_minutes',
                                            t('settings.security.otpExpiry'),
                                            3,
                                            30,
                                        ],
                                        [
                                            'otp_max_attempts',
                                            t(
                                                'settings.security.otpMaxAttempts',
                                            ),
                                            3,
                                            10,
                                        ],
                                        [
                                            'otp_resend_seconds',
                                            t('settings.security.otpResend'),
                                            30,
                                            300,
                                        ],
                                    ] as const
                                ).map(([key, label, min, max]) => (
                                    <div key={key} className="grid gap-2">
                                        <Label htmlFor={key}>{label}</Label>
                                        <Input
                                            id={key}
                                            type="number"
                                            min={min}
                                            max={max}
                                            value={activeSettings.security[key]}
                                            onChange={(event) =>
                                                updateSecurity({
                                                    [key]: event.target.value,
                                                })
                                            }
                                            required
                                        />
                                        <InputError
                                            message={error(
                                                `settings.security.${key}`,
                                            )}
                                        />
                                    </div>
                                ))}
                            </div>

                            <p className="rounded-md border p-3 text-sm text-muted-foreground">
                                {t('settings.security.recoveryReminder')}
                            </p>
                        </section>
                    )}

                    {activeGroup === 'pages' && (
                        <section className="space-y-5">
                            <div className="flex flex-wrap gap-2">
                                {pageOptions.map((page) => (
                                    <Button
                                        key={page.key}
                                        type="button"
                                        variant={
                                            activePage === page.key
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => setActivePage(page.key)}
                                    >
                                        {page.label}
                                    </Button>
                                ))}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="page-title">
                                    {t('settings.message_ccab06b35d')}
                                </Label>
                                <Input
                                    id="page-title"
                                    value={
                                        activeSettings.pages[activePage].title
                                    }
                                    onChange={(event) =>
                                        updatePage({
                                            title: event.target.value,
                                        })
                                    }
                                    maxLength={100}
                                    required
                                />
                                <CharCounter
                                    count={countCharacters(
                                        activeSettings.pages[activePage].title,
                                    )}
                                    max={100}
                                />
                                <InputError
                                    message={error(
                                        `settings.pages.${activePage}.title`,
                                    )}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>
                                    {t('settings.message_d94c68764a')}
                                </Label>
                                <ArticleEditor
                                    value={
                                        activeSettings.pages[activePage].body
                                    }
                                    onChange={(body) => updatePage({ body })}
                                    placeholder={t(
                                        'settings.message_d1b3281204',
                                    )}
                                    error={error(
                                        `settings.pages.${activePage}.body`,
                                    )}
                                />
                            </div>
                        </section>
                    )}

                    <div className="flex items-center gap-3 border-t pt-4">
                        <Button disabled={form.processing}>
                            {form.processing
                                ? t('settings.message_5b795f76d2')
                                : t('settings.message_0b7db6a6a2')}
                        </Button>
                        {form.errors.group && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {form.errors.group}
                            </p>
                        )}
                    </div>
                </form>
            </div>
            <MediaPicker
                open={logoPickerOpen}
                onOpenChange={setLogoPickerOpen}
                type="image"
                onSelect={(selection) => {
                    const image = Array.isArray(selection)
                        ? selection[0]
                        : selection;

                    if (image) {
                        setLogo(image);
                        updateSite({ logo_media_id: image.id });
                    }
                }}
            />
        </>
    );
}
