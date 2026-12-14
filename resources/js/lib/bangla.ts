import type { DayPeriod } from '@/types/bangla';

const TIMEZONE = 'Asia/Dhaka';

const MONTHS = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
] as const;

const WEEKDAYS = [
    'রবিবার',
    'সোমবার',
    'মঙ্গলবার',
    'বুধবার',
    'বৃহস্পতিবার',
    'শুক্রবার',
    'শনিবার',
] as const;

const BONGABDO_MONTHS = [
    'বৈশাখ',
    'জ্যৈষ্ঠ',
    'আষাঢ়',
    'শ্রাবণ',
    'ভাদ্র',
    'আশ্বিন',
    'কার্তিক',
    'অগ্রহায়ণ',
    'পৌষ',
    'মাঘ',
    'ফাল্গুন',
    'চৈত্র',
] as const;

export const DEFAULT_DAY_PERIODS: DayPeriod[] = [
    { label: 'ভোর', start: '04:00', end: '05:59' },
    { label: 'সকাল', start: '06:00', end: '11:59' },
    { label: 'দুপুর', start: '12:00', end: '14:59' },
    { label: 'বিকেল', start: '15:00', end: '17:59' },
    { label: 'সন্ধ্যা', start: '18:00', end: '19:59' },
    { label: 'রাত', start: '20:00', end: '03:59' },
];

const dhakaDateTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});

type DateParts = {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    weekday: number;
};

function parseDate(value: Date | string): Date {
    const date =
        value instanceof Date ? new Date(value.getTime()) : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    return date;
}

function getDateParts(value: Date | string): DateParts {
    const date = parseDate(value);
    const parts = dhakaDateTime.formatToParts(date);
    const numericPart = (type: Intl.DateTimeFormatPartTypes): number => {
        const part = parts.find((value) => value.type === type)?.value;

        if (part === undefined) {
            throw new RangeError(`Missing ${type} in Dhaka date formatting.`);
        }

        return Number(part);
    };
    const year = numericPart('year');
    const month = numericPart('month');
    const day = numericPart('day');

    return {
        year,
        month,
        day,
        hour: numericPart('hour'),
        minute: numericPart('minute'),
        second: numericPart('second'),
        weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
    };
}

function pad(value: number, length = 2): string {
    return String(value).padStart(length, '0');
}

export function toBanglaDigits(value: string | number): string {
    return String(value).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]);
}

export function formatDate(value: Date | string, format = 'd F Y'): string {
    const parts = getDateParts(value);
    const monthName = MONTHS[parts.month - 1];
    const weekdayName = WEEKDAYS[parts.weekday];
    const tokens: Record<string, string> = {
        d: pad(parts.day),
        D: weekdayName,
        F: monthName,
        G: String(parts.hour),
        H: pad(parts.hour),
        g: String(parts.hour % 12 || 12),
        h: pad(parts.hour % 12 || 12),
        i: pad(parts.minute),
        j: String(parts.day),
        l: weekdayName,
        M: monthName,
        m: pad(parts.month),
        n: String(parts.month),
        s: pad(parts.second),
        y: pad(parts.year % 100),
        Y: String(parts.year),
    };

    let formatted = '';

    for (let index = 0; index < format.length; index += 1) {
        const token = format[index];

        if (token === '\\' && index + 1 < format.length) {
            formatted += format[index + 1];
            index += 1;
            continue;
        }

        formatted += tokens[token] ?? token;
    }

    return toBanglaDigits(formatted);
}

function clockMinutes(value: string): number {
    const match = /^(?:([01]\d|2[0-3])):([0-5]\d)$/.exec(value);

    if (!match) {
        throw new RangeError(`Invalid day-period clock time: ${value}`);
    }

    return Number(match[1]) * 60 + Number(match[2]);
}

function periodAt(
    localMinutes: number,
    dayPeriods: readonly DayPeriod[],
): DayPeriod | undefined {
    return dayPeriods.find((period) => {
        if (period.label.trim() === '') {
            throw new RangeError('Day-period labels must not be empty.');
        }

        const start = clockMinutes(period.start);
        const end = clockMinutes(period.end);

        return start <= end
            ? localMinutes >= start && localMinutes <= end
            : localMinutes >= start || localMinutes <= end;
    });
}

