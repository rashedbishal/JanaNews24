import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { SelectField, TextareaField } from '@/components/admin/form-field';
import { StatusBadge } from '@/components/admin/status-badge';
import ArticleWorkflowController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticleWorkflowController';
import type { ArticleStatus } from '@/types';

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

function formatDhakaDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('bn-BD', {
              timeZone: 'Asia/Dhaka',
              dateStyle: 'medium',
              timeStyle: 'short',
          })
        : '—';
}

export function ArticleWorkflowPanel({
    articleId,
    workflow,
}: {
    articleId: number;
    workflow: ArticleWorkflowData;
}) {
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
            setErrors({ remarks: 'এই কাজের জন্য মন্তব্য লিখুন।' });

            return;
        }

        if (action === 'reassign' && assigneeId === '') {
            setErrors({ assigned_editor_id: 'নতুন সম্পাদক নির্বাচন করুন।' });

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
                <h2 className="font-semibold">সম্পাদকীয় কার্যপ্রবাহ</h2>
                <StatusBadge kind="article" status={workflow.status} />
            </header>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-muted-foreground">দাবিদার সম্পাদক</dt>
                    <dd>{workflow.assigned_editor?.name ?? 'দাবি করা হয়নি'}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">দাবির সময়সীমা</dt>
                    <dd>{formatDhakaDate(workflow.review_deadline_at)}</dd>
                </div>
                {workflow.claimed_at && (
                    <div>
                        <dt className="text-muted-foreground">দাবি করা হয়েছে</dt>
                        <dd>{formatDhakaDate(workflow.claimed_at)}</dd>
                    </div>
                )}
            </dl>

            {workflow.last_remarks && (
                <div className="rounded-md bg-muted/50 p-3 text-sm">
                    <p className="font-medium">সর্বশেষ মন্তব্য</p>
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
                            label="মন্তব্য / কারণ"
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
                            label="নতুন সম্পাদক"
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
                                পর্যালোচনায় জমা দিন
                            </Button>
                        )}
                        {workflow.can.withdraw && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('withdraw')}
                            >
                                জমা প্রত্যাহার
                            </Button>
                        )}
                        {workflow.can.claim && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('claim')}
                            >
                                দাবি করুন
                            </Button>
                        )}
                        {workflow.can.release && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('release')}
                            >
                                দাবি ছেড়ে দিন
                            </Button>
                        )}
                        {workflow.can.reassign && (
                            <Button
                                variant="outline"
                                disabled={processing || assigneeId === ''}
                                onClick={() => perform('reassign')}
                            >
                                পুনরায় বরাদ্দ
                            </Button>
                        )}
                        {workflow.can.request_revision && (
                            <Button
                                variant="outline"
                                disabled={processing}
                                onClick={() => perform('request_revision')}
                            >
                                সংশোধন চাই
                            </Button>
                        )}
                        {workflow.can.approve && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('approve')}
                            >
                                অনুমোদন
                            </Button>
                        )}
                        {workflow.can.reject && (
                            <Button
                                variant="destructive"
                                disabled={processing}
                                onClick={() => perform('reject')}
                            >
                                প্রত্যাখ্যান
                            </Button>
                        )}
                        {workflow.can.reopen && (
                            <Button
                                disabled={processing}
                                onClick={() => perform('reopen')}
                            >
                                নতুন খসড়া খুলুন
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
