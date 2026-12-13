import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/two-factor/login';
import { useT } from '@/i18n';

export default function TwoFactorChallenge() {
    const { t } = useT();
    const [recoveryMode, setRecoveryMode] = useState(false);

    return (
        <>
            <Head title={t('auth.message_cfc5d099f5')} />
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
                                    {t('auth.message_a74fa4fa54')}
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
                                <Label htmlFor="code">
                                    {t('auth.message_18332be9e0')}
                                </Label>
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
                            {t('auth.message_6bd36592e5')}
                        </Button>
                        <button
                            type="button"
                            className="text-sm text-muted-foreground underline"
                            onClick={() =>
                                setRecoveryMode((current) => !current)
                            }
                        >
                            {recoveryMode
                                ? t('auth.message_a6d851b766')
                                : t('auth.message_1fb7ea0821')}
                        </button>
                    </>
                )}
            </Form>
        </>
    );
}

TwoFactorChallenge.layout = {
    title: 'auth.twoFactorTitle',
    description: 'auth.twoFactorDescription',
};