/** The day period (in Dhaka time) and the 12-hour clock of a timestamp. */
export function toDayPeriodTime(
    value: Date | string,
    dayPeriods: readonly DayPeriod[] = DEFAULT_DAY_PERIODS,
): { period: string; clock: string } {
    const parts = getDateParts(value);
    const period = periodAt(parts.hour * 60 + parts.minute, dayPeriods);

    if (!period) {
        throw new RangeError(
            `No day-period setting covers local time ${pad(parts.hour)}:${pad(parts.minute)}.`,
        );
    }

    return {
        period: period.label,
        clock: toBanglaDigits(`${parts.hour % 12 || 12}:${pad(parts.minute)}`),
    };
}

export function formatTime(
    value: Date | string,
    dayPeriods: readonly DayPeriod[] = DEFAULT_DAY_PERIODS,
): string {
    const { period, clock } = toDayPeriodTime(value, dayPeriods);

    return `${period} ${clock} মিনিট`;
}

/** "১৪ ডিসেম্বর ২০২৬, দুপুর ১২:২৮" — the one date and time style of the site. */
export function formatDateTime(
    value: Date | string,
    dayPeriods: readonly DayPeriod[] = DEFAULT_DAY_PERIODS,
): string {
    let time: { period: string; clock: string };

    try {
        time = toDayPeriodTime(value, dayPeriods);
    } catch {
        // Configured periods may leave a gap; a date must still render.
        time = toDayPeriodTime(value);
    }

    return `${formatDate(value, 'j F Y')}, ${time.period} ${time.clock}`;
}

export function formatRelative(value: Date | string): string {
    const timestamp = parseDate(value).getTime();
    const difference = timestamp - Date.now();
    const seconds = Math.floor(Math.abs(difference) / 1000);

    if (seconds >= 86400) {
        return formatDate(value);
    }

    if (seconds < 60) {
        return 'এখন';
    }

    const [amount, unit] =
        seconds < 3600
            ? [Math.floor(seconds / 60), 'মিনিট']
            : [Math.floor(seconds / 3600), 'ঘণ্টা'];

    return `${toBanglaDigits(amount)} ${unit}${difference > 0 ? ' পরে' : ' আগে'}`;
}

export function formatCurrency(amount: number): string {
    if (!Number.isFinite(amount)) {
        throw new RangeError('Currency amount must be a finite number.');
    }

    const formatted = new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
        numberingSystem: 'latn',
        useGrouping: true,
    }).format(Math.abs(amount));
    const sign = amount < 0 ? '-' : '';

    return `৳ ${toBanglaDigits(`${sign}${formatted}`)}`;
}

function isLeapYear(year: number): boolean {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function toBongabdo(value: Date | string): string {
    const { year, month, day } = getDateParts(value);
    const gregorianStartYear =
        month > 4 || (month === 4 && day >= 14) ? year : year - 1;
    const banglaYear = gregorianStartYear - 593;
    const yearStart = Date.UTC(gregorianStartYear, 3, 14);
    const localDate = Date.UTC(year, month - 1, day);
    let daysSinceYearStart = Math.floor((localDate - yearStart) / 86400000);
    const monthLengths = [
        31,
        31,
        31,
        31,
        31,
        31,
        30,
        30,
        30,
        30,
        isLeapYear(gregorianStartYear + 1) ? 30 : 29,
        30,
    ];

    for (let index = 0; index < monthLengths.length; index += 1) {
        const monthLength = monthLengths[index];

        if (daysSinceYearStart < monthLength) {
            return `${toBanglaDigits(daysSinceYearStart + 1)} ${BONGABDO_MONTHS[index]} ${toBanglaDigits(banglaYear)}`;
        }

        daysSinceYearStart -= monthLength;
    }

    throw new RangeError(
        'Could not resolve the date in the revised Bangladesh calendar.',
    );
}
