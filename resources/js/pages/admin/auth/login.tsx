import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import login from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="কর্মী লগইন" />
            <Form
                {...login.store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="login">ইমেইল অথবা ফোন নম্বর</Label>
                            <Input
                                id="login"
                                type="text"
                                name="login"
                                required
                                autoFocus
                                autoComplete="username"
                                placeholder="ইমেইল অথবা ফোন নম্বর"
                            />
                            <InputError message={errors.login} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label htmlFor="password">পাসওয়ার্ড</Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="ml-auto text-sm"
                                    >
                                        পাসওয়ার্ড ভুলে গেছেন?
                                    </TextLink>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="পাসওয়ার্ড"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center gap-3">
                            <Checkbox id="remember" name="remember" />
                            <Label htmlFor="remember">লগইন মনে রাখুন</Label>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            লগইন
                        </Button>
                    </div>
                )}
            </Form>
            {status && (
                <p className="text-center text-sm font-medium text-green-600">
                    {status}
                </p>
            )}
        </>
    );
}

Login.layout = {
    title: 'কর্মী প্রবেশ',
    description: 'নিউজরুমে প্রবেশ করতে আপনার ইমেইল বা ফোন নম্বর ও পাসওয়ার্ড দিন।',
};
