import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const [recoveryMode, setRecoveryMode] = useState(false);

    return (
        <>
            <Head title="দুই ধাপ যাচাই" />
            <Form
                {...store.form()}
                transform={(data) => ({
                    code: recoveryMode ? '' : data.code,
                    recovery_code: recoveryMode ? data.recovery_code : '',
                })}
                className="grid gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        {recoveryMode ? (
                            <div className="grid gap-2">
                                <Label htmlFor="recovery_code">
                                    রিকভারি কোড
                                </Label>
                                <Input
                                    id="recovery_code"
                                    name="recovery_code"
                                    autoComplete="one-time-code"
                                    autoFocus
                                />
                                <InputError message={errors.recovery_code} />
                            </div>
                        ) : (
                            <div className="grid gap-2">
                                <Label htmlFor="code">যাচাইকরণ কোড</Label>
                                <Input
                                    id="code"
                                    name="code"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    autoFocus
                                />
                                <InputError message={errors.code} />
                            </div>
                        )}
                        <Button className="w-full" disabled={processing}>
                            {processing && <Spinner />}
                            যাচাই করুন
                        </Button>
                        <button
                            type="button"
                            className="text-sm text-muted-foreground underline"
                            onClick={() =>
                                setRecoveryMode((current) => !current)
                            }
                        >
                            {recoveryMode
                                ? 'যাচাইকরণ কোড ব্যবহার করুন'
                                : 'রিকভারি কোড ব্যবহার করুন'}
                        </button>
                    </>
                )}
            </Form>
        </>
    );
}

TwoFactorChallenge.layout = {
    title: 'দুই ধাপ যাচাই',
    description: 'আপনার প্রমাণীকরণ অ্যাপের কোড লিখুন।',
};
