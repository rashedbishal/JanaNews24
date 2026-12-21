import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
import { useT } from '@/i18n';
import type { AuthLayoutProps } from '@/types';

const brandImage = '/Gemini_Generated_Image_d0da5d43ba130c6e%20copy.jpg.jpeg';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { t } = useT();
    const siteName = t('auth.siteName');
    const year = new Date().getFullYear();
    const [hasPhoto, setHasPhoto] = useState(true);

    return (
        <div className="min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[55fr_45fr]">
            <aside
                aria-label={t('auth.brandPanel')}
                className="relative hidden min-h-svh overflow-hidden bg-muted lg:block"
            >
                <div className="absolute inset-x-0 top-1/2 mx-auto h-[min(100svh,756px)] w-full max-w-[1344px] -translate-y-1/2">
                    {hasPhoto && (
                        <>
                            <picture className="absolute inset-0">
                                <source
                                    media="(min-width: 1024px)"
                                    srcSet={brandImage}
                                />
                                <img
                                    alt=""
                                    width={1344}
                                    height={756}
                                    fetchPriority="high"
                                    decoding="async"
                                    onError={() => setHasPhoto(false)}
                                    className="h-full w-full object-cover object-[30%_70%]"
                                />
                            </picture>
                            <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-b from-transparent to-black/65" />
                        </>
                    )}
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

            <section className="flex min-h-svh flex-col bg-background">
                <header className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:justify-end lg:px-10">
                    <div className="flex min-w-0 items-center gap-3 lg:hidden">
                        <AppLogoIcon className="size-9 shrink-0" />
                        <span className="truncate text-base leading-relaxed font-semibold">
                            {siteName}
                        </span>
                    </div>
                    <AdminLocaleToggle />
                </header>

                <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-10">
                    <div className="w-full max-w-[400px] space-y-7">
                        <div className="space-y-3">
                            <AppLogoIcon
                                className="mb-5 hidden size-10 lg:block"
                                aria-hidden="true"
                            />
                            <h1 className="text-2xl leading-relaxed font-semibold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        </div>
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
