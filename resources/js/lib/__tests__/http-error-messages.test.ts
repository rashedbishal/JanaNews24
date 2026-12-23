import { describe, expect, it } from 'vitest';
import {
    httpErrorMessage,
    networkErrorMessage,
    pageLocale,
} from '../http-error-messages';

describe('httpErrorMessage', () => {
    it('explains a throttled request in each language', () => {
        expect(httpErrorMessage(429, 'bn')).toContain('অনুরোধ');
        expect(httpErrorMessage(429, 'en')).toMatch(/too many requests/i);
    });

    it('explains an expired session and offers nothing technical', () => {
        expect(httpErrorMessage(419, 'en')).toMatch(/session has expired/i);
        expect(httpErrorMessage(419, 'bn')).toContain('সেশন');
        expect(httpErrorMessage(419, 'en')).not.toMatch(/419|csrf|token/i);
    });

    it('falls back to a general message for any other status', () => {
        expect(httpErrorMessage(502, 'en')).toMatch(/something went wrong/i);
        expect(httpErrorMessage(502, 'bn')).toContain('সমস্যা');
    });
});

describe('networkErrorMessage', () => {
    it('tells the visitor the connection is gone, in their language', () => {
        expect(networkErrorMessage('bn')).toContain('ইন্টারনেট');
        expect(networkErrorMessage('en')).toMatch(/no internet connection/i);
    });
});

describe('pageLocale', () => {
    it('is Bangla unless the page language is English', () => {
        const english = {
            documentElement: { lang: 'en' },
        } as unknown as Document;
        const bangla = {
            documentElement: { lang: 'bn' },
        } as unknown as Document;
        const other = { documentElement: { lang: '' } } as unknown as Document;

        expect(pageLocale(english)).toBe('en');
        expect(pageLocale(bangla)).toBe('bn');
        expect(pageLocale(other)).toBe('bn');
    });
});
