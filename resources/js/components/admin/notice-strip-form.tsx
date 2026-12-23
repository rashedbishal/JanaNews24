import { selectClass } from '@/lib/control-styles';
import { useMemo, useRef, type FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import {
    DateTimeField,
    FormField,
    SwitchField,
} from '@/components/admin/form-field';
import { NoticeStripEditor } from '@/components/admin/notice-strip-editor';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import {
    serializeSnapshot,
    useUnsavedChangesGuard,
} from '@/hooks/use-unsaved-changes-guard';
import { useT, type TranslationKey } from '@/i18n';
import { index as noticeStripsIndex } from '@/routes/admin/notice-strips';
import type { NoticeSpeedValue, NoticeStripDocument } from '@/types/public';

type FormData = {
    message_json: NoticeStripDocument;
    speed: NoticeSpeedValue;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
};

type ExistingNoticeStrip = {
    id: number;
    message_json: NoticeStripDocument;
    speed: NoticeSpeedValue;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
};

type Props = {
    noticeStrip: ExistingNoticeStrip | null;
    speeds: { value: NoticeSpeedValue; pixels_per_second: number }[];
    submitUrl: string;
    method: 'post' | 'put';
};

const EMPTY_NOTICE: NoticeStripDocument = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [] }],
};

const speedLabelKeys = {
    slow: 'noticeStrips.speed.slow',
    normal: 'noticeStrips.speed.normal',
    fast: 'noticeStrips.speed.fast',
} as const satisfies Record<NoticeSpeedValue, TranslationKey>;

function isExpired(endsAt: string | null): boolean {
    return endsAt !== null && Date.parse(endsAt) < Date.now();
}

export function NoticeStripForm({
    noticeStrip,
    speeds,
    submitUrl,
    method,
}: Props) {
    const { t } = useT();
    const initialData = useMemo<FormData>(
        () => ({
            message_json: noticeStrip?.message_json ?? EMPTY_NOTICE,
            speed: noticeStrip?.speed ?? 'normal',
            is_active: noticeStrip?.is_active ?? true,
            starts_at: noticeStrip?.starts_at ?? null,
            ends_at: noticeStrip?.ends_at ?? null,
        }),
        [noticeStrip],
    );
    const form = useForm<FormData>(initialData);
    const savedSnapshot = useRef(serializeSnapshot(form.data));
    const isDirty = serializeSnapshot(form.data) !== savedSnapshot.current;
    const guard = useUnsavedChangesGuard(isDirty, !form.processing);
    const heading = noticeStrip
        ? t('noticeStrips.edit')
        : t('noticeStrips.create');

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                savedSnapshot.current = serializeSnapshot(form.data);
            },
        };

        if (method === 'post') {
            form.post(submitUrl, options);
        } else {
            form.put(submitUrl, options);
        }
    }

    function setEndAfter(hours: number): void {
        form.setData(
            'ends_at',
            new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
        );
    }

    function setNow(): void {
        form.setData('ends_at', new Date().toISOString());
    }

    return (
        <>
            <Head title={heading} />
            <div
                data-admin-notice-form-page
                className="mx-auto max-w-3xl space-y-6"
            >
                <PageHeader
                    title={heading}
                    description={t('noticeStrips.description')}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={noticeStripsIndex()}>
                                {t('common.cancel')}
                            </Link>
                        </Button>
                    }
                />
                <form
                    data-admin-notice-form
                    onSubmit={submit}
                    className="space-y-6 rounded-lg border p-5"
                >
                    <FormField
                        id="notice-message"
                        name="message_json"
                        label={t('noticeStrips.message')}
                        hint={t('noticeStrips.messageHint')}
                        required
                    >
                        <NoticeStripEditor
                            value={form.data.message_json}
                            onChange={(content) =>
                                form.setData('message_json', content)
                            }
                            error={form.errors.message_json}
                        />
                    </FormField>
                    <div
                        data-admin-notice-settings
                        className="grid gap-5 md:grid-cols-2"
                    >
                        <FormField
                            id="notice-speed"
                            name="speed"
                            label={t('noticeStrips.speed')}
                            error={form.errors.speed}
                            required
                        >
                            <select
                                id="notice-speed"
                                value={form.data.speed}
                                onChange={(event) => {
                                    const nextSpeed = event.currentTarget.value;

                                    if (
                                        nextSpeed === 'slow' ||
                                        nextSpeed === 'normal' ||
                                        nextSpeed === 'fast'
                                    ) {
                                        form.setData('speed', nextSpeed);
                                    }
                                }}
                                className={`${selectClass} w-full`}
                            >
                                {speeds.map((speed) => (
                                    <option
                                        key={speed.value}
                                        value={speed.value}
                                    >
                                        {t(speedLabelKeys[speed.value])}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                        <SwitchField
                            id="notice-active"
                            name="is_active"
                            label={t('noticeStrips.active')}
                            checked={form.data.is_active}
                            onChange={(event) =>
                                form.setData(
                                    'is_active',
                                    event.currentTarget.checked,
                                )
                            }
                        />
                    </div>
                    <div
                        data-admin-notice-schedule
                        className="grid gap-5 md:grid-cols-2"
                    >
                        <DateTimeField
                            id="notice-starts-at"
                            name="starts_at"
                            label={t('noticeStrips.startsAt')}
                            value={form.data.starts_at}
                            onChange={(value) =>
                                form.setData('starts_at', value)
                            }
                        />
                        <div className="space-y-3">
                            <DateTimeField
                                id="notice-ends-at"
                                name="ends_at"
                                label={t('noticeStrips.endsAt')}
                                value={form.data.ends_at}
                                onChange={(value) =>
                                    form.setData('ends_at', value)
                                }
                                error={form.errors.ends_at}
                            />
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={setNow}
                                >
                                    {t('noticeStrips.now')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setEndAfter(6)}
                                >
                                    {t('noticeStrips.in6Hours')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setEndAfter(24)}
                                >
                                    {t('noticeStrips.in1Day')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setEndAfter(168)}
                                >
                                    {t('noticeStrips.in7Days')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        form.setData('ends_at', null)
                                    }
                                >
                                    {t('noticeStrips.noEnd')}
                                </Button>
                            </div>
                            {isExpired(form.data.ends_at) && (
                                <p
                                    className="admin-warning-text text-sm"
                                    role="status"
                                >
                                    {t('noticeStrips.expiredWarning')}
                                </p>
                            )}
                        </div>
                    </div>
                    <div
                        data-admin-notice-submit
                        className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                    >
                        <p className="text-sm text-muted-foreground">
                            {t('noticeStrips.timezoneHint')}
                        </p>
                        <div className="flex gap-2">
                            <Button type="submit" disabled={form.processing}>
                                {form.processing
                                    ? t('common.loading')
                                    : t('common.save')}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
            <ConfirmDialog
                title={t('noticeStrips.unsavedTitle')}
                description={t('noticeStrips.unsavedDescription')}
                cancelLabel={t('noticeStrips.stayOnPage')}
                confirmLabel={t('noticeStrips.leaveWithoutSaving')}
                open={guard.isDialogOpen}
                onOpenChange={guard.handleOpenChange}
                onConfirm={guard.leaveWithoutSaving}
            />
        </>
    );
}
