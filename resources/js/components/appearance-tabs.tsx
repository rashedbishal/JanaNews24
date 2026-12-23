import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();
    const { t, locale, setLocale } = useT();

    const themes: {
        value: Appearance;
        icon: LucideIcon;
        label: string;
    }[] = [
        { value: 'light', icon: Sun, label: t('settings.theme.light') },
        { value: 'dark', icon: Moon, label: t('settings.theme.dark') },
        { value: 'system', icon: Monitor, label: t('settings.theme.system') },
    ];
    const languages = [
        { value: 'bn', label: t('common.localeBangla') },
        { value: 'en', label: t('common.localeEnglish') },
    ] as const;

    return (
        <div
            data-admin-appearance-options
            className={cn('grid gap-6', className)}
            {...props}
        >
            <fieldset className="space-y-3">
                <legend className="text-sm font-semibold">
                    {t('settings.theme.title')}
                </legend>
                <div className="grid gap-3 sm:grid-cols-3">
                    {themes.map(({ value, icon: Icon, label }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={appearance === value}
                            data-selected={appearance === value}
                            onClick={() => updateAppearance(value)}
                        >
                            <Icon aria-hidden="true" />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>
            </fieldset>
            <fieldset className="space-y-3">
                <legend className="text-sm font-semibold">
                    {t('settings.language.title')}
                </legend>
                <p className="text-sm text-muted-foreground">
                    {t('settings.language.description')}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                    {languages.map(({ value, label }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={locale === value}
                            data-selected={locale === value}
                            onClick={() => {
                                if (locale !== value) {
                                    setLocale(value);
                                }
                            }}
                        >
                            <span>{label}</span>
                        </button>
                    ))}
                </div>
            </fieldset>
        </div>
    );
}
