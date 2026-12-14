import type { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { ReaderForm, ReaderPageShell } from '@/components/reader/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isValidMediaId } from '@/lib/media-validation';
import { update as updateProfile } from '@/routes/reader/account';
import { update as updatePassword } from '@/routes/reader/account/password';

type Props = {
    reader: {
        name: string;
        email: string;
        phone: string | null;
        avatar_media_id: number | null;
        avatar_url: string | null;
        email_verified: boolean;
    };
    status?: string;
};

export default function ReaderProfile({ reader, status }: Props) {
    const profile = useForm({
        name: reader.name,
        phone: reader.phone ?? '',
        avatar_media_id: reader.avatar_media_id,
    });
    const password = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function updateProfileForm(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        profile.patch(updateProfile.url());
    }

    function updatePasswordForm(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        password.put(updatePassword.url(), {
            onSuccess: () => password.reset(),
        });
    }

    return (
        <>
            <Head title="পাঠক অ্যাকাউন্ট" />
            <ReaderPageShell title="আপনার অ্যাকাউন্ট">
                {status && (
                    <p
                        role="status"
                        className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800"
                    >
                        {status}
                    </p>
                )}
                <ReaderForm>
                    <h2 className="mb-5 text-xl font-semibold">প্রোফাইল</h2>
                    {reader.avatar_url && (
                        <img
                            src={reader.avatar_url}
                            alt=""
                            className="mb-5 size-20 rounded-full object-cover"
                        />
                    )}
                    <form onSubmit={updateProfileForm} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="name">নাম</Label>
                            <Input
                                id="name"
                                value={profile.data.name}
                                onChange={(event) =>
                                    profile.setData(
                                        'name',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError message={profile.errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="email">ইমেইল</Label>
                            <Input
                                id="email"
                                type="email"
                                value={reader.email}
                                readOnly
                            />
                            <p className="text-xs text-muted-foreground">
                                {reader.email_verified
                                    ? 'ইমেইল যাচাই করা হয়েছে।'
                                    : 'ইমেইল এখনো যাচাই করা হয়নি।'}
                            </p>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="phone">ফোন নম্বর</Label>
                            <Input
                                id="phone"
                                type="tel"
                                value={profile.data.phone}
                                onChange={(event) =>
                                    profile.setData(
                                        'phone',
                                        event.currentTarget.value,
                                    )
                                }
                            />
                            <InputError message={profile.errors.phone} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="avatar_media_id">
                                প্রোফাইল ছবির মিডিয়া আইডি
                            </Label>
                            <Input
                                id="avatar_media_id"
                                type="number"
                                min="1"
                                step="1"
                                value={profile.data.avatar_media_id ?? ''}
                                onChange={(event) => {
                                    const value = event.currentTarget.value
                                        ? Number(event.currentTarget.value)
                                        : null;
                                    profile.setData(
                                        'avatar_media_id',
                                        isValidMediaId(value) ? value : null,
                                    );
                                }}
                            />
                            <InputError
                                message={profile.errors.avatar_media_id}
                            />
                        </div>
                        <Button type="submit" disabled={profile.processing}>
                            প্রোফাইল সংরক্ষণ
                        </Button>
                    </form>
                </ReaderForm>
                <ReaderForm>
                    <h2 className="mb-5 text-xl font-semibold">
                        পাসওয়ার্ড পরিবর্তন
                    </h2>
                    <form onSubmit={updatePasswordForm} className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="current_password">
                                বর্তমান পাসওয়ার্ড
                            </Label>
                            <Input
                                id="current_password"
                                type="password"
                                autoComplete="current-password"
                                value={password.data.current_password}
                                onChange={(event) =>
                                    password.setData(
                                        'current_password',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError
                                message={password.errors.current_password}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="new_password">নতুন পাসওয়ার্ড</Label>
                            <Input
                                id="new_password"
                                type="password"
                                autoComplete="new-password"
                                value={password.data.password}
                                onChange={(event) =>
                                    password.setData(
                                        'password',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError message={password.errors.password} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                নতুন পাসওয়ার্ড নিশ্চিত করুন
                            </Label>
                            <Input
                                id="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                value={password.data.password_confirmation}
                                onChange={(event) =>
                                    password.setData(
                                        'password_confirmation',
                                        event.currentTarget.value,
                                    )
                                }
                                required
                            />
                            <InputError
                                message={password.errors.password_confirmation}
                            />
                        </div>
                        <Button type="submit" disabled={password.processing}>
                            পাসওয়ার্ড সংরক্ষণ
                        </Button>
                    </form>
                </ReaderForm>
            </ReaderPageShell>
        </>
    );
}
