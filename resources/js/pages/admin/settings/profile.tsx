import { Form, Head, Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import InputError from '@/components/input-error';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { send } from '@/routes/verification';

type Props = {
    profile: {
        name: string;
        email: string | null;
        phone: string | null;
        designation: string | null;
        bio: string | null;
        email_verified_at: string | null;
    };
    mustVerifyEmail: boolean;
    status?: string;
};

export default function Profile({ profile, mustVerifyEmail, status }: Props) {
    return (
        <>
            <Head title="প্রোফাইল সেটিংস" />
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="প্রোফাইল"
                    description="আপনার পরিচিতি ও যোগাযোগের তথ্য হালনাগাদ করুন।"
                />
                <Form
                    {...ProfileController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">নাম</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    defaultValue={profile.name}
                                    autoComplete="name"
                                    required
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="email">ইমেইল ঠিকানা</Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    defaultValue={profile.email ?? ''}
                                    autoComplete="email"
                                />
                                <InputError message={errors.email} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="phone">ফোন নম্বর</Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    defaultValue={profile.phone ?? ''}
                                    autoComplete="tel"
                                />
                                <InputError message={errors.phone} />
                            </div>
                            {mustVerifyEmail &&
                                profile.email_verified_at === null && (
                                    <p className="text-sm text-muted-foreground">
                                        ইমেইল যাচাই করা হয়নি।{' '}
                                        <Link
                                            href={send()}
                                            method="post"
                                            as="button"
                                            className="underline"
                                        >
                                            যাচাইকরণ ইমেইল আবার পাঠান
                                        </Link>
                                        {status ===
                                            'verification-link-sent' && (
                                            <span className="mt-2 block text-green-600">
                                                নতুন যাচাইকরণ লিংক পাঠানো হয়েছে।
                                            </span>
                                        )}
                                    </p>
                                )}
                            <div className="grid gap-2">
                                <Label htmlFor="designation">পদবি</Label>
                                <Input
                                    id="designation"
                                    name="designation"
                                    defaultValue={profile.designation ?? ''}
                                />
                                <InputError message={errors.designation} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="bio">পরিচিতি</Label>
                                <textarea
                                    id="bio"
                                    name="bio"
                                    defaultValue={profile.bio ?? ''}
                                    rows={5}
                                    className="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                                <InputError message={errors.bio} />
                            </div>
                            <Button disabled={processing}>
                                {processing ? 'সংরক্ষণ হচ্ছে…' : 'পরিবর্তন সংরক্ষণ'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
