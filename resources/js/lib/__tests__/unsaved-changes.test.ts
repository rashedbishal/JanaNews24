import { describe, expect, it } from 'vitest';
import { sameInstant, withDirtyId } from '../unsaved-changes';

describe('withDirtyId', () => {
    it('tracks several forms and keeps the set when nothing changes', () => {
        const one = withDirtyId(new Set<string>(), 'a', true);
        const two = withDirtyId(one, 'b', true);

        expect(withDirtyId(two, 'b', true)).toBe(two);
        expect([...withDirtyId(two, 'a', false)]).toEqual(['b']);
    });
});

describe('sameInstant', () => {
    it('ignores how a moment is written', () => {
        expect(
            sameInstant('2026-01-01T06:00:00+06:00', '2026-01-01T00:00:00Z'),
        ).toBe(true);
    });

    it('treats empty values as equal only to each other', () => {
        expect(sameInstant(null, '')).toBe(true);
        expect(sameInstant(null, '2026-01-01T00:00:00Z')).toBe(false);
    });
});
