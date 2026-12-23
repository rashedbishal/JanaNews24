import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatRelativeTime } from '@/pages/admin/comments';

describe('formatRelativeTime', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('formats past timestamps using the selected locale', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T12:00:00.000Z'));

        expect(formatRelativeTime('2026-01-01T11:58:00.000Z', 'en')).toBe(
            '2 minutes ago',
        );
        expect(formatRelativeTime('2026-01-01T11:58:00.000Z', 'bn')).toBe(
            new Intl.RelativeTimeFormat('bn', { numeric: 'auto' }).format(
                -2,
                'minute',
            ),
        );
    });

    it('falls back to the original value for invalid timestamps', () => {
        expect(formatRelativeTime('not-a-date', 'en')).toBe('not-a-date');
    });
});
