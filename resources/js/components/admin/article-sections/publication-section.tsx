import { useT } from '@/i18n';
import {
    SelectField,
    SwitchField,
    TextField,
} from '@/components/admin/form-field';
import { StatusBadge } from '@/components/admin/status-badge';
import type { ReactNode } from 'react';
import type { ArticleStatus } from '@/types';
import type { SectionProps } from './types';

export function PublicationSection({
    draft,
    update,
    errorFor,
    status,
    isEditing,
    children,
}: SectionProps & {
    status: ArticleStatus;
    isEditing: boolean;
    /** Save state and button, shown here on wide screens. */
    children: ReactNode;
}) {
    const { t } = useT();

    return (
        <section
            data-admin-article-card="posting"
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">
                {t('articles.direct.publication')}
            </h2>
            {!isEditing || status === 'archived' ? (
                <SelectField
                    id="status"
                    name="status"
                    label={t('articles.direct.status')}
                    value={draft.status}
                    options={[
                        {
                            value: 'published',
                            label: t('status.article.published'),
                        },
                        {
                            value: 'scheduled',
                            label: t('status.article.scheduled'),
                        },
                    ]}
                    onChange={(event) => {
                        const nextStatus = event.currentTarget.value;
                        if (
                            nextStatus === 'published' ||
                            nextStatus === 'scheduled'
                        ) {
                            update('status', nextStatus);
                        }
                    }}
                    error={errorFor('status')}
                />
            ) : (
                <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">
                        {t('articles.direct.status')}
                    </span>
                    <StatusBadge kind="article" status={status} />
                </div>
            )}
            <TextField
                id="published_at"
                name="published_at"
                label={t('articles.direct.publicDate')}
                hint={t('common.message_5b8e76d7a1')}
                type="datetime-local"
                value={draft.published_at}
                onChange={(event) =>
                    update('published_at', event.currentTarget.value)
                }
                error={errorFor('published_at')}
            />
            {draft.status === 'scheduled' && (
                <TextField
                    id="go_live_at"
                    name="go_live_at"
                    label={t('articles.direct.goLiveAt')}
                    type="datetime-local"
                    required
                    value={draft.go_live_at}
                    onChange={(event) =>
                        update('go_live_at', event.currentTarget.value)
                    }
                    error={errorFor('go_live_at')}
                />
            )}
            <SwitchField
                id="allow_comments"
                name="allow_comments"
                label={t('articles.message_017aa00995')}
                checked={draft.allow_comments}
                onChange={(event) =>
                    update('allow_comments', event.currentTarget.checked)
                }
            />
            <TextField
                id="priority"
                name="priority"
                label={t('articles.message_26f21ca3d9')}
                type="number"
                min={0}
                max={255}
                value={String(draft.priority)}
                onChange={(event) =>
                    update('priority', Number(event.currentTarget.value))
                }
                error={errorFor('priority')}
            />
            <div className="hidden space-y-3 border-t pt-4 xl:block">
                {children}
            </div>
        </section>
    );
}
