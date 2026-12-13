import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';
import { useT } from '@/i18n';

export default function ConfirmPassword() {
    const { t } = useT();
    return (
        <>
            <Head title={t('auth.message_02120782dc')} />
            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="space-y-6">
                        <p className="text-sm text-muted-foreground">
                            {t('auth.message_4ab10ac1a4')}
                        </p>
                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                {t('auth.message_ad6bb77913')}
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder={t('auth.message_ad6bb77913')}
                                autoComplete="current-password"
                                autoFocus
                            />
                            <InputError message={errors.password} />
                        </div>
                        <Button className="w-full" disabled={processing}>
                            {processing && <Spinner />}
                            {t('auth.message_64f44e45d5')}
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'auth.confirmPasswordTitle',
    description: 'auth.confirmPasswordDescription',
};
