import { useState } from 'react';
import { router } from '@inertiajs/react';
import ArticlePublishController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticlePublishController';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ArticleStatus } from '@/types';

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
                    ) ?? 'অনুরোধটি সম্পন্ন করা যায়নি।',
                ),
            onFinish: () => setProcessing(false),
        });
    }

    const article = { article: articleId };

    return (
        <section className="space-y-4 rounded-lg border p-5">
            <h2 className="font-semibold">প্রকাশনা ব্যবস্থাপনা</h2>
            {scheduledAt && (
                <p className="text-sm text-muted-foreground">
                    নির্ধারিত প্রকাশ:{' '}
                    {new Date(scheduledAt).toLocaleString('bn-BD', {
                        timeZone: 'Asia/Dhaka',
                    })}
                </p>
            )}
            {status === 'approved' && can.invalidateApproval && (
                <p className="text-sm text-amber-700">
                    এই অনুমোদিত সংস্করণে সম্পাদনা শুরু করলে অনুমোদন বাতিল করে নতুন খসড়া
                    তৈরি হবে।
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
                        প্রকাশের সময় (ঢাকা)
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
                        সময় নির্ধারণ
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
                            <Button disabled={processing}>এখনই প্রকাশ</Button>
                        }
                        title="সংবাদ প্রকাশ করবেন?"
                        description="অনুমোদিত সংস্করণটি জনসাধারণের জন্য প্রকাশিত হবে।"
                        confirmLabel="প্রকাশ করুন"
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
                        সময়সূচি বাতিল
                    </Button>
                )}
                {can.archive && (
                    <ConfirmDialog
                        trigger={
                            <Button variant="destructive" disabled={processing}>
                                আর্কাইভ
                            </Button>
                        }
                        title="সংবাদটি আর্কাইভ করবেন?"
                        description="সংবাদটি প্রকাশ্য তালিকা ও ব্রেকিং নিউজ থেকে সরানো হবে।"
                        confirmLabel="আর্কাইভ করুন"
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
                        প্রকাশিত সংস্করণ পুনরুদ্ধার
                    </Button>
                )}
                {can.invalidateApproval && (
                    <ConfirmDialog
                        trigger={
                            <Button variant="outline" disabled={processing}>
                                অনুমোদন বাতিল করে সম্পাদনা
                            </Button>
                        }
                        title="অনুমোদন বাতিল করবেন?"
                        description="অনুমোদিত সংস্করণটি প্রতিস্থাপিত হবে এবং সম্পাদনার জন্য নতুন খসড়া তৈরি হবে।"
                        confirmLabel="খসড়া তৈরি করুন"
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
