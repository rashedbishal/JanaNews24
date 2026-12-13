import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { SelectField, TextareaField } from '@/components/admin/form-field';
import { StatusBadge } from '@/components/admin/status-badge';
import ArticleWorkflowController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticleWorkflowController';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';

type WorkflowAction =
    | 'submit'
    | 'withdraw'
    | 'claim'
    | 'release'
    | 'reassign'
    | 'request_revision'
    | 'approve'
    | 'reject'
    | 'reopen';

export type ArticleWorkflowData = {
    status: ArticleStatus;
    assigned_editor: { id: number; name: string } | null;
    claimed_at: string | null;
    review_deadline_at: string | null;
    last_remarks: string | null;
    can: Record<WorkflowAction, boolean>;
    editors: { id: number; name: string }[];
};

const actionUrls = {
    submit: ArticleWorkflowController.submit.url,
    withdraw: ArticleWorkflowController.withdraw.url,
    claim: ArticleWorkflowController.claim.url,
    release: ArticleWorkflowController.release.url,
    reassign: ArticleWorkflowController.reassign.url,
    request_revision: ArticleWorkflowController.requestRevision.url,
    approve: ArticleWorkflowController.approve.url,
    reject: ArticleWorkflowController.reject.url,
    reopen: ArticleWorkflowController.reopen.url,
};

export function ArticleWorkflowPanel({
    articleId,
    workflow,
}: {
    articleId: number;
    workflow: ArticleWorkflowData;
}) {
    const { t, formatDateTime } = useT();
    const [remarks, setRemarks] = useState('');
    const [assigneeId, setAssigneeId] = useState(
        String(workflow.assigned_editor?.id ?? workflow.editors[0]?.id ?? ''),
    );
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    function perform(action: WorkflowAction): void {
        const requiresRemarks =
            action === 'request_revision' || action === 'reject';

        if (requiresRemarks && remarks.trim() === '') {
            setErrors({ remarks: t('articles.message_181937ead7') });

            return;
        }

        if (action === 'reassign' && assigneeId === '') {
            setErrors({ assigned_editor_id: t('articles.message_6da2a9d61c') });

            return;
        }

        const data: Record<string, string> = {};

        if (remarks.trim() !== '') {
            data.remarks = remarks.trim();
        }

        if (action === 'reassign') {
            data.assigned_editor_id = assigneeId;
        }

        setErrors({});
        setProcessing(true);
        router.post(actionUrls[action]({ article: articleId }), data, {
            preserveScroll: true,
            onError: setErrors,
            onFinish: () => setProcessing(false),
        });
    }

    const hasActions = Object.values(workflow.can).some(Boolean);

    return (
        <section className="space-y-4 rounded-lg border p-5">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold">
                    {t('articles.message_c3fe7a64ae')}
                </h2>
                <StatusBadge kind="article" status={workflow.status} />
            </header>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-muted-foreground">
                        {t('articles.message_2acee1a5ac')}
                    </dt>
                    <dd>
                        {workflow.assigned_editor?.name ??
                            t('articles.message_067807021d')}
                    </dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">
                        {t('articles.message_4bc4ac7796')}
                    </dt>
                    <dd>
                        {workflow.review_deadline_at
                            ? formatDateTime(workflow.review_deadline_at)
                            : '—'}
                    </dd>
                </div>
                {workflow.claimed_at && (
                    <div>
                        <dt className="text-muted-foreground">
                            {t('articles.message_5b51f8179c')}
                        </dt>
                        <dd>
                            {workflow.claimed_at
                                ? formatDateTime(workflow.claimed_at)
                                : '—'}
                        </dd>
                    </div>
                )}
            </dl>

            {workflow.last_remarks && (
                <div className="rounded-md bg-muted/50 p-3 text-sm">
                    <p className="font-medium">
                        {t('articles.message_77c1c48d02')}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">
                        {workflow.last_remarks}
                    </p>
                </div>
            )}

            {hasActions && (
                <div className="space-y-3 border-t pt-4">
                    {(workflow.can.request_revision ||
                        workflow.can.reject ||
                        workflow.can.reassign ||
                        workflow.can.release ||
                        workflow.can.approve) && (
                        <TextareaField
                            id={`workflow-remarks-${articleId}`}
                            name="remarks"
                            label={t('articles.message_fbeeba92fd')}
                            rows={3}
                            value={remarks}
                            onChange={(event) =>
                                setRemarks(event.currentTarget.value)
                            }
                            error={errors.remarks}
                        />
                    )}

                    {workflow.can.reassign && (
                        <SelectField
                            id={`workflow-assignee-${articleId}`}
                            name="assigned_editor_id"
                            label={t('articles.message_cd42bc8e81')}
                            value={assigneeId}
                            options={workflow.editors.map((editor) => ({
                                value: String(editor.id),
                                label: editor.name,
                            }))}
                            onChange={(event) =>
                                setAssigneeId(event.currentTarget.value)
                            }
                            error={errors.assigned_editor_id}
                        />
                    )}

                    {errors.article && (
                        <p role="alert" className="text-sm text-destructive">
                            {errors.article}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        {workflow.can.submit && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('submit')}
                            >
                                {t('articles.message_d55a216a06')}
                            </Button>
                        )}
                        {workflow.can.withdraw && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('withdraw')}
                            >
                                {t('articles.message_a139c5ed06')}
                            </Button>
                        )}
                        {workflow.can.claim && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('claim')}
                            >
                                {t('articles.message_d93214cadb')}
                            </Button>
                        )}
                        {workflow.can.release && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('release')}
                            >
                                {t('articles.message_d11104fd56')}
                            </Button>
                        )}
                        {workflow.can.reassign && (
                            <Button
                                variant="outline"
                                disabled={processing || assigneeId === ''}
                                onClick={() => perform('reassign')}
                            >
                                {t('articles.message_6fc3b0059d')}
                            </Button>
                        )}
                        {workflow.can.request_revision && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('request_revision')}
                            >
                                {t('articles.message_287c5babde')}
                            </Button>
                        )}
                        {workflow.can.approve && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('approve')}
                            >
                                {t('articles.message_74dc8dae35')}
                            </Button>
                        )}
                        {workflow.can.reject && (
                            <Button
                                variant="destructive"
                                disabled={processing}
                                onClick={() => perform('reject')}
                            >
                                {t('articles.message_873eeaa8b7')}
                            </Button>
                        )}
                        {workflow.can.reopen && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('reopen')}
                            >
                                {t('articles.message_9511fc872a')}
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
