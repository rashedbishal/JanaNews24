import { describe, expect, it } from 'vitest';
import { bn } from '../bn';
import { en } from '../en';

describe('admin translations', () => {
    it('has matching keys and non-empty values in both locales', () => {
        expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
        expect(Object.values(en).every((value) => value.trim() !== '')).toBe(
            true,
        );
        expect(Object.values(bn).every((value) => value.trim() !== '')).toBe(
            true,
        );
    });
});
