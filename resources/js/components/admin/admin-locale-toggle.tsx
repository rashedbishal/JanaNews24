import { useEffect } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useT } from '@/i18n';

export function AdminLocaleToggle() {
    const { t, locale, setLocale } = useT();

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    function selectLocale(value: string): void {
        if ((value === 'bn' || value === 'en') && value !== locale) {
            setLocale(value);
        }
    }

    return (
        <ToggleGroup
            type="single"
            value={locale}
            data-admin-locale-toggle
            onValueChange={selectLocale}
            aria-label={t('common.language')}
            variant="outline"
            size="sm"
            className="shrink-0"
        >
            <ToggleGroupItem
                value="bn"
                aria-label={t('common.localeBangla')}
                className="min-w-9 px-2"
            >
                {t('common.localeBanglaShort')}
            </ToggleGroupItem>
            <ToggleGroupItem
                value="en"
                aria-label={t('common.localeEnglish')}
                className="min-w-9 px-2"
            >
                {t('common.localeEnglishShort')}
            </ToggleGroupItem>
        </ToggleGroup>
    );
}
