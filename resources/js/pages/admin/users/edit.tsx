import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/users';

type RoleOption = { id: number; name: string; display_name: string };

type ManagedUser = {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    bio: string | null;
    is_active: boolean;
    role_ids: number[];
};

type Props = { user: ManagedUser; roles: RoleOption[] };

export default function EditUser({ user, roles }: Props) {
    return (
        <>
            <Head title={`কর্মী সম্পাদনা · ${user.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>কর্মী তালিকায় ফিরুন</Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">কর্মী সম্পাদনা</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {user.name} · {user.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </p>
                </div>

                <Form
                    {...UserController.update.form({ user: user.id })}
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
                                <Label htmlFor="name">নাম</Label>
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
                                    <Label htmlFor="email">ইমেইল</Label>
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
                                    <Label htmlFor="phone">ফোন</Label>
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
                                <Label htmlFor="designation">পদবি</Label>
                                <Input
                                    id="designation"
                                    name="designation"
                                    defaultValue={user.designation ?? ''}
                                    maxLength={150}
                                />
                                <InputError message={errors.designation} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="bio">পরিচিতি</Label>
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
                                    নতুন পাসওয়ার্ড (ঐচ্ছিক)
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
                                    নতুন পাসওয়ার্ড নিশ্চিত করুন
                                </Label>
                                <Input
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                />
                            </div>

                            <fieldset className="space-y-3">
                                <legend className="font-medium">ভূমিকা</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {roles.map((role) => (
                                        <Label
                                            key={role.id}
                                            className="flex items-center gap-2 font-normal"
                                        >
                                            <Checkbox
                                                name="roles[]"
                                                value={String(role.id)}
                                                defaultChecked={user.role_ids.includes(
                                                    role.id,
                                                )}
                                            />
                                            {role.display_name}
                                        </Label>
                                    ))}
                                </div>
                                <InputError message={errors.roles} />
                            </fieldset>

                            <Button disabled={processing}>
                                {processing ? 'সংরক্ষণ হচ্ছে…' : 'পরিবর্তন সংরক্ষণ'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
