import { describe, expect, it } from 'vitest';
import { visibleItemCount } from '../nav-overflow';

describe('visibleItemCount', () => {
    it('keeps every item when they fit, gaps included', () => {
        expect(visibleItemCount([100, 100, 100], 60, 10, 320)).toBe(3);
    });

    it('leaves room for the more menu once they do not fit', () => {
        expect(visibleItemCount([100, 100, 100], 60, 10, 319)).toBe(2);
        expect(visibleItemCount([100, 100, 100], 60, 10, 270)).toBe(1);
    });

    it('can move everything into the menu', () => {
        expect(visibleItemCount([100], 60, 10, 50)).toBe(0);
    });
});
