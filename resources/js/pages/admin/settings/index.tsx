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
import { runUploadSelfTest } from '@/lib/chunked-upload';
import type { MediaUploadLimits } from '@/lib/upload-rules';
import LoginBackgroundSettings from '@/components/admin/login-background-settings';
import type { LoginBackground } from '@/types/auth';
import { download as downloadBackup } from '@/routes/admin/backups';
import { AlertTriangle, Info } from 'lucide-react';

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
    | 'appearance';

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
    appearance: {
        login_background_media_id: number | null;
        login_background_focal_x: number;
        login_background_focal_y: number;
        login_background_zoom: number;
    };
};

type SettingsForm = { group: GroupKey; settings: SettingsData };
type SettingsErrorKey = FormDataKeys<SettingsForm>;
type IniLimit = { value: string; bytes: number | null; unlimited: boolean };
type ServerUploadLimits = {
    uploadMaxFilesize: IniLimit;
    postMaxSize: IniLimit;
    memoryLimit: IniLimit;
    maxExecutionTime: number;
    maxFileUploads: number;
    fileUploads: boolean;
    uploadTempWritable: boolean;
    chunkStorageWritable: boolean;
    chunkBytes: number;
    singleRequestMaxBytes: number;
    diskSafetyMarginBytes: number;
    freeDiskBytes: number | null;
    staleSessions: number;
    sessionTableInstalled: boolean;
    estimatedImageDecodeMb: number;
};
type Props = {
    settings: SettingsData;
    canEdit: boolean;
    canUpload: boolean;
    canBackup: boolean;
    serverUploadLimits: ServerUploadLimits;
    uploadLimits: MediaUploadLimits;
    loginBackground: LoginBackground;
    loginBackgroundMedia: MediaPickerItem | null;
};

function formatBytes(bytes: number | null): string {
    if (bytes === null) {
        return '—';
    }

    if (bytes >= 1024 ** 3) {
        return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
    }

    if (bytes >= 1024 ** 2) {
        return `${(bytes / 1024 ** 2).toFixed(0)} MB`;
    }

    return `${(bytes / 1024).toFixed(0)} KB`;
}

function UploadWarning({
    severity,
    title,
    text,
}: {
    severity: 'info' | 'warning' | 'danger';
    title: string;
    text: string;
}) {
    const Icon = severity === 'info' ? Info : AlertTriangle;

    return (
        <div
            data-admin-upload-warning
            data-severity={severity}
            role={severity === 'info' ? 'note' : 'alert'}
        >
            <Icon aria-hidden="true" />
            <div>
                <h4>{title}</h4>
                <p>{text}</p>
            </div>
        </div>
    );
}

