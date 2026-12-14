import type { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { describePasswordRules } from '@/lib/password-rules';
import { update as resetPassword } from '@/routes/reader/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ReaderResetPassword({
    token,
    email,
    passwordRules,
}: Props) {
    const form = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(resetPassword.url(), {
            onSuccess: () => form.reset('password', 'password_confirmation'),
        });
    }

    return (
        <>
            <Head title="নতুন পাসওয়ার্ড" />
            <ReaderPageShell title="নতুন পাসওয়ার্ড সেট করুন">
                <ReaderForm>
                    <form onSubmit={submit} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="email">ইমেইল</Label>
                            <Input
                                id="email"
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
                            <Label htmlFor="password">নতুন পাসওয়ার্ড</Label>
                            <Input
                                id="password"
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
                            পাসওয়ার্ড পরিবর্তন
                        </Button>
                    </form>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
