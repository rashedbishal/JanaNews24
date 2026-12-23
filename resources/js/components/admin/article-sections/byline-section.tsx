import { useT } from '@/i18n';
import { Label } from '@/components/ui/label';
import type { SectionProps } from './types';

export function BylineSection({
    draft,
    update,
    errorFor,
    contributors,
}: SectionProps & {
    contributors: { id: number; name: string; designation: string | null }[];
}) {
    const { t } = useT();
    function toggleAuthor(contributorId: number, checked: boolean): void {
        const authors = checked
            ? [
                  ...draft.authors,
                  { contributor_id: contributorId, contribution: null },
              ]
            : draft.authors.filter(
                  (author) => author.contributor_id !== contributorId,
              );

        update('authors', authors);
    }

    return (
        <section
            data-admin-article-card="byline"
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">{t('articles.bylineOptional')}</h2>
            <p className="text-sm text-muted-foreground">
                {t('articles.bylineOptionalHelp')}
            </p>
            <div
                data-admin-article-scroll-list
                className="max-h-60 space-y-2 overflow-auto"
            >
                {contributors.map((contributor) => {
                    const authorIndex = draft.authors.findIndex(
                        (author) => author.contributor_id === contributor.id,
                    );

                    return (
                        <Label
                            key={contributor.id}
                            className="flex items-start gap-2 font-normal"
                        >
                            <input
                                type="checkbox"
                                checked={authorIndex >= 0}
                                onChange={(event) =>
                                    toggleAuthor(
                                        contributor.id,
                                        event.currentTarget.checked,
                                    )
                                }
                                className="mt-0.5 size-4 shrink-0 accent-primary"
                            />
                            <span>
                                {authorIndex >= 0 ? `${authorIndex + 1}. ` : ''}
                                {contributor.name}
                                {contributor.designation
                                    ? ` · ${contributor.designation}`
                                    : ''}
                            </span>
                        </Label>
                    );
                })}
            </div>
            {errorFor('authors') && (
                <p role="alert" className="text-sm text-destructive">
                    {errorFor('authors')}
                </p>
            )}
        </section>
    );
}
