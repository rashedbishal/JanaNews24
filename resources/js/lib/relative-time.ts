export function formatRelativeTime(
    value: Date | string,
    locale: 'bn' | 'en',
    now: number = Date.now(),
): string {
    const timestamp =
        value instanceof Date ? value.getTime() : Date.parse(value);

    if (!Number.isFinite(timestamp)) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    const difference = timestamp - now;
    const seconds = Math.round(difference / 1000);
    const absoluteSeconds = Math.abs(seconds);
    const relative: [number, Intl.RelativeTimeFormatUnit] =
        absoluteSeconds < 60
            ? [seconds, 'second']
            : absoluteSeconds < 3600
              ? [Math.round(seconds / 60), 'minute']
              : absoluteSeconds < 86400
                ? [Math.round(seconds / 3600), 'hour']
                : [Math.round(seconds / 86400), 'day'];

    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
        ...relative,
    );
}
