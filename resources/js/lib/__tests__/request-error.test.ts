import { describe, expect, it } from 'vitest';
import { requestErrorMessage } from '@/lib/request-error';

describe('requestErrorMessage', () => {
    it('hides the browser’s English network error behind the offline text', () => {
        expect(
            requestErrorMessage(
                new TypeError('Failed to fetch'),
                'fallback',
                'offline',
            ),
        ).toBe('offline');
    });

    it('keeps a message the page wrote itself', () => {
        expect(
            requestErrorMessage(new Error('own text'), 'fallback', 'offline'),
        ).toBe('own text');
    });

    it('uses the fallback for anything else', () => {
        expect(requestErrorMessage('boom', 'fallback', 'offline')).toBe(
            'fallback',
        );
        expect(requestErrorMessage(new Error(''), 'fallback', 'offline')).toBe(
            'fallback',
        );
    });
});
