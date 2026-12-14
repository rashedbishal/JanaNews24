import type { FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { describePasswordRules } from '@/lib/password-rules';
import { store as registerRoute } from '@/routes/reader/register';
import { login } from '@/routes/reader';

type Props = {
    passwordRules: string;
};

export default function ReaderRegister({ passwordRules }: Props) {
    const form = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(registerRoute.url(), {
            onSuccess: () => form.reset('password', 'password_confirmation'),
        });
    }

    return (
        <>
            <Head title="পাঠক নিবন্ধন" />
            <ReaderPageShell title="পাঠক অ্যাকাউন্ট খুলুন">
                <ReaderForm>
                    <form onSubmit={submit} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="name">নাম</Label>
                            <Input
                                id="name"
                                name="name"
                                autoComplete="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData(
                                        'name',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="email">ইমেইল</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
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
                                autoComplete="new-password"
                                passwordrules={passwordRules}
                                value={form.data.password}
                                onChange={(event) =>
                                    form.setData(
                                        'password',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                {describePasswordRules(passwordRules)}
                            </p>
                            <InputError message={form.errors.password} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                পাসওয়ার্ড নিশ্চিত করুন
                            </Label>
                            <Input
                                id="password_confirmation"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                value={form.data.password_confirmation}
                                onChange={(event) =>
                                    form.setData(
                                        'password_confirmation',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError
                                message={form.errors.password_confirmation}
                            />
                        </div>
                        <Button type="submit" disabled={form.processing}>
                            নিবন্ধন
                        </Button>
                    </form>
                    <p className="mt-5 text-sm text-muted-foreground">
                        আগে থেকেই অ্যাকাউন্ট আছে?{' '}
                        <Link
                            href={login()}
                            className="inline-block py-0.5 text-primary underline"
                        >
                            লগইন করুন
                        </Link>
                    </p>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
