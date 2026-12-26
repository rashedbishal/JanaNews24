import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
    type PointerEvent,
} from 'react';
import { useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { AdminAnimatedTabs } from '@/components/admin/animated-tabs';
import InputError from '@/components/input-error';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import {
    LoginShell,
    bundledLoginBackground,
} from '@/components/admin/auth/login-shell';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n';
import login from '@/routes/login';
import { update as updateSettings } from '@/routes/admin/settings';
import type { LoginBackground } from '@/types/auth';
import {
    backgroundFromMedia,
    DEFAULT_FOCAL_POINT,
    DEFAULT_ZOOM,
    formatFileSize,
    getImageSizeWarning,
    getPreviewScale,
    loginBackgroundSettingsAreDirty,
    loginBackgroundUpdatePayload,
    MAX_ZOOM,
    MIN_ZOOM,
    ZOOM_STEP,
    clampZoom,
    moveFocalPoint,
    removeLoginBackgroundImage,
    type FocalPoint,
} from '@/lib/login-background';

type AppearanceSettings = {
    login_background_media_id: number | null;
    login_background_focal_x: number;
    login_background_focal_y: number;
    login_background_zoom: number;
};

const FOCAL_POSITIONS = [
    { key: 'top-left', x: 0, y: 0 },
    { key: 'top', x: 50, y: 0 },
    { key: 'top-right', x: 100, y: 0 },
    { key: 'left', x: 0, y: 50 },
    { key: 'center', x: 50, y: 50 },
    { key: 'right', x: 100, y: 50 },
    { key: 'bottom-left', x: 0, y: 100 },
    { key: 'bottom', x: 50, y: 100 },
    { key: 'bottom-right', x: 100, y: 100 },
] as const;

type FormData = {
    group: 'appearance';
    settings: { appearance: AppearanceSettings };
};

type Props = {
    canEdit: boolean;
    settings: AppearanceSettings;
    loginBackground: LoginBackground;
    loginBackgroundMedia: MediaPickerItem | null;
};

type PreviewDevice = {
    key: 'desktop' | 'laptop' | 'phone';
    width: number;
    height: number;
    variant: 'split' | 'stacked';
};

const PREVIEW_DEVICES: PreviewDevice[] = [
    { key: 'desktop', width: 1920, height: 1080, variant: 'split' },
    { key: 'laptop', width: 1366, height: 768, variant: 'split' },
    { key: 'phone', width: 390, height: 844, variant: 'stacked' },
];

const CROP_ASPECT_RATIOS = {
    desktop: (1920 * 0.55) / 756,
    laptop: (1366 * 0.55) / 756,
};

type PreviewTab = 'all' | PreviewDevice['key'];

function StaticLocaleSwitch() {
    const { t, locale } = useT();

    return (
        <div
            aria-hidden="true"
            className="flex items-center rounded-md border bg-background p-1 text-xs"
        >
            <span
                className={`rounded px-2 py-1 ${
                    locale === 'bn'
                        ? 'bg-muted font-medium'
                        : 'text-muted-foreground'
                }`}
            >
                {t('common.localeBanglaShort')}
            </span>
            <span
                className={`rounded px-2 py-1 ${
                    locale === 'en'
                        ? 'bg-muted font-medium'
                        : 'text-muted-foreground'
                }`}
            >
                {t('common.localeEnglishShort')}
            </span>
        </div>
    );
}

function StaticLoginForm() {
    const { t } = useT();

    return (
        <div className="space-y-5">
            <div className="space-y-3">
                <AppLogoIcon className="mb-4 size-10" aria-hidden="true" />
                <h1 className="text-2xl leading-relaxed font-semibold tracking-tight">
                    {t('auth.loginTitle')}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {t('auth.loginDescription')}
                </p>
            </div>
            <div className="grid gap-4">
                <div className="grid gap-2">
                    <span className="text-sm font-medium">
                        {t('auth.emailOrPhone')}
                    </span>
                    <div className="h-11 rounded-lg border bg-background px-3 py-2 text-sm text-muted-foreground/70">
                        {t('auth.emailOrPhone')}
                    </div>
                </div>
                <div className="grid gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                            {t('auth.password')}
                        </span>
                        <span className="text-sm text-primary">
                            {t('auth.forgotPassword')}
                        </span>
                    </div>
                    <div className="h-11 rounded-lg border bg-background px-3 py-2 text-sm text-muted-foreground/70">
                        {t('auth.password')}
                    </div>
                </div>
                <div className="flex min-h-11 items-center gap-3 text-sm">
                    <span
                        className="size-5 rounded border"
                        aria-hidden="true"
                    />
                    {t('auth.rememberLogin')}
                </div>
                <div className="flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground">
                    {t('auth.login')}
                </div>
            </div>
        </div>
    );
}

function DevicePreview({
    device,
    background,
    onBackgroundError,
}: {
    device: PreviewDevice;
    background: LoginBackground;
    onBackgroundError: () => void;
}) {
    const { t } = useT();
    const containerRef = useRef<HTMLDivElement>(null);
    const [availableWidth, setAvailableWidth] = useState(0);
    const scale = getPreviewScale(device.width, availableWidth);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            setAvailableWidth(entry.contentRect.width);
        });
        observer.observe(container);

        return () => observer.disconnect();
    }, []);

    return (
        <figure className="min-w-0">
            <figcaption
                data-admin-device-caption
                className="mb-2 text-sm font-medium"
            >
                {t(`settings.loginBackground.device.${device.key}`, {
                    width: device.width,
                    height: device.height,
                })}
            </figcaption>
            <div ref={containerRef} className="w-full overflow-hidden">
                {scale > 0 ? (
                    <div
                        data-admin-device-frame={device.key}
                        className={`relative mx-auto overflow-hidden border bg-background ${
                            device.key === 'phone'
                                ? 'rounded-[28px] border-4'
                                : device.key === 'laptop'
                                  ? 'rounded-md border-b-8'
                                  : 'rounded-lg border-4'
                        }`}
                        style={{
                            width: device.width * scale,
                            height: device.height * scale,
                        }}
                    >
                        <div
                            aria-hidden="true"
                            inert
                            className="pointer-events-none select-none"
                            style={{
                                width: device.width,
                                height: device.height,
                                transform: `scale(${scale})`,
                                transformOrigin: 'top left',
                            }}
                        >
                            <LoginShell
                                variant={device.variant}
                                background={background}
                                headerAction={<StaticLocaleSwitch />}
                                onBackgroundError={onBackgroundError}
                                fullHeight={false}
                                showImageImmediately
                            >
                                <StaticLoginForm />
                            </LoginShell>
                        </div>
                    </div>
                ) : (
                    <div
                        aria-hidden="true"
                        className="aspect-video animate-pulse rounded-lg bg-muted"
                    />
                )}
            </div>
        </figure>
    );
}

