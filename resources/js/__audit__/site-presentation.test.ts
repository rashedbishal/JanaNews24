import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dhakaDateTimeToUtc, utcToDhakaDateTime } from '@/lib/dhaka-datetime';

const auditEnabled = process.env.RUN_AUDIT_TESTS === '1';

describe.skipIf(!auditEnabled)(
    '57D gated site-presentation frontend audit',
    () => {
        it('converts Dhaka datetime-local values to UTC and back', () => {
            expect(dhakaDateTimeToUtc('2026-12-21T10:00')).toBe(
                '2026-12-21T04:00:00.000Z',
            );
            expect(utcToDhakaDateTime('2026-12-21T04:00:00.000Z')).toBe(
                '2026-12-21T10:00',
            );
        });

        it('does not expose a public numerals setting in public-site props', () => {
            const source = readFileSync(
                'app/Domains/Settings/Services/PublicSiteSettings.php',
                'utf8',
            );

            expect(source).not.toContain("'numerals'");
            expect(source).not.toContain('display.numerals');
        });

        it('uses the live home:v2 cache key in the homepage builder', () => {
            const source = readFileSync(
                'app/Domains/Homepage/Services/HomepageBuilder.php',
                'utf8',
            );

            expect(source).toContain("private const CACHE_KEY = 'home:v2'");
        });
    },
);
