import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { useT } from '@/i18n';
import { subscribe } from '@/routes/public/newsletter';

export function NewsletterSignup() {
    const { t } = useT();
    const [submissionError, setSubmissionError] = useState<string | null>(null);
    const form = useForm({ email: '', name: '', consent: false });

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        setSubmissionError(null);
        form.post(subscribe().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
            onHttpException: () => {
                setSubmissionError(t('common.error.offline'));
                return false;
            },
            onNetworkError: () => {
                setSubmissionError(t('common.error.offline'));
                return false;
            },
        });
    }

    return (
        <section
            aria-labelledby="newsletter-title"
            className="max-w-md space-y-3"
        >
            <div>
                <h2 id="newsletter-title" className="font-semibold">
                    নিউজলেটার
                </h2>
                <p className="text-sm text-muted-foreground">
                    গুরুত্বপূর্ণ খবর ইমেইলে পেতে সাবস্ক্রাইব করুন।
                </p>
            </div>
            <form onSubmit={submit} className="space-y-3">
                <Input
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="নাম (ঐচ্ছিক)"
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                    aria-label="নাম (ঐচ্ছিক)"
                />
                <Input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="ইমেইল ঠিকানা"
                    value={form.data.email}
                    onChange={(event) =>
                        form.setData('email', event.target.value)
                    }
                    aria-label="ইমেইল ঠিকানা"
                    aria-invalid={Boolean(form.errors.email)}
                    required
                />
                <InputError message={form.errors.email} />
                {submissionError && (
                    <p role="alert" className="text-sm text-destructive">
                        {submissionError}
                    </p>
                )}
                <label className="flex items-start gap-2 text-sm">
                    <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                        checked={form.data.consent}
                        onChange={(event) =>
                            form.setData('consent', event.target.checked)
                        }
                        aria-invalid={Boolean(form.errors.consent)}
                        required
                    />
                    <span>আমি ইমেইলে নিউজলেটার পেতে সম্মতি দিচ্ছি।</span>
                </label>
                <InputError message={form.errors.consent} />
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? 'পাঠানো হচ্ছে…' : 'সাবস্ক্রাইব'}
                </Button>
            </form>
        </section>
    );
}
