import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtureData from '../../../../tests/fixtures/bangla-dates.json';
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatRelative,
    formatTime,
    toBanglaDigits,
    toBongabdo,
} from '../bangla';
import type { DayPeriod } from '@/types/bangla';

type BanglaFixture = {
    now: string;
    day_periods: DayPeriod[];
    timestamps: {
        utc: string;
        date: string;
        time: string;
        bongabdo: string;
        relative?: string;
    }[];
    digit_cases: { value: string; expected: string }[];
    currency_cases: { amount: number; expected: string }[];
    weekday_cases: { utc: string; expected: string }[];
};

const fixture = fixtureData as BanglaFixture;

describe('Bangla formatting', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(fixture.now));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('matches the shared date, time, relative and Bongabdo fixture', () => {
        expect(fixture.timestamps.length).toBeGreaterThanOrEqual(20);

        for (const timestamp of fixture.timestamps) {
            expect(formatDate(timestamp.utc)).toBe(timestamp.date);
            expect(formatTime(timestamp.utc, fixture.day_periods)).toBe(
                timestamp.time,
            );
            expect(toBongabdo(timestamp.utc)).toBe(timestamp.bongabdo);

            if (timestamp.relative !== undefined) {
                expect(formatRelative(timestamp.utc)).toBe(timestamp.relative);
            }
        }
    });

    it('formats digits and South Asian currency grouping from the shared fixture', () => {
        for (const testCase of fixture.digit_cases) {
            expect(toBanglaDigits(testCase.value)).toBe(testCase.expected);
        }

        for (const testCase of fixture.currency_cases) {
            expect(formatCurrency(testCase.amount)).toBe(testCase.expected);
        }

        for (const testCase of fixture.weekday_cases) {
            expect(formatDate(testCase.utc, 'l')).toBe(testCase.expected);
        }
    });

    it('supports date weekday tokens and configured day periods', () => {
        expect(formatDate('2026-12-10T08:30:00Z', 'l, d F Y')).toBe(
            'বৃহস্পতিবার, ১০ ডিসেম্বর ২০২৬',
        );
        expect(
            formatTime('2026-12-10T08:30:00Z', [
                { label: 'বিশেষ সময়', start: '00:00', end: '23:59' },
            ]),
        ).toBe('বিশেষ সময় ২:৩০ মিনিট');
    });
});

describe('formatDateTime', () => {
    it('writes the date with the Bangla day period', () => {
        expect(formatDateTime('2026-12-14T06:28:00Z')).toBe(
            '১৪ ডিসেম্বর ২০২৬, দুপুর ১২:২৮',
        );
    });

    it('falls back to the default periods when none covers the time', () => {
        expect(formatDateTime('2026-12-14T06:28:00Z', [])).toBe(
            '১৪ ডিসেম্বর ২০২৬, দুপুর ১২:২৮',
        );
    });
});
