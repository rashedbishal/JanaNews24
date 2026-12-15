import { describe, expect, it } from 'vitest';
import { normalizeReaderCode } from '../reader-code';

describe('normalizeReaderCode', () => {
    it('normalizes Bangla digits and removes non-digits', () => {
        expect(normalizeReaderCode('১২৩ক৪৫৬')).toBe('123456');
    });

    it('accepts only the first six digits', () => {
        expect(normalizeReaderCode('123456789')).toBe('123456');
    });
});
