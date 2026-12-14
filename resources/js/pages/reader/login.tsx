import type { FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { store as loginRoute } from '@/routes/reader/login';
import { request as forgotPasswordRoute } from '@/routes/reader/password';
import { register } from '@/routes/reader';

type Props = {
    status?: string;
};

export default function ReaderLogin({ status }: Props) {
    const form = useForm({ email: '', password: '', remember: false });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(loginRoute.url(), { onFinish: () => form.reset('password') });
    }

    return (
        <>
            <Head title="পাঠক লগইন" />
            <ReaderPageShell title="পাঠক লগইন">
                <ReaderForm>
                    {status && (
                        <p
                            role="status"
                            className="mb-4 text-sm text-green-700"
                        >
                            {status}
                        </p>
                    )}
                    <form onSubmit={submit} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="email">ইমেইল</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData(
                                        'email',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError message={form.errors.email} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password">পাসওয়ার্ড</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                value={form.data.password}
                                onChange={(event) =>
                                    form.setData(
                                        'password',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError message={form.errors.password} />
                        </div>
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={form.data.remember}
                                onCheckedChange={(checked) =>
                                    form.setData('remember', checked === true)
                                }
                            />
                            লগইন মনে রাখুন
                        </label>
                        <Button type="submit" disabled={form.processing}>
                            লগইন
                        </Button>
                    </form>
                    <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
                        <Link
                            href={forgotPasswordRoute()}
                            className="inline-block py-0.5 text-primary underline"
                        >
                            পাসওয়ার্ড ভুলে গেছেন?
                        </Link>
                        <Link
                            href={register()}
                            className="inline-block py-0.5 text-primary underline"
                        >
                            নতুন অ্যাকাউন্ট খুলুন
                        </Link>
                    </div>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
