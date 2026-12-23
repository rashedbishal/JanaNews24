import { useT } from '@/i18n';
import { MultiSelectField, SelectField } from '@/components/admin/form-field';
import type { SectionProps } from './types';

export function TaxonomySection({
    draft,
    update,
    errorFor,
    categories,
    tags,
}: SectionProps & {
    categories: { id: number; name: string }[];
    tags: { id: number; name: string }[];
}) {
    const { t } = useT();
    const secondaryCategoryOptions = categories
        .filter((category) => String(category.id) !== draft.primary_category_id)
        .map((category) => ({
            value: String(category.id),
            label: category.name,
        }));

    return (
        <section
            data-admin-article-card="taxonomy"
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">
                {t('articles.message_18c3cfc1b5')}
            </h2>
            <SelectField
                id="primary_category_id"
                name="primary_category_id"
                label={t('articles.message_4f893a735f')}
                required
                value={draft.primary_category_id}
                options={categories.map((category) => ({
                    value: String(category.id),
                    label: category.name,
                }))}
                onChange={(event) =>
                    update('primary_category_id', event.currentTarget.value)
                }
                error={errorFor('primary_category_id')}
            />
            <MultiSelectField
                id="secondary_category_ids"
                name="secondary_category_ids"
                label={t('articles.message_f354bcdd68')}
                value={draft.secondary_category_ids}
                options={secondaryCategoryOptions}
                onChange={(event) =>
                    update(
                        'secondary_category_ids',
                        Array.from(
                            event.currentTarget.selectedOptions,
                            (option) => option.value,
                        ),
                    )
                }
                error={errorFor('secondary_category_ids')}
            />
            <MultiSelectField
                id="tag_ids"
                name="tag_ids"
                label={t('articles.message_ec68846ba3')}
                value={draft.tag_ids}
                options={tags.map((tag) => ({
                    value: String(tag.id),
                    label: tag.name,
                }))}
                onChange={(event) =>
                    update(
                        'tag_ids',
                        Array.from(
                            event.currentTarget.selectedOptions,
                            (option) => option.value,
                        ),
                    )
                }
                error={errorFor('tag_ids')}
            />
        </section>
    );
}
