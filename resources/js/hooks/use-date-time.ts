import { usePage } from '@inertiajs/react';
import { formatDateTime } from '@/lib/bangla';
import type { DayPeriod } from '@/types/bangla';

/** Public date and time, using the site's configured day periods. */
export function useDateTime(): (value: Date | string) => string {
    const { publicSite } = usePage<{
        publicSite?: { day_periods?: DayPeriod[] };
    }>().props;

    return (value) => formatDateTime(value, publicSite?.day_periods);
}
