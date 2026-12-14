import type { FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { email as sendResetLink } from '@/routes/reader/password';
import { login } from '@/routes/reader';

type Props = { status?: string };

export default function ReaderForgotPassword({ status }: Props) {
    const form = useForm({ email: '' });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(sendResetLink.url());
    }

    return (
        <>
            <Head title="পাসওয়ার্ড পুনরুদ্ধার" />
            <ReaderPageShell title="পাসওয়ার্ড পুনরুদ্ধার">
                <ReaderForm>
                    <p className="mb-5 text-sm text-muted-foreground">
                        আপনার অ্যাকাউন্টের ইমেইল দিন। অ্যাকাউন্ট থাকলে পুনরুদ্ধারের নির্দেশনা
                        পাঠানো হবে।
                    </p>
                    {status && (
                        <p
                            role="status"
                            className="mb-4 text-sm text-green-700"
                        >
                            {status}
                        </p>
                    )}
                    <form onSubmit={submit} className="grid gap-4">
                        <Label htmlFor="email">ইমেইল</Label>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.currentTarget.value)
                            }
                            required
                        />
                        <InputError message={form.errors.email} />
                        <Button type="submit" disabled={form.processing}>
                            পুনরুদ্ধার লিংক পাঠান
                        </Button>
                    </form>
                    <Link
                        href={login()}
                        className="mt-5 inline-block py-0.5 text-sm text-primary underline"
                    >
                        লগইনে ফিরুন
                    </Link>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
