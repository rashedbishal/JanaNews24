import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    return (
        <>
            <Head title="পাসওয়ার্ড নিশ্চিতকরণ" />
            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="space-y-6">
                        <p className="text-sm text-muted-foreground">
                            নিরাপদ অংশে যেতে আপনার বর্তমান পাসওয়ার্ড নিশ্চিত করুন।
                        </p>
                        <div className="grid gap-2">
                            <Label htmlFor="password">পাসওয়ার্ড</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder="পাসওয়ার্ড"
                                autoComplete="current-password"
                                autoFocus
                            />
                            <InputError message={errors.password} />
                        </div>
                        <Button className="w-full" disabled={processing}>
                            {processing && <Spinner />}
                            নিশ্চিত করুন
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'পাসওয়ার্ড নিশ্চিতকরণ',
    description: 'আপনার পরিচয় নিশ্চিত করতে পাসওয়ার্ড দিন।',
};