export default function SiteSettingsIndex({
    settings,
    canEdit,
    canUpload,
    canBackup,
    serverUploadLimits,
    uploadLimits,
    loginBackground,
    loginBackgroundMedia,
}: Props) {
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
        { key: 'appearance', label: t('settings.group.appearance') },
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
    // Saving stores only the open group, so the others can stay unsaved.
    const [savedSettings, setSavedSettings] = useState(settings);
    const activeSettings = form.data.settings;
    const isActiveGroupDirty =
        serializeSnapshot(activeSettings[activeGroup]) !==
        serializeSnapshot(savedSettings[activeGroup]);
    const [logoPickerOpen, setLogoPickerOpen] = useState(false);
    const [logo, setLogo] = useState<MediaPickerItem | null>(null);
    const [selfTestState, setSelfTestState] = useState<
        'idle' | 'running' | 'success' | 'error'
    >('idle');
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

    function discardActiveGroup(): void {
        form.setData('settings', {
            ...activeSettings,
            [activeGroup]: savedSettings[activeGroup],
        });
        form.clearErrors();
    }

    function updateSite(patch: Partial<SettingsData['site']>): void {
        form.setData('settings', {
            ...activeSettings,
            site: { ...activeSettings.site, ...patch },
        });
    }

    async function testUploadConnection(): Promise<void> {
        setSelfTestState('running');
        try {
            await runUploadSelfTest(uploadLimits, t);
            setSelfTestState('success');
        } catch {
            setSelfTestState('error');
        }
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
            <div className="space-y-6" data-admin-settings>
                <PageHeader
                    title={t('settings.message_904ca69398')}
                    description={t('settings.message_38238b2c27')}
                />

                {!canEdit && (
                    <div data-admin-read-only-notice role="status">
                        <Info aria-hidden="true" />
                        <div>
                            <h2>{t('settings.readOnly.title')}</h2>
                            <p>{t('settings.readOnly.description')}</p>
                        </div>
                    </div>
                )}
                <div data-admin-site-settings-layout>
                    <nav
                        data-admin-site-settings-nav
                        role="tablist"
                        aria-orientation="vertical"
                        aria-label={t('settings.message_2d229df322')}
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
                            >
                                {group.label}
                            </button>
                        ))}
                    </nav>
                    <div data-admin-site-settings-content>
                        <div
                            data-admin-login-background-settings
                            hidden={activeGroup !== 'appearance'}
                        >
                            <LoginBackgroundSettings
                                canEdit={canEdit}
                                settings={activeSettings.appearance}
                                loginBackground={loginBackground}
                                loginBackgroundMedia={loginBackgroundMedia}
                            />
                        </div>
                        <form
                            onSubmit={submit}
                            data-admin-settings-card
                            hidden={activeGroup === 'appearance'}
                        >
                            <fieldset disabled={!canEdit} className="space-y-6">
                                {activeGroup === 'site' && (
                                    <section className="grid gap-5 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="site-name">
                                                {t(
                                                    'settings.message_03b5f1150b',
                                                )}
                                            </Label>
                                            <Input
                                                id="site-name"
                                                value={activeSettings.site.name}
                                                onChange={(event) =>
                                                    updateSite({
                                                        name: event.target
                                                            .value,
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
                                                message={error(
                                                    'settings.site.name',
                                                )}
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="site-tagline">
                                                {t(
                                                    'settings.message_3cda3f0a9d',
                                                )}
                                            </Label>
                                            <Input
                                                id="site-tagline"
                                                value={
                                                    activeSettings.site.tagline
                                                }
                                                onChange={(event) =>
                                                    updateSite({
                                                        tagline:
                                                            event.target.value,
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
                                                    alt={
                                                        logo.alt ??
                                                        logo.original_name
                                                    }
                                                    className="max-h-32 w-fit rounded-md border object-contain"
                                                />
                                            ) : (
                                                <p className="text-sm text-muted-foreground">
                                                    {activeSettings.site
                                                        .logo_media_id
                                                        ? t(
                                                              'settings.logoSelected',
                                                              {
                                                                  id: activeSettings
                                                                      .site
                                                                      .logo_media_id,
                                                              },
                                                          )
                                                        : t(
                                                              'settings.logoNone',
                                                          )}
                                                </p>
                                            )}
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setLogoPickerOpen(true)
                                                    }
                                                >
                                                    {t('settings.logoChoose')}
                                                </Button>
                                                {activeSettings.site
                                                    .logo_media_id && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() => {
                                                            setLogo(null);
                                                            updateSite({
                                                                logo_media_id:
                                                                    null,
                                                            });
                                                        }}
                                                    >
                                                        {t(
                                                            'settings.logoRemove',
                                                        )}
                                                    </Button>
                                                )}
                                            </div>
                                            <InputError
                                                message={error(
                                                    'settings.site.logo_media_id',
                                                )}
                                            />
                                        </div>
                                        {canBackup && (
                                            <div className="grid gap-3 rounded-lg border p-4 sm:col-span-2">
                                                <div>
                                                    <h3 className="font-semibold">
                                                        {t(
                                                            'settings.backup.title',
                                                        )}
                                                    </h3>
                                                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                                        {t(
                                                            'settings.backup.description',
                                                        )}
                                                    </p>
                                                </div>
                                                <div>
                                                    <Button
                                                        asChild
                                                        variant="outline"
                                                    >
                                                        <a
                                                            href={
                                                                downloadBackup()
                                                                    .url
                                                            }
                                                            download
                                                        >
                                                            {t(
                                                                'settings.backup.download',
                                                            )}
                                                        </a>
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                )}

                                {activeGroup === 'contact' && (
                                    <section className="grid gap-5">
                                        <div className="grid gap-2">
                                            <Label htmlFor="contact-email">
                                                {t(
                                                    'settings.message_8a121853ec',
                                                )}
                                            </Label>
                                            <Input
                                                id="contact-email"
                                                type="email"
                                                value={
                                                    activeSettings.contact.email
                                                }
                                                onChange={(event) =>
                                                    updateContact({
                                                        email: event.target
                                                            .value,
                                                    })
                                                }
                                                maxLength={191}
                                            />
                                            <InputError
                                                message={error(
                                                    'settings.contact.email',
                                                )}
                                            />
                                            <p className="text-sm text-muted-foreground">
                                                {t(
                                                    'settings.message_1ae6c1dde5',
                                                )}
                                            </p>
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="contact-phone">
                                                {t(
                                                    'settings.message_4c530870ea',
                                                )}
                                            </Label>
                                            <Input
                                                id="contact-phone"
                                                value={
                                                    activeSettings.contact.phone
                                                }
                                                onChange={(event) =>
                                                    updateContact({
                                                        phone: event.target
                                                            .value,
                                                    })
                                                }
                                                maxLength={30}
                                            />
                                            <CharCounter
                                                count={countCharacters(
                                                    activeSettings.contact
                                                        .phone,
                                                )}
                                                max={30}
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="contact-address">
                                                {t(
                                                    'settings.message_f89792b10a',
                                                )}
                                            </Label>
                                            <textarea
                                                id="contact-address"
                                                value={
                                                    activeSettings.contact
                                                        .address
                                                }
                                                onChange={(event) =>
                                                    updateContact({
                                                        address:
                                                            event.target.value,
                                                    })
                                                }
                                                maxLength={250}
                                                rows={3}
                                                className="rounded-md border bg-background px-3 py-2 text-sm"
                                            />
                                            <CharCounter
                                                count={countCharacters(
                                                    activeSettings.contact
                                                        .address,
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
                                            <div
                                                key={key}
                                                className="grid gap-2"
                                            >
                                                <Label
                                                    htmlFor={`social-${key}`}
                                                >
                                                    {label}
                                                </Label>
                                                <Input
                                                    id={`social-${key}`}
                                                    type="url"
                                                    value={
                                                        activeSettings.social[
                                                            key
                                                        ]
                                                    }
                                                    onChange={(event) =>
                                                        updateSocial({
                                                            [key]: event.target
                                                                .value,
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
                                                {t(
                                                    'settings.message_8660110599',
                                                )}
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
                                                {t(
                                                    'settings.message_1e5ab6d32b',
                                                )}
                                            </Label>
                                            <textarea
                                                id="robots-rules"
                                                value={
                                                    activeSettings.seo
                                                        .robots_rules
                                                }
                                                onChange={(event) =>
                                                    updateSeo({
                                                        robots_rules:
                                                            event.target.value,
                                                    })
                                                }
                                                rows={6}
                                                className="rounded-md border bg-background px-3 py-2 font-mono text-sm"
                                            />
                                        </div>
                                    </section>
                                )}

                                {activeGroup === 'uploads' && (
                                    <section className="grid gap-5">
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            {(
                                                [
                                                    [
                                                        'max_image_mb',
                                                        t(
                                                            'settings.message_55248e6eb2',
                                                        ),
                                                    ],
                                                    [
                                                        'max_video_mb',
                                                        t(
                                                            'settings.message_c8a0c858d4',
                                                        ),
                                                    ],
                                                ] as const
                                            ).map(([key, label]) => (
                                                <div
                                                    key={key}
                                                    className="grid gap-2"
                                                >
                                                    <Label
                                                        htmlFor={`upload-${key}`}
                                                    >
                                                        {label}
                                                    </Label>
                                                    <div
                                                        data-admin-input-suffix
                                                    >
                                                        <Input
                                                            id={`upload-${key}`}
                                                            type="number"
                                                            min={1}
                                                            max={
                                                                key ===
                                                                'max_image_mb'
                                                                    ? uploadLimits.absoluteMaxImageMb
                                                                    : uploadLimits.absoluteMaxVideoMb
                                                            }
                                                            value={
                                                                activeSettings
                                                                    .uploads[
                                                                    key
                                                                ]
                                                            }
                                                            onChange={(event) =>
                                                                updateUploads({
                                                                    [key]: event
                                                                        .target
                                                                        .value,
                                                                })
                                                            }
                                                            required
                                                        />
                                                        <span>MB</span>
                                                    </div>
                                                    <InputError
                                                        message={error(
                                                            `settings.uploads.${key}`,
                                                        )}
                                                    />
                                                    <p className="text-sm text-muted-foreground">
                                                        {key === 'max_image_mb'
                                                            ? t(
                                                                  'settings.upload.imageCeiling',
                                                                  {
                                                                      limit: uploadLimits.absoluteMaxImageMb,
                                                                  },
                                                              )
                                                            : t(
                                                                  'settings.upload.videoCeiling',
                                                                  {
                                                                      limit: uploadLimits.absoluteMaxVideoMb,
                                                                  },
                                                              )}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="rounded-lg border p-4">
                                            <h3 className="font-medium">
                                                {t(
                                                    'settings.upload.diagnostics',
                                                )}
                                            </h3>
                                            <dl
                                                data-admin-server-limits
                                                className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3"
                                            >
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.cmsLimit',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {uploadLimits.imageMb}{' '}
                                                        MB images ·{' '}
                                                        {uploadLimits.videoMb}{' '}
                                                        MB videos
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.chunkSize',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {formatBytes(
                                                            uploadLimits.chunkBytes,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.singleRequestLimit',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {formatBytes(
                                                            serverUploadLimits.singleRequestMaxBytes,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.phpLimits',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        upload_max_filesize{' '}
                                                        {
                                                            serverUploadLimits
                                                                .uploadMaxFilesize
                                                                .value
                                                        }
                                                        ; post_max_size{' '}
                                                        {
                                                            serverUploadLimits
                                                                .postMaxSize
                                                                .value
                                                        }
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.memory',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {
                                                            serverUploadLimits
                                                                .memoryLimit
                                                                .value
                                                        }{' '}
                                                        · ~
                                                        {
                                                            serverUploadLimits.estimatedImageDecodeMb
                                                        }{' '}
                                                        MB image decode
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.executionTime',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {serverUploadLimits.maxExecutionTime ===
                                                        0
                                                            ? t(
                                                                  'settings.upload.unlimited',
                                                              )
                                                            : `${serverUploadLimits.maxExecutionTime} s`}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.maxFiles',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {
                                                            serverUploadLimits.maxFileUploads
                                                        }
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.diskSpace',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {formatBytes(
                                                            serverUploadLimits.freeDiskBytes,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div
                                                    data-state={
                                                        serverUploadLimits.uploadTempWritable
                                                            ? 'ready'
                                                            : 'unavailable'
                                                    }
                                                >
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.temporaryDirectory',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {serverUploadLimits.uploadTempWritable
                                                            ? t(
                                                                  'settings.upload.ready',
                                                              )
                                                            : t(
                                                                  'settings.upload.unavailable',
                                                              )}
                                                    </dd>
                                                </div>
                                                <div
                                                    data-state={
                                                        serverUploadLimits.chunkStorageWritable
                                                            ? 'ready'
                                                            : 'unavailable'
                                                    }
                                                >
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.chunkStorage',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {serverUploadLimits.chunkStorageWritable
                                                            ? t(
                                                                  'settings.upload.ready',
                                                              )
                                                            : t(
                                                                  'settings.upload.unavailable',
                                                              )}
                                                    </dd>
                                                </div>
                                                <div
                                                    data-state={
                                                        serverUploadLimits.sessionTableInstalled
                                                            ? 'ready'
                                                            : 'unavailable'
                                                    }
                                                >
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.sessionTable',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {serverUploadLimits.sessionTableInstalled
                                                            ? t(
                                                                  'settings.upload.ready',
                                                              )
                                                            : t(
                                                                  'settings.upload.unavailable',
                                                              )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {t(
                                                            'settings.upload.staleSessions',
                                                        )}
                                                    </dt>
                                                    <dd>
                                                        {
                                                            serverUploadLimits.staleSessions
                                                        }
                                                    </dd>
                                                </div>
                                            </dl>
                                            <div data-admin-upload-warnings>
                                                {!serverUploadLimits.uploadTempWritable && (
                                                    <>
                                                        <UploadWarning
                                                            severity="danger"
                                                            title={t(
                                                                'settings.upload.dangerTitle',
                                                            )}
                                                            text={t(
                                                                'settings.upload.tempUnavailable',
                                                            )}
                                                        />
                                                        {!serverUploadLimits.fileUploads && (
                                                            <UploadWarning
                                                                severity="danger"
                                                                title={t(
                                                                    'settings.upload.dangerTitle',
                                                                )}
                                                                text={t(
                                                                    'settings.upload.fileUploadsDisabled',
                                                                )}
                                                            />
                                                        )}
                                                    </>
                                                )}
                                                {!serverUploadLimits.chunkStorageWritable && (
                                                    <UploadWarning
                                                        severity="danger"
                                                        title={t(
                                                            'settings.upload.dangerTitle',
                                                        )}
                                                        text={t(
                                                            'settings.upload.storageUnavailable',
                                                        )}
                                                    />
                                                )}
                                                {!serverUploadLimits.sessionTableInstalled && (
                                                    <UploadWarning
                                                        severity="danger"
                                                        title={t(
                                                            'settings.upload.dangerTitle',
                                                        )}
                                                        text={t(
                                                            'settings.upload.tableMissing',
                                                        )}
                                                    />
                                                )}
                                                {!serverUploadLimits.memoryLimit
                                                    .unlimited &&
                                                    serverUploadLimits
                                                        .memoryLimit.bytes !==
                                                        null &&
                                                    serverUploadLimits
                                                        .memoryLimit.bytes <
                                                        serverUploadLimits.estimatedImageDecodeMb *
                                                            2 *
                                                            1024 *
                                                            1024 && (
                                                        <UploadWarning
                                                            severity="warning"
                                                            title={t(
                                                                'settings.upload.warningTitle',
                                                            )}
                                                            text={t(
                                                                'settings.upload.memoryLow',
                                                            )}
                                                        />
                                                    )}
                                                {serverUploadLimits.freeDiskBytes !==
                                                    null &&
                                                    serverUploadLimits.freeDiskBytes <
                                                        serverUploadLimits.diskSafetyMarginBytes && (
                                                        <>
                                                            <UploadWarning
                                                                severity="warning"
                                                                title={t(
                                                                    'settings.upload.warningTitle',
                                                                )}
                                                                text={t(
                                                                    'settings.upload.diskLow',
                                                                )}
                                                            />
                                                            {serverUploadLimits.singleRequestMaxBytes <
                                                                Math.min(
                                                                    uploadLimits.chunkBytes,
                                                                    uploadLimits.maxChunkBytes,
                                                                ) && (
                                                                <UploadWarning
                                                                    severity="danger"
                                                                    title={t(
                                                                        'settings.upload.dangerTitle',
                                                                    )}
                                                                    text={t(
                                                                        'settings.upload.smallUploadLimitLow',
                                                                    )}
                                                                />
                                                            )}
                                                        </>
                                                    )}
                                                <UploadWarning
                                                    severity="info"
                                                    title={t(
                                                        'settings.upload.infoTitle',
                                                    )}
                                                    text={t(
                                                        'settings.upload.proxyNote',
                                                    )}
                                                />
                                            </div>
                                            {canUpload &&
                                                serverUploadLimits.sessionTableInstalled && (
                                                    <div
                                                        data-admin-upload-self-test
                                                        className="mt-4 flex flex-wrap items-center gap-3"
                                                    >
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            disabled={
                                                                selfTestState ===
                                                                'running'
                                                            }
                                                            onClick={() =>
                                                                void testUploadConnection()
                                                            }
                                                        >
                                                            {selfTestState ===
                                                            'running'
                                                                ? t(
                                                                      'media.upload.selfTestRunning',
                                                                  )
                                                                : t(
                                                                      'media.upload.selfTest',
                                                                  )}
                                                        </Button>
                                                        {selfTestState !==
                                                            'idle' &&
                                                            selfTestState !==
                                                                'running' && (
                                                                <p
                                                                    role={
                                                                        selfTestState ===
                                                                        'error'
                                                                            ? 'alert'
                                                                            : 'status'
                                                                    }
                                                                    className={
                                                                        selfTestState ===
                                                                        'error'
                                                                            ? 'text-sm text-destructive'
                                                                            : 'text-sm text-green-700 dark:text-green-300'
                                                                    }
                                                                >
                                                                    {t(
                                                                        selfTestState ===
                                                                            'success'
                                                                            ? 'media.upload.selfTestDone'
                                                                            : 'media.upload.selfTestFailed',
                                                                    )}
                                                                </p>
                                                            )}
                                                    </div>
                                                )}
                                        </div>
                                    </section>
                                )}

                                {activeGroup === 'comments' && (
                                    <label className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={
                                                activeSettings.comments.enabled
                                            }
                                            onChange={(event) =>
                                                updateComments({
                                                    enabled:
                                                        event.target.checked,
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
                                                {t(
                                                    'settings.message_94ca4a28a6',
                                                )}
                                            </Label>
                                            <select
                                                id="display-numerals"
                                                value={
                                                    activeSettings.display
                                                        .numerals
                                                }
                                                onChange={(event) =>
                                                    updateDisplay({
                                                        numerals:
                                                            event.target
                                                                .value === 'en'
                                                                ? 'en'
                                                                : 'bn',
                                                    })
                                                }
                                                className={selectClass}
                                            >
                                                <option value="bn">
                                                    {t(
                                                        'settings.message_d1df923bc3',
                                                    )}
                                                </option>
                                                <option value="en">
                                                    {t(
                                                        'settings.message_4982e2f333',
                                                    )}
                                                </option>
                                            </select>
                                            <p className="text-sm text-muted-foreground">
                                                {t('settings.numerals_help')}
                                            </p>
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
                                                            event.target
                                                                .checked,
                                                    })
                                                }
                                                className="size-4 accent-primary"
                                            />
                                            <span className="text-sm">
                                                {t(
                                                    'settings.message_67a52b8609',
                                                )}
                                            </span>
                                        </label>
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
                                                    onClick={() =>
                                                        setActivePage(page.key)
                                                    }
                                                >
                                                    {page.label}
                                                </Button>
                                            ))}
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="page-title">
                                                {t(
                                                    'settings.message_ccab06b35d',
                                                )}
                                            </Label>
                                            <Input
                                                id="page-title"
                                                value={
                                                    activeSettings.pages[
                                                        activePage
                                                    ].title
                                                }
                                                onChange={(event) =>
                                                    updatePage({
                                                        title: event.target
                                                            .value,
                                                    })
                                                }
                                                maxLength={100}
                                                required
                                            />
                                            <CharCounter
                                                count={countCharacters(
                                                    activeSettings.pages[
                                                        activePage
                                                    ].title,
                                                )}
                                                max={100}
                                            />
                                            <InputError
                                                message={error(
                                                    `settings.pages.${activePage}.title`,
                                                )}
                                            />
                                        </div>
                                        <div
                                            data-admin-static-pages-editor
                                            className="grid gap-2"
                                        >
                                            <Label>
                                                {t(
                                                    'settings.message_d94c68764a',
                                                )}
                                            </Label>
                                            <ArticleEditor
                                                value={
                                                    activeSettings.pages[
                                                        activePage
                                                    ].body
                                                }
                                                onChange={(body) =>
                                                    updatePage({ body })
                                                }
                                                editable={canEdit}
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
                            </fieldset>
                            {canEdit &&
                                activeGroup !== 'appearance' &&
                                isActiveGroupDirty && (
                                    <div
                                        data-admin-settings-savebar
                                        role="region"
                                        aria-label={t(
                                            'settings.saveBar.unsaved',
                                        )}
                                    >
                                        <span>
                                            {t('settings.saveBar.unsaved')}
                                        </span>
                                        {form.errors.group && (
                                            <p role="alert">
                                                {form.errors.group}
                                            </p>
                                        )}
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            disabled={form.processing}
                                            onClick={discardActiveGroup}
                                        >
                                            {t('common.discard')}
                                        </Button>
                                        <Button disabled={form.processing}>
                                            {form.processing
                                                ? t(
                                                      'settings.message_5b795f76d2',
                                                  )
                                                : t('common.save')}
                                        </Button>
                                    </div>
                                )}
                        </form>
                    </div>
                </div>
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
