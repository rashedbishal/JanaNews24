import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { confirm as unsubscribeConfirm } from '@/routes/public/newsletter/unsubscribe';

type Props = {
    state:
        | 'confirmed'
        | 'already-confirmed'
        | 'invalid'
        | 'confirm-unsubscribe'
        | 'unsubscribed'
        | 'already-unsubscribed';
    title: string;
    message: string;
    token: string | null;
    action_label: string | null;
};

export default function NewsletterStatus({
    state,
    title,
    message,
    token,
    action_label,
}: Props) {
    const [processing, setProcessing] = useState(false);

    function confirmUnsubscribe(): void {
        if (token === null) {
            return;
        }

        router.post(
            unsubscribeConfirm({ token }).url,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <>
            <Head title={title} />
            <main className="mx-auto max-w-2xl px-4 py-12">
                <section className="space-y-5 rounded-lg border p-6">
                    <h1 className="text-2xl font-bold">{title}</h1>
                    <p>{message}</p>
                    {state === 'confirm-unsubscribe' &&
                        token !== null &&
                        action_label !== null && (
                            <Button
                                type="button"
                                disabled={processing}
                                onClick={confirmUnsubscribe}
                            >
                                {action_label}
                            </Button>
                        )}
                </section>
            </main>
        </>
    );
}
