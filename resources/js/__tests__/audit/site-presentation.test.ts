import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dhakaDateTimeToUtc, utcToDhakaDateTime } from '@/lib/dhaka-datetime';

describe('site-presentation frontend audit regressions', () => {
    it('converts Dhaka datetime-local values to UTC and back', () => {
        expect(dhakaDateTimeToUtc('2026-12-21T10:00')).toBe(
            '2026-12-21T04:00:00.000Z',
        );
        expect(utcToDhakaDateTime('2026-12-21T04:00:00.000Z')).toBe(
            '2026-12-21T10:00',
        );
    });

    it('exposes and reads the public numeral setting', () => {
        const source = readFileSync(
            'app/Domains/Settings/Services/PublicSiteSettings.php',
            'utf8',
        );
        const hook = readFileSync(
            'resources/js/hooks/use-public-format.ts',
            'utf8',
        );

        expect(source).toContain("'numerals'");
        expect(source).toContain('display.numerals');
        expect(hook).toContain('publicSite');
        expect(hook).toContain('numerals');
    });

    it('uses the live home:v2 cache key in the homepage builder', () => {
        const source = readFileSync(
            'app/Domains/Homepage/Services/HomepageBuilder.php',
            'utf8',
        );

        expect(source).toContain("public const CACHE_KEY = 'home:v2'");
    });
});
