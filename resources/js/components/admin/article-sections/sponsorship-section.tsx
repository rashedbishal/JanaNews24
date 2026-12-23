import { useT } from '@/i18n';
import { SwitchField, TextField } from '@/components/admin/form-field';
import type { SectionProps } from './types';

export function SponsorshipSection({ draft, update, errorFor }: SectionProps) {
    const { t } = useT();

    return (
        <section
            data-admin-article-card="sponsorship"
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">
                {t('articles.message_c807d572f9')}
            </h2>
            <SwitchField
                id="is_sponsored"
                name="is_sponsored"
                label={t('articles.message_acc74b4b06')}
                checked={draft.is_sponsored}
                onChange={(event) =>
                    update('is_sponsored', event.currentTarget.checked)
                }
            />
            {draft.is_sponsored && (
                <TextField
                    id="sponsor_name"
                    name="sponsor_name"
                    label={t('articles.message_5307daef96')}
                    required
                    maxLength={150}
                    value={draft.sponsor_name}
                    onChange={(event) =>
                        update('sponsor_name', event.currentTarget.value)
                    }
                    error={errorFor('sponsor_name')}
                />
            )}
        </section>
    );
}
