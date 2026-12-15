import { FormEvent, useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useT } from '@/i18n';
import { normalizeReaderCode } from '@/lib/reader-code';
import {
    verify as verifyCodeRoute,
    resend as codeResend,
    cancel as codeCancel,
} from '@/routes/reader/verification/code';

type Props = {
    purpose: 'registration' | 'login';
    resendSeconds: number;
    status?: string;
};

export default function ReaderVerifyCode({
    purpose,
    resendSeconds,
    status,
}: Props) {
    const { t } = useT();
    const form = useForm({ code: '' });
    const [countdown, setCountdown] = useState(resendSeconds);

    useEffect(() => {
        if (countdown <= 0) return;
        const timer = window.setTimeout(
            () => setCountdown((seconds) => Math.max(0, seconds - 1)),
            1000,
        );
        return () => window.clearTimeout(timer);
    }, [countdown]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.post(verifyCodeRoute.url(), {
            preserveScroll: true,
        });
    }

    return (
        <>
            <Head title={t('reader.codeTitle')} />
            <ReaderPageShell title={t('reader.codeTitle')}>
                <ReaderForm>
                    {status && (
                        <p
                            role="status"
                            className="mb-4 text-sm text-green-700"
                        >
                            {status}
                        </p>
                    )}
                    <p className="mb-5 text-sm leading-7">
                        {purpose === 'registration'
                            ? t('reader.registrationCodeDescription')
                            : t('reader.loginCodeDescription')}
                    </p>
                    <form onSubmit={submit} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="code">
                                {t('reader.codeLabel')}
                            </Label>
                            <Input
                                id="code"
                                name="code"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData(
                                        'code',
                                        normalizeReaderCode(
                                            event.currentTarget.value,
                                        ),
                                    )
                                }
                                required
                                autoFocus
                            />
                            <InputError message={form.errors.code} />
                        </div>
                        <Button
                            type="submit"
                            disabled={
                                form.processing || form.data.code.length !== 6
                            }
                        >
                            {t('reader.codeVerify')}
                        </Button>
                    </form>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={countdown > 0 || form.processing}
                            onClick={() =>
                                router.post(
                                    codeResend.url(),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {countdown > 0
                                ? t('reader.codeResendCountdown', {
                                      seconds: countdown,
                                  })
                                : t('reader.codeResend')}
                        </Button>
                        <button
                            type="button"
                            className="text-sm text-primary underline"
                            onClick={() => router.post(codeCancel.url())}
                        >
                            {t('reader.codeCancel')}
                        </button>
                    </div>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
