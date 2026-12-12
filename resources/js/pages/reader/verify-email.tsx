import { Head, router, usePage } from '@inertiajs/react';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { send as resendVerification } from '@/routes/reader/verification';
import type { PageProps } from '@/types/ui';

type Props = { status?: string };

export default function ReaderVerifyEmail({ status }: Props) {
    const { reader } = usePage<PageProps>().props;

    return (
        <>
            <Head title="ইমেইল যাচাই" />
            <ReaderPageShell title="ইমেইল যাচাই করুন">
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
                        {reader?.email
                            ? `${reader.email} ঠিকানায় পাঠানো যাচাইকরণ লিংকটি খুলুন।`
                            : 'আপনার ইমেইলে পাঠানো যাচাইকরণ লিংকটি খুলুন।'}
                    </p>
                    <Button
                        type="button"
                        disabled={reader?.email_verified !== false}
                        onClick={() => router.post(resendVerification.url())}
                    >
                        যাচাইকরণ ইমেইল আবার পাঠান
                    </Button>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
