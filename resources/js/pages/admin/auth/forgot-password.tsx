import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { email } from '@/routes/password';
import { login } from '@/routes';
import { useT } from '@/i18n';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useT();
    return (
        <>
            <Head title={t('auth.message_fccf81a91d')} />
            {status && (
                <p className="text-center text-sm font-medium text-green-600">
                    {status}
                </p>
            )}
            <Form {...email.form()} className="space-y-6">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="email">
                                {t('auth.message_86940c8927')}
                            </Label>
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
                            {t('auth.message_63cbfc0c59')}
                        </Button>
                    </>
                )}
            </Form>
            <p className="text-center text-sm text-muted-foreground">
                <TextLink href={login()}>
                    {t('auth.message_60d124c819')}
                </TextLink>
            </p>
        </>
    );
}

ForgotPassword.layout = {
    title: 'auth.forgotPasswordTitle',
    description: 'auth.forgotPasswordDescription',
};
