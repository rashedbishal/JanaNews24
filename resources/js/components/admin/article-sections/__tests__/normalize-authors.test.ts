import { describe, expect, it } from 'vitest';
import { normalizeAuthors } from '../normalize-authors';

describe('normalizeAuthors', () => {
    it('turns the text IDs of a saved article into numbers', () => {
        expect(
            normalizeAuthors([
                { contributor_id: '3', contribution: '' },
                { contributor_id: 4, contribution: 'Photos' },
            ]),
        ).toEqual([
            { contributor_id: 3, contribution: null },
            { contributor_id: 4, contribution: 'Photos' },
        ]);
    });
});
