import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { email } from '@/routes/password';
import { login } from '@/routes';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="পাসওয়ার্ড পুনরুদ্ধার" />
            {status && (
                <p className="text-center text-sm font-medium text-green-600">
                    {status}
                </p>
            )}
            <Form {...email.form()} className="space-y-6">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="email">ইমেইল ঠিকানা</Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                autoFocus
                                placeholder="name@example.com"
                            />
                            <InputError message={errors.email} />
                        </div>
                        <Button className="w-full" disabled={processing}>
                            {processing && (
                                <LoaderCircle className="size-4 animate-spin" />
                            )}
                            পুনরুদ্ধার লিংক পাঠান
                        </Button>
                    </>
                )}
            </Form>
            <p className="text-center text-sm text-muted-foreground">
                <TextLink href={login()}>লগইন পাতায় ফিরে যান</TextLink>
            </p>
        </>
    );
}

ForgotPassword.layout = {
    title: 'পাসওয়ার্ড পুনরুদ্ধার',
    description: 'আপনার ইমেইলে পাসওয়ার্ড পুনরুদ্ধারের লিংক পাঠানো হবে।',
};
