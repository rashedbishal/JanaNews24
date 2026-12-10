import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    confirm as confirmTwoFactor,
    disable,
    enable,
    regenerateRecoveryCodes,
} from '@/routes/two-factor';
import { update as updatePassword } from '@/routes/admin/settings/password';

type Props = {
    passwordRules: string;
    canManageTwoFactor: boolean;
    twoFactorEnabled?: boolean;
    requiresConfirmation?: boolean;
    twoFactorQrCode?: string | null;
    twoFactorSecretKey?: string | null;
    recoveryCodes?: string[];
    status?: string;
};

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="নিরাপত্তা সেটিংস" />
            <div className="space-y-10">
                <section className="space-y-6">
                    <Heading
                        variant="small"
                        title="পাসওয়ার্ড পরিবর্তন"
                        description="অ্যাকাউন্ট সুরক্ষিত রাখতে শক্তিশালী পাসওয়ার্ড ব্যবহার করুন।"
                    />
                    <Form
                        {...updatePassword.form()}
                        options={{ preserveScroll: true }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        onError={(errors) => {
                            if (errors.password) passwordInput.current?.focus();
                            if (errors.current_password)
                                currentPasswordInput.current?.focus();
                        }}
                        className="space-y-6"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="current_password">
                                        বর্তমান পাসওয়ার্ড
                                    </Label>
                                    <PasswordInput
                                        id="current_password"
                                        ref={currentPasswordInput}
                                        name="current_password"
                                        autoComplete="current-password"
                                    />
                                    <InputError
                                        message={errors.current_password}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="password">নতুন পাসওয়ার্ড</Label>
                                    <PasswordInput
                                        id="password"
                                        ref={passwordInput}
                                        name="password"
                                        autoComplete="new-password"
                                        passwordrules={props.passwordRules}
                                    />
                                    <InputError message={errors.password} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="password_confirmation">
                                        নতুন পাসওয়ার্ড নিশ্চিত করুন
                                    </Label>
                                    <PasswordInput
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        autoComplete="new-password"
                                        passwordrules={props.passwordRules}
                                    />
                                    <InputError
                                        message={errors.password_confirmation}
                                    />
                                </div>
                                <Button disabled={processing}>
                                    পাসওয়ার্ড সংরক্ষণ
                                </Button>
                            </>
                        )}
                    </Form>
                </section>

                {props.canManageTwoFactor && (
                    <section className="space-y-6 border-t pt-8">
                        <Heading
                            variant="small"
                            title="দুই ধাপ যাচাইকরণ"
                            description="প্রমাণীকরণ অ্যাপ ব্যবহার করে অ্যাকাউন্টে অতিরিক্ত সুরক্ষা যোগ করুন। এটি ডিফল্টভাবে বন্ধ থাকে।"
                        />
                        {props.twoFactorEnabled ? (
                            <div className="space-y-4">
                                <p className="text-sm text-green-700 dark:text-green-400">
                                    দুই ধাপ যাচাইকরণ চালু আছে।
                                </p>
                                <ul className="grid gap-2 rounded-md border p-4 font-mono text-sm sm:grid-cols-2">
                                    {(props.recoveryCodes ?? []).map((code) => (
                                        <li key={code}>{code}</li>
                                    ))}
                                </ul>
                                <div className="flex flex-wrap gap-3">
                                    <Form {...regenerateRecoveryCodes.form()}>
                                        <Button variant="outline">
                                            রিকভারি কোড নতুন করে তৈরি করুন
                                        </Button>
                                    </Form>
                                    <Form {...disable.form()}>
                                        <Button variant="destructive">
                                            দুই ধাপ যাচাইকরণ বন্ধ করুন
                                        </Button>
                                    </Form>
                                </div>
                            </div>
                        ) : props.twoFactorQrCode &&
                          props.twoFactorSecretKey ? (
                            <div className="space-y-4">
                                <p className="text-sm text-muted-foreground">
                                    অ্যাপ দিয়ে QR কোড স্ক্যান করুন, অথবা গোপন কী হাতে
                                    লিখুন।
                                </p>
                                <img
                                    src={`data:image/svg+xml;base64,${props.twoFactorQrCode}`}
                                    alt="দুই ধাপ যাচাইকরণের QR কোড"
                                    className="size-48 rounded border bg-white p-2"
                                />
                                <code className="block rounded bg-muted p-3 text-sm break-all">
                                    {props.twoFactorSecretKey}
                                </code>
                                {props.requiresConfirmation && (
                                    <Form
                                        {...confirmTwoFactor.form()}
                                        className="grid max-w-sm gap-3"
                                    >
                                        {({ errors, processing }) => (
                                            <>
                                                <Label htmlFor="code">
                                                    অ্যাপের যাচাইকরণ কোড
                                                </Label>
                                                <Input
                                                    id="code"
                                                    name="code"
                                                    inputMode="numeric"
                                                    autoComplete="one-time-code"
                                                />
                                                <InputError
                                                    message={errors.code}
                                                />
                                                <Button disabled={processing}>
                                                    যাচাইকরণ চালু করুন
                                                </Button>
                                            </>
                                        )}
                                    </Form>
                                )}
                            </div>
                        ) : (
                            <Form {...enable.form()}>
                                <Button>দুই ধাপ যাচাইকরণ চালু করুন</Button>
                            </Form>
                        )}
                    </section>
                )}
            </div>
        </>
    );
}
