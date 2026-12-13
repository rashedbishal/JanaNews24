import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/users';
import { useT } from '@/i18n';

type ManagedUser = {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    bio: string | null;
    is_active: boolean;
};

type Props = { user: ManagedUser };

export default function EditUser({ user }: Props) {
    const { t } = useT();
    return (
        <>
            <Head title={t('users.message_32cb2d37bf', { p0: user.name })} />
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>
                            {t('users.message_ef29c88ed0')}
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">
                        {t('users.message_b13bd044d3')}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {user.name} ·{' '}
                        {user.is_active
                            ? t('users.message_b9e86ce2c4')
                            : t('users.message_591617d809')}
                    </p>
                </div>

                <Form
                    {...UserController.update.form({ user: user.id })}
                    options={{ preserveScroll: true }}
                    className="space-y-6 rounded-lg border p-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    {t('users.message_794a7cf08b')}
                                </Label>
                                <Input
                                    id="name"
                                    name="name"
                                    defaultValue={user.name}
                                    required
                                    maxLength={150}
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="email">
                                        {t('users.message_b22ba22729')}
                                    </Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        defaultValue={user.email ?? ''}
                                        autoComplete="email"
                                    />
                                    <InputError message={errors.email} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="phone">
                                        {t('users.message_5651aff90b')}
                                    </Label>
                                    <Input
                                        id="phone"
                                        name="phone"
                                        type="tel"
                                        defaultValue={user.phone ?? ''}
                                        autoComplete="tel"
                                        maxLength={20}
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="designation">
                                    {t('users.message_901cfabf95')}
                                </Label>
                                <Input
                                    id="designation"
                                    name="designation"
                                    defaultValue={user.designation ?? ''}
                                    maxLength={150}
                                />
                                <InputError message={errors.designation} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="bio">
                                    {t('users.message_cc39e2cb30')}
                                </Label>
                                <textarea
                                    id="bio"
                                    name="bio"
                                    defaultValue={user.bio ?? ''}
                                    rows={4}
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                />
                                <InputError message={errors.bio} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    {t('users.message_0094a93927')}
                                </Label>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                />
                                <InputError message={errors.password} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    {t('users.message_099742e364')}
                                </Label>
                                <Input
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                />
                            </div>

                            <Button disabled={processing}>
                                {processing
                                    ? t('users.message_26e09a6ad9')
                                    : t('users.message_2c9304f760')}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
