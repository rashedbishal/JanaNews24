import { usePage } from '@inertiajs/react';
import {
    formatCurrency as formatBanglaCurrency,
    formatDate as formatBanglaDate,
    formatDateTime as formatBanglaDateTime,
    formatRelative as formatBanglaRelative,
    formatTime as formatBanglaTime,
    toBanglaDigits,
    toBongabdo as toBanglaBongabdo,
    toDayPeriodTime as toBanglaDayPeriodTime,
} from '@/lib/bangla';
import type { PublicSite } from '@/types/public';

export function usePublicFormat() {
    const publicSite = usePage<{ publicSite?: PublicSite }>().props.publicSite;

    if (!publicSite) {
        throw new Error(
            'Public formatting requires shared public-site settings.',
        );
    }

    const { day_periods: dayPeriods, numerals } = publicSite;

    return {
        dayPeriods,
        digits: (value: string | number) => toBanglaDigits(value, numerals),
        formatCurrency: (amount: number) =>
            formatBanglaCurrency(amount, numerals),
        formatDate: (value: Date | string, format?: string) =>
            formatBanglaDate(value, format, numerals),
        formatDateTime: (value: Date | string) =>
            formatBanglaDateTime(value, dayPeriods, numerals),
        formatRelative: (value: Date | string) =>
            formatBanglaRelative(value, numerals),
        formatTime: (value: Date | string) =>
            formatBanglaTime(value, dayPeriods, numerals),
        toBongabdo: (value: Date | string) => toBanglaBongabdo(value, numerals),
        toDayPeriodTime: (value: Date | string) =>
            toBanglaDayPeriodTime(value, dayPeriods, numerals),
    };
}