export default function LoginBackgroundSettings({
    canEdit,
    settings,
    loginBackground,
    loginBackgroundMedia,
}: Props) {
    const { t } = useT();
    const [baseline, setBaseline] = useState(settings);
    const [baselineMedia, setBaselineMedia] = useState(loginBackgroundMedia);
    const [selectedMedia, setSelectedMedia] = useState(loginBackgroundMedia);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [previewTab, setPreviewTab] = useState<PreviewTab>('all');
    const [previewFailed, setPreviewFailed] = useState(false);
    const [focalImageFailed, setFocalImageFailed] = useState(false);
    const dragging = useRef<{
        clientX: number;
        clientY: number;
        focal: FocalPoint;
    } | null>(null);
    const form = useForm<FormData>({
        group: 'appearance',
        settings: { appearance: settings },
    });
    const current = form.data.settings.appearance;
    const focal: FocalPoint = {
        x: current.login_background_focal_x,
        y: current.login_background_focal_y,
    };
    const zoom = current.login_background_zoom;
    const dirty = loginBackgroundSettingsAreDirty(current, baseline);

    useTrackUnsavedChanges(dirty && !form.processing);

    const background =
        current.login_background_media_id === baseline.login_background_media_id
            ? {
                  ...loginBackground,
                  focalX: focal.x,
                  focalY: focal.y,
                  zoom,
              }
            : current.login_background_media_id === null
              ? {
                    ...bundledLoginBackground,
                    focalX: focal.x,
                    focalY: focal.y,
                    zoom,
                }
              : selectedMedia?.id === current.login_background_media_id
                ? backgroundFromMedia(selectedMedia, focal.x, focal.y, zoom)
                : {
                      ...loginBackground,
                      focalX: focal.x,
                      focalY: focal.y,
                      zoom,
                  };
    useEffect(() => {
        setPreviewFailed(false);
    }, [background.url]);

    const focalImageUrl = focalImageFailed
        ? bundledLoginBackground.url
        : (selectedMedia?.url ?? loginBackground.url);
    const livePreviewBackground: LoginBackground = {
        ...background,
        url: focalImageUrl,
        srcset: null,
    };
    function updateFocalPoint(point: FocalPoint): void {
        form.setData('settings', {
            appearance: {
                ...current,
                login_background_focal_x: Math.max(0, Math.min(100, point.x)),
                login_background_focal_y: Math.max(0, Math.min(100, point.y)),
            },
        });
    }

    function updateZoom(value: number): void {
        form.setData('settings', {
            appearance: {
                ...current,
                login_background_zoom: clampZoom(value),
            },
        });
    }

    function updateMedia(media: MediaPickerItem | null): void {
        setSelectedMedia(media);
        setFocalImageFailed(false);
        form.setData('settings', {
            appearance: media
                ? {
                      ...current,
                      login_background_media_id: media.id,
                      login_background_focal_x: DEFAULT_FOCAL_POINT.x,
                      login_background_focal_y: DEFAULT_FOCAL_POINT.y,
                      login_background_zoom: DEFAULT_ZOOM,
                  }
                : removeLoginBackgroundImage(current),
        });
    }

    function handlePinKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
        if (
            !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                event.key,
            )
        ) {
            return;
        }

        event.preventDefault();
        updateFocalPoint(moveFocalPoint(focal, event.key));
    }

    function handlePointer(event: PointerEvent<HTMLDivElement>): void {
        if (event.type === 'pointerdown') {
            dragging.current = {
                clientX: event.clientX,
                clientY: event.clientY,
                focal,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
        } else if (
            event.type === 'pointerup' ||
            event.type === 'pointercancel'
        ) {
            dragging.current = null;

            return;
        } else if (!dragging.current) {
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        updateFocalPoint({
            x:
                dragging.current.focal.x -
                ((event.clientX - dragging.current.clientX) / rect.width) *
                    (100 / zoom),
            y:
                dragging.current.focal.y -
                ((event.clientY - dragging.current.clientY) / rect.height) *
                    (100 / zoom),
        });
    }

    function save(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const submitted = current;

        form.transform(() => loginBackgroundUpdatePayload(submitted));
        form.put(updateSettings().url, {
            preserveScroll: true,
            onSuccess: () => {
                setBaseline(submitted);
                setBaselineMedia(selectedMedia);
            },
        });
    }

    function discardChanges(): void {
        form.setData('settings', { appearance: baseline });
        setSelectedMedia(baselineMedia);
        setFocalImageFailed(false);
        form.clearErrors();
    }

    function handleImageSelection(
        selection: MediaPickerItem | MediaPickerItem[],
    ): void {
        const image = Array.isArray(selection) ? selection[0] : selection;

        if (image) {
            updateMedia(image);
        }
    }

    const warning = selectedMedia
        ? getImageSizeWarning(selectedMedia.width, selectedMedia.height)
        : false;
    const visibleDevices =
        previewTab === 'all'
            ? PREVIEW_DEVICES
            : PREVIEW_DEVICES.filter((device) => device.key === previewTab);
    const cropAspectRatio =
        previewTab === 'laptop'
            ? CROP_ASPECT_RATIOS.laptop
            : CROP_ASPECT_RATIOS.desktop;

    return (
        <>
            <form onSubmit={save} className="max-w-6xl space-y-6">
                <fieldset disabled={!canEdit} className="space-y-6">
                    <section className="space-y-3">
                        <h2 className="text-lg font-semibold">
                            {t('settings.loginBackground.title')}
                        </h2>
                        <div className="flex flex-wrap items-center gap-4 rounded-lg border p-4">
                            {selectedMedia ? (
                                <img
                                    src={
                                        focalImageFailed
                                            ? bundledLoginBackground.url
                                            : selectedMedia.url
                                    }
                                    alt=""
                                    width={selectedMedia.width ?? 160}
                                    height={selectedMedia.height ?? 100}
                                    onError={() => setFocalImageFailed(true)}
                                    className="h-24 w-40 rounded-md border object-contain"
                                />
                            ) : (
                                <img
                                    src={bundledLoginBackground.url}
                                    alt=""
                                    width={160}
                                    height={90}
                                    className="h-24 w-40 rounded-md border object-contain"
                                />
                            )}
                            <div className="min-w-0 flex-1 space-y-1 text-sm">
                                <p className="truncate font-medium">
                                    {selectedMedia
                                        ? selectedMedia.original_name
                                        : t(
                                              'settings.loginBackground.defaultName',
                                          )}
                                </p>
                                {selectedMedia && (
                                    <p className="text-muted-foreground">
                                        {selectedMedia.width ?? '—'} ×{' '}
                                        {selectedMedia.height ?? '—'} ·{' '}
                                        {(() => {
                                            const size = formatFileSize(
                                                selectedMedia.file_size,
                                            );

                                            return `${size.value} ${t(
                                                size.unit === 'mb'
                                                    ? 'settings.loginBackground.unitMb'
                                                    : 'settings.loginBackground.unitKb',
                                            )}`;
                                        })()}
                                    </p>
                                )}
                                <p className="text-muted-foreground">
                                    {t('settings.loginBackground.recommended')}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPickerOpen(true)}
                                >
                                    {t(
                                        selectedMedia
                                            ? 'settings.loginBackground.replace'
                                            : 'settings.loginBackground.choose',
                                    )}
                                </Button>
                                {selectedMedia && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => updateMedia(null)}
                                    >
                                        {t('settings.loginBackground.remove')}
                                    </Button>
                                )}
                            </div>
                        </div>
                        {warning && (
                            <p
                                role="status"
                                className="admin-warning-notice flex items-start gap-2 rounded-md border p-3 text-sm"
                            >
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0"
                                />
                                {t('settings.loginBackground.smallWarning')}
                            </p>
                        )}
                        <InputError
                            message={
                                form.errors[
                                    'settings.appearance.login_background_media_id'
                                ]
                            }
                        />
                    </section>

                    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)]">
                        <div className="w-full max-w-2xl space-y-3">
                            <h3 className="font-medium">
                                {t('settings.loginBackground.cropTitle')}
                            </h3>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {t('settings.loginBackground.cropHelp')}
                            </p>
                            <div
                                className="relative touch-none overflow-hidden rounded-lg border bg-muted"
                                style={{ aspectRatio: cropAspectRatio }}
                                onPointerDown={handlePointer}
                                onPointerMove={handlePointer}
                                onPointerUp={handlePointer}
                                onPointerCancel={handlePointer}
                            >
                                <img
                                    src={focalImageUrl}
                                    alt=""
                                    draggable={false}
                                    onError={() => setFocalImageFailed(true)}
                                    className="absolute inset-0 size-full object-cover select-none"
                                    style={{
                                        objectPosition: `${focal.x}% ${focal.y}%`,
                                        transform: `scale(${zoom})`,
                                        transformOrigin: `${focal.x}% ${focal.y}%`,
                                    }}
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 border-2 border-white/90 shadow-[inset_0_0_0_9999px_rgb(0_0_0_/_0.18)]"
                                />
                                <button
                                    type="button"
                                    aria-label={t(
                                        'settings.loginBackground.cropKeyboardLabel',
                                    )}
                                    onKeyDown={handlePinKeyDown}
                                    className="absolute inset-0 cursor-grab touch-none bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing"
                                />
                            </div>
                            {focalImageFailed && (
                                <p
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    {t(
                                        'settings.loginBackground.fallbackNotice',
                                    )}
                                </p>
                            )}
                            <label className="grid gap-2 text-sm font-medium">
                                <span className="flex items-center justify-between gap-3">
                                    {t('settings.loginBackground.zoom')}
                                    <span className="text-muted-foreground">
                                        {zoom.toFixed(1)}×
                                    </span>
                                </span>
                                <div className="flex items-center gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        aria-label={t(
                                            'settings.loginBackground.zoomOut',
                                        )}
                                        onClick={() =>
                                            updateZoom(zoom - ZOOM_STEP)
                                        }
                                    >
                                        −
                                    </Button>
                                    <input
                                        type="range"
                                        min={MIN_ZOOM}
                                        max={MAX_ZOOM}
                                        step={ZOOM_STEP}
                                        value={zoom}
                                        aria-label={t(
                                            'settings.loginBackground.zoom',
                                        )}
                                        onChange={(event) =>
                                            updateZoom(
                                                Number(
                                                    event.currentTarget.value,
                                                ),
                                            )
                                        }
                                        className="w-full accent-primary focus-visible:outline-2 focus-visible:outline-ring"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        aria-label={t(
                                            'settings.loginBackground.zoomIn',
                                        )}
                                        onClick={() =>
                                            updateZoom(zoom + ZOOM_STEP)
                                        }
                                    >
                                        +
                                    </Button>
                                </div>
                            </label>
                            <fieldset data-admin-focal-controls>
                                <legend>
                                    {t('settings.loginBackground.focalTitle')}
                                </legend>
                                <div>
                                    <label>
                                        <span>
                                            {t(
                                                'settings.loginBackground.focalX',
                                            )}
                                        </span>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            step={1}
                                            value={focal.x}
                                            onChange={(event) =>
                                                updateFocalPoint({
                                                    ...focal,
                                                    x: Number(
                                                        event.currentTarget
                                                            .value,
                                                    ),
                                                })
                                            }
                                        />
                                    </label>
                                    <label>
                                        <span>
                                            {t(
                                                'settings.loginBackground.focalY',
                                            )}
                                        </span>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            step={1}
                                            value={focal.y}
                                            onChange={(event) =>
                                                updateFocalPoint({
                                                    ...focal,
                                                    y: Number(
                                                        event.currentTarget
                                                            .value,
                                                    ),
                                                })
                                            }
                                        />
                                    </label>
                                </div>
                                <div
                                    role="group"
                                    aria-label={t(
                                        'settings.loginBackground.positionGrid',
                                    )}
                                >
                                    {FOCAL_POSITIONS.map(({ key, x, y }) => (
                                        <button
                                            key={key}
                                            type="button"
                                            aria-label={t(
                                                `settings.loginBackground.position.${key}`,
                                            )}
                                            aria-pressed={
                                                focal.x === x && focal.y === y
                                            }
                                            onClick={() =>
                                                updateFocalPoint({ x, y })
                                            }
                                        >
                                            <span aria-hidden="true" />
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                            <div className="flex flex-wrap items-center gap-3">
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.loginBackground.keyboardHelp')}
                                </p>
                            </div>
                            <InputError
                                message={
                                    form.errors[
                                        'settings.appearance.login_background_focal_x'
                                    ] ??
                                    form.errors[
                                        'settings.appearance.login_background_focal_y'
                                    ] ??
                                    form.errors[
                                        'settings.appearance.login_background_zoom'
                                    ]
                                }
                            />
                        </div>

                        <div className="min-w-0 space-y-3">
                            <div>
                                <h3 className="font-medium">
                                    {t('settings.loginBackground.previewTitle')}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    {t('settings.loginBackground.previewHelp')}
                                </p>
                            </div>
                            <AdminAnimatedTabs
                                role="tablist"
                                aria-label={t(
                                    'settings.loginBackground.previewDevices',
                                )}
                                data-admin-device-switcher
                                className="flex flex-wrap gap-1"
                            >
                                {(
                                    [
                                        'all',
                                        'desktop',
                                        'laptop',
                                        'phone',
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        role="tab"
                                        data-admin-tab-trigger
                                        aria-selected={previewTab === tab}
                                        onClick={() => setPreviewTab(tab)}
                                        className={`rounded-md px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-ring ${
                                            previewTab === tab
                                                ? 'bg-primary text-primary-foreground'
                                                : 'hover:bg-muted'
                                        }`}
                                    >
                                        {t(
                                            `settings.loginBackground.tab.${tab}`,
                                        )}
                                    </button>
                                ))}
                            </AdminAnimatedTabs>
                            {previewFailed && (
                                <p
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    {t(
                                        'settings.loginBackground.fallbackNotice',
                                    )}
                                </p>
                            )}
                            <div
                                key={previewTab}
                                data-admin-tab-content
                                className="grid min-w-0 gap-4"
                            >
                                {visibleDevices.map((device) => (
                                    <DevicePreview
                                        key={device.key}
                                        device={device}
                                        background={livePreviewBackground}
                                        onBackgroundError={() =>
                                            setPreviewFailed(true)
                                        }
                                    />
                                ))}
                            </div>
                        </div>
                    </section>

                    <p className="text-sm text-muted-foreground">
                        <a
                            href={login.store.url()}
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            {t('settings.loginBackground.privateWindow')}
                        </a>
                    </p>

                    {canEdit && (
                        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
                            <Button disabled={!dirty || form.processing}>
                                {form.processing && <Spinner />}
                                {form.processing
                                    ? t('settings.message_5b795f76d2')
                                    : t('common.save')}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={!dirty || form.processing}
                                onClick={discardChanges}
                            >
                                {t('settings.loginBackground.discard')}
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
                    )}
                </fieldset>
            </form>

            <MediaPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                type="image"
                onSelect={handleImageSelection}
            />
        </>
    );
}
