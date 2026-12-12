import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { subscribe } from '@/routes/public/newsletter';
import type { PageProps } from '@/types/ui';

export function NewsletterSignup() {
    const form = useForm({ email: '', name: '', consent: false });
    const { flash } = usePage<PageProps>().props;

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.post(subscribe().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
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
                <label className="flex items-start gap-2 text-sm">
                    <input
                        type="checkbox"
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
                {flash.success && (
                    <p role="status" className="text-sm text-primary">
                        {flash.success}
                    </p>
                )}
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? 'পাঠানো হচ্ছে…' : 'সাবস্ক্রাইব'}
                </Button>
            </form>
        </section>
    );
}
