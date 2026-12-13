import { useState } from 'react';
import { router } from '@inertiajs/react';
import ArticlePublishController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticlePublishController';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';

type Props = {
    articleId: number;
    status: ArticleStatus;
    scheduledAt: string | null;
    can: {
        publish: boolean;
        schedule: boolean;
        unschedule: boolean;
        archive: boolean;
        restore: boolean;
        invalidateApproval: boolean;
    };
};

function dhakaDateTimeLocal(value: string | null): string {
    if (!value) {
        return '';
    }

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date(value));
    const fields = Object.fromEntries(
        parts.map(({ type, value: part }) => [type, part]),
    );

    return `${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}`;
}

export function ArticlePublicationPanel({
    articleId,
    status,
    scheduledAt,
    can,
}: Props) {
    const { t, formatDateTime } = useT();
    const [scheduleAt, setScheduleAt] = useState(
        dhakaDateTimeLocal(scheduledAt),
    );
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);

    function post(url: string, data: Record<string, string> = {}): void {
        setError('');
        setProcessing(true);
        router.post(url, data, {
            preserveScroll: true,
            onError: (errors) =>
                setError(
                    Object.values(errors).find(
                        (message): message is string =>
                            typeof message === 'string',
                    ) ?? t('articles.message_fb80ead388'),
                ),
            onFinish: () => setProcessing(false),
        });
    }

    const article = { article: articleId };

    return (
        <section className="space-y-4 rounded-lg border p-5">
            <h2 className="font-semibold">
                {t('articles.message_6bae5131a4')}
            </h2>
            {scheduledAt && (
                <p className="text-sm text-muted-foreground">
                    {t('articles.message_2f54e58e68')}{' '}
                    {formatDateTime(scheduledAt)}
                </p>
            )}
            {status === 'approved' && can.invalidateApproval && (
                <p className="text-sm text-amber-700">
                    {t('articles.message_e955a2eb4b')}
                </p>
            )}

            {can.schedule && (
                <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        post(ArticlePublishController.schedule.url(article), {
                            scheduled_at: scheduleAt,
                        });
                    }}
                >
                    <label className="grid gap-1 text-sm">
                        {t('articles.message_4cc6f74398')}
                        <Input
                            type="datetime-local"
                            value={scheduleAt}
                            onChange={(event) =>
                                setScheduleAt(event.currentTarget.value)
                            }
                            required
                        />
                    </label>
                    <Button disabled={processing || scheduleAt === ''}>
                        {t('articles.message_a429a26c51')}
                    </Button>
                </form>
            )}

            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}

            <div className="flex flex-wrap gap-2">
                {can.publish && (
                    <ConfirmDialog
                        trigger={
                            <Button disabled={processing}>
                                {t('articles.message_cb950083b6')}
                            </Button>
                        }
                        title={t('articles.message_4c0803ba7d')}
                        description={t('articles.message_5afad7b9ae')}
                        confirmLabel={t('articles.message_b651c6ad7e')}
                        onConfirm={() =>
                            post(ArticlePublishController.publish.url(article))
                        }
                    />
                )}
                {can.unschedule && (
                    <Button
                        variant="outline"
                        disabled={processing}
                        onClick={() =>
                            post(
                                ArticlePublishController.unschedule.url(
                                    article,
                                ),
                            )
                        }
                    >
                        {t('articles.message_bbe8c7814b')}
                    </Button>
                )}
                {can.archive && (
                    <ConfirmDialog
                        trigger={
                            <Button variant="destructive" disabled={processing}>
                                {t('articles.message_c16bbe33bd')}
                            </Button>
                        }
                        title={t('articles.message_d425d83876')}
                        description={t('articles.message_c7e8446f9b')}
                        confirmLabel={t('articles.message_31a680c0cd')}
                        onConfirm={() =>
                            post(ArticlePublishController.archive.url(article))
                        }
                    />
                )}
                {can.restore && (
                    <Button
                        disabled={processing}
                        onClick={() =>
                            post(ArticlePublishController.restore.url(article))
                        }
                    >
                        {t('articles.message_619c2b0d6f')}
                    </Button>
                )}
                {can.invalidateApproval && (
                    <ConfirmDialog
                        trigger={
                            <Button variant="outline" disabled={processing}>
                                {t('articles.message_31051377a8')}
                            </Button>
                        }
                        title={t('articles.message_35d49cb0c8')}
                        description={t('articles.message_f86e6b59bc')}
                        confirmLabel={t('articles.message_7a072a1142')}
                        onConfirm={() =>
                            post(
                                ArticlePublishController.invalidateApproval.url(
                                    article,
                                ),
                            )
                        }
                    />
                )}
            </div>
        </section>
    );
}
