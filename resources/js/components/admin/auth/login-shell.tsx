import { useEffect, useState, type ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useT } from '@/i18n';
import type { LoginBackground } from '@/types/auth';
import type { LayoutVariant } from '@/hooks/use-layout-variant';

export const bundledLoginBackground: LoginBackground = {
    url: '/Gemini_Generated_Image_d0da5d43ba130c6e%20copy.jpg.jpeg',
    srcset: null,
    width: 1344,
    height: 756,
    focalX: 30,
    focalY: 70,
    zoom: 1,
    isDefault: true,
};

type Props = {
    variant: LayoutVariant;
    background: LoginBackground;
    children?: ReactNode;
    headerAction?: ReactNode;
    onBackgroundError?: () => void;
    fullHeight?: boolean;
    showImageImmediately?: boolean;
    /** Makes the form area the target of a skip link (real pages only, not previews). */
    mainId?: string;
};

export function LoginShell({
    variant,
    background,
    children,
    headerAction,
    onBackgroundError,
    fullHeight = true,
    showImageImmediately = false,
    mainId,
}: Props) {
    const { t } = useT();
    const siteName = t('auth.siteName');
    const year = new Date().getFullYear();
    const [imageUrl, setImageUrl] = useState(background.url);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [fallbackTried, setFallbackTried] = useState(background.isDefault);

    useEffect(() => {
        setImageUrl(background.url);
        setImageLoaded(false);
        setFallbackTried(background.isDefault);
    }, [background.url, background.isDefault]);

    function handleImageError(): void {
        if (!fallbackTried && !background.isDefault) {
            setFallbackTried(true);
            setImageUrl(bundledLoginBackground.url);
            setImageLoaded(false);
            onBackgroundError?.();

            return;
        }

        setImageUrl('');
        onBackgroundError?.();
    }

    return (
        <div
            className={`${fullHeight ? 'min-h-svh' : 'h-full min-h-full'} bg-background text-foreground ${
                variant === 'split'
                    ? 'grid grid-cols-[55fr_45fr]'
                    : 'flex flex-col'
            }`}
        >
            {variant === 'split' && (
                <aside
                    aria-label={t('auth.brandPanel')}
                    className={`relative ${fullHeight ? 'min-h-svh' : 'h-full min-h-full'} overflow-hidden bg-muted`}
                >
                    <div className="absolute inset-0 size-full">
                        {imageUrl && (
                            <>
                                {!imageLoaded && (
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 animate-pulse bg-muted"
                                    />
                                )}
                                <img
                                    src={imageUrl}
                                    srcSet={
                                        imageUrl === background.url
                                            ? (background.srcset ?? undefined)
                                            : undefined
                                    }
                                    sizes="(min-width: 1024px) 55vw, 100vw"
                                    alt=""
                                    width={background.width ?? 1344}
                                    height={background.height ?? 756}
                                    fetchPriority="high"
                                    decoding="async"
                                    onLoad={() => setImageLoaded(true)}
                                    onError={handleImageError}
                                    style={{
                                        objectPosition: `${background.focalX}% ${background.focalY}%`,
                                        transform: `scale(${background.zoom})`,
                                        transformOrigin: `${background.focalX}% ${background.focalY}%`,
                                    }}
                                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-150 motion-reduce:transition-none ${
                                        imageLoaded || showImageImmediately
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                    }`}
                                />
                            </>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-b from-transparent to-black/65" />
                        <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-8 text-white xl:p-12">
                            <AppLogoIcon
                                className="size-12 shrink-0 brightness-0 invert"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <p className="text-xl leading-relaxed font-semibold">
                                    {siteName}
                                </p>
                                <p className="text-sm leading-relaxed text-white/90">
                                    {t('auth.brandTagline')}
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>
            )}

            <section
                className={`flex ${fullHeight ? 'min-h-svh' : 'h-full min-h-full'} flex-col bg-background ${
                    variant === 'stacked' ? 'w-full' : ''
                }`}
            >
                <header className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-10">
                    <div
                        className={`flex min-w-0 items-center gap-3 ${
                            variant === 'stacked' ? '' : 'invisible'
                        }`}
                    >
                        <AppLogoIcon className="size-9 shrink-0" />
                        <span className="truncate text-base leading-relaxed font-semibold">
                            {siteName}
                        </span>
                    </div>
                    {headerAction}
                </header>

                <main
                    id={mainId}
                    tabIndex={mainId ? -1 : undefined}
                    className="flex flex-1 items-center justify-center px-5 py-8 focus:outline-none sm:px-8 lg:px-10"
                >
                    <div className="w-full max-w-[400px] space-y-7">
                        {children}
                    </div>
                </main>

                <footer className="px-5 py-5 text-center text-xs leading-relaxed text-muted-foreground sm:px-8 lg:px-10">
                    {t('auth.copyright', { year, siteName })}
                </footer>
            </section>
        </div>
    );
}
