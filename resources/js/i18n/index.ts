import { router, usePage } from '@inertiajs/react';
import { update as updateAdminLocale } from '@/routes/admin/locale';
import {
    formatDate as formatBanglaDate,
    formatTime as formatBanglaTime,
    toBanglaDigits,
} from '@/lib/bangla';
import { bn } from './bn';
import { en, type TranslationKey } from './en';
import type { DayPeriod } from '@/types/bangla';

export type { TranslationKey } from './en';
export type Locale = 'bn' | 'en';
export type TranslationParams = Record<string, string | number>;

const translations: Record<Locale, Record<TranslationKey, string>> = { bn, en };

function interpolate(
    message: string,
    params: TranslationParams,
    locale: Locale,
): string {
    return message.replace(
        /\{([a-zA-Z0-9_]+)\}/g,
        (placeholder, key: string) => {
            const value = params[key];

            if (value === undefined) {
                return placeholder;
            }

            return locale === 'bn' && typeof value === 'number'
                ? toBanglaDigits(value)
                : String(value);
        },
    );
}

export function t(
    key: TranslationKey,
    params: TranslationParams = {},
    locale: Locale = 'bn',
): string {
    return interpolate(translations[locale][key], params, locale);
}

function formatEnglishDate(value: Date | string): string {
    const date = value instanceof Date ? value : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function formatEnglishTime(value: Date | string): string {
    const date = value instanceof Date ? value : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).format(date);
}

export function useT() {
    const { adminLocale, dayPeriods } = usePage<{
        adminLocale?: Locale;
        dayPeriods?: DayPeriod[];
    }>().props;
    const locale = adminLocale ?? 'bn';

    const formatConfiguredBanglaTime = (value: Date | string) => {
        if (!dayPeriods) {
            throw new Error(
                'Admin formatting requires configured day periods.',
            );
        }

        return formatBanglaTime(value, dayPeriods);
    };

    const translate = (key: TranslationKey, params?: TranslationParams) =>
        t(key, params, locale);
    const setLocale = (nextLocale: Locale) => {
        router.patch(
            updateAdminLocale(),
            { locale: nextLocale },
            { preserveScroll: true, preserveState: true },
        );
    };

    return {
        t: translate,
        locale,
        setLocale,
        formatDate: (value: Date | string) =>
            locale === 'bn'
                ? formatBanglaDate(value)
                : formatEnglishDate(value),
        formatTime: (value: Date | string) =>
            locale === 'bn'
                ? formatConfiguredBanglaTime(value)
                : formatEnglishTime(value),
        formatDateTime: (value: Date | string) =>
            locale === 'bn'
                ? `${formatBanglaDate(value)} ${formatConfiguredBanglaTime(value)}`
                : `${formatEnglishDate(value)}, ${formatEnglishTime(value)}`,
        formatNumber: (value: number, options?: Intl.NumberFormatOptions) => {
            if (!Number.isFinite(value)) {
                throw new RangeError('Number value must be finite.');
            }

            const formatted = new Intl.NumberFormat(
                locale === 'bn' ? 'en-IN' : 'en-US',
                { ...options, numberingSystem: 'latn' },
            ).format(value);

            return locale === 'bn' ? toBanglaDigits(formatted) : formatted;
        },
    };
}
