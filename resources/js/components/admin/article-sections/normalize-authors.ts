import type { AuthorDraft } from './types';

/** The edit page sends contributor IDs as text; the form compares numbers. */
export function normalizeAuthors(
    authors: readonly {
        contributor_id: number | string;
        contribution: string | null;
    }[],
): AuthorDraft[] {
    return authors.map((author) => ({
        contributor_id: Number(author.contributor_id),
        contribution: author.contribution || null,
    }));
}
