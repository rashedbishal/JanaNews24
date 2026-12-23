import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '@/lib/relative-time';

describe('formatRelativeTime', () => {
    it('formats relative values in the requested admin locale', () => {
        const now = Date.parse('2026-01-01T12:00:00.000Z');

        expect(formatRelativeTime('2026-01-01T11:55:00.000Z', 'en', now)).toBe(
            '5 minutes ago',
        );
        expect(
            formatRelativeTime('2026-01-01T11:55:00.000Z', 'bn', now),
        ).toContain('মিনিট');
    });

    it('reports invalid timestamps instead of presenting a success-shaped value', () => {
        expect(() => formatRelativeTime('not-a-date', 'en')).toThrow(
            RangeError,
        );
    });
});
