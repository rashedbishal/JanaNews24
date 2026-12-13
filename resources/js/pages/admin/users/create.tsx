import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/users';
import { useT } from '@/i18n';

type RoleOption = { id: number; name: string; display_name: string };
type ContributorType = { value: string; label: string };

type Props = {
    roles: RoleOption[];
    contributorTypes: ContributorType[];
};

export default function CreateUser({ roles, contributorTypes }: Props) {
    const { t, roleLabel } = useT();
    return (
        <>
            <Head title={t('users.message_84780dffbc')} />
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>
                            {t('users.message_ef29c88ed0')}
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">
                        {t('users.message_06e215fa24')}
                    </h1>
                </div>

                <Form
                    {...UserController.store.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-6 rounded-lg border p-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="roles_submitted"
                                value="1"
                            />
                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    {t('users.message_794a7cf08b')}
                                </Label>
                                <Input
                                    id="name"
                                    name="name"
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
                                    rows={4}
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                />
                                <InputError message={errors.bio} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="password">
                                        {t('users.message_9859be34bf')}
                                    </Label>
                                    <Input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                    />
                                    <InputError message={errors.password} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="password_confirmation">
                                        {t('users.message_183e499eee')}
                                    </Label>
                                    <Input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                    />
                                </div>
                            </div>

                            <fieldset className="space-y-3">
                                <legend className="font-medium">
                                    {t('users.message_a321bda849')}
                                </legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {roles.map((role) => (
                                        <Label
                                            key={role.id}
                                            className="flex items-center gap-2 font-normal"
                                        >
                                            <Checkbox
                                                name="roles[]"
                                                value={String(role.id)}
                                            />
                                            {roleLabel(
                                                role.name,
                                                role.display_name,
                                            )}
                                        </Label>
                                    ))}
                                </div>
                                <InputError message={errors.roles} />
                            </fieldset>

                            <fieldset className="space-y-3 border-t pt-5">
                                <legend className="font-medium">
                                    {t('users.message_cd3cde81fd')}
                                </legend>
                                <Label className="flex items-center gap-2 font-normal">
                                    <Checkbox
                                        name="create_contributor"
                                        value="1"
                                    />
                                    {t('users.message_0cda0acdaf')}
                                </Label>
                                <div className="grid gap-2">
                                    <Label htmlFor="contributor_type">
                                        {t('users.message_773aabf0dc')}
                                    </Label>
                                    <select
                                        id="contributor_type"
                                        name="contributor_type"
                                        defaultValue=""
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">
                                            {t('users.message_eda9228620')}
                                        </option>
                                        {contributorTypes.map((type) => (
                                            <option
                                                key={type.value}
                                                value={type.value}
                                            >
                                                {type.label}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError
                                        message={errors.contributor_type}
                                    />
                                </div>
                            </fieldset>

                            <Button disabled={processing}>
                                {processing
                                    ? t('users.message_8b886311c1')
                                    : t('users.message_a426177786')}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
