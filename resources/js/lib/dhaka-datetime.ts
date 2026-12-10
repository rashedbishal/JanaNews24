const TIME_ZONE = 'Asia/Dhaka';

type DateParts = {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
};

function partsInDhaka(date: Date): DateParts {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date);
    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value]),
    );

    return {
        year: Number(values.year),
        month: Number(values.month),
        day: Number(values.day),
        hour: Number(values.hour),
        minute: Number(values.minute),
    };
}

function dhakaOffsetMilliseconds(date: Date): number {
    const parts = partsInDhaka(date);
    const localAsUtc = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
    );

    return localAsUtc - date.getTime();
}

export function utcToDhakaDateTime(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const parts = partsInDhaka(date);
    const pad = (part: number) => String(part).padStart(2, '0');

    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

export function dhakaDateTimeToUtc(value: string): string | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);

    if (!match) {
        return null;
    }

    const [, yearValue, monthValue, dayValue, hourValue, minuteValue] = match;
    const parts = {
        year: Number(yearValue),
        month: Number(monthValue),
        day: Number(dayValue),
        hour: Number(hourValue),
        minute: Number(minuteValue),
    };
    const localAsUtc = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
    );
    const check = new Date(localAsUtc);

    if (
        check.getUTCFullYear() !== parts.year ||
        check.getUTCMonth() + 1 !== parts.month ||
        check.getUTCDate() !== parts.day ||
        check.getUTCHours() !== parts.hour ||
        check.getUTCMinutes() !== parts.minute
    ) {
        return null;
    }

    let instant = localAsUtc;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        instant = localAsUtc - dhakaOffsetMilliseconds(new Date(instant));
    }

    return new Date(instant).toISOString();
}
